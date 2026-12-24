// Static preview server for the spike build, bound to loopback only.
// Usage: node serve/serve.mjs --root <build dir> --port <port> [--log <access log file>]
//        [--state <dir>] [--media <another build dir>]…
// Serves files, answers /healthz, and appends one access-log line per request.
// With --media (repeatable), a picture or film missing from the root is looked for in those builds,
// in order: media are kept out of git, so a build made in one work folder has every project's pages
// but only the media copied into that folder. Only those file types are borrowed, never a page or
// script, and a borrowed file goes through the same checks as the root's.
// An address of a board that names a study answers in words (words.mjs) to who asks for no page: an agent, curl.
// Text is sent in br or gzip to who takes it, and every file with an ETag, so a page opened again
// costs a 304; files whose name holds their hash (/_app/immutable/) are not asked for again at all.
// With --state, also answers GET/POST /<kind>/<project>/api/board (one board state per project,
// kept in <dir>/<kind>/<project>/; see board-api.mjs) for every project whose board page is in the
// build, whose board has saved state, or (betlab) whose move from before projects waits; see the
// request handler below. /api/board alone is betlab's (the address the board had before projects).
// /shared/common/api/board is the hub's common store, for the pages every project shares (COMMON).
// Without it, the board API is 404 and the board page falls back to the browser's storage.
// With --taste <dir>, also serves the style canvases kept outside the repository (one folder per
// canvas, <dir>/<slug>/index.html + canvas.js, as the web-design-taste skill writes them) under
// /refs/taste/<slug>/, and their list under /refs/taste/index.json, read from the folder on each
// request, so a canvas added there shows without a rebuild. Only a canvas's own text files are
// served (no pictures: a canvas has none but the source capture, which is never served).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { COMMON, createBoardApi, hasState } from './board-api.mjs';
import { wantsWords, wordsOf } from './words.mjs';

const args = process.argv.slice(2);
// Options in pairs (--name value), read left to right so that a value is never read as an option
// (an id "--media" stays an id). The first of a repeated option counts, except --media, which adds.
const given = new Map();
/** Other builds to take a missing picture or film from (--media <dir>, in the order given). */
const mediaRoots = [];
for (let i = 0; i < args.length; i++) {
	if (!args[i].startsWith('--')) continue;
	if (i + 1 >= args.length) {
		console.error(`${args[i]} needs a value`);
		process.exit(2);
	}
	if (args[i] === '--media') {
		// ".." is taken away by the name before the path is resolved (path.resolve), while the system
		// goes up from where a link before it leads: a --media folder is given without it
		if (args[i + 1].split('/').includes('..')) {
			console.error(`--media ${args[i + 1]}: give the folder without ".."`);
			process.exit(2);
		}
		mediaRoots.push(path.resolve(args[i + 1]));
	} else if (!given.has(args[i])) given.set(args[i], args[i + 1]);
	i++;
}
/** At most this many --media builds: each one adds a try when sending starts over. */
const MEDIA_MAX = 8;
if (mediaRoots.length > MEDIA_MAX) {
	console.error(`at most ${MEDIA_MAX} --media builds (${mediaRoots.length} given)`);
	process.exit(2);
}
const opt = (name, dflt) => (given.has(`--${name}`) ? given.get(`--${name}`) : dflt);
const root = path.resolve(opt('root', 'build'));
const port = Number(opt('port', '4318'));
const logFile = opt('log', '');
// Optional instance id echoed by /healthz, so an installer can tell this server from another
// process that happens to answer on the same port.
const instanceId = opt('id', '');
const stateDir = opt('state', '');
const boardApi = stateDir ? createBoardApi(stateDir) : null;
// The style canvases' folder (--taste), resolved like a --media folder: given without "..".
const tasteOpt = opt('taste', '');
if (tasteOpt.split('/').includes('..')) {
	console.error(`--taste ${tasteOpt}: give the folder without ".."`);
	process.exit(2);
}
const tasteRoot = tasteOpt ? path.resolve(tasteOpt) : '';
/** The file types --media lends: pictures and films only. */
const MEDIA = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.mp4', '.webm']);
/**
 * Projects (<kind>/<project>) with a board page in the build: read at start, and a project whose
 * board page appears later is added when its state is first asked for. A project stays known until
 * the server restarts, so a page opened while the build is being replaced is not told there is no
 * server (it would then keep its changes in the browser).
 */
const knownBoards = new Set();
const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** A folder's entries; none when it is gone or not a folder (the build may be being replaced). */
const entries = (dir) => {
	try {
		return fs.readdirSync(dir);
	} catch {
		return [];
	}
};
for (const kind of entries(root).filter((n) => NAME.test(n))) {
	for (const project of entries(path.join(root, kind)).filter((n) => NAME.test(n))) {
		if (fs.existsSync(path.join(root, kind, project, 'board', 'index.html'))) knownBoards.add(`${kind}/${project}`);
	}
}
const types = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.mp4': 'video/mp4',
	'.webm': 'video/webm',
	'.woff2': 'font/woff2',
	'.woff': 'font/woff',
	'.txt': 'text/plain; charset=utf-8',
	'.md': 'text/markdown; charset=utf-8',
	'.ico': 'image/x-icon'
};

// ── Compression and validators ────────────────────────────────────────────────────────────────
/** The file types sent compressed. Pictures, films and fonts are compressed already. */
const TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.md', '.xml', '.webmanifest', '.map']);
/** Smaller files go as they are (nothing to gain), and so do larger ones than are held in memory. */
const PACK_MIN = 1024;
const PACK_MAX = 16 * 1024 * 1024;
/** Compressed bytes kept in memory, all files together. */
const PACKED_MAX = 64 * 1024 * 1024;
const packers = {
	// Quality 5 of 11: the board page (1.7 MB) takes tens of milliseconds, where 11 takes seconds.
	br: (body) =>
		promisify(zlib.brotliCompress)(body, {
			params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: body.length }
		}),
	gzip: (body) => promisify(zlib.gzip)(body)
};
/** The part of a file that is asked for (Range). Only a GET can ask for one. */
const rangeOf = (req) => (req.method === 'GET' ? req.headers.range : undefined);
/** The coding to send a file in: 'br', 'gzip', or '' for the file as it is. A range is a part of the file itself. */
const codingFor = (req, ext, size) => {
	if (!TEXT.has(ext) || size < PACK_MIN || size > PACK_MAX || rangeOf(req) !== undefined) return '';
	const weights = new Map();
	for (const part of (req.headers['accept-encoding'] ?? '').toLowerCase().split(',')) {
		const [name, ...params] = part.split(';').map((x) => x.trim());
		const q = params.find((x) => x.startsWith('q='));
		weights.set(name, q ? Number(q.slice(2)) || 0 : 1);
	}
	const of = (name) => weights.get(name) ?? weights.get('*') ?? 0;
	if (of('br') > 0 && of('br') >= of('gzip')) return 'br';
	return of('gzip') > 0 ? 'gzip' : '';
};
/** Files compressed at once: as many as zlib has threads for. The rest wait unread, so that a page
 * asking for many does not bring them all into memory. */
let turns = 4;
const waiting = [];
const inTurn = async (work) => {
	if (turns > 0) turns--;
	else await new Promise((go) => waiting.push(go));
	try {
		return await work();
	} finally {
		if (waiting.length > 0) waiting.shift()();
		else turns++;
	}
};
/** Compressed files by key (their ETag, which names the bytes and the coding), the least recently sent first. */
const packed = new Map();
let packedBytes = 0;
/** Those being made, with who asked for each: requests that come meanwhile wait for the same one. */
const packing = new Map();
/** Everyone who asked for it had left before its turn came. */
class Left extends Error {}
/** What `key` names, compressed: kept from before, or made from what `read` gives. `there` says
 * whether the one who asks still waits for it. */
const pack = (key, coding, read, there) => {
	const kept = packed.get(key);
	if (kept) {
		packed.delete(key);
		packed.set(key, kept);
		return Promise.resolve(kept);
	}
	const underWay = packing.get(key);
	if (underWay) {
		underWay.asked.push(there);
		return underWay.work;
	}
	const asked = [there];
	const work = inTurn(async () => {
		if (!asked.some((still) => still())) throw new Left();
		const made = await packers[coding](await read());
		// zlib can leave its result in a buffer many times as large: kept as a copy of its own size,
		// so that what is counted is what is held
		const body = Buffer.allocUnsafeSlow(made.length);
		made.copy(body);
		packed.set(key, body);
		packedBytes += body.length;
		for (const [oldest, old] of packed) {
			if (packedBytes <= PACKED_MAX) break;
			packed.delete(oldest);
			packedBytes -= old.length;
		}
		return body;
	}).finally(() => packing.delete(key));
	packing.set(key, { work, asked });
	return work;
};
/** The file was written to while it was being read. */
class Changed extends Error {}
const readAt = promisify(fs.read);
/** The whole of an open file, as `st` (its fstat) describes it. */
const readWhole = async (fd, st) => {
	const body = Buffer.allocUnsafe(Number(st.size));
	let at = 0;
	while (at < body.length) {
		const { bytesRead } = await readAt(fd, body, at, body.length - at, at);
		if (!bytesRead) throw new Changed();
		at += bytesRead;
	}
	const now = await promisify(fs.fstat)(fd, { bigint: true });
	if (sumOf(now) !== sumOf(st)) throw new Changed();
	return body;
};
/** What a file is, by its fstat. Written over in place it can keep its size and its time, but not the
 * time of that change (ctime), as finely as the file system tells it: twice within one tick of its
 * clock looks like once. A deploy puts a new file in the old one's place, which is another inode. */
const sumOf = (st) => [st.dev, st.ino, st.size, st.mtimeNs, st.ctimeNs].map((n) => n.toString(36)).join('-');
/** An ETag. Each coding of a file has its own, as each is other bytes. */
const tagOf = (sum, coding) => `W/"${sum}${coding && `-${coding}`}"`;
const bare = (tag) => tag.trim().replace(/^W\//, '');
/** Whether the copy the visitor already has (If-None-Match) is the one that would be sent. */
const unchanged = (req, tag) => {
	const has = req.headers['if-none-match'];
	if (has === undefined || (req.method !== 'GET' && req.method !== 'HEAD')) return false;
	return has.trim() === '*' || has.split(',').some((t) => bare(t) === bare(tag));
};
/** Where the build keeps files named by their hash: another content is another name. */
const IMMUTABLE = ['_app', 'immutable', ''].join(path.sep);

const log = (line) => {
	if (!logFile) return;
	try {
		fs.mkdirSync(path.dirname(logFile), { recursive: true });
		fs.appendFile(logFile, line + '\n', () => {});
	} catch (e) {
		console.error(`access log failed: ${e?.message ?? e}`);
	}
};

/** Whether a relative path climbs out of where it is relative to (a name that only begins with ".." does not). */
const climbs = (rel) => rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel);

// Whether a resolved path lies in the resolved folder `home` by what the folders are, not how they
// are spelled: on a volume that folds case (or normalizes names), "media/…" and "Media/…" are one
// folder. Asked only when the spelling says outside. The folders on the way are looked at without
// following links, so a link put on that way does not pass for the folder it leads to.
const within = (real, home) => {
	try {
		// as BigInt: an inode number past 2^53 would be rounded as a Number and could match another
		const h = fs.statSync(home, { bigint: true });
		for (let d = real; ; d = path.dirname(d)) {
			const st = fs.lstatSync(d, { bigint: true });
			if (st.dev === h.dev && st.ino === h.ino) return true;
			if (path.dirname(d) === d) return false;
		}
	} catch {
		return false;
	}
};

// Where a path leads once every link in it is followed, as opening a file follows them. The system's
// own resolution is used where it runs (Node's own walk folds "link/.." away before following the
// link, and so can name another file, or go round forever); where it cannot run at all (musl without
// /proc), the path is walked here the way the system walks it: name by name from the left, each link
// read and put in its place, ".." going up from where the walk has got to, at most 40 links (Linux's
// limit). Either is given the path without a slash at the end, so "clip.mp4/" names the file as before.
const systemRealpath = (() => {
	try {
		fs.realpathSync.native(path.dirname(process.execPath));
		return true;
	} catch {
		return false;
	}
})();
const walk = (p) => {
	const fail = (code) => Object.assign(new Error(`${code}: ${p}`), { code });
	const whole = path.resolve(p);
	let at = path.parse(whole).root;
	let rest = whole.split(path.sep).filter(Boolean);
	let links = 0;
	while (rest.length > 0) {
		const name = rest.shift();
		if (name === '.') continue;
		if (name === '..') {
			at = path.dirname(at);
			continue;
		}
		const next = path.join(at, name);
		const st = fs.lstatSync(next);
		if (st.isSymbolicLink()) {
			if (++links > 40) throw fail('ELOOP');
			const target = fs.readlinkSync(next);
			// A link to nothing names nothing. A target that is not valid UTF-8 comes back with U+FFFD in
			// place of its bytes and can name another entry (one reaching the same file by a hard link):
			// a target holding U+FFFD is not followed here at all.
			if (target === '') throw fail('ENOENT');
			if (target.includes('\uFFFD')) throw fail('EILSEQ');
			if (path.isAbsolute(target)) at = path.parse(target).root;
			// a slash at the end of a target asks for a folder there, as "." after it does
			const parts = target.split(path.sep).filter(Boolean);
			if (target.endsWith(path.sep)) parts.push('.');
			rest = [...parts, ...rest];
			continue;
		}
		// anything but a folder ends the walk: a name after it (even ".") is not found there
		if (rest.length > 0 && !st.isDirectory()) throw fail('ENOTDIR');
		at = next;
	}
	return at;
};
const realpath = systemRealpath ? (p) => fs.realpathSync.native(path.resolve(p)) : walk;

// Where a path really is once every link in it is followed, and whether that is inside the root
// (itself resolved; or inside `base`, the --media build a file is taken from). Whether anything is
// there at all is what opening finds, as the system reports it, and is asked first: 'missing' when
// it finds nothing (no such name, a link to nothing, a link to "image.png/": no folder where one is
// asked for) — the same on every system, whichever resolution runs, and wherever such a link points.
// 'unusable' when something is there that cannot be followed or named here (a folder on the way that
// this server may not enter, a loop of links, a name holding U+FFFD, a name the resolution takes to
// another file than opening reaches) — not found either, but not missing: a picture the root has
// behind such a folder is not taken from a --media build instead, nor answered by its page
// "<name>.html".
const locate = (p, base = root) => {
	let reached;
	try {
		reached = fs.statSync(path.resolve(p), { bigint: true });
	} catch (e) {
		return e?.code === 'ENOENT' || e?.code === 'ENOTDIR' ? 'missing' : 'unusable';
	}
	try {
		const real = realpath(p);
		const home = realpath(base);
		// A name that is not valid UTF-8 (possible on Linux) comes back with U+FFFD in its place, and
		// that string can name another entry (one whose name holds U+FFFD itself): such a path is not
		// followed at all.
		if (real.includes('\uFFFD') || home.includes('\uFFFD')) return 'unusable';
		// The resolution can name a file that opening the path does not reach (macOS takes "image.png/"
		// in a link's target as the file): it must name the very file that opening reached (BigInt dev/ino).
		const named = fs.statSync(real, { bigint: true });
		if (reached.dev !== named.dev || reached.ino !== named.ino) return 'unusable';
		// and so must the build's own resolution: the folder opening `base` reaches (a name on its way
		// that is not UTF-8 could otherwise lead the resolution to another folder, which inside and
		// outside would then be judged against)
		const opened = fs.statSync(path.resolve(base), { bigint: true });
		const folder = fs.statSync(home, { bigint: true });
		if (opened.dev !== folder.dev || opened.ino !== folder.ino) return 'unusable';
		return climbs(path.relative(home, real)) && !within(real, home) ? 'outside' : real;
	} catch {
		// something is there (opening reached it), but it cannot be named here
		return 'unusable';
	}
};

/**
 * What stands where `locate` resolved a path to (`where`, inside its build); null for anything it did
 * not resolve. Looked at there, not followed again: a link put at that place since is a link here,
 * not what it leads to.
 */
const statOf = (where) => {
	if (!path.isAbsolute(where)) return null;
	try {
		return fs.lstatSync(where);
	} catch {
		return null;
	}
};

// ── Style canvases (--taste) ──────────────────────────────────────────────────────────────────
/** The file types a canvas folder lends: its page, its script, styles, a drawing and fonts. */
const TASTE_TYPES = new Set(['.html', '.js', '.css', '.svg', '.woff2', '.woff']);
/** A file name in a canvas folder: no folders, no hidden files. */
const TASTE_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
/** Larger than any canvas file; a bigger one is refused rather than read into memory. */
const TASTE_MAX = 4 * 1024 * 1024;

/** A piece's id, as a board request may name it (board-api.mjs, taste:<canvas>/<piece>). */
const TASTE_PIECE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

/**
 * A file inside the canvases' folder, read whole: null when it is not there, not a file, too large,
 * or reached through a link. Nothing in the folder may be a link: the path, resolved, must be the
 * path asked for, so a name can never lend another file's bytes (a "preview.svg" leading to the
 * source capture) or step outside. Opened refusing a link in its place; then the open file must still
 * be the one standing at that path (same device and inode, the path again free of links), so a folder
 * swapped for a link while it was being opened is refused too. At most TASTE_MAX bytes are read, even
 * from a file that grows meanwhile.
 */
const readTaste = async (file) => {
	const real = locate(file, tasteRoot);
	if (real === 'missing' || real === 'unusable' || real === 'outside') return null;
	let expected;
	try {
		expected = path.join(realpath(tasteRoot), path.relative(tasteRoot, file));
	} catch {
		return null;
	}
	if (real !== expected) return null;
	let handle;
	try {
		handle = await fs.promises.open(real, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
		const st = await handle.stat({ bigint: true });
		if (!st.isFile() || st.size > BigInt(TASTE_MAX)) return null;
		if (realpath(file) !== expected) return null;
		const there = fs.lstatSync(expected, { bigint: true });
		if (there.dev !== st.dev || there.ino !== st.ino) return null;
		const chunks = [];
		let total = 0;
		const buf = Buffer.allocUnsafe(64 * 1024);
		for (;;) {
			const { bytesRead } = await handle.read(buf, 0, buf.length, null);
			if (!bytesRead) break;
			total += bytesRead;
			if (total > TASTE_MAX) return null;
			chunks.push(Buffer.from(buf.subarray(0, bytesRead)));
		}
		return { body: Buffer.concat(chunks, total), mtime: Number(st.mtimeMs) };
	} catch {
		return null;
	} finally {
		await handle?.close().catch(() => {});
	}
};

const unescapeHtml = (s) =>
	s.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'" })[e]);

/**
 * What the hub lists for one canvas, read from its page as data (never run): the title, the lines of
 * its header, its values (the --taste-* custom properties in <head>) and its pieces (<template id
 * data-name>). A page this cannot read is left out of the list.
 */
const describeTaste = async (slug) => {
	const got = await readTaste(path.join(tasteRoot, slug, 'index.html'));
	if (!got) return null;
	const html = got.body.toString('utf8');
	const head = html.split(/<\/head>/i)[0];
	const title = unescapeHtml(/<title>([^<]*)<\/title>/i.exec(head)?.[1] ?? slug)
		.trim()
		.replace(/^Taste\s*·\s*/i, '');
	const header = /<!--([\s\S]*?)-->/.exec(html.slice(head.length))?.[1] ?? '';
	const line = (name) => new RegExp(`^\\s*${name}:\\s*(.+)$`, 'mi').exec(header)?.[1].trim() ?? '';
	let source = '';
	try {
		const url = /https?:\/\/\S+/.exec(line('Source'))?.[0];
		if (url) source = new URL(url).host.replace(/^www\./, '');
	} catch {}
	const values = [];
	for (const m of head.matchAll(/--taste-([a-z0-9-]+)\s*:\s*([^;}]+)[;}]/g)) {
		if (!values.some((v) => v.name === m[1])) values.push({ name: m[1], value: m[2].trim() });
	}
	const pieces = [];
	for (const m of html.matchAll(/<template\b([^>]*)>/gi)) {
		const id = /\bid="([^"]*)"/.exec(m[1])?.[1];
		const name = /\bdata-name="([^"]*)"/.exec(m[1])?.[1];
		// its width at 1:1 (data-w; the canvas's own default when absent), for showing it alone
		const w = Number(/\bdata-w="(\d{2,4})"/.exec(m[1])?.[1] ?? 640);
		// only an id a board request can name: one the request form could not send is not offered
		if (id && name && TASTE_PIECE.test(unescapeHtml(id))) pieces.push({ id: unescapeHtml(id), name: unescapeHtml(name), w });
	}
	// Where the canvas is on this machine, for a reference an agent can open (home written as ~).
	const home = os.homedir();
	const at = path.join(tasteRoot, slug);
	const dir = home && (at === home || at.startsWith(home + path.sep)) ? `~${at.slice(home.length)}` : at;
	return { slug, title, source, feels: line('Feels'), dir, values, pieces, updated: new Date(got.mtime).toISOString() };
};

/** GET /refs/taste/index.json and /refs/taste/<slug>/<file>; false for any other address. */
const tasteRoute = (req, res, url, done, there) => {
	const m = /^\/refs\/taste\/(?:(index\.json)|([a-z0-9][a-z0-9-]{0,63})(\/(.*))?)$/.exec(url.pathname);
	if (!tasteRoot || !/^\/refs\/taste(\/|$)/.test(url.pathname)) return false;
	// A canvas is a page copied from another site's styles: opened anywhere, also directly in a tab, it
	// runs sandboxed (its own opaque origin, scripts only), never with the hub's origin, so it cannot
	// read or change a board.
	const send = async (status, type, body, ext = '') => {
		const sandbox = /^(text\/html|image\/svg\+xml)/.test(type) ? { 'content-security-policy': 'sandbox allow-scripts' } : {};
		// a sandboxed page asks for its fonts from no origin, and a font is lent only with this header
		const font = /^font\//.test(type) ? { 'access-control-allow-origin': '*' } : {};
		const head = { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', ...sandbox, ...font };
		if (status === 200) {
			// told apart by its bytes: the list is made on each request, with no file of its own
			const hash = createHash('sha1').update(body).digest('hex');
			const coding = codingFor(req, ext, body.length);
			head.etag = tagOf(hash, coding);
			if (TEXT.has(ext)) head.vary = 'Accept-Encoding';
			if (unchanged(req, head.etag)) status = 304;
			else if (coding) {
				body = await pack(head.etag, coding, async () => body, there);
				head['content-encoding'] = coding;
			}
		}
		res.writeHead(status, head);
		res.end(req.method === 'HEAD' || status === 304 ? undefined : body);
		done(status);
	};
	const notFound = () => send(404, 'text/plain', 'not found\n');
	if (req.method !== 'GET' && req.method !== 'HEAD') {
		res.writeHead(405, { 'content-type': 'text/plain', allow: 'GET, HEAD' }).end('method not allowed\n');
		done(405);
		return true;
	}
	if (!m) {
		notFound();
		return true;
	}
	(async () => {
		if (m[1]) {
			const slugs = entries(tasteRoot).filter((n) => NAME.test(n)).sort();
			const canvases = (await Promise.all(slugs.map(describeTaste))).filter(Boolean);
			canvases.sort((a, b) => b.updated.localeCompare(a.updated) || a.slug.localeCompare(b.slug));
			return send(200, types['.json'], Buffer.from(JSON.stringify({ canvases })), '.json');
		}
		const slug = m[2];
		// The canvas's folder asked for without its slash: its relative links need the slash form.
		if (m[3] === undefined) {
			res.writeHead(308, { location: `/refs/taste/${slug}/${url.search}` }).end();
			return done(308);
		}
		const name = m[4] === '' ? 'index.html' : m[4];
		if (!TASTE_FILE.test(name) || /^source\./i.test(name) || !TASTE_TYPES.has(path.extname(name).toLowerCase())) return notFound();
		const got = await readTaste(path.join(tasteRoot, slug, name));
		if (!got) return notFound();
		const ext = path.extname(name).toLowerCase();
		return send(200, types[ext] ?? 'application/octet-stream', got.body, ext);
	})().catch((e) => {
		if (e instanceof Left) return done(499);
		console.error(`taste route failed: ${req.method} ${req.url}: ${e?.stack ?? e}`);
		if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' });
		res.end('server error\n');
		done(500);
	});
	return true;
};

const handler = (req, res) => {
		const started = Date.now();
		// Behind the tailnet proxy the socket peer is loopback; X-Forwarded-For names the device.
		const from = req.headers['x-forwarded-for'] ?? req.socket.remoteAddress;
		const done = (status) =>
			log(
				`${new Date().toISOString()} ${from} ${req.method} ${req.url} ${status} ${Date.now() - started}ms`
			);
		// Whether the visitor is still there, known from the first moment: a file is opened and
		// examined asynchronously, and a connection that closes in between must not leave it open.
		let gone = false;
		res.on('close', () => {
			gone = true;
		});
		// The request target is a path on this server and nothing else. Resolving it against a base
		// would let "//host/x" or "/\\host/x" name another host (and then serve "/" in its place),
		// so it is appended to a fixed origin instead.
		const raw = req.url ?? '/';
		let url;
		try {
			url = new URL(`http://localhost${raw.startsWith('/') ? raw : `/${raw}`}`);
		} catch {
			res.writeHead(400, { 'content-type': 'text/plain' }).end('bad request\n');
			return done(400);
		}
		if (url.pathname === '/healthz') {
			res.writeHead(200, { 'content-type': 'text/plain' }).end(instanceId ? `ok ${instanceId}\n` : 'ok\n');
			return done(200);
		}
		if (tasteRoute(req, res, url, done, () => !gone)) return;
		const api =/^(?:\/([a-z0-9][a-z0-9-]{0,63})\/([a-z0-9][a-z0-9-]{0,63}))?\/api\/(.*)$/.exec(url.pathname);
		if (api) {
			// The project whose board this is: from the address, betlab's for the bare /api/board.
			const key = api[1] ? `${api[1]}/${api[2]}` : 'sites/betlab';
			// A project is answered for where the build has its board page, where its board has saved
			// state (so a server started while the build is empty still answers for it), and, for betlab,
			// while this server's move of its board from before projects waits; any other address is
			// 404 (a mistyped one does not start a new board). A project answered for once stays so until
			// the server restarts, though its page leaves the build; see knownBoards.
			// A betlab board that waits is known before its state is looked at: it reaches the board API, which
			// refuses it while it waits and sweeps its folder meanwhile, even where that state cannot be read. It is
			// known so only while it waits (not kept in knownBoards): a wait that ends with no board there (another
			// server marked the old place, finding none) leaves betlab to its build page or saved state, as any board.
			// Its build page is looked at while it waits too (a page that came into the build meanwhile keeps it known
			// after the wait, as any board's); only its state is not.
			// Looking at the state folder can fail (a folder that cannot be read): answer 500 here, with
			// the request named in the error and a line in the access log (when there is one), rather
			// than leave it to the catch-all in safe(), which writes no access line.
			// Only a request for the board API itself makes a project known: any other /api/ address is 404 and
			// leaves knownBoards as it was.
			let known = false;
			if (boardApi && api[3] === 'board') {
				try {
					const waits = Boolean(stateDir) && boardApi.waiting(key);
					if (!knownBoards.has(key) && (fs.existsSync(path.join(root, ...key.split('/'), 'board', 'index.html')) || (!waits && stateDir && hasState(stateDir, key)))) knownBoards.add(key);
					// The hub's common store (board-api.mjs, COMMON) has no board page: it is known wherever state is kept.
					known = waits || knownBoards.has(key) || (Boolean(stateDir) && key === COMMON);
				} catch (e) {
					console.error(`board state lookup failed: ${req.method} ${req.url}: ${e?.stack ?? e}`);
					res.writeHead(500, { 'content-type': 'text/plain' }).end('server error\n');
					return done(500);
				}
			}
			if (known) {
				// A rejected promise nobody handles ends the process: answer 500 instead.
				boardApi(req, res, String(from ?? ''), key)
					.then(done)
					.catch((e) => {
						console.error(`board api failed: ${e?.stack ?? e}`);
						if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' });
						res.end('server error\n');
						done(500);
					});
				return;
			}
			res.writeHead(404, { 'content-type': 'text/plain' }).end('not found\n');
			return done(404);
		}
		// A malformed escape (%E0%A4%A) makes decodeURIComponent throw: answer 400, do not fall over.
		let p;
		try {
			p = decodeURIComponent(url.pathname);
		} catch {
			res.writeHead(400, { 'content-type': 'text/plain' }).end('bad request\n');
			return done(400);
		}
		// An address of a board that names a study is the board's page, or that study in words: by what is asked for.
		const words = wordsOf(p, url.searchParams);
		if (words && wantsWords(req.headers.accept) && fs.existsSync(path.join(root, words))) p = words;
		// The tailnet proxy may forward a path prefix; tolerate it.
		let file = path.join(root, p);
		// Inside the root directory itself, not merely a path that begins with its name
		// (a sibling "build-old" begins with "build" too).
		const rel = path.relative(root, file);
		if (climbs(rel) || p.includes('\0')) {
			res.writeHead(403).end();
			return done(403);
		}
		// A name holding U+FFFD is never followed (see locate): not found, whatever stands there.
		if (p.includes('\uFFFD')) {
			res.writeHead(404, { 'content-type': 'text/plain' }).end('not found\n');
			return done(404);
		}
		const at = locate(file);
		if (at === 'outside') {
			res.writeHead(403).end();
			return done(403);
		}
		// A page's relative links (media/…) resolve against its directory only when the address ends
		// with a slash, so a directory asked for without one is sent to the slash form.
		const toFolder = () => {
			// The target is rebuilt from the directory's place inside the root, never echoed from the
			// request: "//board" names the directory "board" too, and a Location that begins with two
			// slashes sends the browser to another host.
			const here = rel.split(path.sep).filter(Boolean).map(encodeURIComponent).join('/');
			// The root itself ("/%2F" decodes to it) has no segments: its address is "/", not "//".
			res.writeHead(308, { location: `${here ? `/${here}/` : '/'}${url.search}` }).end();
			return done(308);
		};
		// What stands there is looked at where the check above resolved it, so a link put in its place
		// since is not followed out of the root. The page "<name>.html" answers only where nothing stands:
		// a name that stands there but cannot be followed ('unusable') is not found, not replaced.
		const standing = statOf(at);
		if (standing?.isDirectory()) {
			if (!url.pathname.endsWith('/')) return toFolder();
			file = path.join(file, 'index.html');
		} else if (!standing && at !== 'unusable' && fs.existsSync(file + '.html')) file = file + '.html';
		// A picture or film the root does not have may come from a --media build: the first that has a
		// file at the same place inside it, whose target (every link followed) lies inside that build
		// and is a picture or film too. Anything else there (a folder, a link out of the build or to a
		// page) is passed over for the next build. A file the root has is the root's answer, and so is a
		// link in the root that leads out of it (refused above). The choice is made again each time the
		// sending below starts over, so a file that leaves one build during a rebuild is looked for anew;
		// a build whose file fell through for this request is then looked at last.
		const own = file;
		const asked = path.join(root, p);
		const page = `${asked}.html`;
		// By the name as resolved inside the root ("clip.mp4%2F." names clip.mp4 as well); the root itself
		// (an empty name) never lends.
		const lends = mediaRoots.length > 0 && rel !== '' && MEDIA.has(path.extname(rel).toLowerCase());
		/** A folder that has come in the file's place while it was being sent. */
		const FOLDER = Symbol('folder');
		// The root's answer when sending starts over, looked for exactly as above (either may have come
		// or gone during a rebuild): a link out of the root (refused when sent), a folder (its index page,
		// or its slash form), the file itself (or a name that stands there but cannot be followed), else
		// its page "<name>.html".
		const rootAnswer = () => {
			const where = locate(asked);
			if (where === 'outside') return asked;
			const st = statOf(where);
			if (st?.isDirectory()) return url.pathname.endsWith('/') ? path.join(asked, 'index.html') : FOLDER;
			if (st || where === 'unusable') return asked;
			return fs.existsSync(page) ? page : asked;
		};
		// Whether the root has an answer of its own (`mine`, from rootAnswer): only a file's place lends
		// (the file, or its page when the root answered with that); a folder is the root's answer, its
		// index page there or not, and so is anything the root has.
		const rootHas = (mine) => mine === FOLDER || (mine !== asked && mine !== page) || locate(mine) !== 'missing';
		/** The last attempt at sending: two more for the root, and one more for each --media build. */
		const last = lends ? 2 + mediaRoots.length : 2;
		/** --media builds whose file fell through for this request, the latest last. */
		const fellThrough = [];
		const choose = () => {
			const mine = rootAnswer();
			if (!lends || rootHas(mine)) return [root, mine];
			const order = [...mediaRoots.filter((m) => !fellThrough.includes(m)), ...fellThrough];
			for (const other of order) {
				// the same place inside it as inside the root (the path as resolved there)
				const there = path.join(other, rel);
				const away = path.relative(other, there);
				if (climbs(away)) continue;
				const found = locate(there, other);
				if (found === 'missing' || found === 'outside' || found === 'unusable') continue;
				if (!MEDIA.has(path.extname(found).toLowerCase())) continue;
				// A file (one this server cannot read fails when it is opened below, and its build is then
				// looked at last, so the next build's file is sent instead).
				if (!statOf(found)?.isFile()) continue;
				return [other, there];
			}
			return [root, mine];
		};
		let base;
		[base, file] = choose();
		// The build directory is replaced while the server runs (`pnpm build` empties and refills it),
		// so a file can vanish between looking at it and reading it. The file is therefore opened
		// first and everything after works on that descriptor: a file that is gone is a 404, and one
		// that was open keeps streaming. Nothing here may throw or emit an unhandled stream error —
		// either would end the process and the preview with it.
		//
		// A link inside the build can point anywhere, and the path check above only looked at names.
		// So the path is resolved (every link followed) and the result must still lie inside the
		// resolved root (the --media build, for a file taken from one); then exactly that resolved file
		// is opened, refusing a link in its place.
		// One attempt at sending the file; it starts over when the file changed under it — twice at most,
		// and once more for each --media build when a picture or film is chosen again.
		const send = (attempt) => {
			if (attempt > 0) {
				if (base !== root) {
					fellThrough.splice(0, fellThrough.length, ...fellThrough.filter((m) => m !== base), base);
				}
				[base, file] = choose();
			}
			if (file === FOLDER) return toFolder();
			const real = locate(file, base);
			const borrowed = base !== root;
			if (real === 'outside' && !borrowed) {
				// refused while it is still the root's answer (as after the open below); one that is no
				// longer the answer (the page has left for the file since it was chosen) is looked for again
				if (attempt < last && rootAnswer() !== file) return send(attempt + 1);
				res.writeHead(403).end();
				return done(403);
			}
			// Gone since the choice, or (taken from a --media build) its link now leads out of that build
			// or to something that is not a picture or film: the answer is looked for again (see `last`).
			if (real === 'missing' || real === 'unusable' || (borrowed && (real === 'outside' || !MEDIA.has(path.extname(real).toLowerCase())))) {
				if (attempt < last) return send(attempt + 1);
				res.writeHead(404, { 'content-type': 'text/plain' }).end('not found\n');
				return done(404);
			}
			// O_NONBLOCK: something put in a file's place that is not a file (a FIFO) must not hold the
			// open; it is turned away by the check that follows (regular files ignore the flag).
			fs.open(real, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK, (openErr, fd) => {
				if (openErr) {
					// gone between the choice and the open (a rebuild): the answer is looked for again, while the
					// visitor is still there; otherwise "not found", as before --media
					if (!gone && attempt < last) return send(attempt + 1);
					if (!res.headersSent) res.writeHead(404, { 'content-type': 'text/plain' });
					res.end('not found\n');
					return done(404);
				}
				let closed = false;
				const close = () => {
					if (closed) return;
					closed = true;
					fs.close(fd, () => {});
				};
				if (gone) {
					close();
					return done(499);
				}
				const fail = (status, text, headers = {}) => {
					close();
					if (!res.headersSent) res.writeHead(status, { 'content-type': 'text/plain', ...headers });
					res.end(text);
					done(status);
				};
				let stream = null;
				// as BigInt: an inode number past 2^53 would be rounded as a Number and could match another
				fs.fstat(fd, { bigint: true }, (statErr, st) => {
					try {
						if (gone) {
							close();
							return done(499);
						}
						if (statErr || !st.isFile()) {
							// Not a file. Looked for again only when something changed since it was chosen (a
							// rebuild put a folder in a file's place, say); a folder that is still the root's
							// answer at that very place, or a descriptor that cannot be looked at (an I/O error),
							// is "not found" at once, as before --media.
							const changed = () => {
								if (statErr) return false;
								if (borrowed || rootAnswer() !== file) return true;
								try {
									const held = st;
									const there = fs.lstatSync(real, { bigint: true });
									return held.dev !== there.dev || held.ino !== there.ino;
								} catch {
									return true;
								}
							};
							if (attempt < last && changed()) {
								close();
								return send(attempt + 1);
							}
							return fail(404, 'not found\n');
						}
						// The check above was made on a path, and the tree can change between a check and an
						// open. So it is made again now, after the open, and tied to the descriptor: the path
						// must still resolve to the same place inside the root, and the file standing there —
						// looked at before and after that resolution — must be the very file that is open
						// (same device and inode). What stood at the path before the open is not evidence: the
						// directories above it could have led elsewhere at that moment.
						// (Node cannot open a path relative to an open directory, so this is as tight as it
						// gets here: only someone who can already rename entries in the build directory or
						// in a directory above it could swap directories in step with these few lines. The
						// same holds for each --media build: give only builds that such a person could not
						// already rewrite anyway — this machine's own preview builds.)
						// the descriptor's own identity (BigInt, from the one fstat above)
						const id = st;
						const size = Number(st.size);
						const is = (x) => x !== null && x.dev === id.dev && x.ino === id.ino;
						const look = () => {
							try {
								return fs.statSync(real, { bigint: true });
							} catch {
								return null;
							}
						};
						const first = look();
						// Looked up again by the asked-for path: a link there that was taken away or turned
						// elsewhere since (a rebuild) means starting over (choosing anew, for a picture or film).
						const where = locate(file, base);
						// The answer itself must also still be the one a request now gets: the root's file, page
						// or folder as looked for now, or a borrowed file while the root has none (a folder or the
						// file may have come in the root since, or the page left for something else).
						const mine = rootAnswer();
						const current = borrowed ? !rootHas(mine) : mine === file;
						if (where === 'outside' && borrowed) {
							// passed over like any link out of a --media build: not found there
							if (attempt < last) {
								close();
								return send(attempt + 1);
							}
							return fail(404, 'not found\n');
						}
						// the path, still the answer, now leads out of the root: refused
						if (where === 'outside' && current) return fail(403, '');
						const same = where === real && is(first) && is(look()) && current;
						if (!same) {
							// Not an escape: the file at that path was replaced or removed while it was being
							// opened (a build in progress). This descriptor is no longer that file, so it is
							// dropped and the request starts over; a path that keeps changing is "not found".
							close();
							if (attempt < last) return send(attempt + 1);
							if (!res.headersSent) res.writeHead(404, { 'content-type': 'text/plain' });
							res.end('not found\n');
							return done(404);
						}
						// a borrowed file's type is its target's (a link clip.mp4 may lead to a .webm)
						const ext = path.extname(borrowed ? real : file).toLowerCase();
						const type = types[ext] ?? 'application/octet-stream';
						const coding = codingFor(req, ext, size);
						const tag = tagOf(sumOf(st), coding);
						const lasting = path.relative(base, file).startsWith(IMMUTABLE);
						// What a 200 and a 304 both say.
						const about = {
							etag: tag,
							'cache-control': lasting ? 'public, max-age=31536000, immutable' : 'no-cache',
							...(TEXT.has(ext) ? { vary: words ? 'Accept, Accept-Encoding' : 'Accept-Encoding' } : {})
						};
						if (unchanged(req, tag)) {
							close();
							res.writeHead(304, about).end();
							return done(304);
						}
						if (coding) {
							// No accept-ranges: a part of these bytes is not a part of the file.
							pack(tag, coding, () => readWhole(fd, st), () => !gone)
								.then((body) => {
									close();
									if (gone) return done(499);
									res.writeHead(200, { 'content-type': type, 'content-encoding': coding, 'content-length': body.length, ...about });
									res.end(body);
									done(200);
								})
								.catch((e) => {
									close();
									const changed = e instanceof Changed;
									if (!changed && !(e instanceof Left)) console.error(`compressing failed: ${req.url}: ${e?.stack ?? e}`);
									if (gone) return done(499);
									// written to under the read: looked for again, as a file replaced under the open is
									if (changed && attempt < last) return send(attempt + 1);
									if (changed) return fail(404, 'not found\n');
									if (!res.headersSent) return fail(500, 'server error\n');
									res.destroy();
								});
							return;
						}
						const head = { 'content-type': type, 'accept-ranges': 'bytes', ...about };
						const range = rangeOf(req);
						// If-Range asks for a part only while the file is the very same, byte for byte. The tags
						// here are weak and do not promise that, so such a request gets the whole.
						const part = range && /^bytes=/.test(range) && req.headers['if-range'] === undefined;
						let status = 200;
						let span = {};
						if (part) {
							// One range, in the three forms browsers send: "a-b", "a-" and "-n" (the last n
							// bytes). Anything else, or a range outside the file, is 416 before any header.
							const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
							let start = NaN;
							let end = NaN;
							if (m && (m[1] || m[2])) {
								if (m[1] === '') {
									start = Number(m[2]) === 0 ? NaN : Math.max(0, size - Number(m[2]));
									end = size - 1;
								} else {
									start = Number(m[1]);
									end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
								}
							}
							if (!(Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && start < size)) {
								return fail(416, 'range not satisfiable\n', { 'content-range': `bytes */${size}` });
							}
							status = 206;
							head['cache-control'] = 'no-cache';
							span = { start, end };
							head['content-range'] = `bytes ${start}-${end}/${size}`;
							head['content-length'] = end - start + 1;
						} else {
							head['content-length'] = size;
						}
						if (size === 0) {
							close();
							res.writeHead(status, head).end();
							return done(status);
						}
						// The stream owns the descriptor from here (autoClose): nothing else may close it.
						stream = fs.createReadStream(null, { fd, ...span });
						stream.on('error', (e) => {
							console.error(`read failed: ${req.url}: ${e?.message ?? e}`);
							if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' }).end('server error\n');
							else res.destroy();
						});
						// A visitor who leaves mid-file must not leave the descriptor open.
						res.on('close', () => stream?.destroy());
						res.writeHead(status, head);
						stream.pipe(res);
						done(status);
					} catch (e) {
						console.error(`request failed: ${req.method} ${req.url}: ${e?.stack ?? e}`);
						if (stream) {
							// the stream closes the descriptor; closing it here too would close it twice
							stream.destroy();
							if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' }).end('server error\n');
							else res.destroy();
							done(500);
						} else if (res.headersSent) {
							close();
							res.destroy();
							done(500);
						} else fail(500, 'server error\n');
					}
				});
			});
		};
		send(0);
	};

const safe = (req, res) => {
	try {
		handler(req, res);
	} catch (e) {
		console.error(`request failed: ${req.method} ${req.url}: ${e?.stack ?? e}`);
		if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' });
		res.end('server error\n');
	}
};

// Last line of defence. A preview that goes down takes every open review page with it, so an error
// that slipped past the handlers above is logged and the server keeps answering.
let listening = false; // true once the port is ours
const survive = (kind) => (e) => {
	console.error(`${kind}: ${e?.stack ?? e}`);
	if (!listening) process.exit(1);
};
process.on('uncaughtException', survive('uncaught'));
process.on('unhandledRejection', survive('unhandled rejection'));

const server = http.createServer(safe);
// A server that cannot take its port has not started: say why and exit non-zero, so whoever
// launched it (launchd, the installer, a shell) sees a failure and not a clean exit. The handlers
// above must not turn this into a silent success.
server.on('error', (e) => {
	if (listening) return console.error(`server error: ${e?.stack ?? e}`);
	console.error(`cannot serve on http://127.0.0.1:${port}: ${e?.code ?? ''} ${e?.message ?? e}`);
	process.exit(1);
});
server.listen(port, '127.0.0.1', () => {
	listening = true;
	// the port itself: with --port 0 the system picks a free one
	console.log(`serving ${root} on http://127.0.0.1:${server.address().port}`);
	for (const other of mediaRoots) console.log(`media missing from the build are looked for in ${other}`);
	if (tasteRoot) console.log(`style canvases are served from ${tasteRoot} under /refs/taste/`);
});
