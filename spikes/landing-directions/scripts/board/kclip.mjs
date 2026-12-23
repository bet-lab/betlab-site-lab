// The recording of a study that the 시안 and 비교 tabs play: its page on a served build, from top to bottom.
// Every recording has the same times (REC in src/lib/board-v6/strip.ts): still on the first scene, the whole
// scroll, still at the end. So the same moment of two recordings is the same share of both pages, and a scene
// of the list is found in the recording by its place on the page. The places of the lists are read in a 1440×900
// window and the recording's is smaller, so it scrolls by the places of the first (pace.mjs).
//
//   node scripts/board/kclip.mjs <project> <slug>[,<slug>…] <preview address> [--out <dir>]
//
// Writes <out>/<kind>/<project>/k/media/<slug>.mp4 (960 wide, 30 frames a second, H.264, no sound), <slug>.jpg
// (its frame at 1 s, the poster) and the pictures made from them (stills.mjs). <out> stands for static/ and is
// this checkout's static/ by default (git does not track it). Needs ffmpeg and ffprobe. One study takes about a
// minute; leave the computer idle meanwhile (one with too few pictures drawn, or cut short, is not put in its place:
// it says which to record again).
//
// How: the page is opened once to cache it, then recorded at 1280×720 in a window taller than the page (a
// full-window WebGL canvas otherwise leaves a grey band at the bottom of the video). The page scrolls itself on
// its own frames, by the clock: a busy computer drops pictures, and what moves by itself keeps its speed. The
// recorder starts with the first picture it gets, whenever that is, so the recording is cut by what it shows: the
// window is one colour for a moment before the part that is kept.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DESK, kindOf, launch, load, open, run, sleep, studyOf, studyUrl, toolArgs } from './lib.mjs';
import { blocksOf, paceOf } from './pace.mjs';
import { makeStills } from './stills.mjs';

const usage = 'node scripts/board/kclip.mjs <project> <slug>[,<slug>…] <preview address> [--out <dir>]';
const { project: projectId, slugs, base, out } = toolArgs(usage);

const W = 1280;
const H = 720;
/** From the opening of the page to the start of the scroll: its first scene has come in by then. */
const SETTLE = 3500;
/** The mark the recording is cut by: how long before the scroll the window is one colour, and for how long. */
const MARK = { before: 3000, for: 300 };
/** Pictures a second that the browser records. */
const RECORDED = 25;
/** Pictures a second below which the recording is not smooth. */
const SMOOTH = 24;

/** When the mark is first seen in the browser's recording, in seconds. */
function markIn(webm) {
	const S = 8;
	const args = ['-loglevel', 'error', '-t', '20', '-i', webm, '-vf', `scale=${S}:${S}:flags=area`, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'];
	const pixels = execFileSync('ffmpeg', args, { maxBuffer: 1 << 24 });
	const size = S * S * 3;
	for (let n = 0; n * size < pixels.length; n++) {
		const sum = [0, 0, 0];
		for (let i = 0; i < size; i++) sum[i % 3] += pixels[n * size + i];
		const [r, g, b] = sum.map((v) => v / (S * S));
		if (r > 190 && g < 70 && b > 190) return n / RECORDED;
	}
	throw new Error(`${webm}: the mark is not in the recording`);
}

run(async () => {
	const { REC } = await load('src/lib/board-v6/strip.ts');
	const kind = await kindOf(projectId);
	for (const slug of slugs) await studyOf(projectId, slug); // every slug is on the board
	const dir = join(out, kind, projectId, 'k', 'media');
	mkdirSync(dir, { recursive: true });
	const browser = await launch([`--window-size=${W},${H + 180}`]);
	const tmp = mkdtempSync(join(tmpdir(), 'board-kclip-'));
	/** A recording and its pictures, put in their place only when all of them are whole. */
	const made = join(tmp, 'made');
	const again = [];
	try {
		for (const slug of slugs) {
			const url = studyUrl(base, kind, projectId, slug);
			// Not recorded: the page in both windows, for the places. Its media is in the cache when the recording starts.
			const warm = await browser.newContext({ viewport: DESK });
			const first = await warm.newPage();
			await open(first, url, 'load');
			await sleep(2500);
			const desk = await first.evaluate(blocksOf);
			await first.setViewportSize({ width: W, height: H });
			await sleep(1000);
			const pace = paceOf(desk, await first.evaluate(blocksOf));
			await warm.close();

			const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: tmp, size: { width: W, height: H } } });
			const page = await ctx.newPage();
			await open(page, url, 'load');
			await sleep(SETTLE - MARK.before);
			const { distance, pictures, lead } = await page.evaluate(
				async ({ mark, ms, pace }) => {
					const picture = () => new Promise((done) => requestAnimationFrame(done));
					const cover = document.body.appendChild(document.createElement('div'));
					cover.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#f0f';
					const marked = await picture();
					let now = marked;
					while (now - marked < mark.for) now = await picture();
					cover.remove();
					while (now - marked < mark.before) now = await picture();
					const distance = document.documentElement.scrollHeight - innerHeight;
					const start = now;
					let pictures = 0;
					for (let share = 0; share < 1; pictures += 1) {
						now = await picture();
						share = Math.min(1, (now - start) / ms);
						const i = Math.max(1, pace.findIndex(([a]) => a >= share));
						const [[a0, b0], [a1, b1]] = [pace[i - 1], pace[i]];
						scrollTo({ top: distance * (b0 + ((share - a0) / (a1 - a0)) * (b1 - b0)), behavior: 'instant' });
					}
					return { distance, pictures, lead: (start - marked) / 1000 };
				},
				{ mark: MARK, ms: REC.scroll * 1000, pace }
			);
			await sleep((REC.length - REC.from - REC.scroll + 0.5) * 1000);
			const video = page.video();
			await ctx.close();
			const webm = join(tmp, `${slug}.webm`);
			renameSync(await video.path(), webm);

			mkdirSync(made);
			const mp4 = join(made, `${slug}.mp4`);
			const jpg = join(made, `${slug}.jpg`);
			execFileSync('ffmpeg', [
				'-y', '-loglevel', 'error', '-ss', (markIn(webm) + lead - REC.from).toFixed(3), '-i', webm, '-t', String(REC.length),
				'-vf', 'scale=960:-2,fps=30',
				'-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4
			]);
			execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1', '-i', mp4, '-frames:v', '1', '-q:v', '4', jpg]);
			const seconds = await makeStills(mp4, made);
			const rate = pictures / REC.scroll;
			const told = `${slug}: scroll ${distance}px, ${rate.toFixed(0)} pictures a second, ${seconds.toFixed(1)} s`;
			if (rate < SMOOTH || Math.abs(seconds - REC.length) > 0.1) {
				again.push(slug);
				console.log(`${told} — not put in its place`);
			} else {
				cpSync(made, dir, { recursive: true, preserveTimestamps: true });
				console.log(`${told} → ${join(dir, `${slug}.mp4`)} (${statSync(mp4).size} bytes), .jpg and its pictures`);
			}
			rmSync(made, { recursive: true });
			rmSync(webm);
		}
	} finally {
		await browser.close();
		rmSync(tmp, { recursive: true, force: true });
	}
	if (again.length) throw new Error(`Record again (too few pictures a second, or not ${REC.length} s long: was the computer busy?): ${again.join(',')}`);
});
