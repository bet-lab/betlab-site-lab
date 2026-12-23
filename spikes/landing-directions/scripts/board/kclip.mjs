// The recording of a study that the 시안 and 비교 tabs play: its page on a served build, from top to bottom.
// Every recording has the same times (REC in src/lib/board-v6/strip.ts): still on the first scene, the whole
// scroll, still at the end. So the same moment of two recordings is the same share of both pages, and a scene
// of the list is found in the recording by its place on the page.
//
//   node scripts/board/kclip.mjs <project> <slug>[,<slug>…] <preview address> [--out <dir>]
//
// Writes <out>/<kind>/<project>/k/media/<slug>.mp4 (960 wide, 30 frames a second, H.264, no sound), <slug>.jpg
// (its frame at 1 s, the poster) and the pictures made from them (stills.mjs). <out> stands for static/ and is
// this checkout's static/ by default (git does not track it). Needs ffmpeg and ffprobe. One study takes about a
// minute; leave the computer idle meanwhile (it says when too few pictures were drawn).
//
// How: the page is opened once to cache it, then recorded at 1280×720 in a window taller than the page (a
// full-window WebGL canvas otherwise leaves a grey band at the bottom of the video). The page scrolls itself on
// its own frames, by the clock: a busy computer drops pictures, and what moves by itself keeps its speed.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { kindOf, launch, load, open, run, sleep, studyOf, studyUrl, toolArgs } from './lib.mjs';
import { makeStills } from './stills.mjs';

const usage = 'node scripts/board/kclip.mjs <project> <slug>[,<slug>…] <preview address> [--out <dir>]';
const { project: projectId, slugs, base, out } = toolArgs(usage);

const W = 1280;
const H = 720;
/** From the opening of the page to the start of the scroll: its first scene has come in by then. */
const SETTLE = 3500;
/** Pictures a second below which the recording is not smooth. */
const SMOOTH = 24;

run(async () => {
	const { REC } = await load('src/lib/board-v6/strip.ts');
	const kind = await kindOf(projectId);
	for (const slug of slugs) await studyOf(projectId, slug); // every slug is on the board
	const dir = join(out, kind, projectId, 'k', 'media');
	mkdirSync(dir, { recursive: true });
	const browser = await launch([`--window-size=${W},${H + 180}`]);
	const tmp = mkdtempSync(join(tmpdir(), 'board-kclip-'));
	try {
		for (const slug of slugs) {
			const url = studyUrl(base, kind, projectId, slug);
			// Warm-up, not recorded: the media is in the cache when the recording starts.
			const warm = await browser.newContext({ viewport: { width: W, height: H } });
			await open(await warm.newPage(), url, 'load');
			await sleep(3000);
			await warm.close();

			const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: tmp, size: { width: W, height: H } } });
			const page = await ctx.newPage();
			const opened = Date.now();
			await open(page, url, 'load');
			await sleep(SETTLE);
			const lead = (Date.now() - opened) / 1000;
			const { distance, pictures } = await page.evaluate(
				(ms) =>
					new Promise((done) => {
						const distance = document.documentElement.scrollHeight - innerHeight;
						const start = performance.now();
						let pictures = 0;
						const go = (now) => {
							const share = Math.min(1, Math.max(0, (now - start) / ms));
							scrollTo({ top: distance * share, behavior: 'instant' });
							pictures += 1;
							if (share < 1) requestAnimationFrame(go);
							else done({ distance, pictures });
						};
						requestAnimationFrame(go);
					}),
				REC.scroll * 1000
			);
			await sleep((REC.length - REC.from - REC.scroll + 0.5) * 1000);
			const video = page.video();
			await ctx.close();
			const webm = join(tmp, `${slug}.webm`);
			renameSync(await video.path(), webm);

			const mp4 = join(dir, `${slug}.mp4`);
			const jpg = join(dir, `${slug}.jpg`);
			execFileSync('ffmpeg', [
				'-y', '-loglevel', 'error', '-ss', Math.max(0, lead - REC.from).toFixed(2), '-i', webm, '-t', String(REC.length),
				'-vf', 'scale=960:-2,fps=30',
				'-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4
			]);
			execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1', '-i', mp4, '-frames:v', '1', '-q:v', '4', jpg]);
			await makeStills(mp4, dir);
			rmSync(webm);
			const rate = pictures / REC.scroll;
			console.log(`${slug}: scroll ${distance}px, ${rate.toFixed(0)} pictures a second → ${mp4} (${statSync(mp4).size} bytes), .jpg and its pictures`);
			if (rate < SMOOTH) console.warn(`  ${slug}: too few pictures for a smooth recording (the computer was busy?). Record it again.`);
		}
	} finally {
		await browser.close();
		rmSync(tmp, { recursive: true, force: true });
	}
});
