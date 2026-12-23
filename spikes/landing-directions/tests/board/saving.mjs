// What the hub says when the page and the server are apart, in both engines: what the address asked for and is not
// there, what was not saved, whose text would be written over, and nothing counted before the board has been read.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { BOARD, harness, sleep, until } from './lib.mjs';

const API = '**/sites/betlab/api/board';
const REFS = '/sites/betlab/refs/';
const ONE = 'e1-points:1';
const query = (page) => page.evaluate(() => decodeURIComponent(location.search));
const note = (page) => page.locator('[data-note-host] textarea').first();
const tile = (page, id) => page.locator(`[data-grid] [data-tile="${id}"]`);
const like = (page) => page.getByRole('button', { name: /^좋아요/ }).first();
const itemOf = async (server, id) => (await server.read()).items[id];
const put = (server, id, patch) => server.post({ op: 'item', id, patch });
const isSave = (r) => r.method() === 'POST';
/** What the page's saves meet, reads going on. */
const saves = (page, how) => page.route(API, (r) => (isSave(r.request()) ? how(r) : r.continue()));
/** Each save arrives, and its answer is lost. */
const loseAnswers = (page) => saves(page, async (r) => void (await r.fetch(), await r.abort()));
const refuse = (page) => saves(page, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"no room"}' }));
/** The page reads the board now, not at its next turn. */
const look = (page) => page.evaluate(() => void dispatchEvent(new Event('focus')));
const readAgain = (page) =>
	Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/board') && !isSave(r.request())), look(page)]);
const goes = (locator) => locator.waitFor({ state: 'detached' });

/** What the address names and the tab has not. */
const named = (page) => page.locator('[data-named-line]');
/** The presses not saved. */
const lost = (page) => page.locator('[data-save-failed]');
/** Two texts of one note. */
const clash = (page) => page.locator('[data-note-clash]');
const keep = (box, how) => box.locator(`[data-keep="${how}"]`).click();

export function savingTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(`${engine}: 저장과 알림`, { concurrency: 3 }, () => {
		before(h.open);
		after(h.close);

		// --- An address of something that is not there ---
		it('address: an element that was discarded is said to be, and is brought back from there', async ({ go, server }) => {
			await put(server, 'e1-points:2', { bucket: 'drop' });
			const page = await go('?v=library&sel=e1-points:2');
			await named(page).filter({ hasText: '버린 요소입니다' }).waitFor();
			assert.equal(await page.locator('[data-grid] [aria-selected="true"]').count(), 0, 'no other is opened in its place');
			assert.match(await query(page), /sel=e1-points:2/);
			await named(page).locator('[data-named-restore]').click();
			await until('it is brought back', async () => !(await itemOf(server, 'e1-points:2')).bucket);
			await until('it is selected, with the keyboard', () =>
				page.evaluate(() => document.activeElement.getAttribute('data-tile') === 'e1-points:2' && document.activeElement.getAttribute('aria-selected') === 'true')
			);
			await goes(named(page));
		});

		it('address: one that left with its study leads to that study among the discarded', async ({ go, server }) => {
			await put(server, 'e1-points', { bucket: 'drop' });
			const page = await go('?v=library&sel=e1-points:2');
			await named(page).filter({ hasText: '버린 시안의 요소입니다' }).waitFor();
			assert.equal(await named(page).locator('[data-named-restore]').count(), 0);
			await named(page).locator('[data-named-dropped]').click();
			await until('its row has the keyboard', () => page.evaluate(() => document.activeElement.getAttribute('data-restore') === 'e1-points'));
			await goes(named(page));
		});

		for (const [what, at, says, pick] of [
			['a study', '?v=studies&s=none', '이 보드에 없는 시안입니다: none', (page) => page.locator('[data-study-card="r2-fields"] [data-cell]').click()],
			['an element', '?v=library&sel=none:3', '이 보드에 없는 요소입니다: none:3', (page) => tile(page, ONE).click()],
			['one of those compared', '?v=compare&of=e1-points,none,e1-points-v2', '이 보드에 없는 시안입니다: none', (page) => page.locator('[data-take-out]').first().click()],
			['a study without a spec', '?v=specs&s=e1-points', '스펙이 없는 시안입니다: E1 ', (page) => page.getByRole('tab', { name: /^요소/ }).click()]
		])
			it(`address: ${what} it has not is named, until something else is picked`, async ({ go }) => {
				const page = await go(at);
				await until('it is said', async () => (await named(page).innerText().catch(() => '')).startsWith(says));
				await pick(page);
				await goes(named(page));
				await until('nor does the address ask for it', async () => !(await query(page)).includes('none'));
			});

		it('address: a study it has not is named again on the way back to it', async ({ go }) => {
			const page = await go('?v=studies&s=none');
			await named(page).waitFor();
			await page.getByRole('tab', { name: /^요소/ }).click();
			await goes(named(page));
			await page.goBack();
			await named(page).waitFor();
			assert.equal(await query(page), '?v=studies&s=none');
		});

		it('address: a discarded element is named once the board can be read, and opened once it is brought back elsewhere', async ({ context, server }) => {
			await put(server, 'e1-points:2', { bucket: 'drop' });
			const page = await context.newPage();
			await page.route(API, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"no room"}' }));
			await page.goto(`${server.base}${BOARD}?v=library&sel=e1-points:2`);
			await page.locator('[data-save-error]').waitFor();
			const open = page.locator('[data-grid] [aria-selected="true"]');
			await until('it is open, for all that is known', async () => (await open.getAttribute('data-tile')) === 'e1-points:2');
			assert.equal(await named(page).count(), 0);
			await page.unroute(API);
			await readAgain(page);
			await named(page).filter({ hasText: '버린 요소입니다' }).waitFor();
			assert.equal(await open.count(), 0, 'no other is opened in its place');
			await put(server, 'e1-points:2', { bucket: null });
			await readAgain(page);
			await until('it is opened', async () => (await open.getAttribute('data-tile')) === 'e1-points:2');
			await goes(named(page));
			assert.match(await query(page), /sel=e1-points:2/);
		});

		// --- The same note written in two places ---
		for (const [how, kept] of [
			['both', 'theirs\nmine'],
			['mine', 'mine'],
			['theirs', 'theirs']
		])
			it(`note: written while another was saved in its place, it waits; ${how} kept`, async ({ go, server }) => {
				const page = await go(`?v=library&sel=${ONE}`);
				await put(server, ONE, { note: 'theirs' });
				await note(page).fill('mine');
				await clash(page).getByText('theirs').waitFor();
				// Typed on, it says nothing of the other.
				await note(page).press('End');
				await page.keyboard.type('!');
				await page.keyboard.press('Backspace');
				await sleep(900);
				assert.equal((await itemOf(server, ONE)).note, 'theirs');
				await keep(clash(page), how);
				await until('the field has it', async () => (await note(page).inputValue()) === kept);
				await until('the server has it', async () => (await itemOf(server, ONE)).note === kept);
				await goes(clash(page));
				assert.ok(await note(page).evaluate((t) => t === document.activeElement), 'the keyboard is in the field');
			});

		it('note: one that waits is said on the page when its field has gone, and settled there', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			await put(server, ONE, { note: 'theirs' });
			await note(page).fill('mine');
			await clash(page).waitFor();
			const line = page.locator(`[data-save-clash="item:${ONE}"]`);
			assert.equal(await line.count(), 0, 'its field says it');
			await tile(page, 'e1-points:2').click();
			await line.waitFor();
			await line.getByRole('button', { name: '두 글 보기' }).click();
			const box = page.getByRole('dialog');
			for (const text of ['mine', 'theirs']) await box.getByText(text, { exact: true }).waitFor();
			await keep(box, 'mine');
			await until('the server has it', async () => (await itemOf(server, ONE)).note === 'mine');
			await goes(line);
			await goes(box);
		});

		it('request: its text changed elsewhere meanwhile is not written over', async ({ go, server }) => {
			const { requests } = await server.post({ op: 'request.add', targets: [], text: '보낸 글' });
			const page = await go('?v=studies');
			await page.getByRole('button', { name: /^Claude에게 요청/ }).first().click();
			await server.post({ op: 'request.set', id: requests[0].id, patch: { text: '저쪽 글' } });
			await page.getByRole('textbox', { name: /^요청 r\d+ 내용$/ }).fill('이쪽 글');
			await clash(page).getByText('저쪽 글').waitFor();
			assert.equal((await server.read()).requests[0].text, '저쪽 글');
			await keep(clash(page), 'mine');
			await until('it is saved once said', async () => (await server.read()).requests[0].text === '이쪽 글');
		});

		// --- What was not saved ---
		it('a press the server refuses is named with its answer, and goes again from there', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			await refuse(page);
			await like(page).click();
			await until('it is said', async () => /E1-1 .+의 평가\(서버의 답: no room\)/.test(await lost(page).innerText().catch(() => '')));
			assert.equal(await like(page).getAttribute('aria-pressed'), 'false');
			await page.unroute(API);
			// (it stays, however often the board is read)
			await readAgain(page);
			await sleep(200);
			await lost(page).getByRole('button', { name: '다시 저장' }).click();
			await until('it is saved', async () => (await itemOf(server, ONE))?.like === 1);
			await goes(lost(page));
		});

		for (const [where, options, opens] of [
			['the live view', {}, async (page) => (await tile(page, ONE).click(), await page.keyboard.press('Enter'))],
			['a phone\'s sheet', { viewport: { width: 390, height: 844 } }, (page) => tile(page, ONE).click()]
		])
			it(`a press not saved in ${where} is named there, and goes again from there`, async ({ go, server }) => {
				const page = await go('?v=library');
				await opens(page);
				const layer = page.getByRole('dialog');
				await layer.waitFor();
				await refuse(page);
				await layer.getByRole('button', { name: /^좋아요/ }).click();
				const said = lost(layer);
				await until('it is said', async () => /E1-1 .+의 평가/.test(await said.innerText().catch(() => '')));
				assert.ok(await said.evaluate((p) => {
					const { left, right, top, bottom } = p.getBoundingClientRect();
					return p.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
				}), 'nothing is over it');
				await page.unroute(API);
				await said.getByRole('button', { name: '다시 저장' }).click();
				await until('it is saved', async () => (await itemOf(server, ONE))?.like === 1);
				await goes(said);
				assert.ok(await layer.evaluate((x) => x.contains(document.activeElement)), 'the keyboard stays in the layer');
			}, options);

		it('a press not saved is let go of, or pressed anew', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			await refuse(page);
			await like(page).click();
			await lost(page).getByRole('button', { name: '닫기' }).click();
			await goes(lost(page));
			await like(page).click();
			await lost(page).waitFor();
			await page.unroute(API);
			await like(page).click();
			await until('it is saved', async () => (await itemOf(server, ONE))?.like === 1);
			await goes(lost(page));
		});

		it('several discarded in one press, and refused, are one press again', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			await tile(page, ONE).click();
			await tile(page, 'e1-points:3').click({ modifiers: ['Shift'] });
			await refuse(page);
			await page.keyboard.press('3');
			await until('they are counted', async () => (await lost(page).innerText().catch(() => '')).includes('요소 3개의 분류'));
			await page.unroute(API);
			await lost(page).getByRole('button', { name: '다시 저장' }).click();
			await page.locator('[data-discard-line]').getByText('요소 3개').waitFor();
			assert.equal((await itemOf(server, 'e1-points:3')).bucket, 'drop');
			await goes(lost(page));
		});

		it('a press without an answer is under way, then not saved, and what the board has by then stands', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			server.pause();
			await like(page).click();
			await page.locator('[data-saving]').waitFor();
			await lost(page).waitFor({ timeout: 14_000 });
			await goes(page.locator('[data-saving]'));
			assert.equal(await like(page).getAttribute('aria-pressed'), 'false');
			server.resume();
			// (what it was sent before it went on may or may not have reached it)
			const has = async () => (await itemOf(server, ONE))?.like === 1;
			await has();
			await readAgain(page);
			await until('the page says what the board has', async () => (await has()) === !(await lost(page).count()));
			await until('and that it is there again', async () => !(await page.locator('[data-save-error]').count()));
		});

		it('a press that arrived though its answer was lost is not said to have failed', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			await loseAnswers(page);
			await tile(page, ONE).click();
			await page.keyboard.press('3');
			await page.locator('[data-discard-line]').waitFor();
			assert.equal((await itemOf(server, ONE)).bucket, 'drop');
			assert.equal(await lost(page).count(), 0);
			await page.getByRole('button', { name: /^Claude에게 요청/ }).first().click();
			const text = page.getByRole('textbox', { name: '요청 내용', exact: true });
			await text.fill('닿은 요청');
			await page.getByRole('button', { name: '보내기' }).click();
			await until('its text is emptied', async () => (await text.inputValue()) === '');
			assert.deepEqual((await server.read()).requests.map((r) => r.text), ['닿은 요청']);
		});

		it('the server away is said while it is, and no longer', async ({ go, server }) => {
			const page = await go('?v=studies');
			const away = page.locator('[data-save-error]');
			await server.down();
			await until('it is said', async () => (await look(page), await away.count()));
			await server.up();
			await until('no longer', async () => (await look(page), !(await away.count())));
		});

		// --- Before the board has been read ---
		for (const [what, path, counts] of [
			['the board', `${BOARD}?v=library`, '[data-progress]'],
			['참고', REFS, '[role=tab] .tabular-nums']
		])
			it(`${what}: nothing is counted until the marks have been read`, async ({ context, server }) => {
				const page = await context.newPage();
				let answer;
				const told = new Promise((done) => (answer = done));
				await page.route(API, async (r) => void (await told, await r.continue()));
				await page.goto(server.base + path);
				const list = page.locator(counts);
				await list.first().waitFor({ state: 'attached' });
				const seen = () => list.evaluateAll((l) => l.filter((x) => getComputedStyle(x).visibility === 'visible').length);
				await sleep(300);
				assert.equal(await seen(), 0);
				answer();
				await until('then they are', async () => (await seen()) === (await list.count()));
			});

		it('the board: no request is said to have been sent only once it has been read', async ({ context, server }) => {
			const page = await context.newPage();
			let answer;
			const told = new Promise((done) => (answer = done));
			await page.route(API, async (r) => void (await told, await r.continue()));
			const asked = page.waitForRequest((r) => r.url().endsWith('/api/board'));
			await page.goto(`${server.base}${BOARD}?v=studies`);
			await asked;
			await page.locator('[data-reading]').waitFor();
			await page.getByRole('button', { name: /^Claude에게 요청/ }).first().click();
			const none = page.getByText('아직 보낸 요청이 없다');
			await none.waitFor({ state: 'attached' });
			assert.equal(await none.isVisible(), false);
			answer();
			await none.waitFor();
			await goes(page.locator('[data-reading]'));
		});

		// --- 참고 ---
		it('참고: a mark that was not saved is named under the bar, whatever is scrolled, and goes again', async ({ go, server }) => {
			const page = await go(REFS);
			const name = await page.getByRole('heading', { level: 2 }).first().innerText();
			await refuse(page);
			await like(page).click();
			await until('it is said', async () => (await lost(page).innerText().catch(() => '')).includes(`${name}의 평가`));
			const header = page.locator('[data-hub] > header');
			assert.ok(await header.evaluate((x) => x.contains(document.querySelector('[data-save-failed]'))));
			await page.unroute(API);
			await lost(page).getByRole('button', { name: '다시 저장' }).click();
			await until('it is saved', async () => Object.values((await server.read()).items).some((i) => i.like === 1));
			await goes(lost(page));
		});
	});
}
