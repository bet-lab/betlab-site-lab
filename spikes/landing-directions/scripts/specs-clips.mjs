// Records the spec page's clips (draft): one per motion step, scrolling through its span, and one
// per effect that has a `clip`, held at its position or scrolled through it. The clips are the
// spec's own record of each study: the spec keeps showing them after the study page changes or is
// removed. clips.json keeps, per clip, when it was recorded and the last commit of the study's
// code at that time, so a changed study can be found and recorded again.
//
//   node scripts/specs-clips.mjs <base-url> [study …]   record (all studies in specs.ts by default)
//   node scripts/specs-clips.mjs --check                 list clips whose study changed since
//
// <base-url> serves the built spike with the studies' media, e.g. http://127.0.0.1:18386.
// Writes static/specs/media/<study>/<key>.mp4 and .jpg (git-ignored, like all media) and
// src/lib/specs-draft/clips.json. Needs ffmpeg.
//
// The recordings are media, not source: a fresh checkout has clips.json but no files, and the spec
// page shows an empty plate for each until this script is run on that machine (the page links the
// files only in the browser, so the build never depends on them). On the machine that keeps the
// media, run `pnpm media:manifest` after recording, as for any new media file.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
const mediaRoot = join(root, 'static/specs/media');
const W = 1440;
const H = 900;

const commitOf = (slug) =>
	execFileSync('git', ['log', '-1', '--format=%h', '--', `src/lib/${slug}`, `src/routes/${slug}`], {
		cwd: root,
		encoding: 'utf8'
	}).trim();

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
	for (const c of wanted([])) {
		const m = manifest[`${c.study}/${c.key}`];
		const why = !m
			? 'not recorded'
			: m.from !== c.from || m.to !== c.to
				? 'position changed in specs.ts'
				: m.commit !== commitOf(c.study)
					? `study changed since ${m.captured} (${m.commit} → ${commitOf(c.study)})`
					: '';
		if (why) {
			stale++;
			console.log(`${c.study}/${c.key}: ${why}`);
		}
	}
	console.log(stale ? `${stale} clip(s) to record again` : 'all clips current');
	process.exit(stale ? 1 : 0);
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
	await page.goto(`${base}/${c.study}/`, { waitUntil: 'load', timeout: 60000 });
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

	// Several recorders may run at once (on different studies): merge into the file as it is now.
	const current = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
	Object.assign(manifest, current);
	manifest[`${c.study}/${c.key}`] = {
		file: `/specs/media/${c.study}/${c.key}.mp4`,
		poster: `/specs/media/${c.study}/${c.key}.jpg`,
		from: c.from,
		to: c.to,
		seconds: Math.round(dur * 10) / 10,
		captured: today,
		commit: commitOf(c.study)
	};
	writeFileSync(manifestPath, JSON.stringify(manifest, null, '\t') + '\n');
	console.log(`${c.study}/${c.key}  ${c.from}→${c.to}  ${dur.toFixed(1)} s`);
}
await browser.close();
console.log('recorded. Where this machine keeps the media list, run: pnpm media:manifest');
