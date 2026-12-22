// The board as a person uses it, in both engines: what is written is kept, an address opens what it
// names, Back closes what was opened last, and the keyboard has a way out.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { RECORDED, harness, sleep, until } from './lib.mjs';

const API = '**/sites/betlab/api/board';
const query = (page) => page.evaluate(() => decodeURIComponent(location.search));
/** The tab in the address, and the one on screen. */
const tab = (page) => page.evaluate(() => new URLSearchParams(location.search).get('v'));
const onTab = (page, name) => page.getByRole('tab', { name, selected: true }).count();
/** What has the keyboard: a tile's or a card's id, else the element's role or tag. */
const focused = (page) =>
	page.evaluate(() => {
		const a = document.activeElement;
		return a?.getAttribute('data-tile') ?? a?.getAttribute('data-study-card') ?? a?.getAttribute('role') ?? a?.tagName.toLowerCase() ?? '';
	});
const viewer = (page) => page.locator('[data-viewer]');
const viewerShown = (page) => viewer(page).waitFor();
const viewerGone = (page) => viewer(page).waitFor({ state: 'detached' });
const handle = (page) => page.locator('[data-viewer] [data-handle]').innerText();
const requests = (page) => page.getByRole('button', { name: /^Claude에게 요청/ }).first();
const requestText = (page) => page.getByRole('textbox', { name: '요청 내용', exact: true });
/** The note of the panel beside what is selected or shown. */
const note = (page) => page.locator('[data-note-host] textarea').first();
const tile = (page, id) => page.locator(`[data-grid] [data-tile="${id}"]`);
const card = (page, slug) => page.locator(`[data-study-card="${slug}"]`);
/** Saves fail, reads go on. */
const failSaves = (page) => page.route(API, (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
const noteOf = async (server, id) => (await server.read()).items[id]?.note;

export function boardTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(engine, { concurrency: 3 }, () => {
		before(h.open);
		after(h.close);

		// --- The request being written ---
		it('request text: kept when the panel closes and over a reload, emptied once the server has it', async ({ go, server }) => {
			const page = await go('?v=studies');
			await requests(page).click();
			await requestText(page).fill('글자를 더 크게');
			await page.keyboard.press('Escape');
			await requestText(page).waitFor({ state: 'detached' });
			await requests(page).click();
			assert.equal(await requestText(page).inputValue(), '글자를 더 크게');
			await go('?v=studies', page);
			await requests(page).click();
			assert.equal(await requestText(page).inputValue(), '글자를 더 크게');
			// A save that fails keeps it.
			await failSaves(page);
			await page.getByRole('button', { name: '보내기' }).click();
			await page.getByText('저장하지 못했습니다').waitFor();
			assert.equal(await requestText(page).inputValue(), '글자를 더 크게');
			await page.unroute(API);
			await page.getByRole('button', { name: '보내기' }).click();
			await until('the text is emptied', async () => (await requestText(page).inputValue()) === '');
			assert.deepEqual((await server.read()).requests.map((r) => r.text), ['글자를 더 크게']);
			await go('?v=studies', page);
			await requests(page).click();
			assert.equal(await requestText(page).inputValue(), '');
		});

		it('request text: kept when the panel closes in a browser that blocks storage', async ({ context, go }) => {
			await context.addInitScript(() => {
				const no = () => {
					throw new DOMException('blocked', 'SecurityError');
				};
				Storage.prototype.getItem = Storage.prototype.setItem = Storage.prototype.removeItem = no;
			});
			const page = await go('?v=studies');
			await requests(page).click();
			await requestText(page).fill('막힌 저장소');
			await page.keyboard.press('Escape');
			await requestText(page).waitFor({ state: 'detached' });
			await requests(page).click();
			assert.equal(await requestText(page).inputValue(), '막힌 저장소');
		});

		// --- The address ---
		it('address: the 시안 tab names itself, and an address without a tab opens the last one', async ({ go }) => {
			const page = await go('?v=library');
			await page.getByRole('tab', { name: /^시안/ }).click();
			await until('the address names the tab', async () => (await tab(page)) === 'studies');
			const shared = await query(page);
			await page.getByRole('tab', { name: /^요소/ }).click();
			await until('the 요소 tab', async () => (await tab(page)) === 'library');
			await go('', page);
			await until('the last tab opens', async () => (await tab(page)) === 'library');
			await go(shared, page);
			await page.locator('[data-study-card]').first().waitFor();
			assert.equal(await tab(page), 'studies');
		});

		// --- Dates ---
		it('dates: a request’s time and the copied board’s date are this browser’s', async ({ go, server }) => {
			await server.post({ op: 'request.add', targets: [], text: '언제' });
			const page = await go('?v=studies');
			const t = (await server.read()).requests[0].t;
			await requests(page).click();
			const seoul = new Date(Date.parse(t) + 9 * 3600_000).toISOString().slice(5, 16).replace('T', ' ');
			assert.equal(await page.locator('[data-request] time').innerText(), seoul);
			await page.keyboard.press('Escape');
			await requestText(page).waitFor({ state: 'detached' });
			await page.evaluate(() => {
				Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s) => void (window.copied = s) } });
			});
			// 8 in the morning in Seoul: still the day before in UTC.
			await page.clock.setFixedTime('2026-12-21T23:00:00Z');
			await page.getByRole('button', { name: '더 보기' }).click();
			await page.getByRole('menuitem', { name: /글로 복사/ }).click();
			assert.match(await until('the text is copied', () => page.evaluate(() => window.copied)), /\(2026-12-22, rev /);
		});
	});
}
