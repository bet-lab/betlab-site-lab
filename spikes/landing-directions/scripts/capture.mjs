// Capture a direction's first screen at desktop and phone sizes.
// Usage: node scripts/capture.mjs <base-url> <route> <out-dir> [--wait 4000] [--dpr 2] [--scroll 0,0.5,1] [--reduced]
//   <base-url> e.g. http://127.0.0.1:4318   <route> e.g. a-instrument (a betlab study, under
//   /sites/betlab/) or a path with a slash, e.g. sites/dartwork/quiet
// Writes <out-dir>/<last part of route>-<w>x<h>[-sY][-reduced].png. Set PLAYWRIGHT_CHROMIUM to a browser
// executable when Playwright's own browser download is missing.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const [base, routeArg, outDir] = args;
// A bare study name is betlab's; a path is taken as it is.
const path_ = routeArg.includes('/') ? routeArg.replace(/^\/|\/$/g, '') : `sites/betlab/${routeArg}`;
const route = path_.split('/').pop();
const opt = (name, dflt) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args[i + 1] : dflt;
};
const wait = Number(opt('wait', '4000'));
const dpr = Number(opt('dpr', '2'));
const scrolls = String(opt('scroll', '0'))
	.split(',')
	.map(Number);
const reduced = args.includes('--reduced');
const sizes = [
	{ w: 1440, h: 900, mobile: false },
	{ w: 390, h: 844, mobile: true }
];
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({
	executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined,
	args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']
});
const errors = [];
for (const s of sizes) {
	const ctx = await browser.newContext({
		viewport: { width: s.w, height: s.h },
		deviceScaleFactor: dpr,
		isMobile: s.mobile,
		hasTouch: s.mobile,
		reducedMotion: reduced ? 'reduce' : 'no-preference'
	});
	const page = await ctx.newPage();
	page.on('pageerror', (e) => errors.push(`${s.w}: pageerror ${e.message}`));
	page.on('console', (m) => {
		if (m.type() === 'error') errors.push(`${s.w}: console ${m.text()}`);
	});
	await page.goto(`${base.replace(/\/$/, '')}/${path_}/`, { waitUntil: 'networkidle', timeout: 60000 });
	await page.waitForTimeout(wait);
	for (const sy of scrolls) {
		if (sy > 0) {
			const target = Math.round(sy * s.h);
			const cur = await page.evaluate(() => scrollY);
			for (let i = 1; i <= 10; i++) {
				await page.mouse.wheel(0, (target - cur) / 10);
				await page.waitForTimeout(50);
			}
			await page.waitForTimeout(1200);
		}
		const name = `${route}-${s.w}x${s.h}${sy > 0 ? `-s${sy}` : ''}${reduced ? '-reduced' : ''}.png`;
		await page.screenshot({ path: path.join(outDir, name) });
		console.log(path.join(outDir, name));
	}
	await ctx.close();
}
await browser.close();
if (errors.length) {
	console.log('ERRORS:\n' + errors.join('\n'));
	process.exitCode = 1;
}
