// What the hub says when the page and the server are apart, in both engines: what the address asked for and is not
// there, what was not saved, whose text would be written over, and nothing counted before the board has been read.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { BOARD, harness, keptTab, sleep, TOGETHER, until } from './lib.mjs';

const API = '**/sites/betlab/api/board';
const REFS = '/sites/betlab/refs/';
/** What was discarded on 스타일 참고 is kept for every project at once. */
const COMMON = '/shared/common/api/board';
const ONE = 'e1-points:1';
const TWO = 'e1-points:2';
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
const NO = { status: 503, contentType: 'application/json', body: '{"error":"no room"}' };
const refuse = (page) => saves(page, (r) => r.fulfill(NO));
/** The page reads the board now, not at its next turn. */
const look = (page) => page.evaluate(() => void dispatchEvent(new Event('focus')));
const readAgain = (page) =>
	Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/board') && !isSave(r.request())), look(page)]);
const goes = (locator) => locator.waitFor({ state: 'detached' });
/** Of these, how many can be seen (or would be, scrolled to). */
const seen = (list) => list.evaluateAll((l) => l.filter((x) => getComputedStyle(x).visibility === 'visible').length);
/** Nothing covers the middle of it. */
const onTop = (locator) =>
	locator.evaluate((x) => {
		const { left, right, top, bottom } = x.getBoundingClientRect();
		return x.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
	});
const focused = (page, selector) => until(`the keyboard is on ${selector}`, () => page.evaluate((s) => document.activeElement.matches(s), selector));
/** Safari gives a pressed button no focus: from the keyboard. */
const press = async (page, button) => (await button.focus(), await page.keyboard.press('Enter'));

/** What the address names and the tab has not. */
const named = (page) => page.locator('[data-named-line]');
/** What a panel says of what is open in it, once that was discarded. */
const droppedLine = (at) => at.locator('[data-dropped-line]');
/** The presses not saved. */
const lost = (page) => page.locator('[data-save-failed]');
/** Two texts of one note. */
const clash = (page) => page.locator('[data-note-clash]');
const keep = (box, how) => box.locator(`[data-keep="${how}"]`).click();

// 참고: the site a page has open, by its row; what it says of one that was discarded.
const ref = (page, slug) => page.locator(`[data-ref="${slug}"]`);
const refs = (page) => page.locator('[data-ref]').evaluateAll((l) => l.map((x) => x.dataset.ref));
const isOpen = async (page, slug) => (await ref(page, slug).getAttribute('aria-current').catch(() => '')) === 'true';
const onRow = (page, slug) => page.evaluate((s) => document.activeElement.getAttribute('data-ref') === s, slug);
const gone = (page) => page.locator('[data-gone]');

// 스타일 참고: its folder has these canvases, with two pieces each.
const canvases = (list) => (r) =>
	r.request().url().endsWith('index.json')
		? r.fulfill({ json: { canvases: list.map((slug) => ({ slug, title: slug, source: '', feels: '', dir: slug, values: [], pieces: [{ id: 'hero', name: 'Hero' }, { id: 'foot', name: 'Foot' }], updated: '' })) } })
		: r.fulfill({ contentType: 'text/html', body: '' });
const TASTE = '/sites/betlab/taste/';
const goTaste = async ({ context, go }, at = '', list = ['one', 'two', 'three'], page) => {
	page ??= await context.newPage();
	await page.route('**/refs/taste/**', canvases(list));
	return go(TASTE + at, page);
};
const tidy = (page) => page.getByRole('region', { name: '정리' });
/** The field of the request about a canvas or a piece, and what is to be in it. */
const asking = (page, what) => page.getByRole('textbox', { name: `${what}에 대한 요청`, exact: true });
const has = (page, what, text) =>
	until(`the field of ${what} has "${text}"`, async () => (await asking(page, what).inputValue({ timeout: 500 }).catch(() => undefined)) === text);
const leaveIt = (page) => page.getByRole('button', { name: '보내기', exact: true }).click();
const pickPiece = async (page, name) => (await page.getByLabel('볼 조각').click(), await page.getByRole('option', { name }).click());
const leftThere = async (server) => (await server.read()).requests.map((r) => [r.text, ...r.targets]);
const drop = (server, id) => server.post({ op: 'item', id, patch: { bucket: 'drop' } }, COMMON);
const refuseCommon = (page) => page.route(`**${COMMON}`, (r) => (isSave(r.request()) ? r.fulfill(NO) : r.continue()));

export function savingTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(`${engine}: 저장과 알림`, { concurrency: TOGETHER }, () => {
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
			['a study without a spec', '?v=specs&s=e1-points', '스펙이 없는 시안입니다: E1 ', (page) => page.getByRole('tab', { name: /^요소/ }).click()],
			['a term', '?v=terms&term=none', '용어 사전에 없는 용어입니다: none', (page) => page.getByText('헷갈리기 쉬운 것').first().getByRole('button').first().click()],
			['a term, the tab left for another,', '?v=terms&term=none', '용어 사전에 없는 용어입니다: none', (page) => page.getByRole('tab', { name: /^스펙/ }).click()]
		])
			it(`address: ${what} it has not is named, until something else is picked`, async ({ go }) => {
				const page = await go(at);
				const said = async () => (await named(page).innerText().catch(() => '')).startsWith(says);
				await until('it is said', said);
				// (what the tab opened in its place is not what was asked for)
				await sleep(400);
				await page.reload();
				await until('and again after a reload', said);
				await page.locator('[data-study-card], [data-tile], [data-take-out], [data-board] [role=tabpanel] *').first().waitFor();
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
			await page.route(API, (r) => r.fulfill(NO));
			await page.goto(`${server.base}${BOARD}?v=library&sel=e1-points:2`);
			await page.locator('[data-save-error]').waitFor();
			const open = page.locator('[data-grid] [aria-selected="true"]');
			assert.equal((await named(page).count()) + (await open.count()), 0, 'nothing is known of it yet');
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
			await droppedLine(page).filter({ hasText: '버린 요소입니다' }).waitFor();
			await page.keyboard.type('뒤');
			await until('the whole note is its own', async () => (await itemOf(server, two)).note === '앞뒤');
			assert.equal((await itemOf(server, 'e1-points:3'))?.note, undefined);
			assert.match(await query(page), /sel=e1-points:2/);
			await put(server, two, { bucket: null });
			await readAgain(page);
			await goes(droppedLine(page));
			await until('it is in the grid again, selected', async () => (await tile(page, two).getAttribute('aria-selected')) === 'true');
		});

		it('discarded in another window: 되살리기 that is not saved leaves it said, and goes again', async ({ go, server }) => {
			await put(server, 'e1-points:2', { bucket: 'drop' });
			const page = await go('?v=library&sel=e1-points:2');
			await refuse(page);
			await named(page).locator('[data-named-restore]').click();
			await lost(page).waitFor();
			await droppedLine(page).filter({ hasText: '버린 요소입니다' }).waitFor();
			await page.unroute(API);
			await lost(page).getByRole('button', { name: '다시 저장' }).click();
			await until('it is brought back', async () => !(await itemOf(server, 'e1-points:2')).bucket);
			await goes(droppedLine(page));
			await goes(lost(page));
			assert.equal(await tile(page, 'e1-points:2').getAttribute('aria-selected'), 'true');
		});

		for (const [where, at, opens] of [
			['the grid', `?v=library&sel=${TWO}`, () => {}],
			['하나씩 보기', `?v=triage&sel=${TWO}`, () => {}],
			['the live view', `?v=library&sel=${TWO}`, async (page) => (await tile(page, TWO).focus(), await page.keyboard.press('Enter'), await page.getByRole('dialog').waitFor())]
		])
			it(`discarded in another window while it is open in ${where}: its panel says so, and brings it back`, async ({ go, server }) => {
				const page = await go(at);
				await opens(page);
				const panel = page.locator((await page.getByRole('dialog').count()) ? '[role="dialog"] [data-note-host]' : '[data-note-host]');
				await panel.locator('[data-bucket-choice]').first().waitFor();
				await put(server, TWO, { bucket: 'drop' });
				await readAgain(page);
				const said = droppedLine(panel);
				await said.filter({ hasText: '버린 요소입니다' }).waitFor();
				assert.ok(await onTop(said), 'nothing is over it');
				await press(page, said.getByRole('button', { name: '되살리기' }));
				await until('it is brought back', async () => !(await itemOf(server, TWO)).bucket);
				await goes(said);
				await focused(page, '[data-bucket-choice]');
				// (with its study: that is what is brought back)
				await put(server, 'e1-points', { bucket: 'drop' });
				await readAgain(page);
				await said.filter({ hasText: '버린 시안 E1의 요소입니다' }).waitFor();
				await press(page, said.getByRole('button', { name: '시안 되살리기' }));
				await until('its study is brought back', async () => !(await itemOf(server, 'e1-points')).bucket);
				await goes(said);
			});

		it('address: a study that was discarded is open, said to be, and brought back from its panel', async ({ go, server }) => {
			await put(server, 'e1-points', { bucket: 'drop' });
			const page = await go('?v=studies&s=e1-points');
			const panel = page.locator('[data-study-panel="e1-points"]');
			await droppedLine(panel).filter({ hasText: '버린 시안입니다' }).waitFor();
			await press(page, droppedLine(panel).getByRole('button', { name: '되살리기' }));
			await until('it is brought back', async () => !(await itemOf(server, 'e1-points')).bucket);
			await goes(droppedLine(panel));
			await focused(page, '[data-bucket-choice]');
		});

		it('비교: a study that was discarded is said to be, and is brought back from its column', async ({ go, server }) => {
			await put(server, 'e1-points', { bucket: 'drop' });
			const page = await go('?v=compare&of=e1-points,e1-points-v2');
			const column = page.locator('[data-compare="e1-points"]');
			await droppedLine(column).filter({ hasText: '버린 시안입니다' }).waitFor();
			assert.equal(await droppedLine(page).count(), 1);
			await press(page, column.getByRole('button', { name: '되살리기' }));
			await until('it is brought back', async () => !(await itemOf(server, 'e1-points')).bucket);
			await goes(droppedLine(page));
			await focused(page, '[data-compare="e1-points"] [data-name]');
		});

		for (const [where, at, id, button, to, api] of [
			['the board', `${BOARD}?v=library&sel=${TWO}`, TWO, '[data-named-restore]', `[data-tile="${TWO}"]`],
			['a panel of the board', `${BOARD}?v=studies&s=e1-points`, 'e1-points', '[data-bring-back]', '[data-bucket-choice]'],
			['비교', `${BOARD}?v=compare&of=e1-points,e1-points-v2`, 'e1-points', '[data-bring-back]', '[data-compare="e1-points"] [data-name]'],
			['참고', `${REFS}?ref=REF`, 'ref-REF', '[data-gone-restore]', '[data-ref="REF"]'],
			['스타일 참고', `${TASTE}?ref=two`, 'taste:two', 'section button:text("되살리기")', '[data-discard]', COMMON]
		])
			it(`the keyboard on 되살리기 goes on when that is brought back elsewhere: ${where}`, async ({ context, go, server }) => {
				const page = await goTaste({ context, go }, '');
				const [slug] = where === '참고' ? await refs(await go(REFS, page)) : [];
				const its = (x) => x.replace('REF', slug);
				await server.post({ op: 'item', id: its(id), patch: { bucket: 'drop' } }, api);
				await go(its(at), page);
				await page.locator(button).focus();
				await server.post({ op: 'item', id: its(id), patch: { bucket: null } }, api);
				await look(page);
				await focused(page, its(to));
			});

		it('address: a site 참고 has not is named, until one is picked', async ({ go, server }) => {
			let page = await go(REFS);
			const [one, two] = await refs(page);
			// (nor does the first that is not discarded, once the marks are read, take its place in the address)
			await put(server, `ref-${one}`, { bucket: 'drop' });
			page = await go(`${REFS}?ref=none`);
			for (const turn of ['at first', 'after a reload']) {
				await named(page).filter({ hasText: '이 목록에 없는 사이트입니다: none' }).waitFor();
				await until(`the first is open ${turn}`, () => isOpen(page, two));
				assert.equal(await query(page), '?ref=none');
				if (turn === 'at first') await page.reload();
			}
			await ref(page, two).click();
			await goes(named(page));
			await until('the address names what was picked', async () => (await query(page)).endsWith(`ref=${two}`));
		});

		for (const [what, at, says, shown] of [
			['canvas', '?ref=none&piece=hero', '이 목록에 없는 캔버스입니다: none', 'one'],
			['piece', '?ref=two&piece=none', '이 캔버스에 없는 조각입니다: two/none', 'two']
		])
			it(`address: a ${what} 스타일 참고 has not is named, until one is picked`, async (t) => {
				const page = await goTaste(t, at);
				for (const turn of ['at first', 'after a reload']) {
					await named(page).filter({ hasText: says }).waitFor();
					await until(`another is open ${turn}`, () => isOpen(page, shown));
					// (whole: a piece of the same name is not the one asked for)
					assert.equal(new URL(await page.locator('iframe').getAttribute('src'), 'http://x').search, '');
					assert.equal(await query(page), at);
					if (turn === 'at first') await page.reload();
				}
				await ref(page, shown).click();
				await goes(named(page));
				await until('the address names what was picked', async () => (await query(page)) === `?ref=${shown}`);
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

		it('note: one refused for another text goes once that is taken back', async ({ go, server }) => {
			await put(server, ONE, { note: 'base' });
			const page = await go(`?v=library&sel=${ONE}`);
			await put(server, ONE, { note: 'other' });
			await note(page).fill('base mine');
			await clash(page).getByText('other').waitFor();
			await note(page).blur();
			await put(server, ONE, { note: 'base' });
			await readAgain(page);
			await until('it is saved', async () => (await itemOf(server, ONE)).note === 'base mine');
			await goes(clash(page));
			await goes(page.locator('[data-save-notes]'));
		});

		it('note: one that waited, never sent, goes once the other text is taken back', async ({ go, server }) => {
			await put(server, ONE, { note: 'base' });
			const page = await go(`?v=library&sel=${ONE}`);
			// (the other is read before this one would leave)
			await note(page).evaluate(async (field, id) => {
				field.focus();
				field.value = 'base mine';
				field.dispatchEvent(new InputEvent('input', { bubbles: true }));
				await fetch('../api/board', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'item', id, patch: { note: 'other' } }) });
				dispatchEvent(new Event('focus'));
			}, ONE);
			await clash(page).getByText('other').waitFor();
			await note(page).blur();
			await sleep(700);
			assert.equal((await itemOf(server, ONE)).note, 'other');
			await put(server, ONE, { note: 'base' });
			await readAgain(page);
			await until('it is saved', async () => (await itemOf(server, ONE)).note === 'base mine');
			await goes(clash(page));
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
			await press(page, box.locator('[data-keep="mine"]'));
			await until('the server has it', async () => (await itemOf(server, ONE)).note === 'mine');
			await goes(line);
			await goes(box);
			// (what opened it has gone with the line)
			await focused(page, '[role="tab"][aria-selected="true"]');
		});

		it('note: two texts that were settled do not come up again by themselves for the next two', async ({ go, server }) => {
			const page = await go(`?v=library&sel=${ONE}`);
			const line = page.locator(`[data-save-clash="item:${ONE}"]`);
			const box = page.getByRole('dialog');
			const twice = async (mine, theirs) => {
				await put(server, ONE, { note: theirs });
				await note(page).fill(mine);
				await clash(page).waitFor();
				await tile(page, TWO).click();
				await line.waitFor();
			};
			await twice('mine', 'theirs');
			await line.getByRole('button', { name: '두 글 보기' }).click();
			await keep(box, 'mine');
			await until('the server has it', async () => (await itemOf(server, ONE)).note === 'mine');
			await goes(box);
			await tile(page, ONE).click();
			await twice('mine too', 'theirs too');
			await sleep(300);
			assert.equal(await box.count(), 0);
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

		// --- Whose change it is ---
		it('a browser that a program drives says so with each change it sends, and a person’s does not', async ({ context, go }) => {
			const mine = await context.newPage();
			await mine.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
			for (const [page, by] of [[await context.newPage(), 'automation'], [mine, undefined]]) {
				/** Who the change that `press` sends says it is by. */
				const saidBy = async (press) => (await Promise.all([page.waitForRequest(isSave), press()]))[0].headers()['x-board-by'];
				await go(`?v=library&sel=${ONE}`, page);
				assert.equal(await saidBy(() => like(page).click()), by, 'a rating');
				await goTaste({ context, go }, '?ref=two', undefined, page);
				await asking(page, 'two').fill('더 크게');
				assert.equal(await saidBy(() => leaveIt(page)), by, 'a request');
			}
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
				assert.ok(await onTop(said), 'nothing is over it');
				assert.equal(await page.getByRole('alert').filter({ hasText: '의 평가' }).count(), 1, 'it is said aloud once');
				await page.unroute(API);
				await said.getByRole('button', { name: '다시 저장' }).click();
				await until('it is saved', async () => (await itemOf(server, ONE))?.like === 1);
				await goes(said);
				assert.ok(await layer.evaluate((x) => x.contains(document.activeElement)), 'the keyboard stays in the layer');
			}, options);

		it('request: its text not saved is said in the sheet that covers the page', async ({ go, server }) => {
			await server.post({ op: 'request.add', targets: [], text: '보낸 글' });
			const page = await go('?v=studies');
			await page.getByRole('button', { name: /^Claude에게 요청/ }).first().click();
			const sheet = page.getByRole('dialog');
			await sheet.locator('[data-request]').waitFor();
			await refuse(page);
			await sheet.getByRole('textbox', { name: /^요청 r\d+ 내용$/ }).fill('고친 글');
			const said = sheet.locator('[data-save-notes]');
			await said.filter({ hasText: '글을 아직 저장하지 못했습니다: 요청 「보낸 글」.' }).waitFor();
			await until('nothing is over it', () => onTop(said));
			await page.unroute(API);
			await readAgain(page);
			await until('it is saved', async () => (await server.read()).requests[0].text === '고친 글');
			await goes(said);
		}, { viewport: { width: 390, height: 844 } });

		it('a note from 참고 that was not saved is said to be from there on the board', async ({ go }) => {
			const page = await go(REFS);
			await refuse(page);
			await page.locator('[data-note]').fill('참고 글');
			await page.locator('[data-save-notes]').waitFor();
			await go('', page);
			await page.locator('[data-save-notes]').filter({ hasText: '참고에서 쓰던 것' }).waitFor();
		});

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
			await go(`?v=library&sel=${ONE}`, page);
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

		it('a note refused again and again goes on being sent, once a minute in the end', async ({ context, go, server }) => {
			const page = await context.newPage();
			await page.clock.install();
			await go(`?v=library&sel=${ONE}`, page);
			// (refused in the page itself: there are many)
			await page.evaluate((no) => {
				const { fetch } = window;
				window.refused = 0;
				window.fetch = (to, how) => (how?.method !== 'POST' || window.takes ? fetch(to, how) : (window.refused++, Promise.resolve(new Response(no.body, no))));
			}, NO);
			const refused = () => page.evaluate(() => window.refused);
			await note(page).fill('kept');
			// (the reads that follow come too close upon each other for this clock to go on by itself)
			await until('it has been refused', refused);
			await until('24 times', async () => (await look(page), (await refused()) >= 24), 25_000);
			await sleep(200);
			const often = await refused();
			for (let i = 0; i < 4; i++) await readAgain(page);
			await sleep(200);
			assert.equal(await refused(), often, 'not with every read of the board any more');
			await page.clock.fastForward(61_000);
			await until('a minute later it is', async () => (await refused()) === often + 1);
			await page.evaluate(() => (window.takes = true));
			await page.clock.fastForward(61_000);
			await until('and it is saved once the server takes it', async () => (await itemOf(server, ONE))?.note === 'kept');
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
		const places = [
			['the board', `${BOARD}?v=library`, API, '[data-tile], [data-progress], [data-result], [data-view-toggle="triage"] .tabular-nums'],
			['참고', REFS, API, '[data-ref], [role=tab] .tabular-nums'],
			['스타일 참고', TASTE, `**${COMMON}`, '[data-ref], [role=tab] .tabular-nums']
		];
		for (const [what, path, api, shows] of places)
			it(`${what}: nothing is listed or counted until the marks have been read`, async ({ context, server }) => {
				const page = await context.newPage();
				let answer;
				const told = new Promise((done) => (answer = done));
				await page.route('**/refs/taste/**', canvases(['one', 'two']));
				await page.route(api, async (r) => void (await told, await r.continue()));
				await page.goto(server.base + path);
				const list = page.locator(shows);
				await list.first().waitFor({ state: 'attached' });
				await page.locator('[data-reading]').waitFor();
				await sleep(300);
				assert.equal(await seen(list), 0);
				answer();
				await until('then they are', async () => (await seen(list)) === (await list.count()));
				await goes(page.locator('[data-reading]'));
			});

		for (const [what, path, api, shows] of places)
			it(`${what}: nor when the first reading fails, until one answers; then what was discarded is not there`, async ({ context, server }) => {
				const page = await context.newPage();
				const first = what === 'the board' ? ONE : what === '참고' ? undefined : 'taste:one';
				await page.route('**/refs/taste/**', canvases(['one', 'two']));
				await page.route(api, (r) => r.fulfill(NO));
				await page.goto(server.base + path);
				await page.locator('[data-save-error]').waitFor();
				await page.locator('[data-reading]').waitFor();
				const list = page.locator(shows);
				assert.equal(await seen(list), 0);
				const id = first ?? `ref-${(await refs(page))[0]}`;
				await server.post({ op: 'item', id, patch: { bucket: 'drop' } }, what === '스타일 참고' ? COMMON : undefined);
				await page.unroute(api);
				await look(page);
				await until('then they are', async () => (await seen(list)) && (await seen(list)) === (await list.count()));
				if (what === 'the board') return void assert.equal(await tile(page, ONE).count(), 0);
				const open = page.locator('[data-ref][aria-current]');
				await until('the first of those left is open', async () => (await open.getAttribute('data-ref')) === (await refs(page))[0]);
				assert.equal(await page.getByText(/^버린 (사이트|캔버스)입니다/).count(), 0);
			});

		for (const [where, at, id, there] of [
			['the board', `?v=library&sel=${ONE}`, ONE, '[data-grid] [data-tile]'],
			['하나씩 보기', `?v=triage&sel=${ONE}`, ONE, '[data-progress]'],
			['the 시안 tab', '?v=studies&s=e1-points', 'e1-points', '[data-study-card]']
		])
			it(`${where}: a key does nothing until the board has been read`, async ({ context, server }) => {
				const page = await context.newPage();
				const pressed = [];
				page.on('request', (r) => isSave(r) && pressed.push(r.postData()));
				let answer;
				const told = new Promise((done) => (answer = done));
				await page.route(API, async (r) => void (isSave(r.request()) || (await told), await r.continue()));
				// (it hears the keys by the time it asks for the board)
				const asked = page.waitForRequest((r) => r.url().endsWith('/api/board'));
				await page.goto(server.base + BOARD + at);
				await asked;
				await page.locator('[data-reading]').waitFor();
				await page.locator(there).first().waitFor({ state: 'attached' });
				for (const key of ['ArrowRight', '4', '+', 'Enter']) await page.keyboard.press(key);
				answer();
				await goes(page.locator('[data-reading]'));
				await sleep(300);
				assert.deepEqual(pressed, []);
				assert.equal(await page.locator('[data-viewer]').count(), 0);
				assert.match(await query(page), new RegExp(`=${id}$`), 'it is still what the address asks for');
				await page.keyboard.press('1');
				await until('then it does', async () => (await itemOf(server, id))?.bucket === 'landing');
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
			const none = page.getByText('아직 보낸 요청이 없습니다');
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

		it('참고: a discard sent again goes as one pressed: the next opens, and it is said', async ({ go, server }) => {
			const page = await go(REFS);
			const [one, two, three] = await refs(page);
			const undo = page.locator('[data-undo]');
			const again = () => lost(page).getByRole('button', { name: '다시 저장' });
			await refuse(page);
			await page.locator('[data-discard]').click();
			await lost(page).waitFor();
			await until('it is open again', () => isOpen(page, one));
			await page.unroute(API);
			await again().click();
			await until('the next is open', () => isOpen(page, two));
			await undo.waitFor();
			assert.equal(await gone(page).count(), 0);
			await until('it is discarded', async () => (await itemOf(server, `ref-${one}`))?.bucket === 'drop');
			// (one that is no longer open: what is open stays so)
			await refuse(page);
			await page.locator('[data-discard]').click();
			await lost(page).waitFor();
			await ref(page, three).click();
			await page.unroute(API);
			const name = await page.locator(`[data-ref="${two}"]`).innerText();
			await again().click();
			await page.getByText(`버렸습니다: ${name}`).waitFor();
			assert.ok(await isOpen(page, three));
			await goes(ref(page, two));
		});

		it('효과: a discard sent again goes as one pressed: it is said', async ({ go, server }) => {
			const page = await go(`${REFS}?v=effects`);
			const id = await page.locator('[data-drop]').first().getAttribute('data-drop');
			const card = page.locator(`[data-drop="${id}"]`);
			await refuse(page);
			await card.click();
			await lost(page).waitFor();
			await card.waitFor();
			await page.unroute(API);
			await lost(page).getByRole('button', { name: '다시 저장' }).click();
			await page.locator('[data-undo]').waitFor();
			assert.equal((await itemOf(server, id)).bucket, 'drop');
			assert.equal(await card.count(), 0);
		});

		// --- 스타일 참고 ---
		it('스타일 참고: a discard sent again goes as one pressed: the next opens, and it is said', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			await refuseCommon(page);
			await page.locator('[data-discard]').click();
			await lost(page).waitFor();
			await until('it is open again', () => isOpen(page, 'two'));
			await page.unroute(`**${COMMON}`);
			await lost(page).getByRole('button', { name: '다시 저장' }).click();
			await until('the next is open', () => isOpen(page, 'three'));
			await page.locator('[data-undo]').waitFor();
			assert.equal((await server.read(COMMON)).items['taste:two'].bucket, 'drop');
		});

		it('스타일 참고: a request being written stays with its canvas: discarded, gone from the folder, or reloaded', async ({ server, ...at }) => {
			const list = ['one', 'two', 'three'];
			const page = await goTaste(at, '?ref=two', list);
			await asking(page, 'two').fill('이렇게');
			await page.locator('[data-discard]').click();
			await has(page, 'three', '');
			await page.locator('[data-undo]').click();
			await has(page, 'two', '이렇게');
			list.splice(1, 1);
			await look(page);
			await named(page).filter({ hasText: '이 목록에 없는 캔버스입니다: two' }).waitFor();
			await has(page, 'one', '');
			list.push('two');
			await look(page);
			await goes(named(page));
			await has(page, 'two', '이렇게');
			await page.reload();
			await has(page, 'two', '이렇게');
			await leaveIt(page);
			await has(page, 'two', '');
			assert.deepEqual(await leftThere(server), [['이렇게', 'taste:two']]);
			await page.reload();
			await has(page, 'two', '');
		});

		it('스타일 참고: the piece and the board picked for a request being written stay with it', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			const board = page.getByLabel('요청을 남길 프로젝트');
			await asking(page, 'two').fill('이 조각을');
			await pickPiece(page, 'Hero');
			await board.click();
			await page.getByRole('option', { name: 'dartwork' }).click();
			await ref(page, 'one').click();
			await has(page, 'one', '');
			await ref(page, 'two').click();
			await has(page, 'two/hero', '이 조각을');
			await page.reload();
			await has(page, 'two/hero', '이 조각을');
			assert.match(await board.innerText(), /dartwork/);
			await leaveIt(page);
			await has(page, 'two/hero', '');
			assert.deepEqual((await server.read('/sites/dartwork/api/board')).requests.map((r) => [r.text, ...r.targets]), [['이 조각을', 'taste:two/hero']]);
			assert.equal((await server.read()).requests.length, 0);
		});

		it('스타일 참고: brought back by the browser, a page goes on with what was written and sent in another meanwhile', async ({ server, ...at }) => {
			const { page, leave, comeBack } = await keptTab(at.context);
			await goTaste(at, '?ref=two', undefined, page);
			await asking(page, 'two').fill('one');
			await leave();
			const other = await goTaste(at, '?ref=two');
			await has(other, 'two', 'one');
			await asking(other, 'two').fill('one two');
			await comeBack();
			await has(page, 'two', 'one two');
			await asking(page, 'two').press('End');
			await page.keyboard.type('!');
			await has(other, 'two', 'one two!');
			await leave();
			await leaveIt(other);
			await has(other, 'two', '');
			await comeBack();
			await has(page, 'two', '');
			assert.equal((await server.read()).requests.length, 1);
		});

		it('스타일 참고: a request without an answer is looked for on its board, and stays being written only where it is not there', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			await loseAnswers(page);
			await asking(page, 'two').fill('이렇게');
			await leaveIt(page);
			await has(page, 'two', '');
			await page.getByText('보드의 요청함에 남겼습니다').waitFor();
			// The very same once more, and this one does not arrive.
			await page.unroute(API);
			await saves(page, (r) => r.abort());
			await asking(page, 'two').fill('이렇게');
			await leaveIt(page);
			await page.getByText('보드에 남기지 못했습니다').waitFor();
			await has(page, 'two', '이렇게');
			await page.reload();
			await has(page, 'two', '이렇게');
			await page.unroute(API);
			await leaveIt(page);
			await has(page, 'two', '');
			assert.equal((await server.read()).requests.length, 2);
		});

		it('스타일 참고: a request sent as the page was left is not still being written when it opens again', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			// (it arrives, and the page is not told before it is left)
			await saves(page, async (r) => void (await r.fetch()));
			await asking(page, 'two').fill('이렇게');
			await leaveIt(page);
			await until('the board has it', async () => (await server.read()).requests.length === 1);
			await page.reload();
			await page.getByText('이 캔버스에 남긴 요청 1').waitFor();
			await has(page, 'two', '');
		});

		for (const [how, end] of [
			['late', (r, answer) => r.fulfill({ response: answer })],
			['lost', (r) => r.abort()]
		])
			it(`스타일 참고: a request that has left is not being written any more, whatever piece is opened meanwhile (its answer is ${how})`, async ({ server, ...at }) => {
				const page = await goTaste(at, '?ref=two');
				let go;
				const picked = new Promise((done) => (go = done));
				await saves(page, async (r) => {
					const answer = await r.fetch();
					await picked;
					await end(r, answer);
				});
				await asking(page, 'two').fill('이렇게');
				await leaveIt(page);
				await until('the board has it', async () => (await leftThere(server)).length === 1);
				await pickPiece(page, 'Hero');
				await has(page, 'two/hero', '이렇게');
				go();
				await has(page, 'two/hero', '');
				await page.getByText('보드의 요청함에 남겼습니다').waitFor();
				await page.reload();
				await has(page, 'two/hero', '');
				assert.deepEqual(await leftThere(server), [['이렇게', 'taste:two']]);
			});

		it('스타일 참고: what is typed while a request goes stays, and so does what is for another board', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			const gates = [];
			await saves(page, async (r) => {
				const answer = await r.fetch();
				await new Promise((go) => gates.push(go));
				await r.fulfill({ response: answer });
			});
			await asking(page, 'two').fill('하나');
			await leaveIt(page);
			await until('it is on its way', () => gates.length === 1);
			await asking(page, 'two').press('End');
			await page.keyboard.type(' 더');
			gates[0]();
			await page.getByText('보드의 요청함에 남겼습니다').waitFor();
			await has(page, 'two', '하나 더');
			await leaveIt(page);
			await until('so is the next', () => gates.length === 2);
			await page.getByLabel('요청을 남길 프로젝트').click();
			await page.getByRole('option', { name: 'dartwork' }).click();
			gates[1]();
			await page.getByText('betlab 보드의 요청함에 남겼습니다').waitFor();
			await has(page, 'two', '하나 더');
			assert.deepEqual(await leftThere(server), [['하나', 'taste:two'], ['하나 더', 'taste:two']]);
		});

		it('스타일 참고: a request is about the piece it was begun for, wherever its canvas is open besides', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two&piece=hero');
			await asking(page, 'two/hero').fill('이 조각을');
			const other = await goTaste(at, '?ref=two');
			await has(other, 'two/hero', '이 조각을');
			const line = other.locator('[data-ask-elsewhere]');
			assert.match(await line.innerText(), /^two\/hero에 대해 쓰던 글입니다/);
			await asking(other, 'two/hero').press('End');
			await other.keyboard.type('!');
			await has(page, 'two/hero', '이 조각을!');
			assert.equal(await page.locator('[data-ask-elsewhere]').count(), 0, 'nothing is said of it where that piece is open');
			await pickPiece(other, 'Foot');
			await has(other, 'two/hero', '이 조각을!');
			await leaveIt(other);
			await has(page, 'two/hero', '');
			await goes(line);
			assert.deepEqual(await leftThere(server), [['이 조각을!', 'taste:two/hero']]);
			// Said to be about what is open instead, it is so in both windows.
			await asking(page, 'two/hero').fill('다시');
			await press(other, line.getByRole('button', { name: 'two/foot에 대한 글로 바꾸기' }));
			await goes(line);
			await until('the keyboard is on the field', () => other.evaluate(() => document.activeElement.matches('textarea')));
			await has(page, 'two/foot', '다시');
			await leaveIt(page);
			await has(other, 'two/foot', '');
			assert.deepEqual((await leftThere(server)).at(-1), ['다시', 'taste:two/foot']);
		});

		it('스타일 참고: a request about a piece that is discarded stays about it', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two&piece=hero');
			await asking(page, 'two/hero').fill('이 조각을');
			await page.locator('[data-discard]').click();
			await until('its canvas is open whole', async () => (await query(page)) === '?ref=two');
			await has(page, 'two/hero', '이 조각을');
			await page.locator('[data-ask-elsewhere]').waitFor();
			await page.locator('[data-undo]').click();
			await goes(page.locator('[data-ask-elsewhere]'));
			await has(page, 'two/hero', '이 조각을');
			assert.deepEqual(await leftThere(server), []);
		});

		it('스타일 참고: a request can be left again once its board answers, with nothing done meanwhile', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			await page.route('**/api/board', (r) => r.abort());
			await asking(page, 'two').fill('이렇게');
			await leaveIt(page);
			await page.getByText('betlab 보드에 남기지 못했습니다').waitFor();
			const button = page.getByRole('button', { name: '보내기', exact: true });
			await until('it cannot be left now', () => button.isDisabled());
			await page.unroute('**/api/board');
			await until('it can', () => button.isEnabled(), 12_000);
			await has(page, 'two', '이렇게');
			await leaveIt(page);
			await has(page, 'two', '');
			assert.deepEqual(await leftThere(server), [['이렇게', 'taste:two']]);
		});

		it('스타일 참고: a request the server refuses is said with its answer, and its text stays', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			await refuse(page);
			await asking(page, 'two').fill('이렇게');
			await leaveIt(page);
			await page.getByRole('status').getByText('betlab 보드에 남기지 못했습니다(서버의 답: no room).', { exact: true }).waitFor();
			await has(page, 'two', '이렇게');
			assert.deepEqual(await leftThere(server), []);
		});

		it('스타일 참고: an answer that is not the board\'s is not said to be, and the request can be left again', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			// (its server is being started again: what stands in front of it answers)
			await saves(page, (r) => r.fulfill({ status: 502, contentType: 'text/html', body: '' }));
			await asking(page, 'two').fill('이렇게');
			await leaveIt(page);
			await page.getByRole('status').getByText('betlab 보드에 남기지 못했습니다. 잠시 뒤에 다시 눌러 주세요.', { exact: true }).waitFor();
			await page.unroute(API);
			await leaveIt(page);
			await has(page, 'two', '');
			assert.deepEqual(await leftThere(server), [['이렇게', 'taste:two']]);
		});

		it('스타일 참고: a lost answer is found out before every board has been read, and before its own has', async ({ server, ...at }) => {
			const page = await at.context.newPage();
			await page.route('**/sites/dartwork/api/board', () => {});
			await goTaste(at, '?ref=two', undefined, page);
			await loseAnswers(page);
			await asking(page, 'two').fill('하나');
			await leaveIt(page);
			await has(page, 'two', '');
			await page.getByText('보드의 요청함에 남겼습니다').waitFor();
			// (its own board: the first reading of it does not end)
			await page.unroute(API);
			let first = true;
			await page.route(API, async (r) => {
				if (isSave(r.request())) return void (await r.fetch(), await r.abort());
				if (!first) return r.continue();
				first = false;
			});
			await page.reload();
			await asking(page, 'two').fill('둘');
			await leaveIt(page);
			await has(page, 'two', '');
			await page.getByText('보드의 요청함에 남겼습니다').waitFor();
			assert.deepEqual(await leftThere(server), [['하나', 'taste:two'], ['둘', 'taste:two']]);
		});

		it('스타일 참고: a request that could not be left says so also where another canvas is open by then, and one taking long that it is going', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two&piece=hero');
			let refuse;
			await saves(page, (r) => void (refuse = () => r.fulfill(NO)));
			await asking(page, 'two/hero').fill('이렇게');
			await leaveIt(page);
			await page.getByText('betlab 보드에 남기는 중입니다').waitFor();
			await ref(page, 'one').click();
			await has(page, 'one', '');
			refuse();
			await page.getByText('two/hero에 대한 요청을 betlab 보드에 남기지 못했습니다(서버의 답: no room). 쓰던 글은 그 캔버스에 남아 있습니다.').waitFor();
			await ref(page, 'two').click();
			await has(page, 'two/hero', '이렇게');
			assert.deepEqual(await leftThere(server), []);
		});

		it('스타일 참고: a request being written goes along to the piece picked of its canvas', async ({ server, ...at }) => {
			const page = await goTaste(at, '?ref=two');
			await asking(page, 'two').fill('이 조각을');
			await pickPiece(page, 'Hero');
			assert.equal(await asking(page, 'two/hero').inputValue(), '이 조각을');
			await leaveIt(page);
			await until('it is about that piece', async () => (await server.read()).requests[0]?.targets[0] === 'taste:two/hero');
		});

		it('스타일 참고: a canvas discarded in another window stays open, and the request being written there is about it', async ({ server, ...at }) => {
			const page = await goTaste(at);
			await ref(page, 'two').click();
			await page.getByRole('textbox', { name: 'two에 대한 요청' }).fill('이렇게');
			await drop(server, 'taste:two');
			await until('it is said to be', async () => (await look(page), (await tidy(page).innerText()).includes('버린 캔버스입니다')));
			assert.match(await query(page), /ref=two$/);
			await leaveIt(page);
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
			const undo = page.locator('[data-undo]');
			await ref(page, 'two').click();
			await refuseCommon(page);
			await page.locator('[data-discard]').click();
			await lost(page).waitFor();
			await until('it is open again', () => isOpen(page, 'two'));
			await page.unroute(`**${COMMON}`);
			await page.locator('[data-discard]').click();
			await until('the next is open', () => isOpen(page, 'three'));
			assert.match(await query(page), /ref=three$/);
			await undo.waitFor();
			await refuseCommon(page);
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
