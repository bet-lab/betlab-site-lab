// A study's scroll length for src/lib/board-v6/lengths.ts, measured on a served build: the furthest
// scroll (document height less one window) in screens of a 1440×900 window (desk) and of a 390×844
// window (phone) — the units the catalog's positions (`at`, `span`, `phoneAt`) are read in.
//
//   node scripts/board/lengths.mjs <project> <slug>[,<slug>…] <preview address> [--outline]
//
// Prints the line to put in lengths.ts and what lengths.ts holds now. It writes nothing. --outline
// also prints the page's blocks (taller than a quarter screen, two levels under <main>) with their
// top and height in screens, to read the elements' positions from.
//
// The study must be on the project's board in this checkout (route + directions entry).
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESK, launch, open, refLengths, run, sleep, studyOf, studyUrl, toolArgs } from './lib.mjs';

const SIZES = [
	{ name: 'desk', w: DESK.width, h: DESK.height },
	{ name: 'phone', w: 390, h: 844 }
];

/** How far the page at an address scrolls, in screens: { desk, phone }. `look` sees each page while it is open. */
export async function lengthsOf(browser, url, look = async () => {}) {
	const got = {};
	for (const s of SIZES) {
		const page = await browser.newPage({ viewport: { width: s.w, height: s.h } });
		await open(page, url, 'load');
		await sleep(2500);
		got[s.name] = Number((await page.evaluate(() => (document.documentElement.scrollHeight - innerHeight) / innerHeight)).toFixed(2));
		await look(page, s);
		await page.close();
	}
	return got;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const usage = 'node scripts/board/lengths.mjs <project> <slug>[,<slug>…] <preview address> [--outline]';
	const { project: projectId, slugs, base, values } = toolArgs(usage, { outline: { type: 'boolean' } });
	run(async () => {
		const now = await refLengths();
		const browser = await launch();
		try {
			for (const slug of slugs) {
				const { kind } = await studyOf(projectId, slug);
				const outlines = [];
				const got = await lengthsOf(browser, studyUrl(base, kind, projectId, slug), async (page, s) => {
					if (values.outline) outlines.push(`== ${slug} ${s.name} (${s.w}×${s.h})\n${(await page.evaluate(outline)).join('\n')}`);
				});
				const line = `'${slug}': { desk: ${got.desk}, phone: ${got.phone} },`;
				const had = now[slug];
				const note = !had ? 'not in lengths.ts yet' : had.desk === got.desk && had.phone === got.phone ? 'same as lengths.ts' : `lengths.ts has desk ${had.desk}, phone ${had.phone}`;
				console.log(`${line}   // ${note}`);
				for (const o of outlines) console.log(`\n${o}`);
			}
		} finally {
			await browser.close();
		}
	});
}

/** Runs in the page: blocks under <main> (or <body>) taller than a quarter screen, two levels. */
function outline() {
	const H = innerHeight;
	const rows = [];
	const walk = (el, depth) => {
		for (const c of el.children) {
			const r = c.getBoundingClientRect();
			const pos = getComputedStyle(c).position;
			if (pos === 'fixed' || r.height < H * 0.25) continue;
			const cls = (c.className?.toString?.() ?? '')
				.split(' ')
				.filter((x) => x && !x.startsWith('s-') && !x.startsWith('svelte-'))
				.slice(0, 2)
				.join('.');
			const head = c.querySelector('h1,h2,h3')?.textContent?.trim().replace(/\s+/g, ' ').slice(0, 44) ?? '';
			rows.push(
				`${'  '.repeat(depth)}${c.tagName.toLowerCase()}${cls ? `.${cls}` : ''} top ${((r.top + scrollY) / H).toFixed(2)} h ${(r.height / H).toFixed(2)}${pos === 'sticky' ? ' sticky' : ''}${head ? ` — ${head}` : ''}`
			);
			if (depth < 1) walk(c, depth + 1);
		}
	};
	walk(document.querySelector('main') ?? document.body, 0);
	return rows;
}
