// The 시안 and 비교 tabs as a person uses them, in both engines: every study in one grid, the one picked in the
// panel beside it, the keys that judge it, and versions played side by side.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { harness, sleep, until } from './lib.mjs';

const at = (page, name) => page.evaluate((name) => new URLSearchParams(location.search).get(name), name);
/** The study in the panel. */
const picked = (page) => page.locator('[data-study-panel]').getAttribute('data-study-panel');
/** The study whose cell has the keyboard, else the name of what has it. */
const focused = (page) =>
	page.evaluate(() => {
		const a = document.activeElement;
		return a.matches('[data-cell]') ? a.closest('[data-study-card]').dataset.studyCard : (a.getAttribute('aria-label') ?? a.textContent.trim().slice(0, 40));
	});
const cell = (page, slug) => page.locator(`[data-study-card="${slug}"] [data-cell]`);
const bucket = (page, b) => page.locator(`[data-study-panel] [data-bucket-choice="${b}"]`);
const bucketOf = async (server, slug) => (await server.read()).items[slug]?.bucket ?? null;
const put = (server, id, patch) => server.post({ op: 'item', id, patch });
const openTab = (page, name) => page.getByRole('tab', { name }).click();
const readAgain = (page) =>
	Promise.all([
		page.waitForResponse((r) => r.url().endsWith('/api/board') && r.request().method() === 'GET'),
		page.evaluate(() => void dispatchEvent(new Event('focus')))
	]);

/** The studies side by side, left to right. */
const sides = (page) => page.locator('[data-compare]').evaluateAll((l) => l.map((x) => x.dataset.compare));
const clips = (page) =>
	page.locator('[data-compare] video').evaluateAll((l) => l.map((v) => ({ t: v.currentTime, runs: !v.paused && !v.ended, rate: v.playbackRate })));
const loaded = (page) => page.waitForFunction(() => [...document.querySelectorAll('[data-compare] video')].every((v) => v.error || v.readyState > 1));
const timeline = (page) => page.locator('[data-timeline]');

export function studiesTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(`${engine}: 시안 · 비교`, { concurrency: 3 }, () => {
		before(h.open);
		after(h.close);

		// --- One study picked from the grid ---
		it('버림: the study stays in the panel, and nothing else is discarded with it', async ({ go, server }) => {
			const page = await go('?v=studies&s=r2-fields');
			await bucket(page, 'drop').click();
			await until('it is discarded', async () => (await bucketOf(server, 'r2-fields')) === 'drop');
			await until('its cell is gone', async () => !(await cell(page, 'r2-fields').count()));
			assert.equal(await picked(page), 'r2-fields');
			// Pressed again, and with the keyboard still on the button.
			await bucket(page, 'drop').dblclick();
			await page.keyboard.press('Enter');
			await sleep(400);
			assert.deepEqual(Object.entries((await server.read()).items).filter(([, i]) => i.bucket).map(([id]) => id), ['r2-fields']);
			await page.locator('[data-undo]').click();
			await until('back in the grid, with the keyboard', async () => (await focused(page)) === 'r2-fields');
			assert.equal(await bucketOf(server, 'r2-fields'), null);
		});

		it('버림: of the settled study, with nothing picked, it is that version that is discarded and stays shown', async ({ go, server }) => {
			const page = await go('?v=studies');
			assert.equal(await picked(page), 'e1-points-v3');
			await bucket(page, 'drop').click();
			await until('it is discarded', async () => (await bucketOf(server, 'e1-points-v3')) === 'drop');
			await until('the grid shows the version before it', async () => await cell(page, 'e1-points-v2').count());
			assert.equal(await picked(page), 'e1-points-v3');
			assert.equal(await at(page, 's'), 'e1-points-v3');
		});

		it('keys: after a press with the mouse too (Safari leaves the keyboard on no button)', async ({ go, server }) => {
			const page = await go('?v=studies');
			await cell(page, 'r1-films').click();
			await page.keyboard.press('4');
			await until('it is set', async () => (await bucketOf(server, 'r1-films')) === 'undecided');
			await page.keyboard.press('Enter');
			await until('Enter plays it through', () => page.locator('[data-viewer]').count());
		});

		it('keys: they judge the study the keyboard is on, and 버림 goes on to the next', async ({ go, server }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			await cell(page, 'r1-films').focus();
			await until('the panel follows the keyboard', async () => (await picked(page)) === 'r1-films');
			await page.keyboard.press('4');
			await until('it is set', async () => (await bucketOf(server, 'r1-films')) === 'undecided');
			await page.keyboard.press('3');
			await until('it is discarded', async () => (await bucketOf(server, 'r1-films')) === 'drop');
			await until('the keyboard is on the next', async () => !['r1-films', ''].includes(await focused(page)) && (await focused(page)) === (await picked(page)));
			assert.equal(await bucketOf(server, 'e1-points-v3'), null);
			// Shift with ← →: the versions of one study.
			await cell(page, 'e1-points-v3').click();
			await page.keyboard.press('Shift+ArrowLeft');
			await until('the version before', async () => (await picked(page)) === 'e1-points-v2');
			assert.equal(await focused(page), 'e1-points-v2');
		});

		it('recording: it plays on while the board is read again, and stops under the live view', async ({ go, server }) => {
			const page = await go('?v=studies&s=e1-points');
			await page.getByRole('button', { name: /전체 스크롤 녹화 재생/ }).click();
			const video = page.locator('[data-study-panel] video');
			const runs = () => video.evaluate((v) => !v.paused && v.currentTime > 0.2);
			await until('it plays', runs);
			await video.evaluate((v) => v.setAttribute('data-same', ''));
			await put(server, 'r2-fields', { bucket: 'landing' });
			await readAgain(page);
			await page.locator('[data-kind="landing"]').waitFor();
			await bucket(page, 'element').click();
			await until('it is set', async () => (await bucketOf(server, 'e1-points')) === 'element');
			assert.equal(await page.locator('[data-study-panel] video[data-same]').count(), 1);
			assert.ok(await runs());
			await page.locator('[data-study-panel] [data-tile]').first().click();
			await page.locator('[data-viewer]').waitFor();
			await until('it stops', () => video.evaluate((v) => v.paused));
		});

		it('recording: a study without one says so and offers none', async ({ go }) => {
			const page = await go('?v=studies&s=r2-fields');
			const panel = page.locator('[data-study-panel="r2-fields"]');
			await panel.getByText('녹화 없음', { exact: true }).waitFor();
			await until('no button to play it', async () => !(await panel.getByRole('button', { name: /재생/ }).count()));
		});

		it('address: the study and the filter are in it, and other tabs keep them', async ({ go, server }) => {
			await put(server, 'r2-fields', { bucket: 'undecided' });
			const page = await go('?v=studies');
			await page.locator('[data-kind="undecided"]').click();
			await until('the filter is named', async () => (await at(page, 'only')) === 'undecided');
			await until('and the one that matches picked', async () => (await picked(page)) === 'r2-fields');
			await openTab(page, /^요소/);
			await openTab(page, /^시안/);
			assert.equal(await picked(page), 'r2-fields');
			await page.goBack();
			await until('Back to 요소', async () => (await at(page, 'v')) === 'library');
			await openTab(page, /^시안/);
			assert.equal(await picked(page), 'r2-fields');
			await page.reload();
			await page.locator('[data-kind="undecided"][aria-pressed="true"]').waitFor();
			assert.equal(await picked(page), 'r2-fields');
			// The last that matched goes to another: every study again.
			await bucket(page, 'element').click();
			await page.locator('[data-kind="all"][aria-pressed="true"]').waitFor();
			await until('the address too', async () => (await at(page, 'only')) === null);
			// ?s= is each tab's own: the study picked here is not the one the 스펙 tab opens on.
			await go('?v=studies&s=r2-fields', page);
			await openTab(page, /^스펙/);
			await until('the 스펙 tab', async () => (await at(page, 'v')) === 'specs');
			assert.notEqual(await at(page, 's'), 'r2-fields');
		});

		it(
			'narrow window: the panel comes over the grid, keeps to the note on Esc, and leaves with 버림',
			async ({ go, server }) => {
				const page = await go('?v=studies');
				await page.locator('[data-studies-grid] [data-cell]').first().waitFor();
				assert.equal(await page.locator('[data-study-panel]').count(), 0);
				await cell(page, 'r1-films').click();
				await until('the panel is open', async () => (await picked(page)) === 'r1-films');
				await page.locator('[data-study-panel] textarea').click();
				await page.keyboard.type('메모');
				await page.keyboard.press('Escape');
				await until('the note is saved', async () => (await server.read()).items['r1-films']?.note === '메모');
				await sleep(300);
				assert.equal(await picked(page), 'r1-films');
				await bucket(page, 'drop').click();
				await page.locator('[data-study-panel]').waitFor({ state: 'detached' });
				assert.equal(await bucketOf(server, 'r1-films'), 'drop');
			},
			{ viewport: { width: 870, height: 810 } }
		);

		// --- Side by side ---
		it('비교: it opens on the settled study beside the version before it that is not discarded', async ({ go, server }) => {
			const page = await go('?v=compare');
			await until('two sides', async () => (await sides(page)).length === 2);
			assert.deepEqual(await sides(page), ['e1-points-v2', 'e1-points-v3']);
			assert.equal(await page.locator('[data-compare="e1-points-v3"]').getByText('정한 시안').count(), 1);
			await put(server, 'e1-points-v2', { bucket: 'drop' });
			await go('?v=compare', page);
			await until('the one before that', async () => (await sides(page)).join() === 'e1-points,e1-points-v3');
			await page.locator('[data-compare="e1-points-v3"] [data-name]').click();
			await page.locator('[data-put]').first().waitFor();
			assert.equal(await page.locator('[data-put="e1-points-v2"]').count(), 0);
			// The same one twice in an address is one.
			await go('?v=compare&of=e1-points,e1-points', page);
			await until('one side', async () => (await sides(page)).join() === 'e1-points');
		});

		it('비교: they play together; one at its end stays there, and all at the end begin again', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			const play = page.locator('[data-play]');
			await play.click();
			await until('both run', async () => (await clips(page)).every((c) => c.runs && c.t > 1));
			const [a, b] = await clips(page);
			assert.ok(Math.abs(a.t - b.t) < 0.3, `${a.t} and ${b.t}`);
			await play.click();
			await timeline(page).focus();
			await page.keyboard.press('End');
			await page.locator('[data-about="e1-points-v3"] [data-scene]').nth(1).click();
			await until('the right one is back at its second scene', async () => (await clips(page))[1].t < 15);
			await play.click();
			await until('it goes on alone', async () => (await clips(page))[1].runs);
			const from = (await clips(page))[1].t;
			await until('and on', async () => (await clips(page))[1].t > from + 0.6);
			assert.ok((await clips(page))[0].t > 29);
			await play.click();
			await timeline(page).focus();
			await page.keyboard.press('End');
			await until('both at the end', async () => (await clips(page)).every((c) => c.t > 29));
			await play.click();
			await until('both from the top', async () => (await clips(page)).every((c) => c.runs && c.t > 0.2 && c.t < 10));
		});

		it('비교: a study without a recording says so and does not hold the other', async ({ go }) => {
			const page = await go('?v=compare&of=r2-fields,e1-points-v3');
			await page.locator('[data-compare="r2-fields"]').getByText('녹화 없음').waitFor();
			await loaded(page);
			await page.locator('[data-play]').click();
			await until('the other runs', async () => (await clips(page))[1].t > 1.2);
			assert.equal((await clips(page))[1].rate, 1);
		});

		it('비교: the keys of the timeline', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			await timeline(page).focus();
			const value = async () => Number(await timeline(page).getAttribute('aria-valuenow'));
			for (const [key, ok] of [
				['End', (v) => v === 100],
				['ArrowRight', (v) => v === 100],
				['ArrowLeft', (v) => v < 95],
				['Home', (v) => v === 0],
				['ArrowUp', (v) => v > 5 && v < 15],
				['ArrowDown', (v) => v < 5]
			]) {
				await page.keyboard.press(key);
				await until(key, async () => ok(await value()));
			}
			await page.keyboard.press('End');
			await until('it says the scene', () => timeline(page).getAttribute('aria-valuetext'));
		});

		it('비교: the keyboard stays with what was changed', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			const choose = async (opener, words) => {
				await opener.focus();
				await page.keyboard.press('Enter');
				await page.getByPlaceholder('시안 찾기').waitFor();
				await page.keyboard.type(words);
				await until('one is found', async () => (await page.locator('[data-put]:visible').count()) > 0);
				await page.keyboard.press('Enter');
				await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
			};
			await choose(page.locator('[data-compare="e1-points-v3"] [data-name]'), 'R2');
			await until('it is put in its place', async () => (await sides(page))[1] === 'r2-fields');
			await until('its name has the keyboard', async () => /^R2 .*다른 시안으로 바꾸기$/.test(await focused(page)));
			for (const [words, slug] of [['R1', 'r1-films'], ['E1v3', 'e1-points-v3']]) {
				await choose(page.locator('[data-add]'), words);
				await until(`${slug} is added`, async () => (await sides(page)).at(-1) === slug);
			}
			// (four: the button that adds has gone)
			assert.equal(await page.locator('[data-add]').count(), 0);
			await until('the last one added has the keyboard', async () => /^E1 v3 .*다른 시안으로 바꾸기$/.test(await focused(page)));
			for (const left of [3, 2, 1]) {
				await page.locator('[data-take-out]').first().focus();
				await page.keyboard.press('Enter');
				await until('one is taken out', async () => (await sides(page)).length === left);
				await until('the next has the keyboard', async () => (left > 1 ? /비교에서 빼기$/ : /^재생$/).test(await focused(page)));
			}
		});
	});
}
