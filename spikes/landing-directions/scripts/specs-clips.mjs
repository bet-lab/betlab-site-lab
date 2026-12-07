// Records the spec page's clips (draft): one per motion step, scrolling through its span, and one
// per effect that has a `clip`, held at its position or scrolled through it. The clips are the
// spec's own record of each study: the spec keeps showing them after the study page changes or is
// removed. clips.json keeps, per clip, when it was recorded and the last commit of the study's
// code at that time, so a changed study can be found and recorded again.
//
//   node scripts/specs-clips.mjs <base-url> [study …]   record (all studies in specs.ts by default)
//   node scripts/specs-clips.mjs --check                 list clips whose study changed since
//
// <base-url> serves the built spike with the studies' media: the preview server of this folder
// (serve/serve.mjs), e.g. http://127.0.0.1:<port>. The studies are betlab's, under /sites/betlab/.
// Writes static/sites/betlab/specs/media/<study>/<key>.mp4 and .jpg (git-ignored, like all media)
// and src/lib/specs-draft/clips.json. Needs ffmpeg.
//
// The recordings are media, not source: a fresh checkout has clips.json but no files, and the spec
// page shows an empty plate for each until this script is run on that machine (the page links the
// files only in the browser, so the build never depends on them). For the same reason they are not
// on media-manifest.json: copy static/sites/betlab/specs/media to another checkout and the page shows them there.
//
// `--check` compares each record with the spec (position) and the study's own code now with that
// code at the commit the record keeps (src/lib/<slug>, and its route: src/routes/sites/betlab/<slug>,
// before the hub move src/routes/<slug>). It compares content, not commits, so moving or rebasing
// a study does not make its clips look stale; a record from before the hub move is compared with
// the move's rewrite of root media paths applied ('/<dir>/media' → '/sites/betlab/<dir>/media').
// A change in code the study shares with others is not seen, so record that study again by hand.
// It also lists clips whose files are not on this machine. Record from a build of the commit you
// are on: the record keeps that commit.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const studyDir = join(root, 'src/lib/specs-draft/studies');
const specs = readdirSync(studyDir)
	.filter((f) => f.endsWith('.json'))
	.sort()
	.map((f) => JSON.parse(readFileSync(join(studyDir, f), 'utf8')));
const manifestPath = join(root, 'src/lib/specs-draft/clips.json');
const PROJECT = 'sites/betlab';
const mediaRoot = join(root, `static/${PROJECT}/specs/media`);
const W = 1440;
const H = 900;

const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
const routeOf = (slug) => `src/routes/${PROJECT}/${slug}`;
const commitOf = (slug) => git(['log', '-1', '--format=%h', '--', `src/lib/${slug}`, routeOf(slug)]).trim();

/** The study's own files at a commit, as { path inside its folder: content }, '' paths absent. */
function codeAt(rev, slug) {
	// Before the hub move the route was src/routes/<slug>; after it, under the project.
	const routes = [routeOf(slug), `src/routes/${slug}`];
	const out = {};
	const read = (dir, tag) => {
		let list = '';
		try {
			list = git(['ls-tree', '-r', '--name-only', rev, '--', `${dir}/`]);
		} catch {
			return false;
		}
		const files = list.split('\n').filter(Boolean);
		// ls-tree names paths from the current folder; show wants them so marked (rev:./path).
		for (const f of files) out[`${tag}/${f.slice(dir.length + 1)}`] = git(['show', `${rev}:./${f}`]);
		return files.length > 0;
	};
	read(`src/lib/${slug}`, 'lib');
	for (const r of routes) if (read(r, 'route')) break;
	return out;
}
/** The hub move rewrote root-absolute media paths to the project's; an older record reads its code so. */
const asMoved = (text) => text.replace(/(['"])\/([a-z0-9-]+)\/media/g, (m, q, dir) => (dir === 'sites' ? m : `${q}/${PROJECT}/${dir}/media`));
const unchanged = new Map();
/** True when the study's own code now is the code it had at `rev` (moved or not). */
function sameCode(rev, slug) {
	const key = `${rev}:${slug}`;
	if (!unchanged.has(key)) {
		let same = false;
		try {
			const then = codeAt(rev, slug);
			const now = codeAt('HEAD', slug);
			const names = new Set([...Object.keys(then), ...Object.keys(now)]);
			same = names.size > 0 && [...names].every((n) => n in then && n in now && asMoved(then[n]) === now[n]);
		} catch {
			same = false;
		}
		unchanged.set(key, same);
	}
	return unchanged.get(key);
}

const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

/** Every clip the specs ask for: key, study, from, to (to === from means hold). */
function wanted(only) {
	const out = [];
	for (const s of specs) {
		if (only.length && !only.includes(s.study)) continue;
		s.sequence.forEach((st, i) => {
			if (st.span) out.push({ key: `seq-${i}`, study: s.study, from: st.span[0], to: st.span[1] });
		});
		s.effects.forEach((fx, i) => {
			if (fx.clip) out.push({ key: `fx-${i}`, study: s.study, from: fx.clip.at, to: fx.clip.to ?? fx.clip.at });
		});
	}
	return out;
}

if (process.argv.includes('--check')) {
	let stale = 0;
	const absent = [];
	for (const c of wanted([])) {
		const m = manifest[`${c.study}/${c.key}`];
		const why = !m
			? 'not recorded'
			: m.from !== c.from || m.to !== c.to
				? 'position changed in specs.ts'
				: !sameCode(m.commit, c.study)
					? `study changed since ${m.captured} (${m.commit} → ${commitOf(c.study)})`
					: '';
		if (why) {
			stale++;
			console.log(`${c.study}/${c.key}: ${why}`);
		} else if (![m.file, m.poster].every((f) => existsSync(join(root, 'static', f)))) absent.push(`${c.study}/${c.key}`);
	}
	console.log(stale ? `${stale} clip(s) to record again` : 'every record matches its spec and study');
	if (absent.length) {
		console.log(`${absent.length} clip(s) have no file on this machine (copy static/${PROJECT}/specs/media here, or record them):`);
		for (const k of absent.slice(0, 20)) console.log(`  ${k}`);
		if (absent.length > 20) console.log(`  … and ${absent.length - 20} more`);
	}
	process.exit(stale || absent.length ? 1 : 0);
}

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const base = (args[0] ?? '').replace(/\/$/, '');
if (!/^https?:\/\//.test(base)) {
	console.error('usage: node scripts/specs-clips.mjs <base-url> [study …] | --check');
	process.exit(2);
}
const only = args.slice(1);

/** Scrolls like a user (wheel steps), so smooth-scroll libraries move too; paced by the clock. */
async function wheelTo(page, y, seconds) {
	const from = await page.evaluate(() => scrollY);
	const t0 = Date.now();
	let sent = from;
	for (;;) {
		const k = Math.min(1, (Date.now() - t0) / 1000 / seconds);
		const want = from + (y - from) * k;
		if (Math.abs(want - sent) >= 1) {
			await page.mouse.wheel(0, want - sent);
			sent = want;
		}
		if (k >= 1) break;
		await page.waitForTimeout(16);
	}
}

// Several recorders may run at once (on different studies). Each write of clips.json takes a lock
// (a directory, made atomically), merges into the file as it is now, and replaces it in one rename.
// The lock is held for milliseconds and released even when the write fails, so one older than two
// minutes was left by a recorder that was killed: stop and say so rather than take it over, since two
// waiters taking over the same old lock could each think the lock is theirs.
const lockDir = `${manifestPath}.lock`;
const me = `${process.pid}-${Math.random().toString(36).slice(2)}`;
async function withLock(fn) {
	const t0 = Date.now();
	for (;;) {
		if (Date.now() - t0 > 60000) throw new Error(`clips.json stayed locked for a minute (${lockDir})`);
		try {
			mkdirSync(lockDir);
		} catch (e) {
			if (e.code !== 'EEXIST') throw e;
			let age = 0;
			try {
				age = Date.now() - statSync(lockDir).mtimeMs;
			} catch (e2) {
				if (e2.code !== 'ENOENT') throw e2; // released just now: try again at once
				continue;
			}
			if (age > 120000) throw new Error(`${lockDir} is ${Math.round(age / 1000)} s old: if no recorder is running, remove it and record again`);
			await new Promise((r) => setTimeout(r, 50));
			continue;
		}
		// The lock is ours from here: if marking it fails (a full disk), take it down again.
		try {
			writeFileSync(join(lockDir, 'owner'), me);
		} catch (e) {
			rmSync(lockDir, { recursive: true, force: true });
			throw e;
		}
		break;
	}
	try {
		return fn();
	} finally {
		// Release only our own lock.
		let owner = '';
		try {
			owner = readFileSync(join(lockDir, 'owner'), 'utf8');
		} catch {
			// already gone
		}
		if (owner === me) rmSync(lockDir, { recursive: true, force: true });
	}
}

const { chromium } = await import('playwright');
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const today = new Date().toISOString().slice(0, 10);

for (const c of wanted(only)) {
	const tmp = mkdtempSync(join(tmpdir(), 'specs-clip-'));
	const ctx = await browser.newContext({
		viewport: { width: W, height: H },
		deviceScaleFactor: 1,
		recordVideo: { dir: tmp, size: { width: W, height: H } }
	});
	const page = await ctx.newPage();
	const born = Date.now();
	const since = () => (Date.now() - born) / 1000;
	const res = await page.goto(`${base}/${PROJECT}/${c.study}/`, { waitUntil: 'load', timeout: 60000 });
	if (!res?.ok()) {
		await ctx.close();
		rmSync(tmp, { recursive: true, force: true });
		throw new Error(`${base}/${PROJECT}/${c.study}/ answered ${res?.status() ?? 'nothing'}: is the build current and serving?`);
	}
	let start;
	if (c.from <= 0.01) {
		// From the top: keep the entrance (what plays on load is part of the first step).
		start = since();
		await page.waitForTimeout(1200);
	} else {
		await page.waitForTimeout(2500);
		await wheelTo(page, c.from * H, 0.6);
		await page.waitForTimeout(1800);
		start = since();
	}
	if (c.to > c.from + 0.01) {
		const seconds = Math.min(8, Math.max(2.4, (c.to - c.from) * 2.6));
		await wheelTo(page, c.to * H, seconds);
		await page.waitForTimeout(1400);
	} else {
		await page.waitForTimeout(4000);
	}
	const end = since();
	const video = page.video();
	await ctx.close();
	const src = await video.path();

	const dir = join(mediaRoot, c.study);
	mkdirSync(dir, { recursive: true });
	const mp4 = join(dir, `${c.key}.mp4`);
	const poster = join(dir, `${c.key}.jpg`);
	const dur = Math.max(1, end - start);
	execFileSync('ffmpeg', [
		'-loglevel', 'error', '-y', '-ss', start.toFixed(2), '-i', src, '-t', dur.toFixed(2),
		'-vf', 'scale=960:-2,fps=30', '-c:v', 'libx264', '-crf', '24', '-preset', 'slow',
		'-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4
	]);
	execFileSync('ffmpeg', [
		'-loglevel', 'error', '-y', '-ss', (start + dur * 0.5).toFixed(2), '-i', src,
		'-frames:v', '1', '-vf', 'scale=720:-2', '-q:v', '3', poster
	]);
	rmSync(tmp, { recursive: true, force: true });

	const record = {
		file: `/${PROJECT}/specs/media/${c.study}/${c.key}.mp4`,
		poster: `/${PROJECT}/specs/media/${c.study}/${c.key}.jpg`,
		from: c.from,
		to: c.to,
		seconds: Math.round(dur * 10) / 10,
		captured: today,
		commit: commitOf(c.study)
	};
	await withLock(() => {
		const current = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
		current[`${c.study}/${c.key}`] = record;
		const next = `${manifestPath}.${process.pid}.tmp`;
		writeFileSync(next, JSON.stringify(current, null, '\t') + '\n');
		renameSync(next, manifestPath);
	});
	console.log(`${c.study}/${c.key}  ${c.from}→${c.to}  ${dur.toFixed(1)} s`);
}
await browser.close();
console.log('recorded.');
