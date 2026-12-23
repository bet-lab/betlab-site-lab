// Who decided what the hub shows, and when, in both engines: whoever presses is named at once, a rating or a note has its
// own hand where that is another's, what was decided in conversation is said to be, and a name is cut before its day.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { harness, until } from './lib.mjs';

const API = '/sites/betlab/api/board';
const COMMON = '/shared/common/api/board';
const REFS = '/sites/betlab/refs/';
const TASTE = '/sites/betlab/taste/';
/** A study nobody has given a verdict on. */
const ONE = 'r2-fields';

/** What the tailnet's proxy adds to the requests of somebody there. */
const as = (name) => ({ 'tailscale-user-login': `${name.split(' ')[0].toLowerCase()}@example.com`, 'tailscale-user-name': name });
/** The page is opened by somebody on the tailnet. */
const HANA = { extraHTTPHeaders: as('Hana') };
const PHONE = { viewport: { width: 390, height: 844 } };
const LONG = 'Alexandria Catherine Montgomery Featherstonehaugh Wolfeschlegelstein';

/** Somebody else presses it, on a page of their own. */
async function press({ context, server }, name, id, patch, api = API) {
	const r = await context.request.post(server.base + api, { headers: { ...as(name), origin: server.base }, data: { op: 'item', id, patch } });
	assert.ok(r.ok(), await r.text());
}
/** The page reads the board now, not at its next turn. */
const readAgain = (page) =>
	Promise.all([
		page.waitForResponse((r) => r.url().endsWith('/api/board') && r.request().method() === 'GET'),
		page.evaluate(() => void dispatchEvent(new Event('focus')))
	]);
/** The day it is, as the page says it (its clock is Seoul's, see lib.mjs). */
const today = () => new Date().toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' });

const panel = (page, slug = ONE) => page.locator(`[data-study-panel="${slug}"]`);
const bucket = (at, b) => at.locator(`[data-bucket-choice="${b}"]`);
const like = (at) => at.getByRole('button', { name: /^좋아요/ }).first();
/** Whoever is named there, from the top down, with what it is they decided where that is said. */
const said = (at) => at.locator('[data-by]').allTextContents();
const says = async (at, lines) => {
	let last;
	await until(`it says ${lines.join(' | ') || 'nothing'}`, async () => (last = await said(at)).join('|') === lines.join('|')).catch((e) => {
		throw new Error(`${e.message}: ${last.join(' | ')}`);
	});
};
const openTab = (page, name) => page.getByRole('tab', { name }).click();
const row = (page, id) => page.locator(`li:has([data-restore="${id}"])`);

export function whoTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(`${engine}: 누가 · 언제`, { concurrency: 3 }, () => {
		before(h.open);
		after(h.close);

		it('whoever presses is named at once, and the same once it is saved', async ({ go, server }) => {
			const page = await go(`?v=studies&s=${ONE}`);
			const at = panel(page);
			await at.getByRole('heading', { name: '판정' }).waitFor();
			await says(at, []);
			let answer;
			const told = new Promise((done) => (answer = done));
			await page.route(`**${API}`, async (r) => void (r.request().method() === 'POST' && (await told), await r.continue()));
			await bucket(at, 'landing').click();
			await says(at, [`Hana · ${today()}`]);
			assert.equal((await server.read()).items[ONE], undefined, 'before its save has an answer');
			answer();
			await until('it is saved', async () => (await server.read()).who?.[ONE]?.bucket?.name === 'Hana');
			await readAgain(page);
			await says(at, [`Hana · ${today()}`]);
		}, HANA);

		it('a rating and a note are signed where they are somebody else’s, and not where they are the same hand’s', async ({ go, ...on }) => {
			const page = await go(`?v=studies&s=${ONE}`);
			const at = panel(page);
			await bucket(at, 'landing').click();
			await like(at).click();
			await until('both are saved', async () => (await on.server.read()).items[ONE]?.like === 1);
			await says(at, [`Hana · ${today()}`]);
			await press(on, 'Duri', ONE, { note: '둘의 글' });
			await readAgain(page);
			await says(at, [`Hana · ${today()}`, `메모 Duri · ${today()}`]);
			await press(on, 'Duri', ONE, { like: -1, reasons: [] });
			await readAgain(page);
			await says(at, [`Hana · ${today()}`, `평가 Duri · ${today()}`]);
			// (it is said under the rating it is of, over the note)
			const [by, note] = [await at.locator('[data-by]').nth(1).boundingBox(), await at.locator('textarea').boundingBox()];
			const rating = await like(at).boundingBox();
			assert.ok(rating.y + rating.height <= by.y && by.y + by.height <= note.y, JSON.stringify({ rating, by, note }));
			await press(on, 'Duri', ONE, { bucket: null });
			await readAgain(page);
			await says(at, [`Duri · ${today()}`]);
		}, HANA);

		it('what was decided in conversation is said to be, with its day, until somebody decides on the board', async ({ go, server }) => {
			const page = await go('?v=studies&s=o1-objects');
			const at = panel(page, 'o1-objects');
			await says(at, ['대화에서 · 12월 4일']);
			await bucket(at, 'element').click();
			await says(at, [`Hana · ${today()}`]);
			await until('it is saved', async () => (await server.read()).items['o1-objects']?.bucket === 'element');
			// (a command: no page, and nobody's name)
			await server.post({ op: 'item', id: 'o1-objects', patch: { bucket: 'landing' } });
			await readAgain(page);
			await says(at, [`대화에서 · ${today()}`]);
		}, HANA);

		it('where nobody is known, the day is there alone', async ({ go }) => {
			const page = await go(`?v=studies&s=${ONE}`);
			await bucket(panel(page), 'landing').click();
			await says(panel(page), [today()]);
		});

		it('an element has its own hands, in the grid’s panel and in the list copied out', async ({ context, go, server }) => {
			const page = await context.newPage();
			await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s) => void (window.copied = s) } }));
			await go('?v=library&sel=e1-points:1', page);
			const at = page.locator('[data-note-host]');
			await like(at).click();
			await says(at, [`Hana · ${today()}`]);
			await until('it is saved', async () => (await server.read()).who?.['e1-points:1']?.like);
			await readAgain(page);
			await page.getByRole('button', { name: '더 보기' }).click();
			await page.getByRole('menuitem', { name: /글로 복사/ }).click();
			const list = await until('the list is copied', () => page.evaluate(() => window.copied));
			assert.ok(list.split('\n').some((l) => l.startsWith('- **E1-1**') && l.endsWith(`좋아요 [Hana · ${today()}]`)), list);
		}, HANA);

		for (const [where, options] of [['', {}], [' on a phone', PHONE]])
			it(`버린 것${where}: each row says who discarded it, and a long name leaves its day to be read`, async ({ go, ...on }) => {
				await press(on, 'Duri', ONE, { bucket: 'drop' });
				await press(on, LONG, 'r1-films', { bucket: 'drop' });
				const page = await go('?v=dropped');
				await row(page, ONE).getByText(new RegExp(`Duri · ${today()}`)).filter({ visible: true }).waitFor();
				const long = row(page, 'r1-films');
				await long.getByText(new RegExp(today())).filter({ visible: true }).first().waitFor();
				const [box, day] = await long.evaluate((li, day) => {
					// (of the texts that hold the day, the one that shows)
					const words = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
					for (let n = words.nextNode(); n; n = words.nextNode()) {
						const i = n.data.indexOf(day);
						if (i < 0 || !n.parentElement.checkVisibility()) continue;
						const r = document.createRange();
						r.setStart(n, i);
						r.setEnd(n, i + day.length);
						const { left, right } = r.getBoundingClientRect();
						const { left: from, right: to } = li.getBoundingClientRect();
						return [[from, to], [left, right]];
					}
				}, today());
				assert.ok(box[0] < day[0] && day[1] < box[1], `${day} in ${box}`);
				const button = await long.locator('[data-restore]').boundingBox();
				assert.ok(day[1] <= button.x + 1, 'the button is not over it');
				assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is no wider than the window');
			}, options);

		it('a name too long for the panel is cut, and its day is not', async ({ go, ...on }) => {
			await press(on, LONG, ONE, { bucket: 'landing' });
			const page = await go(`?v=studies&s=${ONE}`);
			const by = panel(page).locator('[data-by]').first();
			await by.waitFor();
			const shown = await by.evaluate((x) => {
				const [name, day] = [...x.children].map((c) => ({ whole: c.scrollWidth <= c.clientWidth, right: c.getBoundingClientRect().right }));
				return { name, day, right: x.parentElement.getBoundingClientRect().right };
			});
			assert.equal(shown.name.whole, false);
			assert.equal(shown.day.whole, true);
			assert.ok(shown.day.right <= shown.right + 0.5, JSON.stringify(shown));
		});

		it('참고: a site, an effect and what was discarded there say whose they are', async ({ go, ...on }) => {
			const page = await go(REFS);
			const main = page.locator('[data-hub]');
			const slug = await page.locator('[data-ref]').first().getAttribute('data-ref');
			await like(main).click();
			await says(main, [`Hana · ${today()}`]);
			await until('it is saved', async () => (await on.server.read()).who?.[`ref-${slug}`]?.like);
			await press(on, 'Duri', `ref-${slug}`, { note: '둘의 글' });
			await readAgain(page);
			await says(main, [`Hana · ${today()}`, `메모 Duri · ${today()}`]);
			await page.locator('[data-discard]').click();
			await openTab(page, /^버린 것/);
			await row(page, `ref-${slug}`).getByText(new RegExp(`Hana · ${today()}`)).filter({ visible: true }).waitFor();
			await openTab(page, /^효과/);
			const card = page.locator('[data-effect]').first();
			await like(card).click();
			await says(card, [`평가 Hana · ${today()}`]);
			const effect = await card.getAttribute('data-effect');
			await card.locator('[data-drop]').click();
			await openTab(page, /^버린 것/);
			await row(page, effect).getByText(new RegExp(`Hana · ${today()}`)).filter({ visible: true }).waitFor();
		}, HANA);

		it('스타일 참고: what was discarded there says whose it is', async ({ context, go, server }) => {
			const page = await context.newPage();
			const canvases = ['one', 'two'].map((slug) => ({ slug, title: slug, source: '', feels: '', dir: slug, values: [], pieces: [], updated: '' }));
			await page.route('**/refs/taste/**', (r) =>
				r.request().url().endsWith('index.json') ? r.fulfill({ json: { canvases } }) : r.fulfill({ contentType: 'text/html', body: '' })
			);
			await go(TASTE, page);
			await page.locator('[data-discard]').click();
			await until('it is saved', async () => (await server.read(COMMON)).who?.['taste:one']?.bucket?.name === 'Hana');
			await openTab(page, /^버린 것/);
			await row(page, 'taste:one').getByText(new RegExp(`Hana · ${today()}`)).filter({ visible: true }).waitFor();
		}, HANA);
	});
}
