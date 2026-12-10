// The board's card recording of a study: one full scroll of the page on a served build, top to
// bottom, cut to about 34 seconds. The 시안 tab and the 비교 tab play it on the study's card.
//
//   node scripts/board/kclip.mjs <project> <slug>[,<slug>…] <preview address> [--out <dir>]
//
// Writes <out>/<kind>/<project>/k/media/<slug>.mp4 (960 wide, H.264, no sound) and <slug>.jpg (its
// frame at 1.5 s, the card's poster). <out> stands for static/ and is this checkout's static/ by
// default (git does not track it). Needs ffmpeg and ffprobe. One study takes about a minute and a half.
//
// How: the page is opened once to cache it, then recorded at 1280×720 in a window taller than the
// page (a full-window WebGL canvas otherwise leaves a grey band at the bottom of the video): 3 s
// still, the whole scroll (document height less one window) in mouse-wheel steps over at least
// 30 s, 1.5 s still. The video, less its first second, is sped up to last about 34 s.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { kindOf, launch, open, run, sleep, studyOf, studyUrl, toolArgs } from './lib.mjs';

const usage = 'node scripts/board/kclip.mjs <project> <slug>[,<slug>…] <preview address> [--out <dir>]';
const { project: projectId, slugs, base, out } = toolArgs(usage);

const W = 1280;
const H = 720;
const IDLE = 3000;
const SCROLL = 30000;
const HOLD = 1500;
/** Length of the card's clip in seconds (before the first second is cut). */
const CARD = 34;

run(async () => {
	const kind = await kindOf(projectId);
	for (const slug of slugs) await studyOf(projectId, slug); // every slug is on the board
	const dir = join(out, kind, projectId, 'k', 'media');
	mkdirSync(dir, { recursive: true });
	const browser = await launch([`--window-size=${W},${H + 180}`]);
	try {
		for (const slug of slugs) {
			const url = studyUrl(base, kind, projectId, slug);
			const tmp = mkdtempSync(join(tmpdir(), 'board-kclip-'));
			try {
				// How far the page scrolls in the recording's window.
				const probe = await browser.newContext({ viewport: { width: W, height: H } });
				const pp = await probe.newPage();
				await open(pp, url, 'networkidle');
				await sleep(1500);
				const dist = await pp.evaluate(() => document.documentElement.scrollHeight - innerHeight);
				await probe.close();
				// Warm-up, not recorded: the media is in the cache when the recording starts.
				const warm = await browser.newContext({ viewport: { width: W, height: H } });
				await open(await warm.newPage(), url, 'domcontentloaded');
				await sleep(4000);
				await warm.close();

				const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: tmp, size: { width: W, height: H } } });
				const page = await ctx.newPage();
				await open(page, url, 'domcontentloaded');
				await page.mouse.move(W / 2, H * 0.55);
				await sleep(IDLE);
				// 16 ms steps; a wheel event takes longer than that, so the scroll runs past SCROLL
				// and the speed-up below brings the clip back to CARD seconds.
				const steps = Math.max(1, Math.round(SCROLL / 16));
				const t0 = Date.now();
				for (let i = 1; i <= steps; i++) {
					await page.mouse.wheel(0, dist / steps);
					const wait = t0 + (i * SCROLL) / steps - Date.now();
					if (wait > 0) await sleep(wait);
				}
				await sleep(HOLD);
				const video = page.video();
				await ctx.close();
				const webm = join(tmp, `${slug}.webm`);
				renameSync(await video.path(), webm);

				const d = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', webm], { encoding: 'utf8' }).trim());
				const speed = Math.max(1, Math.round(((d - 1) / CARD) * 1000) / 1000);
				const mp4 = join(dir, `${slug}.mp4`);
				const jpg = join(dir, `${slug}.jpg`);
				execFileSync('ffmpeg', [
					'-y', '-loglevel', 'error', '-ss', '1.0', '-i', webm,
					'-vf', `setpts=PTS/${speed},scale=960:-2,fps=30`,
					'-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4
				]);
				execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1.5', '-i', mp4, '-frames:v', '1', '-q:v', '4', jpg]);
				console.log(`${slug}: scroll ${dist}px, recorded ${d.toFixed(1)} s ×${speed} → ${mp4} (${statSync(mp4).size} bytes) and .jpg`);
			} finally {
				rmSync(tmp, { recursive: true, force: true });
			}
		}
	} finally {
		await browser.close();
	}
});
