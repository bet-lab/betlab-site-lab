// The board as a person uses it, in both engines: what is written is kept, an address opens what it
// names, Back closes what was opened last, and the keyboard has a way out.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { BOARD, harness, hide, keptTab, sleep, TOGETHER, turn, until } from './lib.mjs';

const API = '**/sites/betlab/api/board';
const query = (page) => page.evaluate(() => decodeURIComponent(location.search));
/** The tab in the address, and the one on screen. */
const tab = (page) => page.evaluate(() => new URLSearchParams(location.search).get('v'));
const onTab = (page, name) => page.getByRole('tab', { name, selected: true }).count();
/** What has the keyboard: a tile's id, the study of a cell, else the element's role or tag. */
const focused = (page) =>
	page.evaluate(() => {
		const a = document.activeElement;
		if (a?.matches('[data-cell]')) return a.closest('[data-study-card]').dataset.studyCard;
		return a?.getAttribute('data-tile') ?? a?.getAttribute('role') ?? a?.tagName.toLowerCase() ?? '';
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
/** The version pressed in the grid: the panel beside it shows that one. */
const pick = (page, slug) => page.locator(`[data-version-pick="${slug}"]`).click();
const panel = (page, slug) => page.locator(`[data-study-panel="${slug}"]`);
/** Saves fail, reads go on. */
const failSaves = (page) => page.route(API, (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
const isSave = (r) => r.method() === 'POST';
/**
 * Holds the page's first save until the function it gives is called; the saves after it go to `then`.
 * `reaches`: that save gets to the server, and only its answer is held (called with 'lost', there is none).
 */
async function holdFirstSave(page, { reaches = false, then = (r) => r.continue() } = {}) {
	let go;
	const told = new Promise((done) => (go = done));
	let first = true;
	await page.route(API, async (r) => {
		if (!isSave(r.request())) return r.continue();
		if (!first) return then(r);
		first = false;
		const response = reaches && (await r.fetch());
		if ((await told) === 'lost') await r.abort();
		else if (response) await r.fulfill({ response });
		else await r.continue();
	});
	return go;
}
/** Holds the answer of every read of the page, given by the server as it was then, until its function in the list is called. */
async function holdReads(page) {
	const reads = [];
	await page.route(API, async (r) => {
		if (isSave(r.request())) return r.continue();
		const response = await r.fetch();
		await new Promise((done) => reads.push(done));
		await r.fulfill({ response });
	});
	return reads;
}
/** The line that says a note is not saved yet. */
const failed = (page) => page.locator('[data-save-notes]').waitFor();
/** Of the note's two texts, the one in its field is to stay. */
const keepMine = (page) => page.locator('[data-note-clash] [data-keep="mine"]').click();
/** The page reads the board again now, not at its next turn. The page has taken it once something of it shows. */
const readAgain = (page) =>
	Promise.all([
		page.waitForResponse((r) => r.url().endsWith('/api/board') && r.request().method() === 'GET'),
		page.evaluate(() => void dispatchEvent(new Event('focus')))
	]);
const liked = (page) => page.getByRole('button', { name: /^좋아요/, pressed: true }).first();
const noteOf = async (server, id) => (await server.read()).items[id]?.note;

export function boardTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(engine, { concurrency: TOGETHER }, () => {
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
			await page.getByText('보내지 못했습니다').waitFor();
			assert.equal(await requestText(page).inputValue(), '글자를 더 크게');
			await page.unroute(API);
			await page.getByRole('button', { name: '보내기' }).click();
			await until('the text is emptied', async () => (await requestText(page).inputValue()) === '');
			assert.deepEqual((await server.read()).requests.map((r) => r.text), ['글자를 더 크게']);
			await go('?v=studies', page);
			await requests(page).click();
			assert.equal(await requestText(page).inputValue(), '');
		});

		it('request: the addresses in its answer are links, and its words stay as they were written', async ({ go, server }) => {
			const here = ['https://a.example.ts.net:18380/sites/betlab/board/?v=studies&s=e1-points-v3&at=6.00#x', 'http://b.example/', 'https://c.example/?of=e1,e2', 'https://d.example/x'];
			const reply = `판 하나를 더했습니다(${here[0]}).\n둘째는 ${here[1]}에서, https:// 는 주소가 아닙니다. 나머지는 ${here[2]},${here[3]}`;
			await server.post({ op: 'request.add', targets: [], text: '어디서 보나' });
			await server.post({ op: 'request.set', id: (await server.read()).requests[0].id, patch: { status: 'done', reply } });
			const page = await go('?v=studies');
			await requests(page).click();
			const answer = page.locator('[data-request] p', { hasText: '더했습니다' });
			await answer.waitFor();
			assert.deepEqual(await answer.locator('a').evaluateAll((l) => l.map((a) => [a.getAttribute('href'), a.target, a.rel])), here.map((x) => [x, '_blank', 'noopener noreferrer']));
			const words = await answer.evaluate((x) => {
				const y = x.cloneNode(true);
				y.querySelectorAll('.sr-only').forEach((s) => s.remove());
				return y.textContent;
			});
			assert.equal(words, reply);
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

		it('request text: what another tab goes on writing is kept when this one’s is sent', async ({ go, server }) => {
			const page = await go('?v=studies');
			const other = await go('?v=studies');
			const release = await holdFirstSave(page);
			await requests(page).click();
			await requestText(page).fill('첫 요청');
			await page.getByRole('button', { name: '보내기' }).click();
			await requests(other).click();
			await requestText(other).fill('쓰는 중');
			release();
			await until('the sent text is emptied', async () => (await requestText(page).inputValue()) === '');
			assert.deepEqual((await server.read()).requests.map((r) => r.text), ['첫 요청']);
			const again = await go('?v=studies');
			await requests(again).click();
			assert.equal(await requestText(again).inputValue(), '쓰는 중');
		});

		it('request text: one that arrived without its answer is emptied when the page opens', async ({ go, server }) => {
			const page = await go('?v=studies');
			// (nor can the board be read then, which would say so)
			let away = false;
			await page.route(API, async (r) => {
				if (!isSave(r.request())) return away ? r.abort() : r.continue();
				away = true;
				await r.fetch();
				await r.abort();
			});
			await requests(page).click();
			await requestText(page).fill('닿은 요청\n');
			await page.getByRole('button', { name: '보내기' }).click();
			await page.getByText('보내지 못했습니다').waitFor();
			assert.equal(await requestText(page).inputValue(), '닿은 요청\n');
			away = false;
			for (let i = 0; i < 2; i++) {
				await go('?v=studies', page);
				await requests(page).click();
				await until('the text is emptied', async () => (await requestText(page).inputValue()) === '');
			}
			assert.deepEqual((await server.read()).requests.map((r) => r.text), ['닿은 요청']);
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

		it('address: a selected element is brought into view once, without the keyboard', async ({ go }) => {
			const page = await go('?v=library&sel=k7-miniature:6');
			await until('the tile is on screen', () =>
				tile(page, 'k7-miniature:6').evaluate((t) => {
					const r = t.getBoundingClientRect();
					const top = document.querySelector('[data-board] header').getBoundingClientRect().bottom;
					return r.top >= top && r.bottom <= innerHeight;
				})
			);
			assert.equal(await focused(page), 'body');
			await page.evaluate(() => scrollTo(0, 0));
			await sleep(700);
			assert.equal(await page.evaluate(() => scrollY), 0);
		});

		it('a press on a tile counts when its picture turns out to be missing under it', async ({ go }) => {
			const page = await go('?v=studies');
			let answer;
			const asked = new Promise((done) => {
				void page.route('**/board/media/e1-points-2.webp', (r) => {
					answer = () => r.fulfill({ status: 404, body: '' });
					done();
				});
			});
			await page.getByRole('tab', { name: /^요소/ }).click();
			await tile(page, 'e1-points:2').hover();
			await asked;
			await page.mouse.down();
			await answer();
			await until('the picture is gone', async () => !(await tile(page, 'e1-points:2').locator('img').count()));
			await page.mouse.up();
			await until('it is selected', async () => (await query(page)).includes('sel=e1-points:2'), 2000);
		});

		it('address: a selected element the filters hide does not move the page', async ({ go }) => {
			const page = await go('?v=library&sel=k7-miniature:6&q=E1');
			await page.locator('[data-tile]').first().waitFor();
			await sleep(700);
			assert.equal(await page.evaluate(() => scrollY), 0);
			await go('?v=library&sel=k7-miniature:6', page);
			await until('without the filter it moves', () => page.evaluate(() => scrollY > 0));
		});

		// --- The live view and Back ---
		it('live view: Back closes it, and moving inside it adds no step', async ({ go }) => {
			const page = await go('?v=studies');
			await page.getByRole('tab', { name: /^요소/ }).click();
			await tile(page, 'e1-points:2').click();
			await until('the selection is in the address', async () => (await query(page)).includes('sel=e1-points:2'));
			await page.keyboard.press('Enter');
			await viewerShown(page);
			// On through the study into the next one: another page in the frame.
			await until('the next study', async () => {
				await page.keyboard.press('ArrowRight');
				return (await handle(page)).startsWith('E1v2-');
			});
			await page.locator('[data-stage][data-live]').waitFor();
			const last = await handle(page);
			await page.goBack();
			await viewerGone(page);
			assert.ok(await onTab(page, /^요소/));
			await until('the keyboard is on the tile last shown', async () => (await focused(page)) === last.replace('E1v2-', 'e1-points-v2:'));
			await page.goBack();
			await until('Back goes on to the 시안 tab', () => onTab(page, /^시안/));
			await page.locator('[data-study-card]').first().waitFor();
		});

		for (const [how, close] of [
			['Esc', (page) => page.keyboard.press('Escape')],
			['닫기', (page) => page.getByRole('button', { name: '닫기' }).click()]
		])
			it(`live view: closed with ${how}, the next Back goes where it went before`, async ({ go }) => {
				const page = await go('?v=library');
				await page.getByRole('tab', { name: /^시안/ }).click();
				await pick(page, 'e1-points');
				const opener = panel(page, 'e1-points').locator('[data-tile]').nth(1);
				const id = await opener.getAttribute('data-tile');
				await opener.focus();
				await page.keyboard.press('Enter');
				await viewerShown(page);
				await close(page);
				await viewerGone(page);
				await until('the keyboard is on the tile that opened it', async () => (await focused(page)) === id);
				assert.ok(await onTab(page, /^시안/));
				await page.goBack();
				await until('Back goes to the 요소 tab', () => onTab(page, /^요소/));
				assert.equal(await viewer(page).count(), 0);
			});

		it('live view: a place followed inside the study does not hold the step', async ({ go }) => {
			const page = await go('?v=library');
			await page.getByRole('tab', { name: /^시안/ }).click();
			await pick(page, 'e1-points');
			await panel(page, 'e1-points').locator('[data-tile]').first().click();
			await viewerShown(page);
			await page.locator('[data-stage][data-live]').waitFor();
			await page.frameLocator('[data-viewer] iframe').getByRole('link').evaluate((a) => a.click());
			await sleep(200);
			await page.getByRole('button', { name: '닫기' }).click();
			await viewerGone(page);
			await sleep(300);
			assert.ok(await onTab(page, /^시안/));
			await page.goBack();
			await until('Back goes to the 요소 tab', () => onTab(page, /^요소/));
		});

		it('live view: a pinned moment and 흐름 보기 close with Back, and Forward opens them again', async ({ go, server }) => {
			await server.post({ op: 'request.add', targets: ['e1-points@1.50'], text: '이 지점' });
			const page = await go('?v=library');
			await page.getByRole('tab', { name: /^시안/ }).click();
			await pick(page, 'e1-points');
			await page.locator('[data-flow-study="e1-points"]').click();
			await viewerShown(page);
			await page.goBack();
			await viewerGone(page);
			assert.ok(await onTab(page, /^시안/));
			await page.goForward();
			await viewerShown(page);
			await page.goBack();
			await viewerGone(page);
			await requests(page).click();
			await page.locator('[data-target-chip="e1-points@1.50"]').click();
			await viewerShown(page);
			const pinned = await handle(page);
			await page.goBack();
			await viewerGone(page);
			await page.goForward();
			await viewerShown(page);
			assert.equal(await handle(page), pinned);
			await page.goBack();
			await viewerGone(page);
			assert.ok(await onTab(page, /^시안/));
			await page.goBack();
			await until('Back goes to the 요소 tab', () => onTab(page, /^요소/));
		});

		it('live view: what was discarded in it stays decided after Back', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:2');
			await tile(page, 'e1-points:2').click();
			await page.keyboard.press('Enter');
			await viewerShown(page);
			await page.locator('[data-viewer] [data-bucket-choice="drop"]').click();
			await until('it is saved', async () => (await server.read()).items['e1-points:2']?.bucket === 'drop');
			await page.goBack();
			await viewerGone(page);
			await sleep(300);
			assert.equal(await tile(page, 'e1-points:2').count(), 0);
			const sel = await page.locator('[data-grid] [aria-selected="true"]').getAttribute('data-tile');
			await until('the address names the selection', async () => (await query(page)).includes(`sel=${sel}`));
		});

		// --- Notes ---
		it('note: typed and closed at once, it is saved', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			await note(page).click();
			await page.keyboard.type('quick note');
			await page.close({ runBeforeUnload: true });
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'quick note');
		});

		it('note: hidden (another tab or app), it is saved without waiting', async ({ context, go, server }) => {
			const page = await context.newPage();
			await page.clock.install();
			await go('?v=library&sel=e1-points:1', page);
			// (its clock stands, and with it what waits before it saves: only the hiding can send it)
			await page.clock.pauseAt(Date.now() + 60_000);
			await note(page).fill('hidden note');
			await sleep(100);
			assert.equal(await noteOf(server, 'e1-points:1'), undefined);
			await hide(page);
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'hidden note');
		});

		it('note: one that could not be saved comes back in its field, and is saved', async ({ go, server }) => {
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'before' } });
			const page = await go('?v=library&sel=e1-points:1');
			await server.down();
			await note(page).fill('unsaved');
			await failed(page);
			await page.close({ runBeforeUnload: true });
			await sleep(200);
			await server.up();
			assert.equal(await noteOf(server, 'e1-points:1'), 'before');
			const again = await go('?v=library&sel=e1-points:1');
			await until('the field shows it', async () => (await note(again).inputValue()) === 'unsaved');
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'unsaved');
			// Saved, it is not kept: a later change by someone else shows.
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'later' } });
			await go('?v=library&sel=e1-points:1', again);
			await until('the later note shows', async () => (await note(again).inputValue()) === 'later');
		});

		it('note: one kept while the server changed is shown, and saved only once it is said to stay', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			await server.down();
			await note(page).fill('mine');
			await failed(page);
			await page.close({ runBeforeUnload: true });
			await sleep(200);
			await server.up();
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs' } });
			const again = await go('?v=library&sel=e1-points:1');
			await until('the field shows it', async () => (await note(again).inputValue()) === 'mine');
			await note(again).focus();
			await note(again).blur();
			await sleep(1000);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			await note(again).press('End');
			await again.keyboard.type('!');
			await sleep(1000);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			await keepMine(again);
			await until('it is saved', async () => (await noteOf(server, 'e1-points:1')) === 'mine!');
		});

		it('note: another tab’s newer text outlives this one’s save', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			const other = await go('?v=library&sel=e1-points:1');
			const release = await holdFirstSave(page);
			await failSaves(other);
			const sent = page.waitForRequest(isSave);
			await note(page).fill('first');
			await sent;
			await hide(page);
			await note(other).fill('second');
			await failed(other);
			const answered = page.waitForResponse((r) => isSave(r.request()));
			release();
			await answered;
			await sleep(200);
			// The other tab is still open: what a third shows is what was kept, had the other just died.
			const again = await go('?v=library&sel=e1-points:1');
			await until('the newer text shows', async () => (await note(again).inputValue()) === 'second');
			// It was typed without seeing the first.
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), 'first');
			await keepMine(again);
			await until('once said to stay, it is saved', async () => (await noteOf(server, 'e1-points:1')) === 'second');
		});

		it('note: one that failed is not sent again over what someone else wrote since', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			await failSaves(page);
			await note(page).fill('mine');
			await failed(page);
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs', like: 1 } });
			await readAgain(page);
			await liked(page).waitFor();
			await page.unroute(API);
			await hide(page);
			await sleep(1000);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			assert.equal(await note(page).inputValue(), 'mine');
			await go('?v=library&sel=e1-points:1', page);
			assert.equal(await note(page).inputValue(), 'mine');
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
		});

		it('note: one that failed waits for the board to be read, also when the page is hidden first', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			await failSaves(page);
			await note(page).fill('mine');
			await failed(page);
			// The page has not read this.
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs', like: 1 } });
			await page.unroute(API);
			await hide(page);
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			await turn(page, 'visible');
			await liked(page).waitFor();
			await sleep(700);
			assert.equal(await note(page).inputValue(), 'mine');
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
		});

		it('note: one in line behind another save is not sent over what that save’s answer shows', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			const like = await holdFirstSave(page);
			await page.getByRole('button', { name: /^좋아요/ }).first().click();
			await note(page).fill('mine');
			await note(page).blur();
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs' } });
			const answered = page.waitForResponse((r) => isSave(r.request()));
			like();
			await answered;
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			assert.equal(await note(page).inputValue(), 'mine');
			await note(page).press('End');
			await page.keyboard.type('!');
			await keepMine(page);
			await until('once said to stay, it is saved', async () => (await noteOf(server, 'e1-points:1')) === 'mine!');
		});

		it('note: one in line that another tab has gone on with is not sent', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			const like = await holdFirstSave(page, { reaches: true });
			await page.getByRole('button', { name: /^좋아요/ }).first().click();
			await until('the server has the first', async () => (await server.read()).items['e1-points:1']?.like === 1);
			await note(page).fill('one');
			await note(page).blur();
			const other = await go('?v=library&sel=e1-points:1');
			await until('the other tab shows it', async () => (await note(other).inputValue()) === 'one');
			await note(other).press('End');
			await other.keyboard.type(' two');
			await until('the server has it whole', async () => (await noteOf(server, 'e1-points:1')) === 'one two');
			await sleep(200);
			like();
			await until('the first tab shows it whole', async () => (await note(page).inputValue()) === 'one two');
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), 'one two');
		});

		it('note: one that stood in line and never left is not taken for what the server has', async ({ go, server }) => {
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'old' } });
			const page = await go('?v=library&sel=e1-points:1');
			await holdFirstSave(page);
			await page.getByRole('button', { name: /^좋아요/ }).first().click();
			await note(page).fill('');
			await note(page).blur();
			await note(page).fill('mine');
			await page.close({ runBeforeUnload: true });
			// Somebody else empties it.
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: '' } });
			const again = await go('?v=library&sel=e1-points:1');
			await until('the field shows it', async () => (await note(again).inputValue()) === 'mine');
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), '');
		});

		it('note: one another tab could not save waits here too for the board to be read', async ({ context, go, server }) => {
			const page = await context.newPage();
			await page.clock.install();
			await go('?v=library&sel=e1-points:1', page);
			// (this tab waits before it saves, for as long as its clock stands)
			await page.clock.pauseAt(Date.now() + 60_000);
			await note(page).fill('mine');
			const other = await context.newPage();
			await failSaves(other);
			await go('?v=library&sel=e1-points:1', other);
			await failed(other);
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs', like: 1 } });
			await hide(page);
			await sleep(500);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			await turn(page, 'visible');
			await liked(page).waitFor();
			await sleep(300);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			assert.equal(await note(page).inputValue(), 'mine');
		});

		it('note: said to stay over what somebody else wrote, it is saved, also when another tab could not save it before', async ({ context, go, server }) => {
			const page = await context.newPage();
			await page.clock.install();
			await go('?v=library&sel=e1-points:1', page);
			await page.clock.pauseAt(Date.now() + 60_000);
			await note(page).fill('mine');
			const other = await context.newPage();
			await failSaves(other);
			await go('?v=library&sel=e1-points:1', other);
			await failed(other);
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs', like: 1 } });
			await readAgain(page);
			await liked(page).waitFor();
			await note(page).press('End');
			await page.keyboard.type('!');
			await page.clock.resume();
			await keepMine(page);
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'mine!');
		});

		it('note: put back to what it was, after another tab has sent it, it is saved', async ({ context, go, server }) => {
			const page = await context.newPage();
			await page.clock.install();
			await go('?v=library&sel=e1-points:1', page);
			// (this tab waits before it saves, for as long as its clock stands)
			await page.clock.pauseAt(Date.now() + 60_000);
			await note(page).fill('one');
			const other = await context.newPage();
			const answer = await holdFirstSave(other, { reaches: true });
			await go('?v=library&sel=e1-points:1', other);
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'one');
			await note(page).fill('');
			answer('lost');
			await page.clock.resume();
			await until('the server has it put back', async () => (await noteOf(server, 'e1-points:1')) === '');
		});

		it('note: finished while its first part is being saved, and closed, it is saved when the board next opens', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			await holdFirstSave(page, { reaches: true });
			await note(page).fill('first half');
			await until('the server has the first half', async () => (await noteOf(server, 'e1-points:1')) === 'first half');
			await note(page).press('End');
			await page.keyboard.type(' and second');
			await page.close({ runBeforeUnload: true });
			await go('?v=library&sel=e1-points:1');
			await until('the server has it whole', async () => (await noteOf(server, 'e1-points:1')) === 'first half and second');
		});

		it('note: a save whose answer was lost does not stop what was typed after it', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			const answer = await holdFirstSave(page, { reaches: true, then: (r) => r.abort() });
			await note(page).fill('one');
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'one');
			await note(page).press('End');
			await page.keyboard.type(' two');
			await note(page).blur();
			answer('lost');
			await failed(page);
			await sleep(200);
			await page.unroute(API);
			await readAgain(page);
			await until('the server has it whole', async () => (await noteOf(server, 'e1-points:1')) === 'one two');
		});

		it('note: a link waits for what was typed while a save was on its way', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			// (the server, not a route: Safari's engine loses a save that is being routed when its page leaves)
			server.pause();
			const sent = page.waitForRequest(isSave);
			await note(page).fill('first half');
			await sent;
			await note(page).press('End');
			await page.keyboard.type(' and second');
			await page.locator('[data-hub-page="brand"]').click();
			await sleep(300);
			assert.match(page.url(), /\/betlab\/board\//);
			server.resume();
			await page.waitForURL(/\/betlab\/brand\//);
			await until('the server has it whole', async () => (await noteOf(server, 'e1-points:1')) === 'first half and second');
		});

		it('note: a link waits for the answer of a save, but not for long', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			let pressed = 0;
			let left = 0;
			await page.exposeFunction('pressedAt', (t) => (pressed = t));
			await page.evaluate(() => addEventListener('click', () => pressedAt(Date.now()), { capture: true }));
			page.on('request', (r) => r.isNavigationRequest() && r.url().includes('/brand/') && (left = Date.now()));
			server.pause();
			await note(page).fill('a note');
			await page.locator('[data-hub-page="brand"]').click();
			await until('the link opens', () => left, 5000);
			assert.ok(left - pressed > 900, `after ${left - pressed} ms`);
			server.resume();
			await page.waitForURL(/\/betlab\/brand\//);
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'a note');
		});

		it('note: one whose record another tab’s took the place of is kept again', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			const other = await go('?v=library&sel=e1-points:1');
			await failSaves(page);
			await note(page).fill('from one tab');
			await failed(page);
			const answered = other.waitForResponse((r) => isSave(r.request()));
			await note(other).fill('from the other');
			await answered;
			await sleep(200);
			await hide(page);
			await page.close({ runBeforeUnload: true });
			await sleep(200);
			const again = await go('?v=library&sel=e1-points:1');
			await until('the field shows it', async () => (await note(again).inputValue()) === 'from one tab');
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), 'from the other');
		});

		for (const where of ['the one it was typed in', 'the other'])
			it(`note: one shown in two tabs and finished in ${where} is finished in both`, async ({ go, server }) => {
				const page = await go('?v=library&sel=e1-points:1');
				await failSaves(page);
				await note(page).fill('mine');
				await failed(page);
				await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs', like: 1 } });
				await readAgain(page);
				await liked(page).waitFor();
				await page.unroute(API);
				const other = await go('?v=library&sel=e1-points:1');
				await until('the other tab shows it', async () => (await note(other).inputValue()) === 'mine');
				const [here, there] = where === 'the other' ? [other, page] : [page, other];
				await note(here).press('End');
				await here.keyboard.type(' and theirs');
				await keepMine(here);
				await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'mine and theirs');
				await readAgain(there);
				await until('the tab beside it shows it finished', async () => (await note(there).inputValue()) === 'mine and theirs');
			});

		it('note: one gone on with in another tab does not come back from the first', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			await failSaves(page);
			await note(page).fill('one');
			await failed(page);
			await hide(page);
			const other = await go('?v=library&sel=e1-points:1');
			await until('the other tab saves it', async () => (await noteOf(server, 'e1-points:1')) === 'one');
			await note(other).press('End');
			await other.keyboard.type(' two');
			await until('the server has it whole', async () => (await noteOf(server, 'e1-points:1')) === 'one two');
			await page.unroute(API);
			await turn(page, 'visible');
			await until('the first tab shows it whole', async () => (await note(page).inputValue()) === 'one two');
			await sleep(700);
			assert.equal(await note(other).inputValue(), 'one two');
			assert.equal(await noteOf(server, 'e1-points:1'), 'one two');
		});

		it('note: one finished in another tab while its save waits for an answer does not come back', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			const answer = await holdFirstSave(page, { reaches: true });
			await note(page).fill('one');
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'one');
			const other = await go('?v=library&sel=e1-points:1');
			await note(other).press('End');
			await other.keyboard.type(' two');
			await until('the server has it whole', async () => (await noteOf(server, 'e1-points:1')) === 'one two');
			await sleep(200);
			// (nor in a page that opens before that)
			const third = await go('?v=library&sel=e1-points:1');
			await until('a new page shows it whole', async () => (await note(third).inputValue()) === 'one two');
			answer('lost');
			await until('the first tab shows it whole', async () => (await note(page).inputValue()) === 'one two');
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), 'one two');
		});

		it('note: a page brought back by Back goes on with what was typed on a page opened since', async ({ context, go, server }) => {
			const { page, leave, comeBack } = await keptTab(context);
			await go('?v=library&sel=e1-points:1', page);
			await failSaves(page);
			await note(page).fill('one');
			await failed(page);
			await leave();
			const other = await context.newPage();
			await failSaves(other);
			await go('?v=library&sel=e1-points:1', other);
			await until('the other page shows it', async () => (await note(other).inputValue()) === 'one');
			await note(other).press('End');
			await other.keyboard.type(' two');
			await other.close({ runBeforeUnload: true });
			await page.unroute(API);
			await comeBack();
			await until('it shows', async () => (await note(page).inputValue()) === 'one two');
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'one two');
		});

		it('note: the answer to its own save, come once it is brought back, leaves what a page opened since has sent', async ({ context, go, server }) => {
			const { page, leave, comeBack } = await keptTab(context);
			await go('?v=library&sel=e1-points:1', page);
			const release = await holdFirstSave(page);
			await note(page).fill('one');
			await note(page).blur();
			await leave();
			const other = await context.newPage();
			await failSaves(other);
			await go('?v=library&sel=e1-points:1', other);
			await failed(other);
			const sent = other.waitForEvent('requestfailed', (r) => isSave(r) && r.postData().includes('one two'));
			await note(other).press('End');
			await other.keyboard.type(' two');
			await sent;
			await other.close({ runBeforeUnload: true });
			await comeBack();
			await until('it shows', async () => (await note(page).inputValue()) === 'one two');
			await note(page).press('End');
			await page.keyboard.type(' three');
			// What the other page sent arrives late: after this one's own save, and before this one reads the board.
			const late = async (r) => {
				await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'one two' } });
				await r.fallback();
			};
			await page.route(API, late, { times: 1 });
			release();
			await until('the server has it whole', async () => (await noteOf(server, 'e1-points:1')) === 'one two three');
		});

		it('note: one finished and emptied on a page opened since does not come back by Back, however much was written after it', async ({ context, go, server }) => {
			const { page, leave, comeBack } = await keptTab(context);
			await go('?v=library&sel=e1-points:1', page);
			await failSaves(page);
			await note(page).fill('one');
			await failed(page);
			await leave();
			const other = await go('?v=library&sel=e1-points:1');
			await until('the other page saves it', async () => (await noteOf(server, 'e1-points:1')) === 'one');
			const saves = async (text) => {
				await note(other).fill(text);
				await note(other).blur();
				// (finished on the page, not only answered: what is typed until then joins the save under way)
				await until('it is finished there', () => other.evaluate(() => !Object.values(localStorage).some((kept) => kept.includes('"typed":'))));
			};
			await saves('');
			await go('?v=library&sel=e1-points:2', other);
			await saves('more');
			// More edits than are remembered. (Typed and left as the server has it, one is finished without a save: sixty
			// that were saved took a slow machine half a minute.)
			await note(other).evaluate((field) => {
				for (let i = 0; i < 1000; i++) {
					field.dispatchEvent(new Event('input', { bubbles: true }));
					field.dispatchEvent(new FocusEvent('blur'));
				}
			});
			await page.unroute(API);
			await comeBack();
			await until('it is gone from the page', async () => (await note(page).inputValue()) === '');
			await sleep(500);
			assert.equal(await noteOf(server, 'e1-points:1'), '');
		});

		it('note: a read begun before the page was left does not count once it is brought back', async ({ context, go, server }) => {
			const { page, leave, comeBack } = await keptTab(context);
			await go('?v=library&sel=e1-points:1', page);
			const reads = await holdReads(page);
			await page.evaluate(() => void dispatchEvent(new Event('focus')));
			await until('a read is under way', () => reads.length);
			await leave();
			const other = await context.newPage();
			await failSaves(other);
			await go('?v=library&sel=e1-points:1', other);
			await note(other).fill('mine');
			await failed(other);
			await other.close({ runBeforeUnload: true });
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs', like: 1 } });
			await comeBack();
			await until('it reads again', () => reads.length > 1);
			reads[0]();
			await sleep(500);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			for (const done of reads) done();
			await liked(page).waitFor();
			await sleep(500);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			assert.equal(await note(page).inputValue(), 'mine');
		});

		it('note: nor does the first read, begun before the page was left', async ({ context, go, server }) => {
			const past = await context.newPage();
			await failSaves(past);
			await go('?v=library&sel=e1-points:1', past);
			await note(past).fill('mine');
			await failed(past);
			await past.close({ runBeforeUnload: true });
			const { page, leave, comeBack } = await keptTab(context);
			const reads = await holdReads(page);
			await page.goto(`${server.base}${BOARD}?v=library&sel=e1-points:1`);
			await until('the first read is under way', () => reads.length);
			await leave();
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs', like: 1 } });
			await comeBack();
			reads[0]();
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			await until('it reads again', () => reads.length > 1);
			reads[1]();
			await liked(page).waitFor();
			await sleep(500);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			assert.equal(await note(page).inputValue(), 'mine');
		});

		it('note: one in line behind another save as its page was left waits, once brought back, for the board to be read', async ({ context, go, server }) => {
			const { page, leave, comeBack } = await keptTab(context);
			await go('?v=library&sel=e1-points:1', page);
			const like = await holdFirstSave(page, { reaches: true });
			await page.getByRole('button', { name: /^좋아요/ }).first().click();
			await until('the server has the first', async () => (await server.read()).items['e1-points:1']?.like === 1);
			await note(page).fill('mine');
			await note(page).blur();
			await leave();
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'theirs' } });
			await comeBack();
			const answered = page.waitForResponse((r) => isSave(r.request()));
			like();
			await answered;
			await sleep(700);
			assert.equal(await noteOf(server, 'e1-points:1'), 'theirs');
			assert.equal(await note(page).inputValue(), 'mine');
		});

		it('note: one whose record another tab’s took the place of while its page was away is still there after Back', async ({ context, go }) => {
			const { page, leave, comeBack } = await keptTab(context);
			const other = await go('?v=library&sel=e1-points:1');
			await go('?v=library&sel=e1-points:1', page);
			for (const p of [page, other]) await failSaves(p);
			await note(page).fill('from one tab');
			await failed(page);
			await leave();
			// (what it began as it went ends first: here it is not stopped)
			await sleep(300);
			await note(other).fill('from the other');
			await failed(other);
			await comeBack();
			await sleep(300);
			assert.equal(await note(page).inputValue(), 'from one tab');
		});

		it('note: without a server, a page brought back shows what was saved since and goes on saving', async ({ context, go }) => {
			await context.route(API, (r) => r.fulfill({ status: 404 }));
			const { page, leave, comeBack } = await keptTab(context);
			const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('betlab-board-v1'))?.items['e1-points:1']?.note);
			await go('?v=library&sel=e1-points:1', page);
			await note(page).fill('one');
			await until('it is saved', async () => (await saved()) === 'one');
			await leave();
			const other = await go('?v=library&sel=e1-points:1');
			await note(other).press('End');
			await other.keyboard.type(' two');
			await until('it is saved whole', async () => (await saved()) === 'one two');
			await other.close({ runBeforeUnload: true });
			await comeBack();
			await until('it shows', async () => (await note(page).inputValue()) === 'one two');
			await note(page).press('End');
			await page.keyboard.type(' three');
			await until('what is typed on is saved', async () => (await saved()) === 'one two three');
		});

		it('note: typed on a page brought back, before the server could be read, it is kept, and saved where nobody wrote', async ({ context, go, server }) => {
			const { page, leave, comeBack } = await keptTab(context);
			await go('?v=library&sel=e1-points:1', page);
			const typed = async (id, text) => {
				await page.locator(`[data-tile="${id}"]`).click();
				await leave();
				await page.route(API, (r) => r.fulfill({ status: 503 }));
				await comeBack();
				await note(page).fill(text);
				await note(page).blur();
				await sleep(300);
				await page.unroute(API);
			};
			await typed('e1-points:1', 'early');
			assert.equal(await noteOf(server, 'e1-points:1'), undefined);
			await readAgain(page);
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'early');
			// Typed over a field that was only empty because nothing had been read since.
			await server.post({ op: 'item', id: 'e1-points:2', patch: { note: 'theirs' } });
			await typed('e1-points:2', 'blind');
			await readAgain(page);
			await sleep(1000);
			assert.equal(await note(page).inputValue(), 'blind');
			assert.equal(await noteOf(server, 'e1-points:2'), 'theirs');
		});

		it('note: typed back to an earlier text, the last save failing, it is still saved', async ({ go, server }) => {
			await server.post({ op: 'item', id: 'e1-points:1', patch: { note: 'A' } });
			const page = await go('?v=library&sel=e1-points:1');
			const release = await holdFirstSave(page, { then: (r) => r.abort() });
			for (const text of ['B', 'A']) {
				await note(page).fill(text);
				await note(page).blur();
			}
			release();
			await failed(page);
			assert.equal(await noteOf(server, 'e1-points:1'), 'B');
			await page.unroute(API);
			await go('?v=library&sel=e1-points:1', page);
			await until('the server has it', async () => (await noteOf(server, 'e1-points:1')) === 'A');
		});

		it('note: emptied while its save is on the way, it ends up empty', async ({ go, server }) => {
			const page = await go('?v=library&sel=e1-points:1');
			const release = await holdFirstSave(page);
			for (const text of ['abc', '']) {
				await note(page).fill(text);
				await note(page).blur();
			}
			release();
			await until('the server has it empty', async () => (await noteOf(server, 'e1-points:1')) === '');
			assert.equal(await note(page).inputValue(), '');
		});

		// --- Esc in a note ---
		it('note: Esc saves and gives the keyboard back to its study', async ({ go, server }) => {
			const page = await go('?v=studies&s=e1-points');
			await panel(page, 'e1-points').locator('textarea').click();
			await page.keyboard.type('study note');
			await page.keyboard.press('Escape');
			await until('its cell has the keyboard', async () => (await focused(page)) === 'e1-points');
			await until('it is saved', async () => (await noteOf(server, 'e1-points')) === 'study note', 400);
			await page.keyboard.press('Shift+ArrowRight');
			await until('the arrows go on from it', async () => (await focused(page)) === 'e1-points-v2');
		});

		it('note: Esc gives the keyboard back to the tile, and to the element in 하나씩', async ({ go }) => {
			const page = await go('?v=library&sel=e1-points:2');
			await note(page).click();
			await page.keyboard.press('Escape');
			assert.equal(await focused(page), 'e1-points:2');
			assert.match(await query(page), /sel=e1-points:2/);
			await page.keyboard.press('ArrowRight');
			assert.equal(await focused(page), 'e1-points:3');
			await go('?v=triage&sel=e1-points:2', page);
			const shown = page.locator('[data-note-host] [data-handle]');
			const first = await shown.innerText();
			await note(page).click();
			await page.keyboard.press('Escape');
			assert.equal(await tab(page), 'triage');
			assert.ok(await page.evaluate(() => document.activeElement.matches('[data-note-host]')));
			await page.keyboard.press('ArrowRight');
			await until('the arrows go on', async () => (await shown.innerText()) !== first);
		});

		it('note: Esc leaves only the note in the live view and the request panel', async ({ go, server }) => {
			await server.post({ op: 'request.add', targets: [], text: '보낸 글' });
			const page = await go('?v=studies');
			await requests(page).click();
			await page.getByRole('textbox', { name: /^요청 r\d+ 내용$/ }).click();
			await page.keyboard.press('Escape');
			await sleep(400);
			assert.equal(await focused(page), 'dialog');
			await page.keyboard.press('Escape');
			await requestText(page).waitFor({ state: 'detached' });
			await pick(page, 'e1-points');
			await panel(page, 'e1-points').locator('[data-tile]').first().click();
			await viewerShown(page);
			await note(page.locator('[data-viewer]')).click();
			await page.keyboard.press('Escape');
			await sleep(400);
			assert.equal(await focused(page), 'dialog');
			const first = await handle(page);
			await page.keyboard.press('ArrowRight');
			await until('← → move again', async () => (await handle(page)) !== first);
			await page.keyboard.press('Escape');
			await viewerGone(page);
		});

		it('note: Esc while a syllable is being composed is the input method’s', async ({ go }) => {
			const page = await go('?v=studies');
			await pick(page, 'e1-points');
			await panel(page, 'e1-points').locator('[data-tile]').first().click();
			await viewerShown(page);
			const field = note(page.locator('[data-viewer]'));
			await field.click();
			// (Safari has ended the syllable by then, and says so by the code)
			for (const said of [{ isComposing: true }, { keyCode: 229 }]) {
				const taken = await field.evaluate((t, said) => {
					const e = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true });
					for (const [k, value] of Object.entries(said)) Object.defineProperty(e, k, { value });
					return !t.dispatchEvent(e);
				}, said);
				await sleep(400);
				assert.equal(taken, false);
				assert.equal(await focused(page), 'textarea');
				assert.equal(await viewer(page).count(), 1);
			}
		});

		it('shortcuts: the list names the way out of a note', async ({ go }) => {
			const page = await go('?v=studies');
			await page.keyboard.press('Shift+Slash');
			await page.getByRole('dialog').getByText(/^메모 칸에서/).waitFor();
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

		// --- What a screen reader is told ---
		it('landmarks: one main on every tab, and the thumbnail size has a name', async ({ go }) => {
			const page = await go('?v=library');
			assert.equal(await page.getByRole('slider', { name: '썸네일 크기' }).count(), 1);
			assert.equal(await page.getByRole('main').count(), 1);
			for (const v of ['studies', 'triage', 'compare', 'specs', 'terms', 'dropped']) {
				await go(`?v=${v}`, page);
				await until(`${v} is drawn inside main`, () =>
					page.evaluate(() => {
						const tab = document.querySelector('[role=tab][aria-selected=true]');
						const panel = tab && document.getElementById(tab.getAttribute('aria-controls'));
						return !!panel?.closest('main') && panel.checkVisibility() && panel.childElementCount > 0;
					})
				);
				assert.equal(await page.getByRole('main').count(), 1);
				assert.equal(await tab(page), v);
			}
		});

		it('lists and sliders: a list holds nothing but what is picked in it, and a slider nothing to press but says which element it is at', async ({ go }) => {
			/** What stands where a reader does not come, or loses count: in a list and none of its options, or inside a slider. */
			const amiss = (page) =>
				page.evaluate(() => {
					// (a plain box is nothing to a reader: what is in it is as if it were not there)
					const plain = (x) => ['DIV', 'SPAN'].includes(x.tagName) && ![...x.attributes].some((a) => /^(role|tabindex|aria-)/.test(a.name));
					const held = (x) => [...x.children].flatMap((y) => (plain(y) ? held(y) : [y]));
					const there = (x) => x.checkVisibility();
					return [
						...[...document.querySelectorAll('[role=listbox]')].filter(there).flatMap(held).filter((x) => x.getAttribute('role') !== 'option'),
						...[...document.querySelectorAll('[role=slider] :is(a, button, input, [role=button], [tabindex])')].filter(there)
					].map((x) => x.outerHTML.slice(0, 160));
				});
			const page = await go('?v=library');
			for (const [at, name] of [
				['?v=library', / 요소$/],
				['?v=library&g=study', 'E1 요소'],
				['?v=library&g=none&sort=recent', '모든 요소'],
				['?v=triage', '이웃 요소']
			]) {
				await go(at, page);
				await page.getByRole('listbox', { name }).first().getByRole('option').first().waitFor();
				assert.deepEqual(await amiss(page), [], at);
			}
			// In the live view: moved by its keys, the slider says what it has come to (also what the list, narrowed, leaves out).
			await go('?v=library&q=E1-2', page);
			await tile(page, 'e1-points:2').dblclick();
			const says = (what) => until(`the slider is at ${what}`, async () => /^\d+\.\d\d화면, (\S+) \S/.exec((await viewer(page).getByRole('slider').getAttribute('aria-valuetext').catch(() => '')) ?? '')?.[1] === what);
			await says('E1-2');
			assert.deepEqual(await amiss(page), [], 'the live view');
			await viewer(page).getByRole('slider').press('Home');
			await says('E1-1');
			await go('?v=compare&of=e1-points,e1-points-v3', page);
			await page.getByRole('slider', { name: '페이지의 어디를 보는지' }).waitFor();
			assert.deepEqual(await amiss(page), [], 'the comparison');
		});
	});
}
