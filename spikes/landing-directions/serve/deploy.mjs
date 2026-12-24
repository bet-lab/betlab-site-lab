#!/usr/bin/env node
// Put this checkout on the preview: build it, copy the build into the preview home that the preview
// servers serve from, and write down what was put there. See serve/README.md.
//
//   node serve/deploy.mjs [--dry-run] [--only <path>]… [--no-check] [--no-build] [--force]
//                         [--behind-ok] [--remote <name>]
//   node serve/deploy.mjs --log [n]       the last n deploys (default 5)
//
// The preview home (SPIKE_PREVIEW, or ~/Library/Application Support/betlab-site-preview) holds
//   build/          pages, scripts, styles and every other file of the builds (no pictures or films)
//   media/          every picture and film (.jpg .jpeg .png .webp .avif .mp4 .webm), the same paths
//                   as under static/; most are not in git, so this folder is their one copy
//   serve/          the server (serve.mjs, board-api.mjs, who.mjs, words.mjs) as it is on the remote's main
//   deploys.jsonl   one line per deploy, newest last
// A server installed by serve/install.sh runs <home>/serve/serve.mjs --root <home>/build
// --media <home>/media, so a page is looked for in build/ and a picture or film in media/.
//
// Nothing in the home is ever deleted (only the half-written files of a deploy that was cut off). A deploy:
//   1. refuses unless HEAD contains <remote>/main (fetched first), so an older checkout cannot roll
//      the preview back (--behind-ok overrides; --only needs no such check, see 5); this is checked
//      again under the lock, right before anything is written;
//   2. builds (pnpm install --frozen-lockfile, pnpm check, BUILD_WITHOUT_MEDIA=1 pnpm build): the
//      pictures and films come from the home, so the build does not need them;
//   3. copies build/ (minus pictures and films) into <home>/build: a file that is missing or differs
//      is written beside its place and renamed over it, so an open page never reads half a file;
//   4. copies this checkout's static/ pictures and films into <home>/media, keeping the newer file
//      where both have one with different content;
//   5. with --only <path> (a path in the build, e.g. sites/betlab/r5-emblems-v2), copies only those
//      folders and the build's hashed scripts (_app/immutable), so it changes no other page;
//   6. refuses to replace a file that was put into the home by hand, not by a deploy (one not on the
//      list of files the deploys keep, with its change time now), unless --force: that is somebody
//      else's work not yet in any checkout;
//   7. puts the remote main's server in <home>/serve and restarts every LaunchAgent that runs it when
//      the server changed, when the last deploy stopped half way or could not restart that job, or
//      when the job's process started before the server was put there;
//   8. writes the record (commit, time, commits not on main, uncommitted files and the study pages
//      they make, what was copied) and checks that every server of the home answers.
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The home by its real path, taken once: every path below is built on it, so a link on the way to it
// that moves later (SPIKE_PREVIEW given through a link, say) does not move the deploy elsewhere.
const home = realish(process.env.SPIKE_PREVIEW || path.join(os.homedir(), 'Library', 'Application Support', 'betlab-site-preview'));
/** The file types the server takes from --media folders (serve.mjs MEDIA): they live in <home>/media. */
const MEDIA = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.mp4', '.webm']);
const isMedia = (rel) => MEDIA.has(path.extname(rel).toLowerCase());
/** The server's files, in the order they are put there: one that another imports goes before it, so a server started
 * meanwhile finds it. */
const SERVER_FILES = ['who.mjs', 'board-api.mjs', 'words.mjs', 'serve.mjs'];
const RECORDS = path.join(home, 'deploys.jsonl');
// Every file a deploy has written so far, with its change time right after the write, one line each,
// from just before its first copy until its record is in: a deploy that stopped half way (killed,
// disk full) leaves it, and the next deploy reads it (see handPut).
const PENDING = path.join(home, 'deploy-pending.log');
// The full list of the files in build/ and media/ known as a deploy's, with their change times, as the
// last deploy left it: those it wrote, and those it found as an earlier deploy left them (see handPut).
const WRITES = path.join(home, 'last-writes.json');
const LOCK = path.join(home, '.deploy.lock');
const LAST = path.join(home, 'last-deploy.json');
// What the last build here was made from and what it made, for --no-build (inside .svelte-kit, which
// git ignores).
const STAMP = path.join(app, '.svelte-kit', 'deploy-build.json');

// ── Options ─────────────────────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const opts = { dryRun: false, only: [], check: true, build: true, force: false, behindOk: false, remote: '', log: null };
for (let i = 0; i < argv.length; i++) {
	const a = argv[i];
	const value = () => {
		if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) usage(`${a} needs a value`);
		return argv[++i];
	};
	if (a === '--dry-run' || a === '-n') opts.dryRun = true;
	else if (a === '--only') opts.only.push(value());
	else if (a === '--no-check') opts.check = false;
	else if (a === '--no-build') opts.build = false;
	else if (a === '--force') opts.force = true;
	else if (a === '--behind-ok') opts.behindOk = true;
	else if (a === '--remote') opts.remote = value();
	else if (a === '--log') {
		opts.log = /^\d+$/.test(argv[i + 1] ?? '') ? Number(argv[++i]) : 5;
		if (opts.log < 1) usage('--log takes a number of deploys, 1 or more');
	} else if (a === '--help' || a === '-h') usage('', 0);
	else usage(`unknown option ${a}`);
}
function usage(message, code = 2) {
	if (message) console.error(message);
	console.error('usage: node serve/deploy.mjs [--dry-run] [--only <path>]… [--no-check] [--no-build] [--force] [--behind-ok] [--remote <name>]\n       node serve/deploy.mjs --log [n]');
	process.exit(code);
}
const fail = (message, code = 1) => {
	console.error(`deploy: ${message}`);
	process.exit(code);
};
// An --only path, once, the same way for pages, media and the checks: a relative path in the build,
// without "." or ".." parts, empty parts or a slash at either end.
opts.only = opts.only.map((o) => {
	const parts = o.split('/').filter((p) => p !== '' && p !== '.');
	if (path.isAbsolute(o) || parts.includes('..') || parts.length === 0) usage(`--only ${o}: give a path inside the build, like sites/betlab/<slug>`);
	return parts.join('/');
});

if (opts.log !== null) {
	let lines = [];
	try {
		lines = fs.readFileSync(RECORDS, 'utf8').split('\n').filter(Boolean);
	} catch {
		fail(`no deploys recorded in ${RECORDS}`);
	}
	for (const line of lines.slice(-opts.log)) {
		try {
			const r = JSON.parse(line);
			const what = r.kind === 'seed' || r.kind === 'catch-up' ? r.kind : `${String(r.commit).slice(0, 7)}${r.only?.length ? ` only ${r.only.join(' ')}` : ''}`;
			const extra = [r.ahead?.length ? `${r.ahead.length} commits not on main` : '', r.overlays?.length ? `uncommitted: ${r.overlays.join(' ')}` : '', r.forced ? 'forced' : '', r.handPut?.raced?.length ? `${r.handPut.raced.length} left (written meanwhile)` : '', r.server?.restartFailed?.length ? `restart failed: ${r.server.restartFailed.join(' ')}` : ''].filter(Boolean).join(' · ');
			console.log(`${r.finished}  ${what}  ${r.by?.branch ?? ''}${extra ? `  (${extra})` : ''}`);
		} catch {
			console.log(line.slice(0, 200));
		}
	}
	process.exit(0);
}

if (process.platform !== 'darwin') fail('this runs on macOS only (LaunchAgents; the lock is open(2) with O_EXLOCK)');

// ── Helpers ─────────────────────────────────────────────────────────────────────────────────────
const gitRaw = (...args) => execFileSync('git', args, { cwd: app, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
const git = (...args) => gitRaw(...args).trim();
const tryGit = (...args) => {
	try {
		return git(...args);
	} catch {
		return null;
	}
};
/** Paths (relative to the repository root) in `git status --porcelain -z` output; a rename gives its new path. */
function porcelainPaths(out) {
	const parts = out.split('\0');
	const paths = [];
	for (let i = 0; i < parts.length; i++) {
		if (parts[i].length < 4) continue;
		paths.push(parts[i].slice(3));
		if (parts[i][0] === 'R' || parts[i][0] === 'C') i++; // the old path follows
	}
	return paths;
}
const run = (cmd, args, env = {}) => {
	console.log(`$ ${[cmd, ...args].join(' ')}`);
	const r = spawnSync(cmd, args, { cwd: app, stdio: 'inherit', env: { ...process.env, ...env } });
	if (r.status !== 0) fail(`${cmd} ${args.join(' ')} failed (${r.error?.message ?? `exit ${r.status}`}) — nothing was copied`);
};
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
/** Every regular file under dir, as paths relative to it (links and other kinds are listed apart). */
function files(dir, skipped = []) {
	const out = [];
	(function walk(d) {
		let list;
		try {
			list = fs.readdirSync(d, { withFileTypes: true });
		} catch (e) {
			if (e.code === 'ENOENT') return;
			throw e;
		}
		for (const e of list) {
			const p = path.join(d, e.name);
			if (e.isDirectory()) walk(p);
			else if (e.isFile()) out.push(path.relative(dir, p));
			else skipped.push(path.relative(dir, p));
		}
	})(dir);
	return out;
}
const statOrNull = (p) => {
	try {
		return fs.lstatSync(p);
	} catch (e) {
		if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null;
		throw e;
	}
};
/** A file's change time in the home (whole milliseconds), null when there is no regular file. */
const ctimeOf = (key) => {
	const st = statOrNull(path.join(home, key));
	return st?.isFile() ? Math.round(st.ctimeMs) : null;
};
/** Whether two files hold the same bytes, read a piece at a time (films can be large). */
function sameBytes(a, b) {
	if (fs.statSync(a).size !== fs.statSync(b).size) return false;
	const fa = fs.openSync(a, 'r');
	const fb = fs.openSync(b, 'r');
	try {
		const ba = Buffer.alloc(1 << 20);
		const bb = Buffer.alloc(1 << 20);
		for (;;) {
			const na = fs.readSync(fa, ba, 0, ba.length, null);
			const nb = fs.readSync(fb, bb, 0, bb.length, null);
			if (na !== nb) return false;
			if (na === 0) return true;
			if (!ba.subarray(0, na).equals(bb.subarray(0, nb))) return false;
		}
	} finally {
		fs.closeSync(fa);
		fs.closeSync(fb);
	}
}
let homeReal = null;
/** Stop unless dir (or, while it is not there yet, its nearest existing parent) is inside the home. */
function insideHome(dir) {
	let d = dir;
	while (!fs.existsSync(d)) d = path.dirname(d);
	const real = fs.realpathSync.native(d);
	if (real !== homeReal && !real.startsWith(`${homeReal}${path.sep}`)) fail(`${dir} leads outside the preview home (to ${real}) — a link in the way? Nothing more was copied`);
}
/** Stop unless p is a regular file or not there: a link or a folder at one of the home's own files
 * (the record, the write logs, the server) would send a write somewhere else. */
function plainFile(p) {
	const st = statOrNull(p);
	if (st && !st.isFile()) fail(`${p} is not a regular file (a link?) — move it away; nothing more was written`);
}
/** A new file beside target, made with O_EXCL (so nothing already at its name, a link say, is followed
 * or written through), under a name no one can guess ahead. Returns its fd and name. */
function openNew(target) {
	for (let n = 0; ; n++) {
		const tmp = `${target}.${process.pid}-${crypto.randomBytes(6).toString('hex')}`;
		try {
			return { fd: fs.openSync(tmp, 'wx', 0o644), tmp };
		} catch (e) {
			if (e.code !== 'EEXIST' || n >= 20) throw e;
		}
	}
}
/** Replace target with data: written to a new file beside it, then renamed over it (so a reader never
 * sees half of it, and a link at target is replaced, not followed). */
function replaceFile(target, data) {
	const { fd, tmp } = openNew(target);
	try {
		fs.writeFileSync(fd, data); // all of it (a short write is carried on, not left half)
	} finally {
		fs.closeSync(fd);
	}
	fs.renameSync(tmp, target);
}
/** p with the part of it that exists resolved through links (the rest kept as it is). */
function realish(p) {
	let d = path.resolve(p);
	const rest = [];
	while (!fs.existsSync(d) && path.dirname(d) !== d) {
		rest.unshift(path.basename(d));
		d = path.dirname(d);
	}
	try {
		return path.join(fs.realpathSync.native(d), ...rest);
	} catch {
		return path.resolve(p);
	}
}
/** A home file's key (build/… or media/…) as the disk spells it: on a volume that ignores case, the
 * build may spell a file the home has otherwise, and the lists here go by the disk's spelling. */
function diskKey(p) {
	let real;
	try {
		real = fs.realpathSync.native(p);
	} catch {
		real = path.join(fs.realpathSync.native(path.dirname(p)), path.basename(p));
	}
	return path.relative(homeReal, real);
}
/** Stop unless build/, media/ and serve/ of the home are folders or not there: a link there could lead
 * a listing, a removal or a write out of the home. They must be spelled so on disk too (the lists name
 * files by the disk's spelling). */
function checkRoots() {
	const roots = ['build', 'media', 'serve'];
	const found = roots.map((k) => statOrNull(path.join(home, k)));
	// the names read after the look above, so a folder another deploy makes meanwhile is in both
	const names = fs.existsSync(home) ? fs.readdirSync(home) : [];
	for (const [i, k] of roots.entries()) {
		const st = found[i];
		if (st && !st.isDirectory()) fail(`${path.join(home, k)} is not a folder (a link?) — it must be a plain folder in the preview home; nothing was copied`);
		// by the names themselves, so a volume that tells case apart (where BUILD sits beside build) stops too
		const odd = names.find((n) => n !== k && n.toLowerCase() === k);
		if (odd) fail(`${path.join(home, odd)} is ${k} spelled ${odd} on disk — rename it to ${k} (or move it away); nothing was copied`);
		// found under this name but listed under none: spelled otherwise (by a case rule toLowerCase lacks)
		if (st && !names.includes(k)) fail(`${path.join(home, k)} is spelled otherwise on disk — rename it to ${k}; nothing was copied`);
	}
}
/** The first folder on the way from the home's build/ or media/ to rel that is not a plain folder (a
 * link, made by hand: a deploy makes only folders), or null. Through one, a write would land on another
 * page's file, and the lists would name that file. */
function linkOnTheWay(sub, rel) {
	let d = home;
	for (const part of [sub, ...path.dirname(rel).split(path.sep).filter((s) => s && s !== '.')]) {
		d = path.join(d, part);
		const st = statOrNull(d);
		if (!st) return null; // not there yet: the copy makes it a folder
		if (!st.isDirectory()) return d;
	}
	return null;
}
/** Why the home's path now leads elsewhere than when this deploy began (the folder moved and a link put
 * in its place), or null. */
let homeMade = false; // the home is there (made or found when build/ was made): gone later means moved
function homeMoved(when) {
	if (homeReal === null) return null;
	if (homeMade && !fs.existsSync(home)) return `${home} is not there any more — the preview home was moved or removed ${when}; ${when === 'during the copy' ? 'nothing more was written' : 'nothing was copied'}`;
	const now = realish(home);
	return now === homeReal ? null : `${home} now leads to ${now}, not ${homeReal} as when this deploy began — the preview home was moved ${when}; ${when === 'during the copy' ? 'nothing more was written' : 'nothing was copied'}`;
}
function sameHome(when) {
	const why = homeMoved(when);
	if (why) fail(why);
}
/** The name of a deploy's file being written (put below), with that deploy's pid. */
const tempOf = (name) => name.match(/^\.deploy-(\d+)-/)?.[1] ?? null;
/** Put src at dst by a new file written beside it, keeping src's modification time, as long as dst is
 * still as planned: `expect` is its change time then, or null when it was not there. A missing file is
 * linked into place (which fails if anything got there meanwhile); a present one is looked at again
 * right before the rename. ready(tmp) runs on the finished copy just before it goes into place.
 * Returns false, writing nothing, when dst changed. */
function put(src, dst, expect, ready = () => {}) {
	const dir = path.dirname(dst);
	insideHome(dir);
	fs.mkdirSync(dir, { recursive: true });
	insideHome(dir);
	const tmp = path.join(dir, `.deploy-${process.pid}-${path.basename(dst)}`);
	fs.rmSync(tmp, { force: true }); // what an earlier run with this pid left
	try {
		fs.copyFileSync(src, tmp, fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE);
		const st = fs.statSync(src, { bigint: true });
		fs.utimesSync(tmp, Number(st.atimeNs) / 1e9, Number(st.mtimeNs) / 1e9);
		if (expect === null) {
			ready(tmp);
			try {
				fs.linkSync(tmp, dst);
			} catch (e) {
				if (e.code === 'EEXIST') return false;
				throw e;
			}
		} else {
			const now = statOrNull(dst);
			if (!now?.isFile() || Math.round(now.ctimeMs) !== expect) return false;
			ready(tmp);
			fs.renameSync(tmp, dst);
		}
	} finally {
		fs.rmSync(tmp, { force: true });
	}
	return true;
}
/** Whether rel is one of the --only paths or inside one. */
const under = (rel, bases) => bases.some((b) => rel === b || rel.startsWith(`${b}/`));
/** The study page a source path (relative to the repository root) makes: sites/<project>/<slug>, from its route or static folder, or src/lib/<folder> for code. */
function studyOf(p) {
	const rel = p.replace(/^spikes\/landing-directions\//, '');
	if (rel === p) return null;
	let m = rel.match(/^src\/routes\/sites\/([a-z0-9-]+)\/([a-z0-9-]+)\//) || rel.match(/^static\/sites\/([a-z0-9-]+)\/([a-z0-9-]+)\//);
	if (m) return `sites/${m[1]}/${m[2]}`;
	m = rel.match(/^src\/lib\/([a-z0-9-]+)\//);
	return m ? `src/lib/${m[1]}` : null;
}
const groups = (list) => {
	const g = {};
	for (const p of list) {
		const k = p.split('/').slice(0, 4).join('/');
		g[k] = (g[k] ?? 0) + 1;
	}
	return g;
};

// ── Locks: one deploy at a time into the home, and one at a time from a checkout ────────────────
// flock(2) taken by open(2) with O_EXLOCK: the kernel lets it go when this process ends, however it
// ends, so there is no stale lock to judge. The file stays; only the lock on it comes and goes. The
// home's lock is held from the second look at the remote to the end; the checkout's (in its git
// folder, which no build touches) from before the build to the end, so a second deploy from the same
// checkout cannot rebuild build/ while it is being copied.
const O_EXLOCK = fs.constants.O_EXLOCK ?? 0x20;
function takeLock(file, what, moved = () => null) {
	const wait = Number(process.env.SPIKE_DEPLOY_WAIT ?? 900);
	const deadline = Date.now() + wait * 1000;
	let said = false;
	let vanished = 0; // times the lock file was gone between the two opens below
	for (;;) {
		// whether the place moved (see homeMoved): looked at before the lock file is made, and again once
		// it is open, before anything is written in it
		let why = moved();
		if (why) fail(why);
		try {
			// made by this call (O_EXCL), or opened as it was: only one this call made is ever removed
			const flags = fs.constants.O_RDWR | O_EXLOCK | fs.constants.O_NONBLOCK | fs.constants.O_NOFOLLOW;
			let fd;
			let made = false;
			try {
				fd = fs.openSync(file, flags | fs.constants.O_CREAT | fs.constants.O_EXCL, 0o644);
				made = true;
			} catch (e) {
				if (e.code !== 'EEXIST') throw e;
				try {
					fd = fs.openSync(file, flags);
				} catch (e2) {
					if (e2.code === 'ENOENT') e2.vanished = true; // there for O_EXCL, gone before this open
					throw e2;
				}
			}
			why = moved();
			if (why) {
				// made just now, where the place moved to: removed while still held (so no other deploy has
				// taken it meanwhile), and only while that name is still this file
				const [named, held] = [statOrNull(file), fs.fstatSync(fd)];
				if (made && named?.ino === held.ino && named.dev === held.dev) fs.rmSync(file, { force: true });
				fs.closeSync(fd);
				fail(why);
			}
			fs.ftruncateSync(fd);
			fs.writeSync(fd, `${process.pid} ${new Date().toISOString()} ${app}\n`);
			return fd;
		} catch (e) {
			if (e.code === 'ELOOP') fail(`${file} is a link — move it away; nothing was copied`);
			if (e.vanished && ++vanished < 20) continue; // removed meanwhile: try again, a few times
			if (e.code === 'ENOENT') fail(`${path.dirname(file)} is not there (moved or removed meanwhile?) — nothing was copied`);
			if (e.code !== 'EAGAIN' && e.code !== 'EWOULDBLOCK') throw e;
			let holder = '';
			try {
				holder = fs.readFileSync(file, 'utf8').trim();
			} catch {}
			if (Date.now() >= deadline) fail(`another deploy ${what} still holds ${file} after ${wait} s (${holder}) — nothing was copied`, 3);
			if (!said) console.log(`waiting for another deploy ${what} to finish (${holder})…`);
			said = true;
			sleepSync(1000);
		}
	}
}

// ── 1. Where this checkout stands ───────────────────────────────────────────────────────────────
const started = new Date();
const top = tryGit('rev-parse', '--show-toplevel');
if (!top) fail(`${app} is not in a git checkout`);
const remote =
	opts.remote ||
	(git('remote', '-v')
		.split('\n')
		.map((l) => l.split(/\s+/))
		.find(([, url]) => /betlab-site-lab(\.git)?$/.test(url ?? '')) ?? [])[0];
if (!remote) fail('no remote points at the betlab-site-lab repository — name one with --remote');
/** Fetch the remote's main and stop unless HEAD contains it (see 1). */
function where() {
	if (tryGit('fetch', '--quiet', remote, 'main') === null) fail(`git fetch ${remote} main failed — check the network or sign-in, nothing was copied`);
	const base = git('rev-parse', `${remote}/main`);
	const head = git('rev-parse', 'HEAD');
	const contains = tryGit('merge-base', '--is-ancestor', base, head) !== null;
	const behind = contains ? [] : git('log', '--format=%h %s', `${head}..${base}`).split('\n').filter(Boolean);
	if (!contains && !opts.behindOk && opts.only.length === 0) {
		fail(
			`HEAD lacks ${behind.length} commit(s) of ${remote}/main (newest: ${behind[0]}). Deploying it would put older pages over newer ones.\n` +
				`Merge or rebase onto ${remote}/main first (or --only <path> for your own pages, or --behind-ok if you mean it). Nothing was copied.`,
			3
		);
	}
	return { base, head, contains, behind };
}
/** What this checkout has that the remote's main does not: commits, uncommitted files, the pages they make. */
function difference(base, head) {
	const ahead = git('log', '--format=%h %s', `${base}..${head}`).split('\n').filter(Boolean);
	// Both lists are relative to the repository root, as git prints them.
	const uncommitted = porcelainPaths(gitRaw('status', '--porcelain=v1', '-z', '--untracked-files=all', '--', '.'));
	const aheadFiles = ahead.length ? gitRaw('diff', '--name-only', '-z', base, head, '--', '.').split('\0').filter(Boolean) : [];
	const overlays = [...new Set([...uncommitted, ...aheadFiles].map(studyOf).filter(Boolean))].sort();
	return { ahead, uncommitted, overlays };
}
/** The state of this checkout a build is made from: HEAD, and every uncommitted file's size and time. */
function sourceState(head) {
	const h = crypto.createHash('sha256').update(`${head}\0`);
	for (const p of porcelainPaths(gitRaw('status', '--porcelain=v1', '-z', '--untracked-files=all', '--', '.')).sort()) {
		const st = statOrNull(path.join(top, p));
		h.update(`${p}\0${st ? `${st.size}:${st.mtimeMs}` : '-'}\0`);
	}
	return h.digest('hex');
}
const buildDir = path.join(app, 'build');
/** The build as it stands: every file's path, size and modification time. */
function buildState() {
	const h = crypto.createHash('sha256');
	for (const rel of files(buildDir).sort()) {
		const st = fs.lstatSync(path.join(buildDir, rel), { bigint: true });
		h.update(`${rel}\0${st.size}:${st.mtimeNs}\0`);
	}
	return h.digest('hex');
}

console.log(`fetching ${remote} main…`);
let at = where();
const branch = tryGit('symbolic-ref', '--short', 'HEAD') ?? '(detached)';
let diff = difference(at.base, at.head);
console.log(`checkout ${app}\n  ${branch} at ${at.head.slice(0, 7)}, ${remote}/main ${at.base.slice(0, 7)}${at.contains ? '' : ` — ${at.behind.length} commit(s) behind`}`);
if (diff.ahead.length) console.log(`  ${diff.ahead.length} commit(s) not on ${remote}/main:\n    ${diff.ahead.slice(0, 10).join('\n    ')}`);
if (diff.uncommitted.length) console.log(`  ${diff.uncommitted.length} uncommitted file(s)`);
if (diff.overlays.length) console.log(`  pages not on ${remote}/main: ${diff.overlays.join(' ')}`);

// ── 2. Build (outside the home's lock: it touches only this checkout, under the checkout's lock) ──
// A dry run makes nothing in the home (no folder, no lock file): it only reads what is there.
homeReal = home; // the real path taken at the start (see home): what the home must still lead to
// before build/ is made (on a volume that tells case apart, beside a BUILD/ say), and after
sameHome('before the build');
checkRoots();
if (!opts.dryRun) {
	fs.mkdirSync(path.join(home, 'build'), { recursive: true });
	homeMade = true;
}
sameHome('before the build');
checkRoots();
if (fs.existsSync(buildDir) && fs.existsSync(path.join(home, 'build')) && fs.realpathSync(buildDir) === fs.realpathSync(path.join(home, 'build'))) fail(`${buildDir} is the preview's own build folder — deploy from a checkout`);
takeLock(path.resolve(app, git('rev-parse', '--git-path', 'betlab-deploy.lock')), 'from this checkout');
let built;
if (opts.build) {
	const state = sourceState(at.head);
	run('pnpm', ['install', '--frozen-lockfile']);
	if (opts.check) run('pnpm', ['check']);
	run('pnpm', ['build'], { BUILD_WITHOUT_MEDIA: '1' });
	if (!statOrNull(path.join(buildDir, 'index.html'))?.isFile()) fail(`the build made no ${path.join(buildDir, 'index.html')} — nothing was copied`);
	built = buildState();
	fs.mkdirSync(path.dirname(STAMP), { recursive: true });
	fs.writeFileSync(STAMP, JSON.stringify({ state, build: built }));
	// Registration gaps (board, lengths, thumbnails, recordings, comparison): reported, never a stop,
	// so a study can be put up before it is registered. See HUB.md.
	if (opts.check && fs.existsSync(path.join(app, 'scripts', 'board-check.mjs'))) {
		const r = spawnSync('node', ['scripts/board-check.mjs', '--media', path.join(home, 'media')], { cwd: app, encoding: 'utf8' });
		if (r.status !== 0) console.log(`\nnote: board-check finds registration gaps (not a stop):\n${(r.stdout + r.stderr).trim().split('\n').slice(-30).join('\n')}\n`);
		// Pages already in the preview that no board leads to, from whichever checkout: how many, on one
		// line. A deploy does not wait for it long, nor fail with it.
		const d = spawnSync('node', ['scripts/board-check.mjs', '--deployed', '--one-line'], { cwd: app, encoding: 'utf8', env: { ...process.env, SPIKE_PREVIEW: home }, timeout: 60_000 });
		if (d.status === 0 && d.stdout.trim()) console.log(`note: ${d.stdout.trim()}`);
	}
} else {
	let stamp = null;
	try {
		stamp = JSON.parse(fs.readFileSync(STAMP, 'utf8'));
	} catch {}
	built = buildState();
	if (!stamp || stamp.state !== sourceState(at.head) || stamp.build !== built || !statOrNull(path.join(buildDir, 'index.html'))?.isFile())
		fail('--no-build, but build/ is not what a deploy from this checkout as it stands now built (HEAD or uncommitted files changed since, or build/ was built or changed another way) — deploy without --no-build');
}
for (const o of opts.only) if (!statOrNull(path.join(buildDir, o))) fail(`--only ${o}: the build has nothing there`, 2);

// ── Under the lock from here: check again, then plan and copy ──────────────────────────────────
// The home must still be the one this deploy began with (looked at before its lock file is made or
// written, and again once it is held), its own files regular files, and build/, media/ and serve/
// inside it, before anything there is listed, removed or written (a link would lead the deploy
// elsewhere).
if (!opts.dryRun) takeLock(LOCK, 'into the preview home', () => homeMoved('during the build'));
sameHome('during the build');
for (const f of [RECORDS, WRITES, PENDING, LAST]) plainFile(f);
checkRoots();
for (const f of SERVER_FILES) plainFile(path.join(home, 'serve', f));
const again = where();
if (again.head !== at.head) fail(`HEAD moved from ${at.head.slice(0, 7)} to ${again.head.slice(0, 7)} during the build — deploy again; nothing was copied`);
if (again.base !== at.base) {
	console.log(`  ${remote}/main moved to ${again.base.slice(0, 7)} during the build; HEAD still contains it`);
	at = again;
	diff = difference(at.base, at.head);
}
const { base, head, contains } = at;
const { ahead, uncommitted, overlays } = diff;
// The server as it is on the remote's main, and whether this checkout's differs.
const serverOnMain = Object.fromEntries(SERVER_FILES.map((f) => [f, execFileSync('git', ['show', `${base}:spikes/landing-directions/serve/${f}`], { cwd: app, maxBuffer: 64 << 20 })]));
const serverDiffers = SERVER_FILES.filter((f) => !fs.readFileSync(path.join(app, 'serve', f)).equals(serverOnMain[f]));
if (serverDiffers.length) console.log(`  note: this checkout's serve/${serverDiffers.join(', serve/')} differ from ${remote}/main — the preview runs main's server`);

// ── 3–5. What would be copied ───────────────────────────────────────────────────────────────────
const onlyPages = opts.only.length ? [...opts.only, '_app/immutable'] : null;
const skipped = [];
const pageSrc = files(buildDir, skipped).filter((rel) => !isMedia(rel) && (!onlyPages || under(rel, onlyPages)));
const staticDir = path.join(app, 'static');
const mediaSrc = files(staticDir, skipped).filter((rel) => isMedia(rel) && (!opts.only.length || under(rel, opts.only)));

// Files put into the home by hand, not by a deploy. Each deploy leaves the full list of the files in
// build/ and media/ known as a deploy's, with their change times (WRITES), before its record. A file
// not on it with its change time now is one, unless a deploy that stopped half way wrote it (PENDING
// has it with that size and modification time: a file changed again after that deploy stopped is not
// its). Only sameness is compared, never which time is later, so a clock set back changes nothing. A
// home with no such list (filled by hand, by another tool, or by a deploy from before the list) has
// nothing known as a deploy's but what a stopped deploy wrote, so it is taken as it is only with
// --force, after a look. Those an earlier deploy found and left are carried on in each record.
let recordsText = '';
try {
	recordsText = fs.readFileSync(RECORDS, 'utf8');
} catch (e) {
	if (e.code !== 'ENOENT') fail(`${RECORDS} cannot be read (${e.message}) — nothing was copied`);
}
const records = recordsText
	.split('\n')
	.filter(Boolean)
	.map((line, i) => {
		let r;
		try {
			r = JSON.parse(line);
		} catch {}
		if (!r || typeof r !== 'object' || Array.isArray(r)) fail(`${RECORDS} line ${i + 1} is not a whole record — look at it before deploying (a deploy cut off while writing it?); nothing was copied`);
		return r;
	});
const last = records.at(-1) ?? null;
// The latest record that says how its server restarts went (a catch-up record does not).
const lastServer = records.findLast((r) => r.server)?.server ?? null;
let owned = null; // the full list (see above), null when the home has none
try {
	const w = JSON.parse(fs.readFileSync(WRITES, 'utf8'));
	if (w?.complete === true && w.files && typeof w.files === 'object' && !Array.isArray(w.files)) owned = new Map(Object.entries(w.files));
} catch (e) {
	if (e.code !== 'ENOENT') fail(`${WRITES} cannot be read (${e.message}) — look at it before deploying; nothing was copied`);
}
let interrupted = null;
try {
	const [head, ...lines] = fs.readFileSync(PENDING, 'utf8').split('\n');
	const h = JSON.parse(head);
	const writes = new Map();
	for (const l of lines) {
		// "<size>\t<mtime in ns>\t<home path>"; a line cut off by the stop is skipped
		const m = l.match(/^(\d+)\t(\d+)\t(.+)$/);
		if (m) writes.set(m[3], `${m[1]}:${m[2]}`);
	}
	interrupted = { time: h.time, pid: h.pid, checkout: h.checkout, writes };
} catch (e) {
	if (e.code !== 'ENOENT') fail(`${PENDING} cannot be read (${e.message}) — look at it and remove it; nothing was copied`);
}
if (interrupted) console.log(`  a deploy (pid ${interrupted.pid}, ${interrupted.time}) stopped before its record was done; the ${interrupted.writes.size} file(s) it wrote, as it left them, are not taken for hand-put ones`);
/** A home file's size and modification time as the write log has them, null when it is not a regular file. */
const sizeTime = (key) => {
	try {
		const st = fs.lstatSync(path.join(home, key), { bigint: true });
		return st.isFile() ? `${st.size}:${st.mtimeNs}` : null;
	} catch {
		return null;
	}
};
// Whether the file as it is now is a deploy's: on the full list with this change time, or written by a
// deploy that stopped half way (by size and modification time, logged before the rename: a rename
// changes the change time).
const byDeploy = (key, c) => owned?.get(key) === c || Boolean(interrupted?.writes.has(key) && interrupted.writes.get(key) === sizeTime(key));
const scanned = new Date();
// Half-written files of the deploy that was cut off (named with its pid, the one its write log has): no
// page refers to them, and no deploy runs now (this one holds the lock), so they go. Any other file,
// whatever its name, is somebody's and stays.
const leftovers = [];
const homeFiles = Object.fromEntries(
	['build', 'media'].map((k) => [
		k,
		files(path.join(home, k)).filter((rel) => {
			if (!interrupted || tempOf(path.basename(rel)) !== String(interrupted.pid)) return true;
			leftovers.push(`${k}/${rel}`);
			return false;
		})
	])
);
if (leftovers.length) {
	console.log(`  ${leftovers.length} half-written file(s) left by a deploy that was cut off${opts.dryRun ? ' (would be removed)' : ', removed'}: ${leftovers.slice(0, 3).join(' ')}${leftovers.length > 3 ? ' …' : ''}`);
	if (!opts.dryRun)
		for (const key of leftovers) {
			insideHome(path.dirname(path.join(home, key)));
			fs.rmSync(path.join(home, key), { force: true });
		}
}
const handPut = new Map();
const scanSeen = new Map(); // every home file's change time when looked at here
let adopted = 0;
for (const k of ['build', 'media']) {
	for (const rel of homeFiles[k]) {
		const c = ctimeOf(`${k}/${rel}`);
		if (c !== null) scanSeen.set(`${k}/${rel}`, c);
	}
}
if (!owned) {
	// Nothing here is known as a deploy's, except what a deploy that stopped half way wrote.
	adopted = [...scanSeen].filter(([key, c]) => !byDeploy(key, c)).length;
	if (adopted && !opts.force)
		fail(
			`${home} holds ${adopted} file(s) not known as a deploy's: ${last ? `it has deploy records but no full write list (${WRITES}) — filled by a deploy from before that list, or by another tool` : 'it has no deploy record — it was filled some other way'}. ` +
				'Look that none of them was put there by hand, or find whose they are; --force takes them as they are. Nothing was copied',
			3
		);
} else {
	for (const { path: key, ctime } of last?.handPut?.pending ?? []) if (ctimeOf(key) === ctime) handPut.set(key, ctime);
	for (const [key, c] of scanSeen) if (!byDeploy(key, c)) handPut.set(key, c);
}
// A file to replace is somebody's unless it is as the full list has it or as a stopped deploy left it;
// in a home with no list, also when it is as the scan above found it (there were none, or --force took
// them). One that appeared or changed after that scan is somebody's.
const isHandPut = (key, c) => handPut.get(key) === c || (!byDeploy(key, c) && (owned !== null || scanSeen.get(key) !== c));

const plan = { pages: { add: [], replace: [], same: 0 }, media: { add: [], replace: [], keptNewer: [], same: 0 } };
const seen = new Map(); // what each file to write was when planned: its change time, or null when absent
const keyOf = new Map(); // a file the disk spells otherwise than the build: build key -> the disk's key
const handPutHit = [];
for (const [kind, list, srcRoot] of [
	['pages', pageSrc, buildDir],
	['media', mediaSrc, staticDir]
]) {
	const sub = kind === 'pages' ? 'build' : 'media';
	for (const rel of list) {
		const src = path.join(srcRoot, rel);
		const dst = path.join(home, sub, rel);
		let key = `${sub}/${rel}`;
		const onTheWay = linkOnTheWay(sub, rel);
		if (onTheWay) fail(`${onTheWay} is not a plain folder (a link?) — ${key} would be written through it into another place; move it away first. Nothing was copied`);
		const st = statOrNull(dst);
		if (!st) {
			plan[kind].add.push(rel);
			seen.set(key, null);
			continue;
		}
		if (!st.isFile()) fail(`${dst} is not a regular file — move it away first; nothing was copied`);
		key = diskKey(dst);
		if (key !== `${sub}/${rel}`) keyOf.set(`${sub}/${rel}`, key);
		if (sameBytes(src, dst)) {
			plan[kind].same++;
			continue;
		}
		// Kept unless the checkout's is newer by more than a millisecond: a copy's modification time is set
		// through a float (to within a microsecond), so the same time can come back a hair apart.
		if (kind === 'media' && fs.statSync(src, { bigint: true }).mtimeNs <= fs.lstatSync(dst, { bigint: true }).mtimeNs + 1_000_000n) {
			plan.media.keptNewer.push(rel);
			continue;
		}
		plan[kind].replace.push(rel);
		const c = Math.round(st.ctimeMs);
		seen.set(key, c);
		if (isHandPut(key, c)) {
			handPut.set(key, c);
			handPutHit.push(key);
		}
	}
}

const count = (p) => `${p.add.length} new, ${p.replace.length} changed, ${p.same} unchanged`;
console.log(`\npreview home ${home}`);
console.log(`  pages: ${count(plan.pages)}${onlyPages ? ` (only ${onlyPages.join(' ')})` : ''}`);
console.log(`  media: ${count(plan.media)}${plan.media.keptNewer.length ? `, ${plan.media.keptNewer.length} kept (the home's copy is newer)` : ''}`);
if (skipped.length) console.log(`  skipped ${skipped.length} link(s) or special file(s), e.g. ${skipped[0]}`);
if (handPut.size) console.log(`  put into the preview by hand (no deploy wrote them): ${Object.entries(groups([...handPut.keys()])).map(([k, n]) => `${k} (${n})`).join(', ')}`);

// Pages others put up that this checkout does not have: they stay, but lists built here (board,
// comparison) will not show them.
const others = [...new Set(records.flatMap((r) => r.overlays ?? []))].filter((s) => s.startsWith('sites/') && !fs.existsSync(path.join(app, 'src', 'routes', s)));
if (others.length) console.log(`  pages others put up that this checkout lacks (kept as they are): ${others.join(' ')}`);

if (handPutHit.length && !opts.force) {
	console.error(`\ndeploy: ${handPutHit.length} file(s) this deploy would replace were put into the preview by hand (no deploy wrote them):`);
	for (const [k, n] of Object.entries(groups(handPutHit))) console.error(`  ${k} (${n})`);
	console.error("They are somebody's work that no deploy recorded. Ask whose they are; deploy with --only <your paths> to leave them, or --force to replace them. Nothing was copied.");
	process.exit(3);
}

// ── 7. Server ───────────────────────────────────────────────────────────────────────────────────
const serverChanged = SERVER_FILES.filter((f) => {
	const p = path.join(home, 'serve', f);
	return !fs.existsSync(p) || !fs.readFileSync(p).equals(serverOnMain[f]);
});
const uid = process.getuid();
/** LaunchAgents that run this home's server: [label, port]. */
function homeJobs() {
	const dir = path.join(os.homedir(), 'Library', 'LaunchAgents');
	// compared through links, so a plist naming the home another way (through a link) is found too
	const server = realish(path.join(home, 'serve', 'serve.mjs'));
	const out = [];
	for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
		if (!name.endsWith('.plist')) continue;
		let args;
		try {
			args = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', path.join(dir, name)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).ProgramArguments ?? [];
		} catch {
			continue;
		}
		if (!Array.isArray(args) || !args.some((a) => typeof a === 'string' && path.isAbsolute(a) && realish(a) === server)) continue;
		const port = args[args.indexOf('--port') + 1];
		out.push([name.replace(/\.plist$/, ''), port]);
	}
	return out;
}
/** A job as launchd has it: not loaded, loaded with no process, or its pid and when that process started (to the second). */
function jobState(label) {
	const r = spawnSync('launchctl', ['print', `gui/${uid}/${label}`], { encoding: 'utf8' });
	if (r.status !== 0) return { loaded: false };
	const m = r.stdout.match(/^\s*pid = (\d+)$/m);
	if (!m) return { loaded: true, pid: null };
	const e = spawnSync('ps', ['-o', 'etime=', '-p', m[1]], { encoding: 'utf8' }).stdout.trim(); // [[dd-]hh:]mm:ss
	if (!e) return { loaded: true, pid: null };
	const [d, rest] = e.includes('-') ? e.split('-') : ['0', e];
	const [hh, mm, ss] = [0, 0, ...rest.split(':').map(Number)].slice(-3);
	return { loaded: true, pid: Number(m[1]), started: Date.now() - (((Number(d) * 24 + hh) * 60 + mm) * 60 + ss) * 1000 };
}
/** When the home's server was last put there (ms), null when it is not there. */
const serverTime = () => {
	try {
		return Math.max(...SERVER_FILES.map((f) => fs.statSync(path.join(home, 'serve', f)).mtimeMs));
	} catch {
		return null;
	}
};
// Which loaded jobs restart (not loaded: left alone). Every one when this deploy puts a new server
// there or the last deploy stopped half way (it may have put one there and not restarted them), and
// one the last deploy could not restart. Besides, one whose process started before the server was put
// there, as far as `ps` tells: to the second, so a process started in the same second is caught only by
// the rules before, which is why they do not lean on it.
const mustRestart = (label) => serverChanged.length > 0 || interrupted !== null || Boolean(lastServer?.restartFailed?.includes(label));
const stale = (s, t) => s.pid === null || (t !== null && s.started < t);
const restartWhy = (label, s, t) => (!s.loaded ? null : mustRestart(label) ? 'rule' : stale(s, t) ? 'older process' : null);
const jobs = homeJobs();
if (serverChanged.length) console.log(`  server: serve/${serverChanged.join(', serve/')} from ${remote}/main`);
if (jobs.length) {
	const t = serverTime();
	const toRestart = jobs.filter(([label]) => restartWhy(label, jobState(label), t)).map(([label]) => label);
	if (toRestart.length) console.log(`  restarts ${toRestart.join(', ')}`);
}

if (opts.dryRun) {
	const show = (title, list) => list.length && console.log(`\n${title} (${list.length}):\n  ${list.slice(0, 30).join('\n  ')}${list.length > 30 ? '\n  …' : ''}`);
	show('pages that would change', plan.pages.replace);
	show('media that would change', plan.media.replace);
	show('media that would be added', plan.media.add);
	console.log('\ndry run: nothing copied or recorded in the preview home (the build and the fetch touched only this checkout)');
	process.exit(0);
}

// ── Copy ────────────────────────────────────────────────────────────────────────────────────────
const mediaOrdered = [...plan.media.add, ...plan.media.replace];
// Pages after media, and each page after the scripts it loads: _app first, then the rest, so a page
// is never there before what it needs.
const pagesOrdered = [...plan.pages.add, ...plan.pages.replace].sort((a, b) => Number(!a.startsWith('_app/')) - Number(!b.startsWith('_app/')) || Number(a.endsWith('.html')) - Number(b.endsWith('.html')));
// The write log (PENDING), kept until the record is in: a header, then a line per file, written once
// its copy is complete and before it is renamed into place, so a stop at any point leaves every file
// this deploy put in place on the log. What an earlier stopped deploy wrote and is still as it left it
// is carried in, so two stops in a row still leave one log covering both.
const pendingFd = (() => {
	const head = { time: interrupted ? interrupted.time : scanned.toISOString(), pid: process.pid, checkout: app };
	const carried = [...(interrupted?.writes ?? [])].filter(([key, st]) => sizeTime(key) === st).map(([key, st]) => `${st.replace(':', '\t')}\t${key}\n`);
	const { fd, tmp } = openNew(PENDING);
	fs.writeFileSync(fd, `${JSON.stringify(head)}\n${carried.join('')}`);
	fs.renameSync(tmp, PENDING);
	return fd; // the same file, now at its name
})();
// Each file is looked at again right before it is written: one that changed since it was planned
// was written meanwhile by someone else, so it is left as it is and named at the end.
const wrote = {};
const raced = [];
function copy(srcRoot, sub, rel) {
	const key = keyOf.get(`${sub}/${rel}`) ?? `${sub}/${rel}`;
	const dst = path.join(home, sub, rel);
	const st = statOrNull(dst);
	const now = !st ? null : st.isFile() ? Math.round(st.ctimeMs) : 'not a file';
	// a link put on the way since the plan (looked at then) is not written through
	if (now !== seen.get(key) || linkOnTheWay(sub, rel)) {
		raced.push(key);
		if (typeof now === 'number') handPut.set(key, now);
		return;
	}
	const done = put(path.join(srcRoot, rel), dst, seen.get(key), (tmp) => {
		const t = fs.statSync(tmp, { bigint: true });
		fs.writeFileSync(pendingFd, `${t.size}\t${t.mtimeNs}\t${diskKey(dst)}\n`);
	});
	if (!done) {
		raced.push(key);
		const c = ctimeOf(key);
		if (c !== null) handPut.set(key, c);
		return;
	}
	wrote[diskKey(dst)] = ctimeOf(key);
}
for (const rel of mediaOrdered) copy(staticDir, 'media', rel);
for (const rel of pagesOrdered) copy(buildDir, 'build', rel);
// build/ changed under the copy (a build run by hand in this checkout): the home may now hold a mix
const buildMoved = buildState() !== built;
if (buildMoved) console.error(`deploy: ${buildDir} changed while it was being copied (a build run by hand?) — deploy again`);

const restarted = [];
const restartFailed = [];
if (serverChanged.length) {
	insideHome(path.join(home, 'serve'));
	fs.mkdirSync(path.join(home, 'serve'), { recursive: true });
	insideHome(path.join(home, 'serve'));
	for (const f of SERVER_FILES) replaceFile(path.join(home, 'serve', f), serverOnMain[f]);
}
{
	const t = serverTime();
	for (const [label] of jobs) {
		const before = jobState(label);
		if (!restartWhy(label, before, t)) continue;
		const r = spawnSync('launchctl', ['kickstart', '-k', `gui/${uid}/${label}`], { stdio: 'inherit' });
		// a process with another pid than before started after the kickstart, so after the server was put there
		let now = before;
		for (let i = 0; r.status === 0 && i < 20; i++) {
			now = jobState(label);
			if (now.pid && now.pid !== before.pid) break;
			sleepSync(1000);
		}
		if (r.status === 0 && now.pid && now.pid !== before.pid) restarted.push(label);
		else {
			restartFailed.push(label);
			console.error(`deploy: ${label} did not come back on the new server (launchctl kickstart ${r.status === 0 ? 'ran, but no new process' : `exit ${r.status}`}); the next deploy tries again`);
		}
	}
}

// ── 8. Record and check ─────────────────────────────────────────────────────────────────────────
const replaced = opts.force ? handPutHit : [];
const record = {
	time: started.toISOString(),
	scanned: scanned.toISOString(),
	finished: new Date().toISOString(),
	by: { checkout: app, branch },
	commit: head,
	base: { remote: `${remote}/main`, commit: base, contains },
	ahead,
	uncommitted: uncommitted.slice(0, 200),
	overlays,
	only: opts.only,
	pages: { added: plan.pages.add.length, changed: plan.pages.replace.length, unchanged: plan.pages.same },
	media: { added: plan.media.add.length, changed: plan.media.replace.length, keptNewer: plan.media.keptNewer.length, unchanged: plan.media.same },
	// the hand-put files still there, carried on to the next deploy; those this one replaced are gone
	handPut: (() => {
		const pending = [...handPut].filter(([key]) => !replaced.includes(key)).map(([key, ctime]) => ({ path: key, ctime }));
		return { count: pending.length, groups: groups(pending.map((p) => p.path)), pending, replaced, raced };
	})(),
	server: { updated: serverChanged, restarted, restartFailed },
	forced: replaced.length > 0,
	...(adopted ? { adopted } : {}),
	...(interrupted ? { afterInterrupted: { time: interrupted.time, pid: interrupted.pid, checkout: interrupted.checkout } } : {})
};
{
	// The full list for the next deploy, put in before the record (a stop between the two leaves the
	// list, which holds whatever the record says): what this one wrote, and every other file as it was
	// found here when it is still so and was not put in by hand.
	sameHome('during the copy');
	const files = {};
	for (const [key, c] of scanSeen) if (!handPut.has(key) && ctimeOf(key) === c) files[key] = c;
	for (const [key, c] of Object.entries(wrote)) if (c !== null) files[key] = c;
	replaceFile(WRITES, JSON.stringify({ time: record.time, complete: true, files }));
}
{
	// on a line of its own even when the file does not end with a line break (edited by hand?)
	const fd = fs.openSync(RECORDS, fs.constants.O_WRONLY | fs.constants.O_APPEND | fs.constants.O_CREAT | fs.constants.O_NOFOLLOW, 0o644);
	fs.writeFileSync(fd, `${recordsText && !recordsText.endsWith('\n') ? '\n' : ''}${JSON.stringify(record)}\n`);
	fs.closeSync(fd);
}
fs.closeSync(pendingFd);
fs.rmSync(PENDING, { force: true });
replaceFile(LAST, `${JSON.stringify(record, null, '\t')}\n`);
console.log(`\nrecorded in ${RECORDS}`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = restartFailed.length + Number(buildMoved);
const probes = ['/healthz', '/sites/betlab/board/', ...opts.only.filter((o) => fs.existsSync(path.join(buildDir, o, 'index.html'))).map((o) => `/${o}/`)];
for (const [label, port] of jobs) {
	if (!jobState(label).loaded) {
		console.log(`  --  ${label} :${port} is not loaded (left as it is)`);
		continue;
	}
	for (const probe of probes) {
		let status = 0;
		for (let t = 0; t < 20 && status !== 200; t++) {
			try {
				status = (await fetch(`http://127.0.0.1:${port}${probe}`, { redirect: 'manual', signal: AbortSignal.timeout(3000) })).status;
			} catch {
				status = 0;
			}
			if (status !== 200) await sleep(1000);
		}
		console.log(`  ${status === 200 ? 'ok ' : 'BAD'} ${label} :${port}${probe} ${status || 'no answer'}`);
		if (status !== 200) bad++;
	}
}
if (!jobs.length) console.log('  no LaunchAgent runs this preview home yet — serve/install.sh install <port>');
if (raced.length) {
	console.error(`\ndeploy: ${raced.length} file(s) changed while this deploy ran and were left as they are (someone else wrote them):`);
	for (const [k, n] of Object.entries(groups(raced))) console.error(`  ${k} (${n})`);
	console.error('Ask whose they are, then deploy again (they now count as put by hand).');
	process.exit(3);
}
process.exit(bad ? 1 : 0);
