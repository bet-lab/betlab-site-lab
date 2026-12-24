// Who decided what the hub shows, and when, in both engines: whoever presses is named at once, a rating, its reasons or a
// note has its own hand where that is another's or nobody's we know, what was decided in conversation is said to be, and a
// name is cut before its day.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { harness, TOGETHER, until } from './lib.mjs';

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
/** From here on the page gets the board as `edit` leaves the server's answer. */
const answered = (page, edit) =>
	page.route(`**${API}`, async (r) => {
		const response = await r.fetch();
		const state = await response.json();
		edit(state);
		await r.fulfill({ response, json: state });
	});
/** The page reads the board now, not at its next turn. (Asked until it does: it does not while a change of its own waits for
 * its answer.) */
async function readAgain(page) {
	let read = false;
	const answer = page.waitForResponse((r) => r.url().endsWith('/api/board') && r.request().method() === 'GET').then(() => (read = true));
	while (!read) {
		await page.evaluate(() => void dispatchEvent(new Event('focus')));
		await Promise.race([answer, new Promise((r) => setTimeout(r, 100))]);
	}
}
/** The day it is, as the page says it (its clock is Seoul's, see lib.mjs). */
const day = () => new Date().toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' });
const began = day();
/** Today, in a pattern for a text of the page; the day these tests began on too, for a run that goes past midnight. (Not the
 * end of another day: 12월 4일 is not 2월 4일.) */
const today = () => `(?<!\\d)(?:${began}|${day()})`;
/** A text of the page with today's day in it as TODAY. */
const TODAY = '오늘';
const daily = (text) => text.replace(new RegExp(today(), 'g'), TODAY);

const panel = (page, slug = ONE) => page.locator(`[data-study-panel="${slug}"]`);
const bucket = (at, b) => at.locator(`[data-bucket-choice="${b}"]`);
const like = (at) => at.getByRole('button', { name: /^좋아요/ }).first();
/** Whoever is named there, from the top down, with what it is they decided where that is said: as it is seen, without what is
 * there for a screen reader alone (a dot of a pixel). */
const said = async (at) =>
	(await at.locator('[data-by]').evaluateAll((all) => all.map((x) => [...x.children].map((part) => (part.getBoundingClientRect().width > 1 ? part.textContent : '')).join('')))).map(daily);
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

	describe(`${engine}: 누가 · 언제`, { concurrency: TOGETHER }, () => {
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
			await says(at, [`Hana · ${TODAY}`]);
			assert.equal((await server.read()).items[ONE], undefined, 'before its save has an answer');
			answer();
			await until('it is saved', async () => (await server.read()).who?.[ONE]?.bucket?.name === 'Hana');
			await readAgain(page);
			await says(at, [`Hana · ${TODAY}`]);
		}, HANA);

		it('a rating, its reasons and a note are signed where they are somebody else’s, and not where they are the same hand’s', async ({ go, ...on }) => {
			const page = await go(`?v=studies&s=${ONE}`);
			const at = panel(page);
			await bucket(at, 'landing').click();
			await like(at).click();
			await until('both are saved', async () => (await on.server.read()).items[ONE]?.like === 1);
			await says(at, [`Hana · ${TODAY}`]);
			// A reason more is no other rating: Hana's stays hers.
			await press(on, 'Duri', ONE, { reasons: ['임팩트'] });
			await readAgain(page);
			await says(at, [`Hana · ${TODAY}`, `이유 Duri · ${TODAY}`]);
			await press(on, 'Duri', ONE, { note: '둘의 글' });
			await readAgain(page);
			await says(at, [`Hana · ${TODAY}`, `이유 Duri · ${TODAY}`, `메모 Duri · ${TODAY}`]);
			await press(on, 'Duri', ONE, { like: -1, reasons: ['과함'] });
			await readAgain(page);
			await says(at, [`Hana · ${TODAY}`, `평가 Duri · ${TODAY}`, `메모 Duri · ${TODAY}`]);
			// (each is said under what it is of)
			const boxes = await Promise.all([like(at), at.locator('[data-by]').nth(1), at.locator('textarea'), at.locator('[data-by]').nth(2)].map((x) => x.boundingBox()));
			for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i - 1].y + boxes[i - 1].height <= boxes[i].y, JSON.stringify(boxes));
			await press(on, 'Duri', ONE, { bucket: null });
			await readAgain(page);
			await says(at, [`Duri · ${TODAY}`]);
		}, HANA);

		it('비교: the verdicts side by side are there without whose they are', async ({ go, ...on }) => {
			await press(on, 'Duri', ONE, { bucket: 'landing', like: 1, note: '둘의 글' });
			const page = await go(`?v=compare&of=${ONE},e1-points`);
			const at = page.locator(`[data-about="${ONE}"]`);
			await until('it has the verdict', async () => (await at.locator('textarea').inputValue()) === '둘의 글');
			assert.equal(await like(at).getAttribute('aria-pressed'), 'true');
			await says(page, []);
			await bucket(at, 'element').click();
			await until('it is saved', async () => (await on.server.read()).who[ONE].bucket.name === 'Hana');
			await says(page, []);
			await go(`?v=studies&s=${ONE}`, page);
			await says(panel(page), [`Hana · ${TODAY}`, `평가 Duri · ${TODAY}`, `메모 Duri · ${TODAY}`]);
		}, HANA);

		it('a rating nobody can be named for is not left under somebody else’s name', async ({ go, server }) => {
			const page = await go(`?v=studies&s=${ONE}`);
			const at = panel(page);
			await bucket(at, 'landing').click();
			await like(at).click();
			await until('both are saved', async () => (await server.read()).who?.[ONE]?.like);
			// (as where its line of the history was never written)
			await answered(page, (state) => delete state.who[ONE].like);
			await readAgain(page);
			await says(at, [`Hana · ${TODAY}`, '평가 누가 했는지 모름']);
			// With no bucket the rating is what the line on top speaks of: whoever wrote the note does not stand there.
			await server.post({ op: 'item', id: ONE, patch: { bucket: null } });
			await server.post({ op: 'item', id: ONE, patch: { note: '글' } });
			await readAgain(page);
			await says(at, [`메모 대화에서 · ${TODAY}`]);
		}, HANA);

		it('an element in its study’s bucket has whoever chose that over it, and its own rating signed apart', async ({ go, ...on }) => {
			await press(on, 'Duri', `${ONE}:1`, { like: 1, reasons: [] });
			const page = await go(`?v=library&sel=${ONE}:1`);
			const at = page.locator('[data-note-host]');
			await says(at, [`Duri · ${TODAY}`]);
			await press(on, 'Hana', ONE, { bucket: 'landing' });
			await readAgain(page);
			await at.locator('[data-follows]').waitFor();
			await says(at, [`Hana · ${TODAY}`, `평가 Duri · ${TODAY}`]);
		});

		it('a note being typed is not under the name of whoever wrote the one before', async ({ go, ...on }) => {
			await press(on, 'Duri', ONE, { note: '둘의 글' });
			const page = await go(`?v=studies&s=${ONE}`);
			const at = panel(page);
			await says(at, [`Duri · ${TODAY}`]);
			let answer;
			const told = new Promise((done) => (answer = done));
			await page.route(`**${API}`, async (r) => void (r.request().method() === 'POST' && (await told), await r.continue()));
			await at.locator('textarea').fill('하나의 글');
			await says(at, []);
			answer();
			await until('it is saved', async () => (await on.server.read()).items[ONE]?.note === '하나의 글');
			await says(at, [`Hana · ${TODAY}`]);
		}, HANA);

		it('what was decided in conversation is said to be, with its day, until somebody decides on the board', async ({ go, server }) => {
			const page = await go('?v=studies&s=o1-objects');
			const at = panel(page, 'o1-objects');
			await says(at, [daily('대화에서 · 12월 4일')]);
			await bucket(at, 'element').click();
			await says(at, [`Hana · ${TODAY}`]);
			await until('it is saved', async () => (await server.read()).items['o1-objects']?.bucket === 'element');
			// (a command: no page, and nobody's name)
			await server.post({ op: 'item', id: 'o1-objects', patch: { bucket: 'landing' } });
			await readAgain(page);
			await says(at, [`대화에서 · ${TODAY}`]);
		}, HANA);

		it('where nobody is known, the day is there alone', async ({ go }) => {
			const page = await go(`?v=studies&s=${ONE}`);
			await bucket(panel(page), 'landing').click();
			await says(panel(page), [TODAY]);
		});

		it('an element has its own hands, in the grid’s panel and in the list copied out', async ({ context, go, server }) => {
			const page = await context.newPage();
			await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s) => void (window.copied = s) } }));
			await go('?v=library&sel=e1-points:1', page);
			const at = page.locator('[data-note-host]');
			await like(at).click();
			await says(at, [`Hana · ${TODAY}`]);
			await until('it is saved', async () => (await server.read()).who?.['e1-points:1']?.like);
			await readAgain(page);
			await page.getByRole('button', { name: '더 보기' }).click();
			await page.getByRole('menuitem', { name: /글로 복사/ }).click();
			const list = await until('the list is copied', () => page.evaluate(() => window.copied));
			assert.ok(list.split('\n').some((l) => l.startsWith('- **E1-1**') && daily(l).endsWith(`좋아요 [Hana · ${TODAY}]`)), list);
		}, HANA);

		for (const [where, options] of [['', {}], [' on a phone', PHONE]])
			it(`버린 것${where}: each row says who discarded it, and a long name leaves its day to be read`, async ({ go, ...on }) => {
				await press(on, 'Duri', ONE, { bucket: 'drop' });
				await press(on, LONG, 'r1-films', { bucket: 'drop' });
				const page = await go('?v=dropped');
				await row(page, ONE).getByText(new RegExp(`Duri · ${today()}`)).filter({ visible: true }).waitFor();
				const long = row(page, 'r1-films');
				await long.getByText(new RegExp(today())).filter({ visible: true }).first().waitFor();
				const [box, day] = await long.evaluate((li, today) => {
					// (of the texts that hold the day, the one that shows)
					const words = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
					for (let n = words.nextNode(); n; n = words.nextNode()) {
						const found = n.data.match(new RegExp(today));
						if (!found || !n.parentElement.checkVisibility()) continue;
						const r = document.createRange();
						r.setStart(n, found.index);
						r.setEnd(n, found.index + found[0].length);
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

		for (const viewport of [{ width: 1440, height: 900 }, { width: 870, height: 810 }, PHONE.viewport])
			it(`a name too long for its panel is cut, and neither its day nor the panel is pushed out (${viewport.width})`, async ({ go, ...on }) => {
				const refs = await go(REFS);
				// On each the long name stands over the whole and under the note, with a short one between them.
				for (const [id, patch] of [
					[ONE, { bucket: 'landing' }],
					[`${ONE}:1`, { bucket: 'landing' }],
					[`ref-${await refs.locator('[data-ref]').first().getAttribute('data-ref')}`, { like: -1, reasons: [] }]
				]) {
					await press(on, LONG, id, patch);
					await press(on, 'Duri', id, 'like' in patch ? { reasons: ['과함'] } : { like: 1, reasons: [] });
					await press(on, LONG, id, { note: '글' });
				}
				await readAgain(refs);
				// (pressed: in a narrow window that is what brings the panel)
				const studies = await go('?v=studies');
				await studies.locator(`[data-study-card="${ONE}"] [data-cell]`).click();
				const elements = await go('?v=library');
				await elements.locator(`[data-tile="${ONE}:1"]`).click();
				for (const [where, at] of Object.entries({ studies: panel(studies), elements: elements.locator('[data-note-host]'), refs: refs.locator('[data-hub]') })) {
					await until(`three on ${where}`, async () => (await at.locator('[data-by]').count()) === 3);
					// The panel is as wide as its note.
					const [from, to, page, room] = await at.locator('textarea').first().evaluate((x) => {
						const { left, right } = x.getBoundingClientRect();
						return [left, right, document.documentElement.scrollWidth, innerWidth];
					});
					assert.ok(from >= 0 && to < room && page <= room, `${where}: ${[from, to, page, room]}`);
					for (const line of await at.locator('[data-by]').evaluateAll((all) =>
						all.map((x) => {
							const [name, day] = [...x.children].slice(-2);
							return { text: x.textContent, left: x.getBoundingClientRect().left, day: day.getBoundingClientRect().right, cut: name.scrollWidth > name.clientWidth };
						})
					)) {
						assert.ok(line.left >= from - 0.5 && line.day <= to + 0.5, `${where}: ${JSON.stringify({ line, from, to })}`);
						assert.equal(line.cut, to - from < 500 && line.text.includes(LONG), `${where}: ${JSON.stringify(line)}`);
					}
				}
			}, { viewport });

		it('참고: a site, an effect and what was discarded there say whose they are', async ({ go, ...on }) => {
			const page = await go(REFS);
			const main = page.locator('[data-hub]');
			const slug = await page.locator('[data-ref]').first().getAttribute('data-ref');
			await like(main).click();
			await says(main, [`Hana · ${TODAY}`]);
			await until('it is saved', async () => (await on.server.read()).who?.[`ref-${slug}`]?.like);
			await press(on, 'Duri', `ref-${slug}`, { reasons: ['임팩트'] });
			await press(on, 'Duri', `ref-${slug}`, { note: '둘의 글' });
			await readAgain(page);
			await says(main, [`Hana · ${TODAY}`, `이유 Duri · ${TODAY}`, `메모 Duri · ${TODAY}`]);
			await page.locator('[data-discard]').click();
			await openTab(page, /^버린 것/);
			await row(page, `ref-${slug}`).getByText(new RegExp(`Hana · ${today()}`)).filter({ visible: true }).waitFor();
			await openTab(page, /^효과/);
			const card = page.locator('[data-effect]').first();
			await like(card).click();
			await says(card, [`평가 Hana · ${TODAY}`]);
			const effect = await card.getAttribute('data-effect');
			await until('it is saved', async () => (await on.server.read()).who?.[effect]?.like);
			await press(on, 'Duri', effect, { reasons: ['임팩트'] });
			await readAgain(page);
			await says(card, [`평가 Hana · ${TODAY}`, `이유 Duri · ${TODAY}`]);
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
