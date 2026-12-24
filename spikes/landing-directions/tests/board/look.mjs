// What the hub's pages have in common, in both engines: 찾기 by the words a person says, a name copied with the address
// that opens it, a grid that stays where it is under the hand, and a key held down that counts once.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { BOARD, harness, sleep, STILL, timedPresses, TOGETHER, until } from './lib.mjs';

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
/** What it copies, pressed. */
async function copied(page, button) {
	await page.evaluate(() => (window.copied = undefined));
	await button.click();
	return until('something is copied', () => page.evaluate(() => window.copied));
}
/** Pressed, it copies just this, says so where it is, and nowhere else. */
async function copies(page, button, text) {
	assert.equal(await copied(page, button), text);
	await page.getByRole('status').filter({ hasText: /^복사했습니다$/ }).first().waitFor({ state: 'attached' });
	assert.equal(await page.locator('[data-sonner-toast]').count(), 0);
}

/** The study in the panel in the live view, moved from its top by these keys, each to the place it says (in screens of the layout shown). */
async function liveAt(page, moves) {
	await page.locator('[data-flow-study]').click();
	const head = viewer(page).locator('[data-playhead]');
	await viewer(page).locator('[data-moment]').waitFor();
	for (const [key, place] of moves) {
		await viewer(page).locator('[data-track]').press(key);
		await until(`it stands at ${place}`, async () => Math.abs(Number(await head.getAttribute('data-pos')) - place) < 0.02);
	}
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
/** What each of them changed, in the order they went. */
const said = (sent) => sent.map(({ patch }) => patch.bucket ?? patch.like);
/** What is pressed on the page and is under 24px high (with the room around it that a press takes in too). */
const small = (page) =>
	page.evaluate(() =>
		[...document.querySelectorAll('a[href], button, input, textarea, [role="checkbox"], [role="slider"]')]
			.filter((x) => x.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
			.flatMap((x) => {
				const around = getComputedStyle(x, '::after');
				const more = around.position === 'absolute' ? Math.max(0, -parseFloat(around.top)) + Math.max(0, -parseFloat(around.bottom)) : 0;
				const high = Math.max(x.getBoundingClientRect().height + (more || 0), x.closest('label')?.getBoundingClientRect().height ?? 0);
				return high && high < 23.5 ? [`${(x.innerText || x.getAttribute('aria-label') || x.tagName).trim().slice(0, 40)}: ${high.toFixed(1)}`] : [];
			})
	);
/** Text of the page under 12px that is not a number (a count, or a key's). */
const tiny = (page) =>
	page.evaluate(() =>
		[...document.querySelectorAll('body *')]
			.filter((x) => parseFloat(getComputedStyle(x).fontSize) < 12 && x.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
			.flatMap((x) => [...x.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && /[^\d\s/+·%.]/.test(n.data)).map((n) => n.data.trim()))
	);
/** Words without the spaces between them (a name's are of a kind that does not break). */
const words = async (l) => (await l.innerText()).replace(/[\s\u2060]+/g, '');

export function lookTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(`${engine}: 찾기 · 복사 · 자리`, { concurrency: TOGETHER }, () => {
		before(h.open);
		after(h.close);

		// --- 찾기 ---
		it('찾기: an element is found by the word as it is said, and by its other names', async ({ go }) => {
			const page = await go('?v=library');
			const plain = await found(page, '입자');
			assert.ok(plain.length > 1);
			assert.deepEqual(await found(page, '입자들이'), plain);
			assert.deepEqual(await found(page, '파티클'), plain);
			const window = await found(page, '창을');
			const all = await found(page, '창');
			assert.ok(window.length > 10 && window.every((id) => all.includes(id)), `${window.length} of ${all.length}`);
		});

		it('찾기: a text longer than an address holds is cut, also when an address brings it', async ({ go }) => {
			const page = await go(`?v=library&q=${encodeURIComponent('가나다 '.repeat(300))}`);
			assert.equal((await find(page, '요소').inputValue()).length, 100);
			await until('the address is no longer', async () => (await at(page, 'q')).length <= 100);
			await find(page, '요소').press('End');
			await page.keyboard.type('라마바');
			assert.equal((await find(page, '요소').inputValue()).length, 100);
			await page.reload();
			await page.getByText('조건에 맞는 요소가 없습니다').waitFor();
			for (const [tab, what] of [['specs', '시안'], ['terms', '용어']]) {
				await go(`?v=${tab}`, page);
				await find(page, what).fill('가'.repeat(99));
				await find(page, what).press('End');
				await page.keyboard.type('나다');
				assert.equal((await find(page, what).inputValue()).length, 100, what);
			}
		});

		it('찾기: an element is found by the name the 시안 tab has its study by', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points');
			const name = (await page.locator('[data-study-panel] h2').innerText()).replace(/\s+/g, ' ').replace(/^E1 ?/, '');
			await go('?v=library', page);
			const all = await tiles(page);
			const own = all.filter((id) => id.startsWith('e1-points:'));
			const named = await found(page, name);
			assert.ok(own.length > 1 && own.every((id) => named.includes(id)), `${name}: ${named}`);
			assert.ok(named.length < all.length / 2, `${name}: ${named.length} of ${all.length}`);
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

		it('찾기: / is the field of the 시안 tab with no study left too', async ({ go, server }) => {
			const page = await go('?v=studies');
			const slugs = await page.locator('[data-study-card], [data-version-pick]').evaluateAll((l) => [...new Set(l.map((x) => x.dataset.versionPick ?? x.dataset.studyCard))]);
			for (const slug of slugs) await put(server, slug, { bucket: 'drop' });
			await go('?v=studies&s=e1-points', page);
			await page.getByText('모든 시안을 버렸습니다').waitFor();
			await page.keyboard.press('/');
			await until('the field has the keyboard', () => find(page, '시안').evaluate((x) => x === document.activeElement));
		});

		it('찾기: the glossary goes by the same words', async ({ go }) => {
			const page = await go('?v=terms');
			await find(page, '용어').fill('파티클을');
			await page.locator('li').getByText('입자 시스템', { exact: true }).first().waitFor();
		});

		it('용어 사전: a thumbnail is a picture until it is pointed at or has the keyboard, and its recording plays while it does', async ({ context, go, record }) => {
			const thumbs = (page) => page.getByTitle(/로 가기$/);
			// A picture that is not on this machine leaves its plate empty, with no sign of a broken one.
			const bare = await go('?v=terms');
			await until('no picture is there', async () => (await thumbs(bare).locator('img').count()) === 0);
			const page = await context.newPage();
			await page.route('**/specs/media/**/*.jpg', (r) => r.fulfill({ path: STILL }));
			await go('?v=terms', page);
			// As many videos as there are thumbnails hold WebKit still for seconds when they go (at a search, or to another tab).
			assert.ok((await thumbs(page).locator('img').count()) > 100);
			assert.equal(await thumbs(page).locator('video').count(), 0);
			const [one, two] = [0, 1].map((i) => thumbs(page).nth(i));
			for (const thumb of [one, two]) record(new URL(await thumb.locator('img').getAttribute('src'), page.url()).pathname.replace(/jpg$/, 'mp4'));
			const video = (thumb, ask) => thumb.locator('video').evaluate(ask);
			await one.hover();
			await until('it plays', () => video(one, (v) => !v.paused && v.currentTime > 0));
			await two.focus();
			await until('the one with the keyboard plays too', () => video(two, (v) => !v.paused && v.currentTime > 0));
			await page.mouse.move(0, 0);
			await until('the one that was left is back at its start', () => video(one, (v) => v.paused && v.currentTime === 0));
			assert.equal(await video(two, (v) => v.paused), false);
			await two.blur();
			await until('so is the other', () => video(two, (v) => v.paused && v.currentTime === 0));
			// One left before its video was there does not begin to play once it is.
			const left = await thumbs(page).nth(2).evaluate(async (thumb) => {
				thumb.focus();
				thumb.blur();
				await new Promise((done) => setTimeout(done, 200));
				return thumb.querySelector('video').paused;
			});
			assert.equal(left, true);
		});

		it('용어 사전: the long list scrolls in its own box, and the page is as long as the window', async ({ go }) => {
			const page = await go('?v=terms');
			await until('the list is longer than its box', () =>
				page.evaluate(() => [...document.querySelectorAll('[role=tabpanel] *')].some((x) => x.checkVisibility() && getComputedStyle(x).overflowY === 'auto' && x.scrollHeight > 3 * x.clientHeight))
			);
			assert.equal(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 0);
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
				// The same with nothing typed, pressed and from the keyboard.
				const close = page.getByRole('button', { name: '찾기 닫기' });
				for (const shut of [() => close.click(), () => close.press('Enter')]) {
					await button.click();
					await until('the field has the keyboard', () => find(page, what).evaluate((x) => x === document.activeElement));
					await shut();
					await find(page, what).waitFor({ state: 'detached' });
					await until('the keyboard is back where it came from', () => button.evaluate((x) => x === document.activeElement));
				}
				// Left empty for something else, it goes by itself.
				await button.click();
				await until('the field has the keyboard', () => find(page, what).evaluate((x) => x === document.activeElement));
				await page.getByRole('tab', { name: new RegExp(`^${what}`) }).focus();
				await find(page, what).waitFor({ state: 'detached' });
			}
		});

		it('찾기: on a phone the field stays while its text is written anew, also when an address brought it', async ({ go }) => {
			const page = await go('?v=library');
			await page.setViewportSize({ width: 390, height: 844 });
			for (const [tab, what] of [['library', '요소'], ['studies', '시안']]) {
				await go(`?v=${tab}&q=${encodeURIComponent('다발')}`, page);
				await find(page, what).click();
				await find(page, what).press('ControlOrMeta+a');
				await page.keyboard.press('Backspace');
				await until('nothing is looked for', async () => (await at(page, 'q')) === null);
				await page.keyboard.type('입자');
				await until('the new text is', async () => (await at(page, 'q')) === '입자');
				await find(page, what).fill('');
				// (what the field is told when the window goes behind another: it is still the one the keyboard is in)
				await find(page, what).evaluate((x) => x.dispatchEvent(new FocusEvent('focusout', { bubbles: true })) && new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
				assert.ok(await find(page, what).isVisible(), what);
				await page.getByRole('tab', { name: new RegExp(`^${what}`) }).focus();
				await find(page, what).waitFor({ state: 'detached' });
			}
		});

		// --- A name and its address ---
		it('복사: a number, a study and a term, each with what it is and the address that opens it', async ({ go, context, server }) => {
			const page = await context.newPage();
			await clipboard(page);
			await go('?v=library&sel=e1-points:2', page);
			const board = server.base + BOARD;
			const chip = page.locator('[data-note-host] [data-handle]');
			const name = (await chip.innerText()).trim();
			assert.match(name, /^E1-\d+$/);
			const title = await page.locator('[data-note-host] h2').innerText();
			await copies(page, chip, `${name} ${title} — ${board}?v=library&sel=e1-points:2`);
			await go('?v=studies&s=e1-points-v2', page);
			await copies(page, page.getByRole('button', { name: /^E1 v2 .* 주소 복사$/ }), `E1 v2 점이 하는 일 — ${board}?v=studies&s=e1-points-v2`);
			await go('?v=terms', page);
			await copies(page, page.getByRole('button', { name: /^스크롤리텔링.* 주소 복사$/ }), `스크롤리텔링(Scrollytelling) — ${board}?v=terms&term=scrollytelling`);
		});

		it('복사: a scene wherever it is listed, by its number or its place, and the address opens the study at it', async ({ go, context, server }) => {
			const page = await context.newPage();
			await clipboard(page);
			const board = server.base + BOARD;
			await go('?v=studies&s=b3-cinematic-v9', page);
			const panel = page.locator('[data-study-panel]');
			// An element of its own, by its number.
			const element = await copied(page, panel.getByRole('button', { name: 'B3v9-1 주소 복사' }));
			assert.match(element, /^B3v9-1 \S/);
			assert.equal(element.split(' — ').at(-1), `${board}?v=library&sel=b3-cinematic-v9:1`);
			// Another scene, by how far down the page it is.
			const row = panel.locator('[data-scenes] li').nth(2);
			const title = await row.locator('[data-scene]').innerText();
			await row.hover();
			const scene = await copied(page, row.locator('[data-copy-link]'));
			const place = /^B3v9@(\d+\.\d\d) /.exec(scene)?.[1];
			assert.equal(scene, `B3v9@${place} ${title} — ${board}?v=studies&s=b3-cinematic-v9&at=${place}`);
			// Both are the same on the 비교 tab.
			await go('?v=compare&of=e1-points-v3,b3-cinematic-v9', page);
			const beside = page.locator('[data-about="b3-cinematic-v9"] li');
			for (const line of [element, scene]) {
				const one = beside.filter({ hasText: line.slice(line.indexOf(' ') + 1, line.lastIndexOf(' — ')) });
				await one.hover();
				assert.equal(await copied(page, one.locator('[data-copy-link]')), line);
			}
			// Opened, also where the panel is under a press: the recording stands there, and the scene is named.
			for (const [width, height] of [[1440, 900], [870, 810], [390, 844]]) {
				const there = await context.newPage();
				await there.setViewportSize({ width, height });
				await go(scene.slice(scene.indexOf(BOARD)), there);
				const shown = there.locator(`${width < 1000 ? '[role="dialog"] ' : ''}[data-scene-shown]`);
				await until(`it is the scene shown, ${width}`, async () => (await words(shown)) === `B3v9@${place}${title}`.replace(/\s+/g, ''));
				await until(`its recording stands there, ${width}`, () => there.locator('[data-study-panel] video').evaluate((v) => v.paused && !v.seeking && v.currentTime > 2.5));
				assert.equal(await at(there, 'at'), place);
				await there.close();
			}
		});

		it('복사: several elements, a line each; and in the live view the moment it stands at', async ({ go, context, server }) => {
			const page = await context.newPage();
			await clipboard(page);
			const board = server.base + BOARD;
			await go('?v=library&sel=e1-points:2', page);
			await tile(page, 'e1-points:4').click({ modifiers: ['Shift'] });
			const lines = (await copied(page, page.getByRole('button', { name: '3개 주소 복사' }))).split('\n');
			assert.deepEqual(lines.map((l) => l.replace(/ \S.* — /, ' … — ')), [2, 3, 4].map((n) => `E1-${n} … — ${board}?v=library&sel=e1-points:${n}`));
			await tile(page, 'e1-points:3').dblclick();
			const moment = viewer(page).locator('[data-moment]');
			const place = await until('it stands somewhere', async () => /^\d+\.\d\d$/.exec((await moment.innerText()).trim())?.[0]);
			const title = lines[1].slice(5, lines[1].lastIndexOf(' — '));
			assert.equal(await copied(page, moment), `E1@${place} ${title} — ${board}?v=studies&s=e1-points&at=${place}`);
		});

		it(
			'복사: the place the live view stands at has the name of the scene its address opens at, in a version that goes through the scenes of another too',
			async ({ go, context }) => {
				const page = await context.newPage();
				await clipboard(page);
				await go('?v=studies&s=b3-cinematic-v9', page);
				// (its own scene, which the bar marks all the way down, begins further down)
				await liveAt(page, [['Shift+ArrowRight', 1], ['Shift+ArrowRight', 2]]);
				const line = await copied(page, viewer(page).locator('[data-moment]'));
				const [, title] = /^B3v9@2\.00 (.+) — .+\?v=studies&s=b3-cinematic-v9&at=2\.00$/.exec(line) ?? assert.fail(line);
				await go(line.slice(line.indexOf(BOARD)), page);
				await until(`it opens at "${title}"`, async () => (await words(page.locator('[data-scene-shown] p'))) === title.replace(/\s+/g, ''));
			},
			{ reducedMotion: 'reduce' }
		);

		it(
			'복사: from the live view on a phone, the place of the same scene on the desktop page',
			async ({ go, context }) => {
				const page = await context.newPage();
				await clipboard(page);
				await go('?v=studies&s=e1-points-v3&at=0.50', page);
				// (the same number is another scene there)
				await liveAt(page, [['End', 10.87], ['Shift+ArrowLeft', 9.87], ['Shift+ArrowLeft', 8.87]]);
				const slider = viewer(page).getByRole('slider');
				const [, name, title] = await until('it says which scene it is at', async () => /^\d+\.\d\d화면, (E1v3-7) (.+)$/.exec(await slider.getAttribute('aria-valuetext')));
				const line = await copied(page, viewer(page).locator('[data-moment]'));
				const [, place] = /\?v=studies&s=e1-points-v3&at=(\d+\.\d\d)$/.exec(line) ?? assert.fail(line);
				assert.ok(line.startsWith(`E1v3@${place} ${title} — `), line);
				await page.setViewportSize({ width: 1440, height: 900 });
				await go(line.slice(line.indexOf(BOARD)), page);
				await until(`it opens at ${name}`, async () => (await page.locator('[data-scene-shown] button').innerText()).trim() === name);
			},
			{ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } }
		);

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
			const title = await page.locator('[data-note-host] h2').innerText();
			await tile(page, 'e1-points:2').dblclick();
			const chip = viewer(page).locator('[data-handle]');
			const name = (await chip.innerText()).trim();
			const line = await copied(page, chip);
			assert.ok(line.startsWith(`${name} ${title} — http`), line);
			const there = await context.newPage();
			await go(line.slice(line.indexOf(BOARD)), there);
			await until('the element is selected there', async () => (await tile(there, 'e1-points:2').getAttribute('aria-selected')) === 'true');
			await go('?v=triage&sel=e1-points:2', page);
			assert.equal(await copied(page, page.locator('[data-note-host] [data-handle]')), line);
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

		it('a study has one name: on its card, over its elements, in the live view, in 하나씩 and in the copied list', async ({ go, context, server }) => {
			await put(server, 'e2-film', { like: 1 });
			const page = await context.newPage();
			await clipboard(page);
			await go('?v=studies&s=e2-film', page);
			const name = await words(page.locator('[data-study-panel] h2'));
			assert.match(name, /^E2./);
			await go('?v=library&sel=e2-film:1', page);
			// (there with what the study is, which its card has under the name)
			const said = `${name}—`;
			assert.ok((await words(page.locator('[data-study-row="e2-film"]'))).startsWith(said));
			await page.getByRole('button', { name: '더 보기' }).click();
			await page.getByRole('menuitem', { name: '지금까지의 선택을 글로 복사' }).click();
			const list = (await until('it is copied', () => page.evaluate(() => window.copied))).replace(/[\s\u2060*]+/g, '');
			assert.ok(list.includes(`-${said}`), said);
			await tile(page, 'e2-film:1').dblclick();
			await viewer(page).locator('[data-handle]').waitFor();
			assert.ok((await words(viewer(page))).includes(said));
			await go('?v=triage&sel=e2-film:1', page);
			await page.locator('[data-note-host] [data-handle]').waitFor();
			assert.ok((await words(page.locator('[data-note-host]'))).includes(said));
			await go('?v=library&g=study&sel=e2-film:1', page);
			await page.locator('[data-group-head]').first().waitFor();
			const heads = await Promise.all((await page.locator('[data-group-head]').all()).map(words));
			assert.ok(heads.some((x) => x.startsWith(said)), heads.join('\n'));
		});

		// --- What is pressed ---
		it('누르는 곳 · 글자: 24px high or more, and no words under 12px, on every page', async ({ go, server }) => {
			await put(server, 'e2-film', { bucket: 'drop' });
			await put(server, 'e1-points:3', { bucket: 'drop' });
			const page = await go('?v=library&sel=e1-points:3');
			await page.route('**/refs/taste/**', (r) =>
				r.request().url().endsWith('index.json')
					? r.fulfill({ json: { canvases: [{ slug: 'one', title: 'One', source: 'one.example', feels: '', dir: 'one', values: [], pieces: [], updated: '' }] } })
					: r.fulfill({ contentType: 'text/html', body: '' })
			);
			const sized = async (what) => assert.deepEqual([await small(page), await tiny(page)], [[], []], what);
			await page.locator('[data-named-line]').waitFor();
			await sized('요소, by the address of a discarded one');
			await tile(page, 'e1-points:1').click();
			await page.locator('[data-note-host]').waitFor();
			await page.keyboard.press('3');
			await page.locator('[data-undo]').waitFor();
			await sized('요소, one discarded');
			for (const at of ['?v=studies&s=e2-film', '?v=studies&s=b3-cinematic-v9&at=1.60', '?v=compare&of=e1-points,e1-points-v3', '?v=specs', '?v=terms', '?v=dropped', '/sites/betlab/taste/']) {
				await go(at, page);
				await sized(at);
			}
			for (const [at, drop] of [[REFS, '[data-discard]'], [`${REFS}?v=effects`, '[data-drop]']]) {
				await go(at, page);
				await sized(at);
				await page.locator(drop).first().click();
				await page.locator('[data-undo]').waitFor();
				await sized(`${at}, one discarded`);
			}
			await page.goto(`${server.base}/sites/betlab/brand/`);
			await page.getByRole('heading', { name: '시안에서 보기' }).waitFor();
			// (its small print is the weights of the wordmark: S 58)
			assert.deepEqual(await small(page), [], '브랜드');
		});

		it('글자: the number of an element and the days of a round are in one line within their place, with nothing over them', async ({ go, server }) => {
			await put(server, 'e2-film-v2:10', { note: '메모' });
			/** How many there are in sight, and those that are missing, go on in a second line or past the end, or are under the mark of a note. */
			const written = (page) =>
				page.evaluate(() => {
					const box = (x) => x.getBoundingClientRect();
					const seen = (what) => [...document.querySelectorAll(what)].filter((x) => x.checkVisibility());
					// (on the 시안 tab the number is a button of its own, over the tile)
					const numbers = seen('[data-tile]').map((t) => [t, t.querySelector('[data-number]') ?? t.parentElement.querySelector(':scope > * > [data-copy-link]'), t.querySelector('[data-noted]')]);
					const rounds = seen('[data-round]').flatMap((r) => (r.querySelector('b') ? [[r, r.querySelector('b + span')]] : []));
					const wrong = ([place, x, note]) => {
						if (!x?.textContent.trim() || getComputedStyle(x).fontSize !== '12px') return true;
						const [at, over] = [box(x), note && box(note)];
						return at.height > 18 || at.right > box(place).right + 0.5 || (!!over && over.left < at.right && over.top < at.bottom && over.bottom > at.top);
					};
					return { numbers: numbers.length, rounds: rounds.length, noted: seen('[data-tile] [data-noted]').length, wrong: [...numbers, ...rounds].filter(wrong).map(([place, x]) => (x ?? place).textContent.trim()) };
				});
			const page = await go('?v=studies');
			for (const [width, height] of [[1440, 900], [1180, 820], [870, 810], [390, 844], [360, 780]]) {
				await page.setViewportSize({ width, height });
				await go('?v=studies', page);
				await page.locator('[data-round]').first().waitFor();
				const studies = await written(page);
				assert.deepEqual(studies.wrong, [], `시안, ${width}`);
				assert.ok(studies.rounds > 5, `${studies.rounds} rounds, ${width}`);
				await go('?v=triage&sel=e2-film-v2:10', page);
				await page.locator('[aria-label="이웃 요소"] [data-noted]').waitFor();
				const strip = await written(page);
				assert.deepEqual(strip.wrong, [], `하나씩, ${width}`);
				assert.ok(strip.numbers > 5 && strip.noted === 1, `${strip.numbers} numbers, ${width}`);
			}
			await page.setViewportSize({ width: 1440, height: 900 });
			await go('?v=library&g=study&sel=e2-film-v2:8', page);
			await tile(page, 'e2-film-v2:10').click({ modifiers: ['Shift'] });
			await page.locator('aside [data-tile="e2-film-v2:10"] [data-noted]').waitFor();
			assert.deepEqual((await written(page)).wrong, [], '여러 개');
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
			async ({ context, go }) => {
				const { page, pressedAt } = await timedPresses(context);
				await go('?v=library', page);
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
				for (const ms of [5000, 5150]) {
					await pressedAt(ms);
					await page.mouse.click(left + 20, top + 20);
					// (a slow device gets to the second one only once the panel is there)
					await sleep(700);
				}
				await viewer(page).waitFor();
				assert.equal(await at(page, 'sel'), id);
				const handle = (await tile(page, id).textContent()).match(/[A-Z]\d*(?: ?v\d+)?-\d+/)[0];
				assert.equal((await viewer(page).locator('[data-handle]').innerText()).trim(), handle);
			},
			{ viewport: { width: 870, height: 810 } }
		);

		// --- 시안: the filter ---
		it('시안: the filter picked last is there again, unless the address says otherwise', async ({ go, server }) => {
			await put(server, 'e1-points', { bucket: 'undecided' });
			const page = await go('?v=studies');
			const kind = (k) => page.locator(`[data-kind="${k}"]`);
			const on = (k) => until(`${k} is on`, async () => (await kind(k).getAttribute('aria-pressed')) === 'true');
			await kind('undecided').click();
			await on('undecided');
			await go('', page);
			await on('undecided');
			await until('the address says it too', async () => (await at(page, 'only')) === 'undecided');
			await go('?v=studies', page);
			await on('all');
			await go('?only=none', page);
			await on('none');
			// With nothing in it, it gives way to 모두: still the one picked last, once it has something again.
			await put(server, 'e1-points', { bucket: null });
			await go('', page);
			await on('all');
			await put(server, 'e1-points', { bucket: 'undecided' });
			await go('', page);
			await on('undecided');
		});

		// --- Between a phone and a wide window ---
		it('at the widths between, nothing is cut away: the words of a spec, and what is over the tiles', async ({ go }) => {
			const page = await go('?v=specs');
			await page.locator('[data-specs-view] article li p').first().waitFor();
			for (const width of [870, 910, 960, 1024, 1100, 1157, 1240, 1300]) {
				await page.setViewportSize({ width, height: 900 });
				await sleep(100);
				const cut = await page.evaluate(() => {
					const box = document.querySelector('[data-specs-view] article').parentElement;
					const end = box.getBoundingClientRect().left + box.clientWidth;
					return [box.scrollWidth - box.clientWidth, [...box.querySelectorAll('article li p')].filter((p) => p.getBoundingClientRect().right > end || p.getBoundingClientRect().width < 200).length];
				});
				assert.deepEqual(cut, [0, 0], `스펙 ${width}`);
			}
			// (with nothing chosen; with a filter, and with two and a word, each of which adds to what is in the bar)
			for (const chosen of ['', '&bucket=landing', '&bucket=landing&style=photo-dots&q=e']) {
				await go(`?v=library${chosen}`, page);
				await page.locator('[data-result]').waitFor();
				for (const width of [870, 1060, 1100, 1249, 1250, 1280, 1340, 1440]) {
					await page.setViewportSize({ width, height: 900 });
					await sleep(100);
					const [past, folded, each] = await find(page, '요소').evaluate((x) => {
						let bar = x.parentElement;
						while (getComputedStyle(bar).overflowX !== 'auto') bar = bar.parentElement;
						const seen = (name) => !!bar.querySelector(`[aria-label^="${name}"]`)?.getClientRects().length;
						return [bar.scrollWidth - bar.clientWidth, seen('보기 설정'), ['묶기', '정렬'].map(seen)];
					});
					// (two filters and a word are more than the narrowest of these hold, folded or not)
					if (width >= 1100 || !chosen.includes('style')) assert.equal(past, 0, `요소 ${width} ${chosen}`);
					assert.deepEqual(each, [!folded, !folded], `요소 ${width} ${chosen}: one way to them`);
				}
			}
		});

		it('요소: writing in 찾기 takes the room there is, and pushes nothing out of the bar', async ({ go }) => {
			const page = await go('?v=library');
			await page.locator('[data-result]').waitFor();
			for (const width of [1440, 1280, 870]) {
				await page.setViewportSize({ width, height: 900 });
				await find(page, '요소').focus();
				await page.keyboard.type('입자');
				await sleep(400);
				const past = await find(page, '요소').evaluate((x) => {
					let bar = x.parentElement;
					while (getComputedStyle(bar).overflowX !== 'auto') bar = bar.parentElement;
					return [bar.scrollWidth - bar.clientWidth, x.getBoundingClientRect().width >= 96];
				});
				assert.deepEqual(past, [0, true], `${width}`);
				await find(page, '요소').fill('');
				await page.evaluate(() => document.activeElement.blur());
			}
		});

		it('요소: a choice that folds the bar leaves the keyboard on what stands for it; what was folded is used to its end, and unfolds after', async ({ go }) => {
			const page = await go('?v=library');
			await page.locator('[data-result]').waitFor();
			// (as wide as the bar needs with nothing chosen: a longer order is too much for it)
			await page.setViewportSize({ width: 1250, height: 900 });
			const folded = page.locator('[data-folded]');
			const order = (box) => box.locator('[data-slot="select-trigger"][aria-label="정렬"]');
			const has = (l) => l.evaluate((x) => x === document.activeElement);
			await until('it is not folded', () => folded.isHidden());
			const bar = page.locator('div:has(> [data-result])');
			const choose = async (key) => {
				for (const k of ['Enter', key, 'Enter']) {
					await page.keyboard.press(k);
					await sleep(200);
				}
			};
			await order(bar).focus();
			await choose('End');
			await until('it has folded', () => folded.isVisible());
			await until('the keyboard is on the button that holds it', () => has(folded));
			// From that button, a shorter one again.
			await page.keyboard.press('Enter');
			const settings = page.locator('[data-slot="popover-content"]');
			await settings.waitFor();
			await order(settings).focus();
			await choose('Home');
			await sleep(300);
			assert.ok(await settings.isVisible(), 'they stay open');
			assert.ok(await has(order(settings)), 'with the keyboard where it was');
			await page.keyboard.press('Escape');
			await until('it unfolds as they close', () => folded.isHidden());
			await until('and the keyboard is on the first that came out', () => has(bar.locator('[data-slot="select-trigger"]').first()));
			// Chosen by hand, it folds with no words over the header that would stay there.
			await order(bar).click();
			await page.getByRole('option').last().click();
			await until('it has folded again', () => folded.isVisible());
			await sleep(500);
			assert.equal(await page.locator('[data-slot="tooltip-content"]').count(), 0);
		});

		it('요소: 찾기 pressed while a list is open takes the keyboard, and what is typed; any other press gives it back to its button', async ({ go }) => {
			const page = await go('?v=library');
			const field = find(page, '요소');
			for (const [what, button, list] of [
				['a filter', page.getByRole('button', { name: '주제', exact: true }), page.locator('[data-slot="popover-content"]')],
				['the projects', page.locator('[data-hub-project]'), page.locator('.hub-pop')]
			]) {
				const open = async () => {
					await button.click();
					await list.waitFor();
				};
				await open();
				await field.click();
				await list.waitFor({ state: 'detached' });
				await page.keyboard.type('안개');
				assert.equal(await field.inputValue(), '안개', what);
				await field.fill('');
				await open();
				await page.locator('[data-result]').click();
				await list.waitFor({ state: 'detached' });
				await until(`the keyboard is on the button of ${what}`, () => button.evaluate((x) => x === document.activeElement));
			}
		});

		it('요소: what the keyboard comes to is not under the bar over the tiles', async ({ go }) => {
			const page = await go('?v=library');
			const row = page.locator('[data-study-row]').nth(3);
			await row.waitFor();
			for (const n of [0, 1]) {
				const button = row.getByRole('button').nth(n);
				await button.evaluate((x) => {
					document.activeElement.blur();
					scrollBy(0, x.getBoundingClientRect().top - 60);
				});
				await button.focus();
				const name = await button.innerText();
				await until(`${name} is in sight`, () =>
					button.evaluate((x) => {
						const { left, right, top, bottom } = x.getBoundingClientRect();
						return [top + 1, bottom - 1].every((y) => x.contains(document.elementFromPoint((left + right) / 2, y)));
					})
				);
			}
		});

		it('요소: pointed at, the number of a tile stays in front of its title', async ({ go }) => {
			const page = await go('?v=library');
			await tile(page, 'e1-points-v3:1').hover();
			// (what lies over what, as a press would find it if all of it took one)
			await page.addStyleTag({ content: '[data-tile] * { pointer-events: auto !important }' });
			assert.ok(
				await tile(page, 'e1-points-v3:1')
					.locator('[data-number]')
					.evaluate((x) => {
						const { left, right, top, bottom } = x.getBoundingClientRect();
						return document.elementFromPoint((left + right) / 2, (top + bottom) / 2) === x;
					})
			);
		});

		// --- 효과 ---
		it('효과: the address of one that is not there says so, until it asks for another', async ({ go }) => {
			const page = await go(`${REFS}?v=effects#e999`);
			const line = page.locator('[data-named-line]');
			await until('it is said', async () => (await line.innerText().catch(() => '')) === '이 목록에 없는 효과입니다: 999');
			await page.evaluate(() => (location.hash = '#e13'));
			await line.waitFor({ state: 'detached' });
		});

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
		// (what is saved last says that nothing else was on its way: the saves go one after another)
		it('a key held down: 좋아요, 싫어요 and 요청에 담기 count once, by their keys and on their buttons', async ({ go, server }) => {
			const page = await go('?v=library');
			const sent = saves(page);
			for (const [at, id, panel] of [['?v=library&sel=e1-points:2', 'e1-points:2', '[data-note-host]'], ['?v=studies&s=e1-points', 'e1-points', '[data-study-panel]']]) {
				await go(at, page);
				const button = (name) => page.locator(panel).getByRole('button', { name });
				await button(/^좋아요/).waitFor();
				sent.length = 0;
				await hold(page, '+');
				await until('it is liked', async () => (await itemOf(server, id))?.like === 1);
				await button(/^싫어요/).focus();
				await hold(page, 'Enter');
				await until('it is disliked', async () => (await itemOf(server, id))?.like === -1);
				await page.keyboard.press('2');
				await until('it has its bucket', async () => (await itemOf(server, id))?.bucket === 'element');
				assert.deepEqual(said(sent), [1, -1, 'element'], id);
				await button(/^요청에 담기/).focus();
				await hold(page, 'Enter');
				await button(/^요청에 담김/).waitFor();
				await hold(page, 'r');
				await button(/^요청에 담기/).waitFor();
			}
		});

		it('a key held down: on the buttons for several elements too', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			await tile(page, 'e1-points:2').click({ modifiers: ['Shift'] });
			const button = (name) => page.locator('[data-note-host], aside').getByRole('button', { name, exact: true }).first();
			const sent = saves(page);
			for (const [name, key, v] of [['모두 좋아요', 'like', 1], ['모두 싫어요', 'like', -1], ['평가 지우기', 'like', 0], ['모두 부품', 'bucket', 'element']]) {
				sent.length = 0;
				await page.getByRole('button', { name: new RegExp(`${name}$`) }).focus();
				await hold(page, 'Enter');
				await until(name, async () => (await Promise.all([1, 2].map((n) => itemOf(server, `e1-points:${n}`)))).every((x) => (x?.[key] ?? 0) === v));
				assert.deepEqual(said(sent), [v, v], name);
			}
			await button('요청에 담기').focus();
			await hold(page, 'Enter');
			await button('요청에서 빼기').waitFor();
		});

		it('a key held down: 버림 on 참고 discards one, and a rating there counts once', async ({ go, server }) => {
			const page = await go(REFS);
			const sent = saves(page);
			const saved = (key, v) => until(`${key}: ${v}`, async () => Object.values((await server.read()).items).some((x) => x[key] === v));
			await page.locator('[data-discard]').focus();
			await hold(page, 'Enter');
			await saved('bucket', 'drop');
			await page.locator('[data-judged]').getByRole('button', { name: /^좋아요/ }).focus();
			await hold(page, 'Enter');
			await saved('like', 1);
			await page.keyboard.press('-');
			await saved('like', -1);
			assert.deepEqual(said(sent), ['drop', 1, -1]);
			await go(`${REFS}?v=effects`, page);
			sent.length = 0;
			await page.locator('[data-drop]').first().focus();
			await hold(page, 'Enter');
			await page.locator('[data-undo]').waitFor();
			await page.locator('[data-effect]').last().getByRole('button', { name: /좋아요/ }).focus();
			await hold(page, 'Enter');
			await saved('like', 1);
			await page.locator('[data-effect]').last().getByRole('button', { name: /싫어요/ }).click();
			await until('the last of them is saved', async () => (await server.read()).items[sent.at(-1).id]?.like === -1);
			assert.deepEqual(said(sent), ['drop', 1, -1]);
		});

		it('참고: at either end of the strip under the stage, the arrows stay with the site', async ({ go }) => {
			const page = await go(REFS);
			const site = () => page.locator('[data-ref][aria-current="true"]').getAttribute('data-ref');
			const first = await site();
			// (not the first site: ← would have nowhere to go)
			await page.keyboard.press('ArrowRight');
			await until('another site', async () => (await site()) !== first);
			const here = await site();
			const stills = page.getByRole('group', { name: /(녹화와 화면|스크롤 화면)$/ }).getByRole('button');
			for (const [still, key] of [[stills.last(), 'ArrowRight'], [stills.first(), 'ArrowLeft']]) {
				await still.click();
				await still.press(key);
				await still.press(key);
				assert.equal(await still.getAttribute('aria-pressed'), 'true');
				assert.equal(await site(), here);
			}
		});

		it('an arrow with Alt, Ctrl or Command is the browser’s, wherever one alone moves something', async ({ go }) => {
			const page = await go(REFS);
			await page.route('**/refs/taste/**', (r) =>
				r.request().url().endsWith('index.json')
					? r.fulfill({ json: { canvases: ['one', 'two'].map((slug) => ({ slug, title: slug, source: '', feels: '', dir: slug, values: [], pieces: [], updated: '' })) } })
					: r.fulfill({ contentType: 'text/html', body: '' })
			);
			/** Which of the presses of `key` there the page takes: alone, with Alt, with Ctrl, with Command. */
			const taken = (there, key) =>
				there.evaluate((x, key) => {
					x.focus();
					return [{}, { altKey: true }, { ctrlKey: true }, { metaKey: true }].map((held) => !x.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true, ...held })));
				}, key);
			const alone = [true, false, false, false];
			const stills = page.getByRole('group', { name: /(녹화와 화면|스크롤 화면)$/ }).getByRole('button');
			assert.deepEqual(await taken(stills.first(), 'ArrowRight'), alone, 'stills');
			assert.deepEqual(await taken(page.locator('[data-ref][aria-current="true"]'), 'ArrowDown'), alone, 'sites');
			await go('/sites/betlab/taste/', page);
			assert.deepEqual(await taken(page.locator('[data-ref]').first(), 'ArrowDown'), alone, 'canvases');
			await go('?v=library&sel=e1-points:1', page);
			await tile(page, 'e1-points:1').dblclick();
			assert.deepEqual(await taken(viewer(page).getByRole('slider').first(), 'ArrowRight'), alone, 'the place in a study');
			await go('?v=library&sel=e1-points:1', page);
			assert.deepEqual(await taken(tile(page, 'e1-points:1'), 'ArrowRight'), alone, 'elements');
			assert.deepEqual(await taken(page.getByRole('slider', { name: '썸네일 크기' }), 'ArrowRight'), alone, 'the size of the pictures');
			assert.deepEqual(await taken(page.locator('[data-note-host]').getByRole('radio').first(), 'ArrowRight'), alone, 'buckets');
			assert.deepEqual(await taken(page.getByRole('radio', { name: /^격자/ }), 'ArrowRight'), alone, 'the view');
			// Alt with ↓ opens a choice.
			assert.deepEqual(await taken(page.getByRole('combobox', { name: '묶기' }), 'ArrowDown'), [true, true, true, true], 'a choice');
			// Pressed, on a tab the mouse has chosen: it stays the one that is open.
			await go('?v=compare', page);
			await page.getByRole('tab', { name: /^요소/ }).click();
			await page.keyboard.press('Alt+ArrowLeft');
			await page.keyboard.press('Control+ArrowRight');
			assert.equal(await page.getByRole('tab', { name: /^요소/ }).getAttribute('aria-selected'), 'true');
			assert.deepEqual(await taken(page.getByRole('tab', { name: /^요소/ }), 'ArrowLeft'), alone, 'tabs');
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
			await go(await query(page), page);
			await shown.waitFor();
			assert.equal((await shown.innerText()).trim(), name);
			assert.match(await query(page), /sel=e1-points:2/);
		});
	});
}
