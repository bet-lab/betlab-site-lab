// The board's thumbnails of a study, taken from a served build at the positions its catalog gives:
// for each element a desktop frame (1440×900 window → 720×450 webp) and a phone frame (390×844
// window → 260×563 webp). The board's tiles, flow viewer and inspector show the desktop one.
//
//   node scripts/board/thumbs.mjs <project> <slug>[,<slug>…] <preview address> [--out <dir>] [--n 1,3] [--pointer 0.62,0.4]
//
// Writes <out>/<kind>/<project>/board/media/<slug>-<n>.webp and <slug>-<n>-phone.webp. <out> stands
// for static/ and is this checkout's static/ by default (git does not track it); give the preview's
// media folder to write there instead. --n takes only those elements; --pointer is where the mouse
// rests on the desktop page, as fractions of the window (away from what reacts to hovering).
//
// The study must be on the project's board in this checkout (route + directions entry), with its
// elements in the catalog and its length in src/lib/board-v6/lengths.ts: a phone frame is taken at
// the element's `phoneAt`, or at `at` scaled by phone length / desktop length. Needs `cwebp`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, open, run, sleep, studyOf, studyUrl, toolArgs } from './lib.mjs';

const usage =
	'node scripts/board/thumbs.mjs <project> <slug>[,<slug>…] <preview address> [--out <dir>] [--n 1,3] [--pointer 0.62,0.4]';
const { project: projectId, slugs, base, values, out } = toolArgs(usage, { n: { type: 'string' }, pointer: { type: 'string' } });
const only = values.n ? new Set(values.n.split(',').map(Number)) : undefined;
const [px, py] = (values.pointer ?? '0.62,0.4').split(',').map(Number);

const SIZES = [
	{ name: 'desk', w: 1440, h: 900, thumb: 720, suffix: '' },
	{ name: 'phone', w: 390, h: 844, thumb: 260, suffix: '-phone' }
];

run(async () => {
	const targets = [];
	for (const slug of slugs) {
		const t = await studyOf(projectId, slug);
		const elements = t.elements.filter((e) => !only || only.has(e.n));
		if (!elements.length) throw new Error(`${slug}: no element${only ? ` numbered ${values.n}` : ''} in the catalog`);
		if (!t.length && elements.some((e) => e.phoneAt === undefined))
			throw new Error(`${slug}: no length in src/lib/board-v6/lengths.ts (measure it with scripts/board/lengths.mjs first)`);
		targets.push({ ...t, elements });
	}
	const tmp = mkdtempSync(join(tmpdir(), 'board-thumbs-'));
	const browser = await launch();
	try {
		for (const t of targets) {
			const dir = join(out, t.kind, projectId, 'board', 'media');
			mkdirSync(dir, { recursive: true });
			for (const s of SIZES) {
				const phone = s.name === 'phone';
				const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
				const page = await ctx.newPage();
				await open(page, studyUrl(base, t.kind, projectId, t.study.slug), 'networkidle');
				await sleep(3500);
				if (!phone) await page.mouse.move(Math.round(s.w * px), Math.round(s.h * py));
				for (const e of t.elements) {
					// The phone layout scrolls a different number of its own screens: scale the
					// desktop position unless the element has its own phone position.
					const at = phone ? (e.phoneAt ?? (e.at * t.length.phone) / t.length.desk) : e.at;
					const target = Math.round(at * s.h);
					const from = await page.evaluate(() => scrollY);
					for (let i = 1; i <= 14; i++) {
						await page.evaluate((y) => scrollTo(0, y), Math.round(from + ((target - from) * i) / 14));
						await sleep(45);
					}
					await sleep(2400);
					const png = join(tmp, `${s.name}-${e.n}.png`);
					await page.screenshot({ path: png });
					const webp = join(dir, `${t.study.slug}-${e.n}${s.suffix}.webp`);
					execFileSync('cwebp', ['-quiet', '-q', '80', '-resize', String(s.thumb), '0', png, '-o', webp]);
				}
				await ctx.close();
			}
			console.log(`${t.study.slug}: ${t.elements.length} element(s) → ${dir}`);
		}
	} finally {
		await browser.close();
		rmSync(tmp, { recursive: true, force: true });
	}
});
