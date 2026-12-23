// What the hub's pages have in common, in both engines: 찾기 by the words a person says, a name copied with the address
// that opens it, a grid that stays where it is under the hand, and a key held down that counts once.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { BOARD, harness, sleep, until } from './lib.mjs';

const REFS = '/sites/betlab/refs/';
const API = '**/sites/betlab/api/board';
const query = (page) => page.evaluate(() => decodeURIComponent(location.search));
const at = (page, name) => page.evaluate((name) => new URLSearchParams(location.search).get(name), name);
const tile = (page, id) => page.locator(`[data-grid] [data-tile="${id}"]`);
const tiles = (page) => page.locator('[data-grid] [data-tile]').evaluateAll((l) => l.map((x) => x.dataset.tile));
const find = (page, what) => page.getByRole('searchbox', { name: `${what} 찾기` });
const itemOf = async (server, id) => (await server.read()).items[id];
const put = (server, id, patch) => server.post({ op: 'item', id, patch });
const viewer = (page) => page.locator('[data-viewer]');

/** What is found, once the grid has it. */
async function found(page, q) {
	await find(page, '요소').fill(q);
	await until(`the address has "${q}"`, async () => (await at(page, 'q')) === q);
	return tiles(page);
}
const termLine = (page) => page.locator('[data-terms-found]');

/** What the page copies goes to window.copied; with `works` false, the browser does not let it copy. */
const clipboard = (page, works = true) =>
	page.addInitScript((works) => {
		Object.defineProperty(navigator, 'clipboard', {
			value: { writeText: async (s) => (works ? void (window.copied = s) : Promise.reject(new Error('no'))) }
		});
		if (!works) document.execCommand = () => false;
	}, works);
/** Pressed, it copies just this, says so where it is, and nowhere else. */
async function copies(page, button, text) {
	await page.evaluate(() => (window.copied = undefined));
	await button.click();
	assert.equal(await until('something is copied', () => page.evaluate(() => window.copied)), text);
	await page.getByRole('status').filter({ hasText: /^복사했습니다$/ }).first().waitFor({ state: 'attached' });
	assert.equal(await page.locator('[data-sonner-toast]').count(), 0);
}

/** The columns of the first group's grid, and where a tile is in the window. */
const columns = (page) => page.locator('[data-grid] [data-tile]').first().evaluate((x) => getComputedStyle(x.parentElement).gridTemplateColumns.split(' ').length);
const placeOf = (page, id) =>
	tile(page, id).evaluate((x) => {
		const { left, top, width } = x.getBoundingClientRect();
		return { left, top, width };
	});
const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1, `${what}: ${a} and ${b}`);
/** A key held down: the press, then what the keyboard goes on sending. */
async function hold(page, key, times = 4) {
	for (let i = 0; i < times; i++) await page.keyboard.down(key);
	await page.keyboard.up(key);
}
/** The saves the page sends from now on. */
function saves(page) {
	const sent = [];
	page.on('request', (r) => r.method() === 'POST' && r.url().endsWith('/api/board') && sent.push(r.postDataJSON()));
	return sent;
}

export function lookTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(`${engine}: 찾기 · 복사 · 자리`, { concurrency: 3 }, () => {
		before(h.open);
		after(h.close);

		// --- 찾기 ---
		it('찾기: an element is found by the word as it is said, and by its other names', async ({ go }) => {
			const page = await go('?v=library');
			const plain = await found(page, '입자');
			assert.ok(plain.length > 1);
			assert.deepEqual(await found(page, '입자들이'), plain);
			assert.deepEqual(await found(page, '파티클'), plain);
		});

		it('찾기: of two words both are there, in whatever order', async ({ go }) => {
			const page = await go('?v=library');
			const lens = await found(page, '렌즈');
			const both = await found(page, '열화상 렌즈');
			assert.ok(both.length > 0 && both.length < lens.length, `${both.length} of ${lens.length}`);
			assert.ok(both.every((id) => lens.includes(id)));
			assert.deepEqual(await found(page, '렌즈 열화상'), both);
		});

		it('찾기: the glossary’s names are over the elements, and open there without the page read anew', async ({ go }) => {
			const page = await go('?v=library');
			await page.evaluate(() => (window.same = true));
			await found(page, '파티클');
			const term = termLine(page).getByRole('link', { name: '입자 시스템', exact: true });
			await term.waitFor();
			assert.ok((await termLine(page).getByRole('link').count()) <= 4);
			await term.click();
			await until('the glossary is open at it', async () => (await at(page, 'v')) === 'terms' && (await at(page, 'term')));
			await page.locator('li').getByText('입자 시스템', { exact: true }).first().waitFor();
			assert.equal(await page.evaluate(() => window.same), true);
		});

		it('찾기: with no element, a term is found by what is said of it; with neither, that is said', async ({ go }) => {
			const page = await go('?v=library');
			assert.deepEqual(await found(page, '시퀀스로 짜인다'), []);
			await termLine(page).getByRole('link', { name: '스크롤리텔링' }).waitFor();
			assert.deepEqual(await found(page, '없는말입니다'), []);
			await page.getByText('조건에 맞는 요소가 없습니다').waitFor();
			await termLine(page).waitFor({ state: 'detached' });
		});

		it('찾기: / is the field of the tab, and the 시안 tab dims what does not match, each study in its place', async ({ go }) => {
			const page = await go('?v=library');
			await page.keyboard.press('/');
			await page.keyboard.type('다발');
			assert.equal(await find(page, '요소').inputValue(), '다발');
			await page.getByRole('tab', { name: /^시안/ }).click();
			const cards = () =>
				page.locator('[data-study-card]').evaluateAll((l) => l.map((x) => [x.dataset.studyCard, x.lastElementChild.classList.contains('opacity-25')]));
			await until('one text for both tabs', async () => (await find(page, '시안').inputValue()) === '다발');
			const dimmed = await until('some are dimmed', async () => {
				const all = await cards();
				return all.some(([, dim]) => dim) && all;
			});
			assert.ok(dimmed.some(([slug, dim]) => slug === 'r3-ensemble' && !dim));
			await page.locator('body').press('/');
			await page.keyboard.press('ControlOrMeta+a');
			await page.keyboard.type('없는말입니다');
			await page.locator('[data-none-found]').waitFor();
			await page.getByRole('button', { name: '찾는 말 지우기' }).press('Enter');
			await page.locator('[data-none-found]').waitFor({ state: 'detached' });
			const all = await cards();
			assert.deepEqual(all.map(([slug]) => slug), dimmed.map(([slug]) => slug));
			assert.ok(all.every(([, dim]) => !dim));
			await until('the keyboard has gone on', () => page.evaluate(() => document.activeElement !== document.body));
		});

		it('찾기: the glossary goes by the same words', async ({ go }) => {
			const page = await go('?v=terms');
			await find(page, '용어').fill('파티클을');
			await page.locator('li').getByText('입자 시스템', { exact: true }).first().waitFor();
		});

		it('찾기: on a phone the field ends with a button that empties it and gives the row back', async ({ go }) => {
			const page = await go('?v=library');
			await page.setViewportSize({ width: 390, height: 844 });
			for (const what of ['요소', '시안']) {
				await page.getByRole('tab', { name: new RegExp(`^${what}`) }).click();
				const button = page.getByRole('button', { name: `${what} 찾기` });
				await button.click();
				await find(page, what).fill('다발');
				await until('it is looked for', async () => (await at(page, 'q')) === '다발');
				await page.getByRole('button', { name: '찾기 닫기' }).click();
				await find(page, what).waitFor({ state: 'detached' });
				await until('nothing is looked for', async () => (await at(page, 'q')) === null);
				await until('the keyboard is back where it came from', () => button.evaluate((x) => x === document.activeElement));
			}
		});

		// --- A name and its address ---
		it('복사: a number, a study and a term, each with the address that opens it', async ({ go, context, server }) => {
			const page = await context.newPage();
			await clipboard(page);
			await go('?v=library&sel=e1-points:2', page);
			const board = server.base + BOARD;
			const chip = page.locator('[data-note-host] [data-handle]');
			const name = (await chip.innerText()).trim();
			assert.match(name, /^E1-\d+$/);
			await copies(page, chip, `${name} — ${board}?v=library&sel=e1-points:2`);
			await go('?v=studies&s=e1-points-v2', page);
			await copies(page, page.locator('[data-study-panel] [data-copy-link]').first(), `E1 v2 점이 하는 일 — ${board}?v=studies&s=e1-points-v2`);
			await go('?v=terms', page);
			await copies(page, page.getByRole('button', { name: /^스크롤리텔링.* 주소 복사$/ }), `스크롤리텔링(Scrollytelling) — ${board}?v=terms&term=scrollytelling`);
		});

		it('버린 것: a study has the name of its tab, and no line is cut on a phone', async ({ go, server }) => {
			for (const id of ['e1-points-v2', 'e2-film', 'r5-emblems-v5', 'e3-strata:1']) await put(server, id, { bucket: 'drop' });
			const page = await go('?v=dropped');
			const rows = page.locator('[data-dropped-view] li');
			await rows.filter({ hasText: 'E1 v2 점이 하는 일' }).waitFor();
			assert.match(await rows.last().innerText(), /^E3-1 .+\nE3 사진의 층/);
			for (const [width, height] of [[1440, 900], [870, 810], [390, 844]]) {
				await page.setViewportSize({ width, height });
				assert.deepEqual(await rows.evaluateAll((l) => l.flatMap((li) => [...li.querySelectorAll('span')].filter((x) => x.innerText && (x.scrollWidth > x.clientWidth + 1 || getComputedStyle(x).textOverflow === 'ellipsis') && getComputedStyle(x).display !== 'inline').map((x) => x.innerText))), []);
			}
		});

		it('복사: in the live view and 하나씩 too, where the copied address opens the element', async ({ go, context }) => {
			const page = await context.newPage();
			await clipboard(page);
			await go('?v=library&sel=e1-points:2', page);
			await tile(page, 'e1-points:2').dblclick();
			const chip = viewer(page).locator('[data-handle]');
			const name = (await chip.innerText()).trim();
			await chip.click();
			const line = await until('it is copied', () => page.evaluate(() => window.copied));
			assert.ok(line.startsWith(`${name} — http`));
			const there = await context.newPage();
			await go(line.slice(line.indexOf(BOARD)), there);
			await until('the element is selected there', async () => (await tile(there, 'e1-points:2').getAttribute('aria-selected')) === 'true');
			await go('?v=triage&sel=e1-points:2', page);
			await page.evaluate(() => (window.copied = undefined));
			await page.locator('[data-note-host] [data-handle]').click();
			assert.equal(await until('it is copied', () => page.evaluate(() => window.copied)), line);
		});

		it('복사: a site, an effect and a canvas', async ({ go, context, server }) => {
			const page = await context.newPage();
			await clipboard(page);
			await go(REFS, page);
			const row = page.locator('[data-ref][aria-current="true"]');
			const slug = await row.getAttribute('data-ref');
			const site = await page.locator('[data-judged] h2').innerText();
			await page.locator('[data-judged] [data-copy-link]').click();
			const line = await until('it is copied', () => page.evaluate(() => window.copied));
			assert.ok(line.startsWith(`${site} — ${server.base}${REFS}?`), line);
			assert.equal(new URL(line.split(' — ').at(-1)).searchParams.get('ref'), slug);
			await go(`${REFS}?v=effects`, page);
			await copies(page, page.locator('#e13 [data-copy-link]'), `13 ${(await page.locator('#e13 h3').innerText()).replace(/^13\s*/, '')} — ${server.base}${REFS}?v=effects#e13`);
			await page.route('**/refs/taste/**', (r) =>
				r.request().url().endsWith('index.json')
					? r.fulfill({ json: { canvases: [{ slug: 'one', title: 'One', source: '', feels: '', dir: 'one', values: [], pieces: [], updated: '' }] } })
					: r.fulfill({ contentType: 'text/html', body: '' })
			);
			await go('/sites/betlab/taste/', page);
			await page.locator('[data-copy-link]').click();
			const lines = (await until('it is copied', () => page.evaluate(() => (window.copied?.includes('taste') ? window.copied : '')))).split('\n');
			assert.equal(lines.length, 2);
			assert.match(lines[0], /^one — http.*\/taste\/\?ref=one$/);
			assert.match(lines[1], /one/);
		});

		it('복사: where the browser does not allow it, that is said in its place', async ({ go, context }) => {
			const page = await context.newPage();
			await clipboard(page, false);
			await go('?v=library&sel=e1-points:2', page);
			await page.locator('[data-note-host] [data-handle]').click();
			await page.locator('[data-note-host]').getByText('이 브라우저에서는 복사할 수 없습니다').waitFor();
		});

		// --- The panel beside the elements ---
		it('요소: the panel is there before anything is picked, and picking moves nothing', async ({ go }) => {
			const page = await go('?v=library');
			const panel = page.getByRole('complementary', { name: '고른 요소' });
			await panel.getByText('고른 요소가 없습니다').waitFor();
			const id = (await tiles(page))[3];
			const was = [await columns(page), await placeOf(page, id)];
			await tile(page, id).click();
			await panel.locator('[data-note-host]').waitFor();
			assert.deepEqual([await columns(page), await placeOf(page, id)], was);
			await page.keyboard.press('Escape');
			await panel.getByText('고른 요소가 없습니다').waitFor();
			assert.deepEqual([await columns(page), await placeOf(page, id)], was);
		});

		it(
			'요소: where the panel comes with the pick, the one picked stays as high as it was, and a double press opens it',
			async ({ go }) => {
				const page = await go('?v=library');
				assert.equal(await page.getByRole('complementary', { name: '고른 요소' }).count(), 0);
				const id = (await tiles(page))[70];
				await tile(page, id).evaluate((x) => x.scrollIntoView({ block: 'center' }));
				await sleep(200);
				const wide = await columns(page);
				const was = await placeOf(page, id);
				await tile(page, id).click();
				await page.locator('[data-note-host]').waitFor();
				assert.ok((await columns(page)) < wide);
				near((await placeOf(page, id)).top, was.top, 'its height as the panel comes');
				await sleep(700);
				await page.keyboard.press('Escape');
				await until('the columns are back', async () => (await columns(page)) === wide);
				near((await placeOf(page, id)).top, was.top, 'its height as the panel goes');
				const { left, top } = await placeOf(page, id);
				await page.mouse.dblclick(left + 20, top + 20);
				await viewer(page).waitFor();
				assert.equal(await at(page, 'sel'), id);
				const handle = (await tile(page, id).textContent()).match(/[A-Z]\d*(?: ?v\d+)?-\d+/)[0];
				assert.equal((await viewer(page).locator('[data-handle]').innerText()).trim(), handle);
			},
			{ viewport: { width: 870, height: 810 } }
		);

		// --- 시안: the filter ---
		it('시안: the filter picked last is there again, unless the address says otherwise', async ({ go, server }) => {
			await put(server, 'e1-points', { bucket: 'landing' });
			const page = await go('?v=studies');
			const kind = (k) => page.locator(`[data-kind="${k}"]`);
			const on = (k) => until(`${k} is on`, async () => (await kind(k).getAttribute('aria-pressed')) === 'true');
			await kind('landing').click();
			await on('landing');
			await go('', page);
			await on('landing');
			await until('the address says it too', async () => (await at(page, 'only')) === 'landing');
			await go('?v=studies', page);
			await on('all');
			await go('?only=none', page);
			await on('none');
		});

		// --- 효과 ---
		it('효과: the address of a discarded one says so, and brings it back', async ({ go, server }) => {
			const page = await go(`${REFS}?v=effects`);
			const id = await page.locator('#e13').getAttribute('data-effect');
			await put(server, id, { bucket: 'drop' });
			await page.goto('about:blank');
			await go(`${REFS}?v=effects#e13`, page);
			const line = page.locator('[data-dropped-line]');
			await line.getByText(/^버린 효과입니다: 13 /).waitFor();
			assert.ok(
				await line.evaluate((x) => {
					const { left, right, top, bottom } = x.getBoundingClientRect();
					return x.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
				}),
				'it is in sight'
			);
			assert.equal(await page.locator('#e13').count(), 0);
			await line.locator('[data-bring-back]').press('Enter');
			await page.locator('#e13').waitFor();
			await line.waitFor({ state: 'detached' });
			await until('the keyboard is on its card', () => page.evaluate(() => !!document.activeElement.closest('#e13')));
			await until('it is saved', async () => !(await itemOf(server, id)).bucket);
		});

		it('효과: rated, noted, discarded and taken back', async ({ go, server }) => {
			const page = await go(`${REFS}?v=effects`);
			const card = page.locator('#e13');
			const id = await card.getAttribute('data-effect');
			await card.getByRole('button', { name: /좋아요/ }).click();
			await until('it is liked', async () => (await itemOf(server, id))?.like === 1);
			await card.getByRole('button', { name: /메모$/ }).click();
			await card.locator('textarea').waitFor();
			await page.keyboard.type('흐름으로');
			await page.keyboard.press('Escape');
			await until('the note is saved', async () => (await itemOf(server, id)).note === '흐름으로');
			await card.locator('[data-drop]').click();
			await card.waitFor({ state: 'detached' });
			await until('it is discarded', async () => (await itemOf(server, id)).bucket === 'drop');
			await page.locator('[data-undo]').click();
			await card.waitFor();
			await until('it is back, as it was', async () => {
				const { bucket, like, note } = await itemOf(server, id);
				return !bucket && like === 1 && note === '흐름으로';
			});
		});

		// --- A key held down ---
		it('a key held down: 좋아요 counts once, on an element and on a study', async ({ go, server }) => {
			const page = await go('?v=library');
			await tile(page, 'e1-points:2').click();
			const sent = saves(page);
			await hold(page, '+');
			await until('it is liked', async () => (await itemOf(server, 'e1-points:2'))?.like === 1);
			await go('?v=studies&s=e1-points', page);
			await page.locator('[data-study-card="e1-points"] [data-cell]').focus();
			await hold(page, '-');
			await until('it is disliked', async () => (await itemOf(server, 'e1-points'))?.like === -1);
			await sleep(400);
			assert.deepEqual(sent.map((op) => op.id), ['e1-points:2', 'e1-points']);
		});

		it('a key held down: 버림 on 참고 discards one', async ({ go, server }) => {
			const page = await go(REFS);
			const dropped = async () => Object.values((await server.read()).items).filter((x) => x.bucket === 'drop').length;
			await page.locator('[data-discard]').focus();
			await hold(page, 'Enter');
			await until('one is discarded', async () => (await dropped()) === 1);
			await sleep(400);
			assert.equal(await dropped(), 1);
			await go(`${REFS}?v=effects`, page);
			await page.locator('[data-drop]').first().focus();
			await hold(page, 'Enter');
			await until('one more is discarded', async () => (await dropped()) === 2);
			await sleep(400);
			assert.equal(await dropped(), 2);
		});

		it('참고: a key does nothing until the marks have been read', async ({ context, server }) => {
			const page = await context.newPage();
			let read;
			const held = new Promise((done) => (read = done));
			await page.route(API, async (r) => (r.request().method() === 'GET' && (await held), await r.continue()));
			await page.goto(server.base + REFS);
			const row = page.locator('[data-ref][aria-current="true"]');
			await row.waitFor({ state: 'attached' });
			const first = await row.getAttribute('data-ref');
			await page.keyboard.press('ArrowRight');
			await page.keyboard.press('+');
			await sleep(300);
			assert.equal(await row.getAttribute('data-ref'), first);
			read();
			await until('then it moves', async () => (await page.keyboard.press('ArrowRight'), (await row.getAttribute('data-ref')) !== first));
			assert.deepEqual((await server.read()).items, {});
		});

		// --- 하나씩 ---
		it('하나씩: it begins with the element it is entered from, though that has its bucket', async ({ go, server }) => {
			await put(server, 'e1-points:2', { bucket: 'landing' });
			const page = await go('?v=library&sel=e1-points:2');
			const name = (await page.locator('[data-note-host] [data-handle]').innerText()).trim();
			await page.getByRole('radio', { name: /하나씩/ }).click();
			await until('하나씩 is open', async () => (await at(page, 'v')) === 'triage');
			const shown = page.locator('[data-note-host] [data-handle]');
			await until('it is the one', async () => (await shown.innerText()).trim() === name);
			assert.match(await query(page), /sel=e1-points:2/);
		});
	});
}
