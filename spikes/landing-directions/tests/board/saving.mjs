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
			['an element, in 하나씩 보기,', '?v=triage&sel=none:3', '이 보드에 없는 요소입니다: none:3', (page) => page.keyboard.press('ArrowRight')],
			['one of those compared', '?v=compare&of=e1-points,none,e1-points-v2', '이 보드에 없는 시안입니다: none', (page) => page.locator('[data-take-out]').first().click()],
			['a study without a spec', '?v=specs&s=e1-points', '스펙이 없는 시안입니다: E1 ', (page) => page.getByRole('tab', { name: /^요소/ }).click()]
		])
			it(`address: ${what} it has not is named, until something else is picked`, async ({ go }) => {
				const page = await go(at);
				const said = async () => (await named(page).innerText().catch(() => '')).startsWith(says);
				await until('it is said', said);
				// (what the tab opened in its place is not what was asked for)
				await sleep(400);
				await page.reload();
				await until('and again after a reload', said);
				await page.locator('[data-study-card], [data-tile], [data-take-out], [data-board-v6] [role=tabpanel] *').first().waitFor();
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

		it('discarded in another window: the element open stays so, with the note being written there, and is said to be', async ({ go, server }) => {
			const two = 'e1-points:2';
			const page = await go(`?v=library&sel=${two}`);
			await note(page).click();
			await page.keyboard.type('앞');
			await put(server, two, { bucket: 'drop' });
			await readAgain(page);
			await named(page).filter({ hasText: '버린 요소입니다: E1-2' }).waitFor();
			await page.keyboard.type('뒤');
			await until('the whole note is its own', async () => (await itemOf(server, two)).note === '앞뒤');
			assert.equal((await itemOf(server, 'e1-points:3'))?.note, undefined);
			assert.match(await query(page), /sel=e1-points:2/);
			await put(server, two, { bucket: null });
			await readAgain(page);
			await goes(named(page));
			await until('it is in the grid again, selected', async () => (await tile(page, two).getAttribute('aria-selected')) === 'true');
		});

		it('discarded in another window: 되살리기 that is not saved leaves it said, and goes again', async ({ go, server }) => {
			await put(server, 'e1-points:2', { bucket: 'drop' });
			const page = await go('?v=library&sel=e1-points:2');
			await refuse(page);
			await named(page).locator('[data-named-restore]').click();
			await lost(page).waitFor();
			await named(page).filter({ hasText: '버린 요소입니다: E1-2' }).waitFor();
			await page.unroute(API);
			await lost(page).getByRole('button', { name: '다시 저장' }).click();
			await until('it is brought back', async () => !(await itemOf(server, 'e1-points:2')).bucket);
			await goes(named(page));
			await goes(lost(page));
			assert.equal(await tile(page, 'e1-points:2').getAttribute('aria-selected'), 'true');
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

		it('a press not saved is not said to be while a later one of the same is under way', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			const answers = [];
			await saves(page, (r) => void answers.push(r));
			await like(page).click();
			await page.getByRole('button', { name: /^싫어요/ }).first().click();
			await until('the first has left', () => answers.length === 1);
			await answers[0].fulfill({ status: 503, contentType: 'application/json', body: '{"error":"no room"}' });
			await until('the second has left', () => answers.length === 2);
			await sleep(200);
			assert.equal(await lost(page).count(), 0);
			await answers[1].continue();
			await until('it is saved', async () => (await itemOf(server, ONE))?.like === -1);
			await sleep(200);
			assert.equal(await lost(page).count(), 0);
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

		it('request: one with the same words about something else is not taken for the one that was not sent', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			await tile(page, ONE).click();
			await page.keyboard.press('r');
			await page.getByRole('button', { name: /^Claude에게 요청/ }).first().click();
			const text = page.getByRole('textbox', { name: '요청 내용', exact: true });
			await text.fill('고쳐 줘');
			// (the other is saved as this one is lost)
			await saves(page, async (r) => {
				await server.post({ op: 'request.add', targets: ['e1-points:3'], text: '고쳐 줘' });
				await r.abort();
			});
			await page.getByRole('button', { name: '보내기' }).click();
			await page.getByText('보내지 못했습니다').waitFor();
			assert.equal(await text.inputValue(), '고쳐 줘');
			await page.reload();
			await page.getByRole('button', { name: /^Claude에게 요청/ }).first().click();
			await page.locator('[data-request]').first().waitFor();
			assert.equal(await text.inputValue(), '고쳐 줘');
			assert.equal(await page.getByRole('button', { name: /빼기$/ }).count(), 1);
		});

		it('the server away is not said for a reading that failed after a later one had answered', async ({ go }) => {
			const page = await go('?v=studies');
			const reads = [];
			await page.route(API, (r) => void reads.push(r));
			await look(page);
			await until('one is under way', () => reads.length === 1);
			await look(page);
			await until('and a later one', () => reads.length === 2);
			await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/board')), reads[1].continue()]);
			await reads[0].abort();
			await sleep(300);
			assert.equal(await page.locator('[data-save-error]').count(), 0);
		});

		it('the keyboard on a line that goes by itself goes on to the tab', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			await refuse(page);
			await like(page).click();
			await lost(page).getByRole('button', { name: '다시 저장' }).focus();
			await page.unroute(API);
			await put(server, ONE, { like: 1 });
			await readAgain(page);
			await goes(lost(page));
			await until('it is there', () => page.evaluate(() => document.activeElement.matches('[role="tab"][aria-selected="true"]')));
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

		it('a board this browser keeps, and cannot read, is not counted', async ({ context, server }) => {
			const page = await context.newPage();
			await page.addInitScript(() => localStorage.setItem('betlab-board-v1', '{"v":9}'));
			await page.route(API, (r) => r.fulfill({ status: 404 }));
			await page.goto(`${server.base}${BOARD}?v=library`);
			await page.locator('[data-save-error]').waitFor();
			const list = page.locator('[data-progress]');
			assert.ok(await list.count());
			assert.equal(await list.evaluateAll((l) => l.filter((x) => getComputedStyle(x).visibility === 'visible').length), 0);
		});

		for (const [where, path, opens] of [
			['참고', REFS, () => {}],
			['the live view', `${BOARD}?v=library&sel=${ONE}`, async (page) => (await tile(page, ONE).click(), await page.keyboard.press('Enter'), await page.getByRole('dialog').waitFor())]
		])
			it(`a press without an answer is said to be under way in ${where} too`, async ({ go, server }) => {
				const page = await go(path);
				await opens(page);
				const at = (await page.getByRole('dialog').count()) ? page.getByRole('dialog') : page;
				server.pause();
				await like(at).click();
				await at.locator('[data-saving]').waitFor();
				server.resume();
				await goes(at.locator('[data-saving]'));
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

		const ref = (page, slug) => page.locator(`[data-ref="${slug}"]`);
		const isOpen = async (page, slug) => (await ref(page, slug).getAttribute('aria-current')) === 'true';
		const onRow = (page, slug) => page.evaluate((s) => document.activeElement.getAttribute('data-ref') === s, slug);
		const gone = (page) => page.locator('[data-gone]');

		it('참고: a site discarded in another window stays open, with the note being written there, and is said to be', async ({ go, server }) => {
			const page = await go(REFS);
			const two = await page.locator('[data-ref]').nth(1).getAttribute('data-ref');
			await ref(page, two).click();
			await page.locator('[data-note]').click();
			await page.keyboard.type('앞');
			await put(server, `ref-${two}`, { bucket: 'drop' });
			await readAgain(page);
			await gone(page).filter({ hasText: '버린 사이트입니다' }).waitFor();
			assert.equal(await ref(page, two).count(), 0);
			await page.keyboard.type('뒤');
			await until('the whole note is its own', async () => (await itemOf(server, `ref-${two}`)).note === '앞뒤');
			assert.deepEqual(Object.keys((await server.read()).items), [`ref-${two}`]);
			// (the steps go on from its place, over it)
			const three = await page.locator('[data-ref]').nth(1).getAttribute('data-ref');
			await page.locator('[data-step="1"]').click();
			await until('the next is open', () => isOpen(page, three));
			await goes(gone(page));
		});

		it('참고: the address of a discarded site opens it, said to be, and 되살리기 brings it back', async ({ go, server }) => {
			const page = await go(REFS);
			const two = await page.locator('[data-ref]').nth(1).getAttribute('data-ref');
			await ref(page, two).click();
			const at = await query(page);
			assert.ok(at.endsWith(`ref=${two}`));
			await put(server, `ref-${two}`, { bucket: 'drop' });
			await page.reload();
			await gone(page).waitFor();
			assert.equal(await query(page), at);
			assert.equal(await page.locator('[data-ref][aria-current]').count(), 0, 'no other is opened in its place');
			await refuse(page);
			await gone(page).getByRole('button', { name: '되살리기' }).click();
			await lost(page).waitFor();
			await until('it is said again, with the keyboard', () => page.evaluate(() => document.activeElement.matches('[data-gone-restore]')));
			await page.unroute(API);
			await page.keyboard.press('Enter');
			await until('it is brought back', async () => !(await itemOf(server, `ref-${two}`)).bucket);
			await until('its row has the keyboard', () => onRow(page, two));
			assert.ok(await isOpen(page, two));
			await goes(gone(page));
			await goes(lost(page));
		});

		it('참고: discarding opens the next, 되돌리기 opens it again, and one not saved leaves things as they were', async ({ go, server }) => {
			const page = await go(REFS);
			const [one, two] = await page.locator('[data-ref]').evaluateAll((l) => l.slice(0, 2).map((x) => x.dataset.ref));
			const undo = page.locator('[data-undo]');
			await refuse(page);
			await page.locator('[data-discard]').click();
			await lost(page).waitFor();
			await until('it is open again', () => isOpen(page, one));
			assert.equal(await undo.count(), 0);
			await page.unroute(API);
			await page.locator('[data-discard]').click();
			await until('the next is open', () => isOpen(page, two));
			await undo.waitFor();
			assert.equal(await gone(page).count(), 0);
			await refuse(page);
			await undo.click();
			await lost(page).waitFor();
			await until('what was open is again, with the keyboard on 되돌리기', async () => (await isOpen(page, two)) && (await page.evaluate(() => document.activeElement.matches('[data-undo]'))));
			assert.equal(await gone(page).count(), 0);
			assert.match(await query(page), new RegExp(`ref=${two}$`));
			await page.unroute(API);
			await undo.click();
			await until('it is brought back', async () => !(await itemOf(server, `ref-${one}`)).bucket);
			await until('and open, with the keyboard on its row', async () => (await isOpen(page, one)) && (await onRow(page, one)));
		});

		// --- 스타일 참고 ---
		const COMMON = '/shared/common/api/board';
		/** The page of style canvases, with three of them. */
		const goTaste = async ({ context, go }, at = '') => {
			const page = await context.newPage();
			const canvas = (slug) => ({ slug, title: slug, source: '', feels: '', dir: slug, values: [], pieces: [{ id: 'hero', name: 'Hero' }], updated: '' });
			await page.route('**/refs/taste/**', (r) =>
				r.request().url().endsWith('index.json') ? r.fulfill({ json: { canvases: ['one', 'two', 'three'].map(canvas) } }) : r.fulfill({ contentType: 'text/html', body: '' })
			);
			return go(`/sites/betlab/taste/${at}`, page);
		};
		const tidy = (page) => page.getByRole('region', { name: '정리' });
		const drop = (server, id) => server.post({ op: 'item', id, patch: { bucket: 'drop' } }, COMMON);

		it('스타일 참고: a canvas discarded in another window stays open, and the request being written there is about it', async ({ server, ...at }) => {
			const page = await goTaste(at);
			await ref(page, 'two').click();
			await page.getByRole('textbox', { name: 'two에 대한 요청' }).fill('이렇게');
			await drop(server, 'taste:two');
			await until('it is said to be', async () => (await look(page), (await tidy(page).innerText()).includes('버린 캔버스입니다')));
			assert.match(await query(page), /ref=two$/);
			await page.getByRole('button', { name: '요청 남기기' }).click();
			await until('it is about that one', async () => (await server.read()).requests[0]?.targets[0] === 'taste:two');
			// (Safari gives a pressed button no focus: from the keyboard)
			await tidy(page).getByRole('button', { name: '되살리기' }).focus();
			await page.keyboard.press('Enter');
			await until('it is brought back', async () => !(await server.read(COMMON)).items['taste:two'].bucket);
			await until('its row is there, open', () => isOpen(page, 'two'));
			await until('the keyboard is on what took the place of 되살리기', () => page.evaluate(() => document.activeElement.matches('[data-discard]')));
		});

		it('스타일 참고: the address of a discarded canvas or piece opens it, said to be', async ({ server, ...at }) => {
			await drop(server, 'taste:one');
			await drop(server, 'taste:two/hero');
			const plain = await goTaste(at);
			await until('without one, the first that is not discarded is open', () => isOpen(plain, 'two'));
			const piece = await goTaste(at, '?ref=two&piece=hero');
			await until('the piece', async () => (await tidy(piece).innerText()).includes('버린 조각입니다'));
			assert.match(await query(piece), /ref=two&piece=hero$/);
			const canvas = await goTaste(at, '?ref=one');
			await until('the canvas', async () => (await tidy(canvas).innerText()).includes('버린 캔버스입니다'));
			assert.match(await query(canvas), /ref=one$/);
			await ref(canvas, 'three').click();
			await until('another is opened', () => isOpen(canvas, 'three'));
			assert.equal(await ref(canvas, 'one').count(), 0);
		});

		it('스타일 참고: discarding opens the next, 되돌리기 opens it again, and one not saved leaves things as they were', async ({ server, ...at }) => {
			const page = await goTaste(at);
			const stop = (page) => page.route(`**${COMMON}`, (r) => (isSave(r.request()) ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"no room"}' }) : r.continue()));
			const undo = page.locator('[data-undo]');
			await ref(page, 'two').click();
			await stop(page);
			await page.locator('[data-discard]').click();
			await lost(page).waitFor();
			await until('it is open again', () => isOpen(page, 'two'));
			await page.unroute(`**${COMMON}`);
			await page.locator('[data-discard]').click();
			await until('the next is open', () => isOpen(page, 'three'));
			assert.match(await query(page), /ref=three$/);
			await undo.waitFor();
			await stop(page);
			await undo.click();
			await lost(page).waitFor();
			await until('what was open is again, with the keyboard on 되돌리기', async () => (await isOpen(page, 'three')) && (await page.evaluate(() => document.activeElement.matches('[data-undo]'))));
			await page.unroute(`**${COMMON}`);
			await undo.click();
			await until('it is brought back', async () => !(await server.read(COMMON)).items['taste:two'].bucket);
			await until('and open, with the keyboard on its row', async () => (await isOpen(page, 'two')) && (await onRow(page, 'two')));
		});
	});
}
