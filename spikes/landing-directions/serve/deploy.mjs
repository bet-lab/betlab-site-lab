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
//   serve/          the server (serve.mjs, board-api.mjs) as it is on the remote's main
//   deploys.jsonl   one line per deploy, newest last
// A server installed by serve/install.sh runs <home>/serve/serve.mjs --root <home>/build
// --media <home>/media, so a page is looked for in build/ and a picture or film in media/.
//
// Nothing in the home is ever deleted. A deploy:
//   1. refuses unless HEAD contains <remote>/main (fetched first), so an older checkout cannot roll
//      the preview back (--behind-ok overrides; --only needs no such check, see 5);
//   2. builds (pnpm install --frozen-lockfile, pnpm check, BUILD_WITHOUT_MEDIA=1 pnpm build): the
//      pictures and films come from the home, so the build does not need them;
//   3. copies build/ (minus pictures and films) into <home>/build: a file that is missing or differs
//      is written beside its place and renamed over it, so an open page never reads half a file;
//   4. copies this checkout's static/ pictures and films into <home>/media, keeping the newer file
//      where both have one with different content;
//   5. with --only <path> (a path in the build, e.g. sites/betlab/r5-emblems-v2), copies only those
//      folders and the build's hashed scripts (_app/immutable), so it changes no other page;
//   6. refuses to replace a file that was put into the home by hand since the last deploy (found by
//      its change time) unless --force: that is somebody else's work not yet in any checkout;
//   7. puts the remote main's server in <home>/serve and, when that changed it, restarts every
//      LaunchAgent that runs it;
//   8. writes the record (commit, time, commits not on main, uncommitted files and the study pages
//      they make, what was copied) and checks that every server of the home answers.
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const home = path.resolve(process.env.SPIKE_PREVIEW || path.join(os.homedir(), 'Library', 'Application Support', 'betlab-site-preview'));
/** The file types the server takes from --media folders (serve.mjs MEDIA): they live in <home>/media. */
const MEDIA = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.mp4', '.webm']);
const isMedia = (rel) => MEDIA.has(path.extname(rel).toLowerCase());
const SERVER_FILES = ['serve.mjs', 'board-api.mjs'];
const RECORDS = path.join(home, 'deploys.jsonl');

// ── Options ─────────────────────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const opts = { dryRun: false, only: [], check: true, build: true, force: false, behindOk: false, remote: '', log: 0 };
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
	else if (a === '--log') opts.log = /^\d+$/.test(argv[i + 1] ?? '') ? Number(argv[++i]) : 5;
	else if (a === '--help' || a === '-h') usage('', 0);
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

if (opts.log) {
	let lines = [];
	try {
		lines = fs.readFileSync(RECORDS, 'utf8').trim().split('\n').filter(Boolean);
	} catch {
		fail(`no deploys recorded in ${RECORDS}`);
	}
	for (const line of lines.slice(-opts.log)) {
		try {
			const r = JSON.parse(line);
			const what = r.kind === 'seed' ? 'seed' : `${String(r.commit).slice(0, 7)}${r.only?.length ? ` only ${r.only.join(' ')}` : ''}`;
			const extra = [r.ahead?.length ? `${r.ahead.length} commits not on main` : '', r.overlays?.length ? `uncommitted: ${r.overlays.join(' ')}` : '', r.forced ? 'forced' : ''].filter(Boolean).join(' · ');
			console.log(`${r.finished}  ${what}  ${r.by?.branch ?? ''}${extra ? `  (${extra})` : ''}`);
		} catch {
			console.log(line.slice(0, 200));
		}
	}
	process.exit(0);
}

// ── Helpers ─────────────────────────────────────────────────────────────────────────────────────
const git = (...args) => execFileSync('git', args, { cwd: app, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const tryGit = (...args) => {
	try {
		return git(...args);
	} catch {
		return null;
	}
};
const run = (cmd, args, env = {}) => {
	console.log(`$ ${[cmd, ...args].join(' ')}`);
	const r = spawnSync(cmd, args, { cwd: app, stdio: 'inherit', env: { ...process.env, ...env } });
	if (r.status !== 0) fail(`${cmd} ${args.join(' ')} failed (${r.error?.message ?? `exit ${r.status}`}) — nothing was copied`);
};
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
const sameBytes = (a, b) => {
	const sa = fs.statSync(a);
	const sb = fs.statSync(b);
	if (sa.size !== sb.size) return false;
	const h = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
	return h(a) === h(b);
};
/** Write src over dst by a new file beside it renamed into place, keeping src's modification time. */
function put(src, dst) {
	fs.mkdirSync(path.dirname(dst), { recursive: true });
	const tmp = path.join(path.dirname(dst), `.deploy-${process.pid}-${path.basename(dst)}`);
	fs.copyFileSync(src, tmp, fs.constants.COPYFILE_FICLONE);
	const st = fs.statSync(src);
	fs.utimesSync(tmp, st.atime, st.mtime);
	fs.renameSync(tmp, dst);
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

// ── Lock: one deploy at a time ─────────────────────────────────────────────────────────────────
const lock = path.join(home, '.deploy.lock');
function takeLock() {
	fs.mkdirSync(home, { recursive: true });
	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			fs.writeFileSync(lock, `${process.pid} ${new Date().toISOString()} ${app}\n`, { flag: 'wx' });
			return;
		} catch (e) {
			if (e.code !== 'EEXIST') throw e;
			const [pid] = (fs.readFileSync(lock, 'utf8') || '').split(' ');
			let alive = false;
			try {
				process.kill(Number(pid), 0);
				alive = Number(pid) > 0;
			} catch (k) {
				alive = k.code === 'EPERM';
			}
			if (alive) fail(`another deploy (pid ${pid}) is running — see ${lock}`, 3);
			fs.rmSync(lock, { force: true });
		}
	}
	fail(`could not take ${lock}`, 3);
}
const releaseLock = () => {
	try {
		if (fs.readFileSync(lock, 'utf8').startsWith(`${process.pid} `)) fs.rmSync(lock, { force: true });
	} catch {}
};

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
console.log(`fetching ${remote} main…`);
if (tryGit('fetch', '--quiet', remote, 'main') === null) fail(`git fetch ${remote} main failed — check the network or sign-in, nothing was copied`);
const base = git('rev-parse', `${remote}/main`);
const head = git('rev-parse', 'HEAD');
const branch = tryGit('symbolic-ref', '--short', 'HEAD') ?? '(detached)';
const contains = tryGit('merge-base', '--is-ancestor', base, head) !== null;
const behind = contains ? [] : git('log', '--format=%h %s', `${head}..${base}`).split('\n').filter(Boolean);
if (!contains && !opts.behindOk && opts.only.length === 0) {
	fail(
		`HEAD lacks ${behind.length} commit(s) of ${remote}/main (newest: ${behind[0]}). Deploying it would put older pages over newer ones.\n` +
			`Merge or rebase onto ${remote}/main first (or --only <path> for your own pages, or --behind-ok if you mean it).`,
		3
	);
}
const ahead = git('log', '--format=%h %s', `${base}..${head}`).split('\n').filter(Boolean);
// Both lists are relative to the repository root, as git prints them here.
const uncommitted = git('status', '--porcelain', '--untracked-files=all', '--', '.')
	.split('\n')
	.filter(Boolean)
	.map((l) => l.slice(3).replace(/^.* -> /, '').replace(/^"(.*)"$/, '$1'));
const aheadFiles = ahead.length ? git('diff', '--name-only', base, head, '--', '.').split('\n').filter(Boolean) : [];
const overlays = [...new Set([...uncommitted, ...aheadFiles].map(studyOf).filter(Boolean))].sort();

// The server as it is on the remote's main, and whether this checkout's differs.
const serverOnMain = Object.fromEntries(SERVER_FILES.map((f) => [f, execFileSync('git', ['show', `${base}:spikes/landing-directions/serve/${f}`], { cwd: app, maxBuffer: 64 << 20 })]));
const serverDiffers = SERVER_FILES.filter((f) => !fs.readFileSync(path.join(app, 'serve', f)).equals(serverOnMain[f]));

console.log(`checkout ${app}\n  ${branch} at ${head.slice(0, 7)}, ${remote}/main ${base.slice(0, 7)}${contains ? '' : ` — ${behind.length} commit(s) behind`}`);
if (ahead.length) console.log(`  ${ahead.length} commit(s) not on ${remote}/main:\n    ${ahead.slice(0, 10).join('\n    ')}`);
if (uncommitted.length) console.log(`  ${uncommitted.length} uncommitted file(s)`);
if (overlays.length) console.log(`  pages not on ${remote}/main: ${overlays.join(' ')}`);
if (serverDiffers.length) console.log(`  note: this checkout's serve/${serverDiffers.join(', serve/')} differ from ${remote}/main — the preview runs main's server`);

takeLock();
process.on('exit', releaseLock);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(130));

// ── 2. Build ────────────────────────────────────────────────────────────────────────────────────
const buildDir = path.join(app, 'build');
fs.mkdirSync(path.join(home, 'build'), { recursive: true });
if (fs.existsSync(buildDir) && fs.realpathSync(buildDir) === fs.realpathSync(path.join(home, 'build'))) fail(`${buildDir} is the preview's own build folder — deploy from a checkout`);
if (opts.build) {
	run('pnpm', ['install', '--frozen-lockfile']);
	if (opts.check) run('pnpm', ['check']);
	run('pnpm', ['build'], { BUILD_WITHOUT_MEDIA: '1' });
} else if (!fs.existsSync(path.join(buildDir, 'index.html'))) fail('--no-build, but build/index.html is missing');

// ── 3–5. What would be copied ───────────────────────────────────────────────────────────────────
for (const o of opts.only) {
	if (o.split('/').includes('..') || path.isAbsolute(o)) fail(`--only ${o}: give a path inside the build, without ".."`, 2);
	if (!statOrNull(path.join(buildDir, o))) fail(`--only ${o}: the build has nothing there`, 2);
}
const onlyPages = opts.only.length ? [...opts.only.map((o) => o.replace(/\/+$/, '')), '_app/immutable'] : null;
const skipped = [];
const pageSrc = files(buildDir, skipped).filter((rel) => !isMedia(rel) && (!onlyPages || under(rel, onlyPages)));
const staticDir = path.join(app, 'static');
const mediaSrc = files(staticDir, skipped).filter((rel) => isMedia(rel) && (!opts.only.length || under(rel, opts.only)));

// The last deploy's end: a file in the home whose change time is later was put there by hand.
let last = null;
try {
	const lines = fs.readFileSync(RECORDS, 'utf8').trim().split('\n').filter(Boolean);
	last = JSON.parse(lines.at(-1));
} catch {}
const since = last ? Date.parse(last.finished) : 0;
// Files put into the home by hand: those changed since the last deploy, and those an earlier deploy
// found and left (each record carries them on while the file is there with the same change time).
const ctimeOf = (rel) => {
	const st = statOrNull(path.join(home, rel));
	return st?.isFile() ? Math.round(st.ctimeMs) : null;
};
const handPut = new Map();
for (const { path: rel, ctime } of last?.handPut?.pending ?? []) if (ctimeOf(rel) === ctime) handPut.set(rel, ctime);
if (since) {
	for (const k of ['build', 'media']) {
		for (const rel of files(path.join(home, k))) {
			const c = ctimeOf(`${k}/${rel}`);
			if (c !== null && c > since) handPut.set(`${k}/${rel}`, c);
		}
	}
}
const plan = { pages: { add: [], replace: [], same: 0 }, media: { add: [], replace: [], keptNewer: [], same: 0 } };
const handPutHit = [];
for (const [kind, list, srcRoot] of [
	['pages', pageSrc, buildDir],
	['media', mediaSrc, staticDir]
]) {
	const dstRoot = path.join(home, kind === 'pages' ? 'build' : 'media');
	for (const rel of list) {
		const src = path.join(srcRoot, rel);
		const dst = path.join(dstRoot, rel);
		const st = statOrNull(dst);
		if (!st) {
			plan[kind].add.push(rel);
			continue;
		}
		if (!st.isFile()) fail(`${dst} is not a regular file — move it away first`);
		if (sameBytes(src, dst)) {
			plan[kind].same++;
			continue;
		}
		if (kind === 'media' && fs.statSync(src).mtimeMs <= st.mtimeMs) {
			plan.media.keptNewer.push(rel);
			continue;
		}
		plan[kind].replace.push(rel);
		const key = `${kind === 'pages' ? 'build' : 'media'}/${rel}`;
		if (handPut.has(key)) handPutHit.push(key);
	}
}
const groups = (list) => {
	const g = {};
	for (const p of list) {
		const k = p.split('/').slice(0, 4).join('/');
		g[k] = (g[k] ?? 0) + 1;
	}
	return g;
};

const count = (p) => `${p.add.length} new, ${p.replace.length} changed, ${p.same} unchanged`;
console.log(`\npreview home ${home}`);
console.log(`  pages: ${count(plan.pages)}${onlyPages ? ` (only ${onlyPages.join(' ')})` : ''}`);
console.log(`  media: ${count(plan.media)}${plan.media.keptNewer.length ? `, ${plan.media.keptNewer.length} kept (the home's copy is newer)` : ''}`);
if (skipped.length) console.log(`  skipped ${skipped.length} link(s) or special file(s), e.g. ${skipped[0]}`);
if (handPut.size) console.log(`  put into the preview by hand (no deploy recorded them): ${Object.entries(groups([...handPut.keys()])).map(([k, n]) => `${k} (${n})`).join(', ')}`);

// Pages others put up that this checkout does not have: they stay, but lists built here (board,
// comparison) will not show them.
const others = [...new Set((fs.existsSync(RECORDS) ? fs.readFileSync(RECORDS, 'utf8').trim().split('\n') : []).flatMap((l) => {
	try {
		return JSON.parse(l).overlays ?? [];
	} catch {
		return [];
	}
}))].filter((s) => s.startsWith('sites/') && !fs.existsSync(path.join(app, 'src', 'routes', s)));
if (others.length) console.log(`  pages others put up that this checkout lacks (kept as they are): ${others.join(' ')}`);

if (handPutHit.length && !opts.force) {
	console.error(`\ndeploy: ${handPutHit.length} file(s) this deploy would replace were put into the preview by hand (no deploy recorded them):`);
	for (const [k, n] of Object.entries(groups(handPutHit))) console.error(`  ${k} (${n})`);
	console.error('They are somebody\'s work that no deploy recorded. Ask whose they are; deploy with --only <your paths> to leave them, or --force to replace them.');
	process.exit(3);
}

// ── 7. Server ───────────────────────────────────────────────────────────────────────────────────
const serverChanged = SERVER_FILES.filter((f) => {
	const p = path.join(home, 'serve', f);
	return !fs.existsSync(p) || !fs.readFileSync(p).equals(serverOnMain[f]);
});
/** LaunchAgents that run this home's server: [label, port]. */
function homeJobs() {
	const dir = path.join(os.homedir(), 'Library', 'LaunchAgents');
	const server = path.join(home, 'serve', 'serve.mjs');
	const out = [];
	for (const name of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
		if (!name.endsWith('.plist')) continue;
		let args;
		try {
			args = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', path.join(dir, name)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).ProgramArguments ?? [];
		} catch {
			continue;
		}
		if (!args.includes(server)) continue;
		const port = args[args.indexOf('--port') + 1];
		out.push([name.replace(/\.plist$/, ''), port]);
	}
	return out;
}
const jobs = homeJobs();
if (serverChanged.length) console.log(`  server: serve/${serverChanged.join(', serve/')} from ${remote}/main${jobs.length ? `; restarts ${jobs.map(([l]) => l).join(', ')}` : ''}`);

if (opts.dryRun) {
	const show = (title, list) => list.length && console.log(`\n${title} (${list.length}):\n  ${list.slice(0, 30).join('\n  ')}${list.length > 30 ? '\n  …' : ''}`);
	show('pages that would change', plan.pages.replace);
	show('media that would change', plan.media.replace);
	show('media that would be added', plan.media.add);
	console.log('\ndry run: nothing copied, nothing recorded');
	process.exit(0);
}

// ── Copy ────────────────────────────────────────────────────────────────────────────────────────
for (const rel of [...plan.media.add, ...plan.media.replace]) put(path.join(staticDir, rel), path.join(home, 'media', rel));
// Pages after media, and each page after the scripts it loads: _app first, then the rest, so a page
// is never there before what it needs.
const pagesOrdered = [...plan.pages.add, ...plan.pages.replace].sort((a, b) => Number(!a.startsWith('_app/')) - Number(!b.startsWith('_app/')) || Number(a.endsWith('.html')) - Number(b.endsWith('.html')));
for (const rel of pagesOrdered) put(path.join(buildDir, rel), path.join(home, 'build', rel));
const restarted = [];
if (serverChanged.length) {
	fs.mkdirSync(path.join(home, 'serve'), { recursive: true });
	for (const f of SERVER_FILES) {
		const dst = path.join(home, 'serve', f);
		const tmp = `${dst}.deploy-${process.pid}`;
		fs.writeFileSync(tmp, serverOnMain[f]);
		fs.renameSync(tmp, dst);
	}
	for (const [label] of jobs) {
		const r = spawnSync('launchctl', ['kickstart', '-k', `gui/${process.getuid()}/${label}`], { stdio: 'inherit' });
		if (r.status === 0) restarted.push(label);
		else console.error(`deploy: could not restart ${label}`);
	}
}

// ── 8. Record and check ─────────────────────────────────────────────────────────────────────────
const record = {
	time: started.toISOString(),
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
		const replaced = new Set(handPutHit);
		const pending = [...handPut].filter(([rel]) => !replaced.has(rel)).map(([rel, ctime]) => ({ path: rel, ctime }));
		return { count: pending.length, groups: groups(pending.map((p) => p.path)), pending, replaced: handPutHit };
	})(),
	server: { updated: serverChanged, restarted },
	forced: opts.force && handPutHit.length > 0
};
fs.appendFileSync(RECORDS, `${JSON.stringify(record)}\n`);
fs.writeFileSync(path.join(home, 'last-deploy.json'), `${JSON.stringify(record, null, '\t')}\n`);
console.log(`\nrecorded in ${RECORDS}`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const probes = ['/healthz', '/sites/betlab/board/', ...opts.only.filter((o) => fs.existsSync(path.join(buildDir, o, 'index.html'))).map((o) => `/${o}/`)];
for (const [label, port] of jobs) {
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
process.exit(bad ? 1 : 0);
