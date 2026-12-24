// The 시안 and 비교 tabs as a person uses them, in both engines: every study in one grid, the one picked in the
// panel beside it, the keys that judge it, and versions played side by side.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { harness, sleep, timedPresses, TOGETHER, until } from './lib.mjs';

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
/** What the scene in the picture of the panel is called. */
const shownScene = async (page) => (await page.locator('[data-scene-shown] button').innerText()).trim();
const bucket = (page, b) => page.locator(`[data-study-panel] [data-bucket-choice="${b}"]`);
const bucketOf = async (server, slug) => (await server.read()).items[slug]?.bucket ?? null;
const put = (server, id, patch) => server.post({ op: 'item', id, patch });
const openTab = (page, name) => page.getByRole('tab', { name }).click();
/** The panel scrolled until this much of its recording's lower end is left in sight. */
const leaves = (video, px) =>
	video.evaluate((v, px) => {
		const box = v.closest('aside');
		box.scrollBy(0, v.getBoundingClientRect().bottom - box.getBoundingClientRect().top - px);
	}, px);
const readAgain = (page) =>
	Promise.all([
		page.waitForResponse((r) => r.url().endsWith('/api/board') && r.request().method() === 'GET'),
		page.evaluate(() => void dispatchEvent(new Event('focus')))
	]);

/** The studies side by side, left to right. */
const sides = (page) => page.locator('[data-compare]').evaluateAll((l) => l.map((x) => x.dataset.compare));
const clips = (page) =>
	page.locator('[data-compare] video').evaluateAll((l) => l.map((v) => ({ t: v.currentTime, d: v.duration, runs: !v.paused && !v.ended, rate: v.playbackRate })));
const loaded = (page) =>
	page.waitForFunction(() => {
		const list = [...document.querySelectorAll('[data-compare] video')];
		return list.length && list.every((v) => v.error || v.readyState > 1);
	});
const timeline = (page) => page.locator('[data-timeline]');
/** Where the line on each strip stands, in seconds of its recording. */
const marks = (page) =>
	page.evaluate(() =>
		[...document.querySelectorAll('[data-strip]')].map((s) => {
			const { duration } = document.querySelector(`[data-compare="${s.dataset.strip}"] video`);
			return (Number(/([\d.]+)%/.exec(s.firstElementChild.getAttribute('style'))[1]) / 100) * duration;
		})
	);
/** Where the first one stands, in hundredths of its recording. */
const place = async (page) => Number(await timeline(page).getAttribute('aria-valuenow'));
/** Its recording never comes, though nothing says so. */
const stall = (context, slug) => context.route(`**/${slug}.mp4`, () => {});
/** Its recording comes as far as its first second or two (what a browser reads at once), and the rest of it when let through. */
async function heldBack(context, server, slug) {
	const file = Buffer.from(await (await fetch(`${server.base}/sites/betlab/k/media/${slug}.mp4`)).arrayBuffer());
	const here = 32 * 1024;
	let letThrough;
	const rest = new Promise((done) => (letThrough = done));
	await context.route(`**/${slug}.mp4`, async (route) => {
		const [, from, to] = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range).map(Number);
		const end = Math.min(to || Infinity, file.length - 1, from < here ? here - 1 : Infinity);
		if (end >= here) await rest;
		const headers = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${end}/${file.length}` };
		// (the browser may have let go of it meanwhile)
		await route.fulfill({ status: 206, headers, body: file.subarray(from, end + 1) }).catch(() => {});
	});
	return letThrough;
}
/** The pictures side by side: whether each is the recording's own (not its strip's), and how bright it is, which is its time. */
const pictures = (page) =>
	page.locator('[data-compare]').evaluateAll((sides) =>
		sides.map((side) => {
			const c = new OffscreenCanvas(1, 1).getContext('2d');
			c.drawImage(side.querySelector('video'), 0, 0, 1, 1);
			return { own: getComputedStyle(side.querySelector('[data-stand-in]')).opacity === '0', bright: c.getImageData(0, 0, 1, 1).data[0] };
		})
	);

export function studiesTests(engine) {
	const h = harness(engine);
	const it = (name, run, options) => test(name, { timeout: 40_000 }, h.with(run, options));

	describe(`${engine}: 시안 · 비교`, { concurrency: TOGETHER }, () => {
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
			await page.locator('[data-undo]').click();
			await until('back in the grid, with the keyboard', async () => (await focused(page)) === 'r2-fields');
			// (what a page saves goes one after another: had the presses discarded another, it would be here by now)
			await until('it is taken back', async () => (await bucketOf(server, 'r2-fields')) === null);
			assert.deepEqual(Object.entries((await server.read()).items).filter(([, i]) => i.bucket).map(([id]) => id), []);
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

		it('under a filter kept from the last time, the panel opens on a study it shows, not on the settled one', async ({ go, server }) => {
			await put(server, 'r2-fields', { bucket: 'undecided' });
			const page = await go('?v=studies&only=undecided');
			await until('it is that one', async () => (await picked(page).catch(() => '')) === 'r2-fields');
			const settled = await page.locator('[data-study-card]').filter({ hasText: '정한 시안' }).getAttribute('data-study-card');
			await bucket(page, 'landing').click();
			await until('its own bucket is the one that changes', async () => (await bucketOf(server, 'r2-fields')) === 'landing');
			assert.equal(await bucketOf(server, settled), null);
			await go('?v=studies', page);
			await until('without a filter it is the settled one', async () => (await picked(page).catch(() => '')) === settled);
		});

		it('under a filter, a search that finds none of its versions leaves the panel on the one the filter shows', async ({ go, server }) => {
			await put(server, 'e1-points', { bucket: 'undecided' });
			const page = await go('?v=studies&only=undecided');
			await until('it is that one', async () => (await picked(page).catch(() => '')) === 'e1-points');
			await page.keyboard.press('/');
			await page.keyboard.type('R2');
			await page.locator('[data-none-found]').waitFor();
			assert.equal(await picked(page), 'e1-points');
		});

		it('a filter pressed while a search finds nothing opens the panel on one the filter shows', async ({ go, server }) => {
			await put(server, 'r2-fields', { bucket: 'undecided' });
			const page = await go('?v=studies&s=e1-points-v3');
			await until('it is that one', async () => (await picked(page).catch(() => '')) === 'e1-points-v3');
			await page.keyboard.press('/');
			await page.keyboard.type('없는말입니다');
			await page.locator('[data-none-found]').waitFor();
			await page.getByRole('button', { name: /^보류/ }).first().click();
			await until('it gives way', async () => (await picked(page).catch(() => '')) === 'r2-fields');
			await page.getByRole('button', { name: '찾는 말 지우기' }).click();
			await sleep(200);
			assert.equal(await picked(page), 'r2-fields');
		});

		it('grid: the versions under a picture are wide enough to be hit, stand apart, and are in their cell', async ({ go, server }) => {
			const page = await go('?v=studies');
			await page.locator('[data-studies-grid] [data-cell]').first().waitFor();
			// (each with a bucket, whose mark takes room too: those of the studies with the most versions)
			const most = await page.evaluate(() => [...document.querySelectorAll('[data-study-card]')].map((c) => [...c.querySelectorAll('[data-version-pick]')].map((x) => x.dataset.versionPick)).filter((l) => l.length > 2));
			assert.ok(most.some((l) => l.length > 3));
			for (const slug of most.flat()) await put(server, slug, { bucket: 'element' });
			// (without its first, a study's name is on the second: a long one)
			await put(server, 'e1-points', { bucket: 'drop' });
			await go('?v=studies', page);
			await until('the marks are there', async () => (await page.locator('[data-version-pick="b3-cinematic"] [style*="clip-path"]').count()) === 1);
			for (const width of [1440, 1280, 1260, 1040, 870, 840, 390, 320]) {
				await page.setViewportSize({ width, height: 900 });
				let wrong = [];
				const look = async () => {
					wrong = await page.evaluate(async () => {
						// (the grid has its columns for a width once the page is drawn at it)
						for (let n = 0; n < 2; n++) await new Promise((done) => requestAnimationFrame(done));
						const wordsEnd = (x) => {
							const texts = document.createTreeWalker(x, NodeFilter.SHOW_TEXT);
							const words = document.createRange();
							while (texts.nextNode()) if (texts.currentNode.data.trim()) words.selectNodeContents(texts.currentNode);
							return words.getBoundingClientRect().right;
						};
						const past = [...document.querySelectorAll('[data-study-card]')].flatMap((card) => {
							const cell = card.getBoundingClientRect();
							const names = [...card.querySelectorAll('[data-version-pick]')].map((x) => ({ x, box: x.getBoundingClientRect(), end: wordsEnd(x) }));
							// 10px from the words of one to the next, and where the cell has no room for that, 1.5 at the least.
							const all = names.reduce((sum, { box, end }) => sum + Math.max(24, end - box.left + 10), 0);
							const apart = all <= cell.width ? 10 : 1.5;
							return names.flatMap(({ x, box: { left, right, top, bottom }, end }) => {
								// (a point is looked up at the whole pixel nearest to it: a pixel in from each end is its own)
								const hits = (at) => bottom > innerHeight || x.contains(document.elementFromPoint(at, (top + bottom) / 2));
								return right - left >= 23.9 && hits(left + 1) && hits(right - 1) && right - end >= apart - 0.1 && end <= cell.right ? [] : [`${x.dataset.versionPick}: ${left.toFixed(1)}–${right.toFixed(1)}, its words to ${end.toFixed(1)}, its cell to ${cell.right.toFixed(1)}`];
							});
						});
						return document.documentElement.scrollWidth > innerWidth ? [...past, `the page is ${document.documentElement.scrollWidth} wide`] : past;
					});
					return !wrong.length;
				};
				await until(`${width}`, look).catch(() => assert.deepEqual(wrong, [], `${width}`));
			}
		});

		it(
			'grid: where a cell has no room for all the versions, the first, the newest and the one shown are named',
			async ({ go }) => {
				const page = await go('?v=studies');
				await page.locator('[data-studies-grid] [data-cell]').first().waitFor();
				const [family, all] = await page.evaluate(() =>
					[...document.querySelectorAll('[data-study-card]')].map((c) => [c.dataset.family, [...c.querySelectorAll('[data-version-pick]')].map((x) => x.dataset.versionPick)]).toSorted(([, a], [, b]) => b.length - a.length)[0]
				);
				assert.ok(all.length > 3);
				const row = page.locator(`[data-family="${family}"]`);
				const named = () => row.locator('[data-version-pick]').evaluateAll((l) => l.map((x) => x.dataset.versionPick));
				await page.setViewportSize({ width: 320, height: 640 });
				await until('three have room', async () => (await named()).length === 3);
				const shown = await row.getAttribute('data-study-card');
				for (const one of [all[0], shown, all.at(-1)]) assert.ok((await named()).includes(one), one);
				await go(`?v=studies&s=${all[1]}`, page);
				await until('the one picked is among them', async () => (await named()).join() === [all[0], all[1], all.at(-1)].join());
			},
			// (where every one has room, and more than there are now)
			{ viewport: { width: 1920, height: 1000 } }
		);

		it('grid: every study in the window', async ({ go }) => {
			const page = await go('?v=studies');
			await page.locator('[data-studies-grid] [data-cell]').first().waitFor();
			const [cells, past, page_] = await page.evaluate(() => {
				const list = [...document.querySelectorAll('[data-study-card]')];
				return [list.length, list.filter((c) => c.getBoundingClientRect().bottom > innerHeight).length, document.documentElement.scrollHeight - innerHeight];
			});
			assert.ok(cells > 20);
			assert.equal(past, 0);
			assert.ok(page_ <= 0, `${page_}px past the window`);
		});

		it('grid: one stop of the Tab key, then the panel; and back from it to the same cell', async ({ go }) => {
			const page = await go('?v=studies&s=r1-films');
			await cell(page, 'r1-films').focus();
			// (Safari on a Mac goes through the buttons with Option)
			const tab = engine === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
			await page.keyboard.press(tab);
			assert.ok(await page.evaluate(() => !!document.activeElement.closest('[data-study-panel]')));
			await page.keyboard.press(`Shift+${tab}`);
			assert.equal(await focused(page), 'r1-films');
		});

		it('panel: it keeps its place between the versions of a study, and starts at the top on another', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			const panel = page.locator('aside:has([data-study-panel])');
			const top = () => panel.evaluate((a) => a.scrollTop);
			await panel.evaluate((a) => a.scrollTo(0, 160));
			assert.equal(await top(), 160);
			await page.locator('[data-version="e1-points-v2"]').click();
			await until('the version before', async () => (await picked(page)) === 'e1-points-v2');
			await sleep(100);
			assert.equal(await top(), 160);
			await cell(page, 'r1-films').click();
			await until('another study, from its top', async () => (await picked(page)) === 'r1-films' && (await top()) === 0);
		});

		it('discarded in another window: the note being written stays on its study', async ({ go, server }) => {
			const page = await go('?v=studies');
			const note = page.locator('[data-study-panel] textarea');
			await note.click();
			await page.keyboard.type('첫 줄');
			await put(server, 'e1-points-v3', { bucket: 'drop' });
			await readAgain(page);
			await until('the grid shows the version before it', () => cell(page, 'e1-points-v2').count());
			await page.keyboard.type(', 이어서');
			assert.equal(await picked(page), 'e1-points-v3');
			assert.equal(await note.inputValue(), '첫 줄, 이어서');
			await until('it is saved there', async () => (await server.read()).items['e1-points-v3']?.note === '첫 줄, 이어서');
			assert.equal((await server.read()).items['e1-points-v2']?.note, undefined);
		});

		it('discarded in another window: the keys do not judge it from the cell that now shows another version', async ({ go, server }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			await cell(page, 'e1-points-v3').focus();
			await put(server, 'e1-points-v3', { bucket: 'drop' });
			await readAgain(page);
			await until('the cell shows the version before it', async () => (await focused(page)) === 'e1-points-v2');
			await page.keyboard.press('1');
			await page.keyboard.press('Enter');
			await until('Enter picks the one shown', async () => (await picked(page)) === 'e1-points-v2');
			await page.keyboard.press('4');
			await until('and the keys judge it', async () => (await bucketOf(server, 'e1-points-v2')) === 'undecided');
			assert.equal(await bucketOf(server, 'e1-points-v3'), 'drop');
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

		it('recording: scrolled out of the panel it does not play on unseen, and stands there when it is back', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			await page.getByRole('button', { name: /전체 스크롤 녹화 재생/ }).click();
			const panel = page.locator('[data-study-panel]');
			const video = panel.locator('video');
			const runs = () => video.evaluate((v) => !v.paused && !v.seeking && v.currentTime > 0.2);
			await until('it plays', runs);
			// (left where the picture was pressed, the pointer would come to lie on the name of the scene, and hold it)
			await page.mouse.move(4, 4);
			await leaves(video, 20);
			await sleep(400);
			assert.ok(await runs(), 'part of it in sight');
			await leaves(video, -2);
			await until('it stops', async () => !(await runs()));
			const t = await video.evaluate((v) => v.currentTime);
			await leaves(video, 150);
			await sleep(400);
			assert.deepEqual(await video.evaluate((v) => [v.paused, v.currentTime]), [true, t]);
		});

		it('recording: in a window of its own it plays on out of sight, and stands once that is closed', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			await page.getByRole('button', { name: /전체 스크롤 녹화 재생/ }).click();
			const video = page.locator('[data-study-panel] video');
			const runs = () => video.evaluate((v) => !v.paused && !v.seeking && v.currentTime > 0.2);
			await until('it plays', runs);
			await page.mouse.move(4, 4);
			// (no such window opens here: the page is told that there is one, and that it is closed)
			await video.evaluate((v) => {
				window.apart = v;
				Object.defineProperty(document, 'pictureInPictureElement', { configurable: true, get: () => window.apart });
			});
			await leaves(video, -2);
			const t = await video.evaluate((v) => v.currentTime);
			await sleep(500);
			assert.ok((await runs()) && (await video.evaluate((v) => v.currentTime)) > t, 'it plays on in its window');
			await video.evaluate((v) => {
				window.apart = null;
				v.dispatchEvent(new Event('leavepictureinpicture'));
			});
			await until('it stands', async () => !(await runs()));
		});

		it('recording: out of sight, the name of its scene let go of does not start it, and a moment pressed plays in sight', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			await page.getByRole('button', { name: /전체 스크롤 녹화 재생/ }).click();
			const panel = page.locator('[data-study-panel]');
			const video = panel.locator('video');
			const runs = () => video.evaluate((v) => !v.paused && !v.seeking && v.currentTime > 0.2);
			await until('it plays', runs);
			await panel.locator('[data-scene-shown] [data-copy-link]').hover();
			await until('it stands while the name is read', async () => !(await runs()));
			await leaves(video, -2);
			await sleep(300);
			await page.mouse.move(4, 4);
			await sleep(400);
			assert.equal(await video.evaluate((v) => v.paused), true);
			await panel.getByRole('button', { name: '7번째 장면부터 재생' }).click();
			await until('it plays from there', () => video.evaluate((v) => !v.paused && !v.seeking && v.currentTime > 18));
			await sleep(400);
			assert.ok(await runs(), 'and goes on');
			assert.ok(await video.evaluate((v) => v.getBoundingClientRect().top >= v.closest('aside').getBoundingClientRect().top), 'whole in sight');
		});

		it('recording: a study without one says so and offers none', async ({ go }) => {
			const page = await go('?v=studies&s=r2-fields');
			const panel = page.locator('[data-study-panel="r2-fields"]');
			await panel.getByText('녹화 없음', { exact: true }).waitFor();
			await until('no button to play it', async () => !(await panel.getByRole('button', { name: /재생/ }).count()));
		});

		it('recording: a moment pressed plays from what its picture shows', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points');
			await page.getByRole('button', { name: '7번째 장면부터 재생' }).click();
			const video = page.locator('[data-study-panel] video');
			await until('it plays', () => video.evaluate((v) => !v.paused && v.readyState > 2 && !v.seeking));
			const t = await video.evaluate((v) => v.currentTime);
			assert.ok(t > 18.3 && t < 22, `${t} s`);
		});

		it('recording: a scene pressed below stands there, and plays on from there', async ({ go }) => {
			const page = await go('?v=studies&s=b3-cinematic-v9');
			const panel = page.locator('[data-study-panel]');
			const video = panel.locator('video');
			const scene = panel.locator('[data-scenes] [data-scene]').nth(2);
			assert.equal(await shownScene(page), 'B3v9@0.00');
			await scene.click();
			await until('it stands there', () => video.evaluate((v) => v.paused && !v.seeking && v.currentTime > 2.5));
			assert.equal(await scene.getAttribute('aria-current'), 'true');
			assert.equal(await shownScene(page), 'B3v9@1.60');
			const from = await video.evaluate((v) => v.currentTime);
			const play = panel.getByRole('button', { name: /녹화를 여기부터 재생$/ });
			await play.focus();
			await page.keyboard.press('Enter');
			await until('it plays on from there', () => video.evaluate((v, from) => !v.paused && v.currentTime > from + 0.3 && v.currentTime < from + 8, from));
			assert.ok(await video.evaluate((v) => v.controls && v === document.activeElement));
		});

		it('recording: played, the scene under it is the one on screen; it waits while the pointer is at the name, and stays where that was copied', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			// (the moment pressed shows the scene before; it is far from the end, where a recording stops by itself)
			await page.getByRole('button', { name: '5번째 장면부터 재생' }).click();
			await until('the scene that comes is named', async () => (await shownScene(page)) === 'E1v3-5');
			const video = page.locator('[data-study-panel] video');
			const stands = () => video.evaluate((v) => v.paused && !v.ended);
			const name = page.locator('[data-scene-shown] button');
			const goesOn = () => video.evaluate((v) => !v.paused && !v.seeking && v.readyState > 2);
			await name.hover();
			await until('it waits', stands);
			await page.mouse.move(5, 5);
			await until('it goes on', goesOn);
			// (the title beside the name copies nothing)
			await page.locator('[data-scene-shown] p').click();
			await until('it waits', stands);
			await page.mouse.move(5, 5);
			await until('it goes on after a press on the title', goesOn);
			await name.click();
			await page.mouse.move(5, 5);
			// (what goes on does so at once)
			await sleep(400);
			assert.ok(await stands());
		});

		it('recording: under the live view it stands, also where the pointer was at the name of its scene', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			await page.getByRole('button', { name: '5번째 장면부터 재생' }).click();
			const video = page.locator('[data-study-panel] video');
			await until('it plays', () => video.evaluate((v) => !v.paused && !v.seeking && v.readyState > 2));
			await page.locator('[data-scene-shown] button').hover();
			await until('it waits', () => video.evaluate((v) => v.paused && !v.ended));
			await page.locator('[data-flow-study]').press('Enter');
			await page.locator('[data-viewer]').waitFor();
			await page.mouse.move(700, 300);
			await sleep(400);
			assert.ok(await video.evaluate((v) => v.paused && !v.ended));
		});

		it('scenes: a discarded element of the version is not one of its other scenes', async ({ go, server }) => {
			const page = await go('?v=studies&s=b3-cinematic-v9');
			const others = page.locator('[data-study-panel] [data-scenes] [data-scene]');
			const before = await others.count();
			assert.ok(before > 2, `${before} scenes`);
			assert.equal(await page.locator('[data-study-panel] [data-tile]').count(), 1);
			await put(server, 'b3-cinematic-v9:1', { bucket: 'drop' });
			await readAgain(page);
			await page.locator('[data-study-panel] [data-tile]').waitFor({ state: 'detached' });
			assert.equal(await others.count(), before);
		});

		it('recording: a moment only pointed at is named, and what is copied after is the scene shown then', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points-v3');
			assert.equal(await shownScene(page), 'E1v3-1');
			await page.getByRole('button', { name: '7번째 장면부터 재생' }).hover();
			await until('its scene is named', async () => (await shownScene(page)) !== 'E1v3-1');
			await page.locator('[data-scene-shown] button').hover();
			await until('the one shown again', async () => (await shownScene(page)) === 'E1v3-1');
		});

		it('recording: opened at a place, the strip stands in until its picture is there; another study picked, the place is no longer asked for', async ({ go, context, server }) => {
			const letThrough = await heldBack(context, server, 'e1-points-v3');
			const page = await go('?v=studies&s=e1-points-v3&at=7.85');
			await until('its scene is named', async () => (await shownScene(page)) === 'E1v3-7');
			const standIn = page.locator('[data-study-panel] [data-stand-in]');
			// (longer than any wait of the panel's own)
			await sleep(1500);
			assert.ok(await standIn.isVisible());
			letThrough();
			await standIn.waitFor({ state: 'detached' });
			assert.equal(await shownScene(page), 'E1v3-7');
			assert.equal(await at(page, 'at'), '7.85');
			await cell(page, 'r2-fields').click();
			await until('the address is that study', async () => (await at(page, 's')) === 'r2-fields' && (await at(page, 'at')) === null);
			// No place at all: the study as it opens.
			await go('?v=studies&s=e1-points-v3&at=x', page);
			assert.equal(await shownScene(page), 'E1v3-1');
			assert.equal(await page.locator('[data-study-panel] video').count(), 0);
		});

		it('recording: pictures without the recording say so once it is asked for', async ({ go, context }) => {
			await context.route('**/e1-points.mp4', (route) => route.fulfill({ status: 404 }));
			const page = await go('?v=studies&s=e1-points');
			await page.getByRole('button', { name: /전체 스크롤 녹화 재생/ }).click();
			await page.locator('[data-study-panel]').getByText('녹화 없음', { exact: true }).waitFor();
			assert.equal(await page.locator('[data-study-panel] video').count(), 0);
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

		it('address: it names the study picked after many moves in a row (Safari takes a hundred in ten seconds)', async ({ go }) => {
			const page = await go('?v=studies');
			const errors = [];
			page.on('pageerror', (e) => errors.push(e.message));
			await cell(page, 'e1-points-v3').click();
			for (let i = 0; i < 65; i++) for (const key of ['ArrowRight', 'ArrowLeft']) await page.keyboard.press(key);
			await page.keyboard.press('ArrowRight');
			const slug = await picked(page);
			assert.notEqual(slug, 'e1-points-v3');
			await until('the address', async () => (await at(page, 's')) === slug);
			assert.deepEqual(errors, []);
		});

		it(
			'narrow window: a double press leaves the panel open, and N opens it on its note',
			async ({ context, go }) => {
				const { page, pressedAt } = await timedPresses(context);
				await go('?v=studies', page);
				await cell(page, 'r1-films').scrollIntoViewIfNeeded();
				const { x, y, width, height } = await cell(page, 'r1-films').boundingBox();
				for (const ms of [5000, 5150]) {
					await pressedAt(ms);
					await page.mouse.click(x + width / 2, y + height / 2);
					await page.locator('[data-study-panel]').waitFor();
					// (a slow device gets to the second one only once it has drawn the panel)
					await sleep(700);
				}
				assert.equal(await picked(page), 'r1-films');
				await page.keyboard.press('Escape');
				await page.locator('[data-study-panel]').waitFor({ state: 'detached' });
				const inNote = () => page.evaluate(() => document.activeElement.matches('[data-study-panel] textarea'));
				await page.keyboard.press('n');
				await until('the note has the keyboard', inNote);
			},
			{ viewport: { width: 870, height: 810 } }
		);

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
				await until('it is discarded', async () => (await bucketOf(server, 'r1-films')) === 'drop');
			},
			{ viewport: { width: 870, height: 810 } }
		);

		it(
			'narrow window: the second press of a double one does nothing in the panel that has come under it',
			async ({ context, go, server }) => {
				const { page, pressedAt } = await timedPresses(context);
				await go('?v=studies', page);
				await page.locator('[data-studies-grid] [data-cell]').first().waitFor();
				const panel = page.locator('[data-study-panel]');
				const close = async () => {
					// (off the button it is on: the first Esc would close that button's tooltip, if it is up by now)
					await page.mouse.move(1, 1);
					await page.keyboard.press('Escape');
					await panel.waitFor({ state: 'detached' });
				};
				let on = 0;
				for (const slug of await page.locator('[data-study-card]').evaluateAll((l) => l.map((c) => c.dataset.studyCard))) {
					if (on === 4) break;
					// A place of its cell that a button of the panel comes over, one that judges before the others.
					const box = await cell(page, slug).boundingBox();
					if (box.x + box.width < 490 || box.y + box.height > 810) continue;
					await cell(page, slug).click();
					await panel.waitFor();
					await sleep(250);
					const spot = await panel.evaluate((p, c) => {
						for (const b of [...p.querySelectorAll('[data-bucket-choice]'), ...p.querySelectorAll('button')]) {
							const r = b.getBoundingClientRect();
							const [left, right] = [Math.max(c.x, r.left) + 2, Math.min(c.x + c.width, r.right) - 2];
							const [top, bottom] = [Math.max(c.y, r.top) + 2, Math.min(c.y + c.height, r.bottom) - 2];
							if (left < right && top < bottom) return [(left + right) / 2, (top + bottom) / 2];
						}
					}, box);
					await close();
					if (!spot) continue;
					on += 1;
					await pressedAt(5000);
					await page.mouse.click(...spot);
					await panel.waitFor();
					await sleep(150);
					await pressedAt(5150);
					await page.mouse.click(...spot);
					await sleep(250);
					assert.equal(await picked(page), slug);
					assert.equal(await panel.locator('video').count(), 0, `${slug} plays`);
					await close();
				}
				assert.equal(on, 4, 'cells under a button');
				assert.deepEqual((await server.read()).items, {});
			},
			{ viewport: { width: 870, height: 810 } }
		);

		it(
			'narrow window: the panel comes with the place an address asks for once, and not again with the tab or another study',
			async ({ go }) => {
				const page = await go('?v=studies&s=e1-points-v3&at=7.85');
				const panel = page.locator('[data-study-panel]');
				await until('its scene is named', async () => (await shownScene(page)) === 'E1v3-7');
				await page.keyboard.press('Escape');
				await panel.waitFor({ state: 'detached' });
				await openTab(page, /^요소/);
				await page.locator('[data-grid] [data-tile]').first().waitFor();
				await openTab(page, /^시안/);
				await cell(page, 'e1-points-v3').waitFor();
				await sleep(400);
				assert.equal(await panel.count(), 0);
				// (pressed, the study is there as it was asked for)
				await cell(page, 'e1-points-v3').click();
				await until('its scene is named again', async () => (await shownScene(page)) === 'E1v3-7');
				await page.keyboard.press('Escape');
				await panel.waitFor({ state: 'detached' });
				await page.keyboard.press('ArrowRight');
				await until('the next one is picked', async () => (await at(page, 's')) !== 'e1-points-v3');
				await sleep(400);
				assert.equal(await panel.count(), 0);
			},
			{ viewport: { width: 870, height: 810 } }
		);

		it(
			'narrow window: another study picked in the panel stays picked as it closes',
			async ({ go }) => {
				const page = await go('?v=studies');
				await cell(page, 'd3-nature').click();
				await page.locator('[data-basis="d2-nature"]').click();
				await until('the one it was built on', async () => (await picked(page)) === 'd2-nature');
				await page.keyboard.press('Escape');
				await page.locator('[data-study-panel]').waitFor({ state: 'detached' });
				await until('its cell has the keyboard', async () => (await focused(page)) === 'd2-nature');
				assert.equal(await at(page, 's'), 'd2-nature');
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
			// The settled one discarded too: it is not offered, but one named in the address is shown.
			await put(server, 'e1-points-v3', { bucket: 'drop' });
			await go('?v=compare', page);
			await until('two others', async () => (await sides(page)).length === 2);
			assert.deepEqual((await sides(page)).filter((s) => ['e1-points-v2', 'e1-points-v3'].includes(s)), []);
			await go('?v=compare&of=e1-points-v3', page);
			await until('the one named', async () => (await sides(page)).join() === 'e1-points-v3');
			await page.locator('[data-compare="e1-points-v3"] [data-dropped-line]').waitFor();
		});

		it('비교: after one is discarded on the 시안 tab, it opens on others', async ({ go, server }) => {
			const page = await go('?v=studies&s=r1-films');
			await bucket(page, 'drop').click();
			await until('it is discarded', async () => (await bucketOf(server, 'r1-films')) === 'drop');
			await openTab(page, /^비교/);
			await until('the settled one', async () => (await sides(page)).join() === 'e1-points-v2,e1-points-v3');
		});

		for (const [width, height] of [[844, 390], [1280, 400]])
			it(
				`비교: four in a low window (${width}×${height}) are not made too small to see`,
				async ({ go }) => {
					const page = await go('?v=compare&of=e1-points,e1-points-v2,e1-points-v3,r1-films');
					await until('four sides', async () => (await sides(page)).length === 4);
					const widths = await page.locator('[data-compare] video').evaluateAll((l) => l.map((v) => v.getBoundingClientRect().width));
					assert.ok(widths.every((w) => w > 180), widths.join(', '));
					assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
				},
				{ viewport: { width, height } }
			);

		it('비교: they play together; one at its end stays there, and all at the end begin again', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			const play = page.locator('[data-play]');
			await play.click();
			await until('both run', async () => (await clips(page)).every((c) => c.runs && c.t > 1));
			const [a, b] = await clips(page);
			assert.ok(Math.abs(a.t - b.t) < 0.3, `${a.t} and ${b.t}`);
			await play.click();
			await until('stopped, each picture is at the place told', async () => {
				const [now, told] = [await clips(page), await marks(page)];
				return now.every((c, i) => !c.runs && Math.abs(c.t - told[i]) < 0.05);
			});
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

		it('비교: set apart by a scene of one, they step and play on as far apart; the timeline takes them to one place', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			const still = () => page.waitForFunction(() => [...document.querySelectorAll('[data-compare] video')].every((v) => !v.seeking));
			await page.locator('[data-about="e1-points-v3"] [data-scene]').nth(2).click();
			await until('the right one is on its third scene', async () => (await clips(page))[1].t > 4);
			await still();
			const gap = async () => {
				const [a, b] = await clips(page);
				return b.t - a.t;
			};
			const apart = await gap();
			await timeline(page).focus();
			await page.keyboard.press('ArrowRight');
			await until('both have gone on', async () => (await clips(page))[0].t > 3);
			await still();
			assert.ok(Math.abs((await gap()) - apart) < 0.1, `${apart} s apart, then ${await gap()} s`);
			await page.locator('[data-play]').click();
			const from = (await clips(page))[0].t;
			await until('they play', async () => (await clips(page))[0].t > from + 1.5);
			assert.ok(Math.abs((await gap()) - apart) < 0.3, `${apart} s apart, playing ${await gap()} s`);
			await page.locator('[data-play]').click();
			// Pressed: the middle of the moment under the pointer (the ninth of twelve). Dragged: where it is let go.
			const box = await timeline(page).boundingBox();
			const x = (share) => box.x + box.width * share;
			await page.mouse.click(x(0.7), box.y + box.height / 2);
			await until('both on that moment', async () => (await clips(page)).every((c) => Math.abs(c.t - (8.5 / 12) * c.d) < 0.2));
			await page.mouse.down();
			await page.mouse.move(x(0.5), box.y + 4, { steps: 4 });
			await page.mouse.move(x(0.25), box.y + 4, { steps: 4 });
			await page.mouse.up();
			await until('both where it was let go', async () => (await clips(page)).every((c) => Math.abs(c.t - 0.25 * c.d) < 0.3));
		});

		it('비교: what is shown is where they were sent, with the pointer still on the strips', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			const box = await timeline(page).boundingBox();
			await page.mouse.move(box.x + box.width * 0.6, box.y + 4);
			await page.mouse.click(box.x + box.width * 0.7, box.y + 4);
			await until('both on the moment pressed', async () => (await clips(page)).every((c) => Math.abs(c.t - (8.5 / 12) * c.d) < 0.2));
			await page.keyboard.press('End');
			const own = () => page.locator('[data-stand-in]').evaluateAll((l) => l.every((s) => getComputedStyle(s).opacity === '0'));
			await until('both at the end, in their own pictures', async () => (await clips(page)).every((c) => c.t > c.d - 0.2) && (await own()));
		});

		it('비교: a version that goes through the scenes of another lists them, and the one pressed is the one marked', async ({ go }) => {
			const page = await go('?v=compare&of=s1-reality-v2,b3-cinematic-v8');
			for (const slug of ['s1-reality-v2', 'b3-cinematic-v8']) {
				const list = page.locator(`[data-about="${slug}"]`);
				const scenes = list.locator('[data-scene]');
				await scenes.first().waitFor();
				const n = await scenes.count();
				assert.ok(n > 5, `${slug} has ${n}`);
				for (let i = 0; i < n; i++) {
					await scenes.nth(i).click();
					await until(`${slug}, scene ${i + 1}`, async () => (await scenes.nth(i).getAttribute('aria-current')) === 'true');
					assert.equal(await list.locator('[aria-current="true"]').count(), 1);
				}
			}
		});

		it('비교: from a place of the study in the panel, both stand as far down; from its picture, at the start', async ({ go }) => {
			const page = await go('?v=studies&s=e1-points-v3&at=6.00');
			const video = page.locator('[data-study-panel] video');
			// (a place is a share of the 34 s every recording has; the stand-in of these tests is shorter)
			const share = await until('it stands there', () => video.evaluate((v) => !v.seeking && v.currentTime > 1 && v.currentTime / 34));
			await page.locator('[data-compare-study]').click();
			await loaded(page);
			await until('both stand there', async () => (await clips(page)).every((c) => Math.abs(c.t / c.d - share) < 0.01));
			assert.deepEqual(await sides(page), ['e1-points-v2', 'e1-points-v3']);
			await openTab(page, /^시안/);
			await cell(page, 'b3-cinematic-v9').click();
			await page.locator('[data-compare-study="b3-cinematic-v9"]').click();
			await until('at the start', async () => (await sides(page)).includes('b3-cinematic-v9') && (await place(page)) === 0);
		});

		it('비교: left for another tab and come back to, each is where it was', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			await page.locator('[data-about="e1-points-v3"] [data-scene]').nth(2).click();
			await until('the right one is on its third scene', async () => (await clips(page))[1].t > 4);
			const [a, b] = await clips(page);
			await openTab(page, /^요소/);
			await openTab(page, /^비교/);
			await until('as they were', async () => {
				const now = await clips(page);
				return now.length === 2 && Math.abs(now[0].t - a.t) < 0.1 && Math.abs(now[1].t - b.t) < 0.1;
			});
		});

		it('비교: a recording still on its way does not hold the other, and its strip goes along', async ({ go, context }) => {
			await stall(context, 'e1-points-v2');
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await page.waitForFunction(() => document.querySelector('[data-compare="e1-points-v3"] video')?.readyState > 1);
			await page.locator('[data-play]').click();
			await until('the other runs', async () => (await clips(page))[1].t > 1.2);
			await until('the one on its way goes along', async () => (await place(page)) > 4);
			assert.equal(await page.locator('[data-compare="e1-points-v2"] [data-stand-in]').evaluate((s) => getComputedStyle(s).opacity), '1');
			await page.locator('[data-play]').click();
			const at = await place(page);
			assert.ok(Math.abs(at - ((await clips(page))[1].t / 34) * 100) < 3, `${at} and ${(await clips(page))[1].t} s`);
		});

		it('비교: a recording slow to come has its strip in front until the picture of its place is there', async ({ go, context, server }) => {
			const letThrough = await heldBack(context, server, 'e1-points-v3');
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			await until('both are there', async () => (await pictures(page)).every((p) => p.own));
			await timeline(page).focus();
			await page.keyboard.press('End');
			await until('the left one has the picture of the end', async () => (await pictures(page))[0].own && (await clips(page))[0].t > 29);
			// (longer than any wait of the tab's own)
			await sleep(1500);
			assert.equal((await pictures(page))[1].own, false);
			letThrough();
			const [left, right] = await until('the right one too', async () => {
				const both = await pictures(page);
				return both.every((p) => p.own) && both;
			});
			assert.ok(Math.abs(left.bright - right.bright) < 4, `${left.bright} and ${right.bright}`);
		});

		it('비교: stopped, one whose time goes on is taken back to the place told', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			await page.locator('[data-play]').click();
			await until('both run', async () => (await clips(page)).every((c) => c.runs && c.t > 0.5));
			await page.locator('[data-play]').click();
			await until('both stopped', async () => (await clips(page)).every((c) => !c.runs));
			const told = await marks(page);
			// As Safari does now and then: the clock of a stopped one goes on, and no seek is said to have been made.
			await page.evaluate(() => {
				const v = document.querySelector('[data-compare] video');
				const { get, set } = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
				let on = 0.4;
				Object.defineProperty(v, 'currentTime', { get: () => get.call(v) + on, set: (t) => ((on = 0), set.call(v, t)) });
				v.dispatchEvent(new Event('timeupdate'));
			});
			await until('it is back', async () => Math.abs((await clips(page))[0].t - told[0]) < 0.05);
			assert.deepEqual(await marks(page), told);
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
			for (const [key, ok] of [
				['End', (v) => v === 100],
				['ArrowRight', (v) => v === 100],
				['ArrowLeft', (v) => v < 95],
				['Home', (v) => v === 0],
				['ArrowUp', (v) => v > 5 && v < 15],
				['ArrowDown', (v) => v < 5]
			]) {
				await page.keyboard.press(key);
				await until(key, async () => ok(await place(page)));
			}
			await page.keyboard.press('End');
			await until('it says the scene', () => timeline(page).getAttribute('aria-valuetext'));
		});

		it('비교: the keyboard stays with what was changed', async ({ go }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			const choose = async (opener, words, slug) => {
				await opener.focus();
				await page.keyboard.press('Enter');
				await page.locator('[placeholder="시안 찾기"]:focus').waitFor();
				await page.keyboard.type(words);
				await page.locator(`[data-put="${slug}"][aria-selected="true"]`).waitFor();
				await page.keyboard.press('Enter');
				await page.locator('[data-slot="popover-content"]').waitFor({ state: 'detached' });
			};
			await choose(page.locator('[data-compare="e1-points-v3"] [data-name]'), 'R2', 'r2-fields');
			await until('it is put in its place', async () => (await sides(page))[1] === 'r2-fields');
			await until('its name has the keyboard', async () => /^R2 .*다른 시안으로 바꾸기$/.test(await focused(page)));
			for (const [words, slug] of [['R1', 'r1-films'], ['E1v3', 'e1-points-v3']]) {
				await choose(page.locator('[data-add]'), words, slug);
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

		// --- Judged side by side ---
		it('비교: each is judged under its own recording, and it is the verdict it has on the 시안 tab', async ({ go, server }) => {
			const page = await go('?v=compare&of=e1-points,e1-points-v2');
			await loaded(page);
			await page.locator('[data-play]').click();
			const [one, two] = ['e1-points', 'e1-points-v2'].map((slug) => page.locator(`[data-about="${slug}"]`));
			for (const [side, name] of [[one, /^E1 (?!v)/], [two, /^E1 v2 /]]) assert.match((await side.locator('[data-whose]').innerText()).replace(/\s/g, ' '), name);
			await one.getByRole('radio', { name: '랜딩' }).click();
			await two.getByRole('button', { name: '싫어요' }).click();
			await two.getByRole('button', { name: '밋밋함' }).click();
			await two.locator('[data-note]').fill('too dark');
			await until('each has its own', async () => {
				const { 'e1-points': a, 'e1-points-v2': b } = (await server.read()).items;
				return a?.bucket === 'landing' && !a.like && !a.note && b?.like === -1 && b.reasons?.join() === '밋밋함' && b.note === 'too dark' && !b.bucket;
			});
			// (and they have played on meanwhile)
			assert.ok((await clips(page)).every((c) => c.runs && c.t > 0.2));
			assert.deepEqual(await sides(page), ['e1-points', 'e1-points-v2']);
			await go('?v=studies&s=e1-points-v2', page);
			const panel = page.locator('[data-study-panel="e1-points-v2"]');
			assert.equal(await panel.locator('[data-note]').inputValue(), 'too dark');
			for (const name of ['싫어요', '밋밋함']) assert.equal(await panel.getByRole('button', { name }).getAttribute('aria-pressed'), 'true', name);
		});

		it('비교: one discarded there stays beside the other, is said to be, and comes back to the bucket it had', async ({ go, server }) => {
			await put(server, 'e1-points', { bucket: 'landing' });
			const page = await go('?v=compare&of=e1-points,e1-points-v2');
			await loaded(page);
			const verdict = page.locator('[data-verdict="e1-points"]');
			await verdict.locator('[data-bucket-choice="drop"]').click();
			await page.locator('[data-discard-line]').waitFor();
			assert.match((await page.locator('[data-discard-line]').innerText()).replace(/\s+/g, ' '), /^버렸습니다: E1 \S.*\S · 요소 \d+개가 함께 빠졌습니다 되돌리기/);
			assert.equal(await bucketOf(server, 'e1-points'), 'drop');
			// (once more, over its picture)
			assert.equal(await page.locator('[data-dropped-line]').count(), 1);
			await page.locator('[data-compare="e1-points"] [data-dropped-line]').waitFor();
			assert.deepEqual(await sides(page), ['e1-points', 'e1-points-v2']);
			await page.locator('[data-undo]').click();
			await until('it is back where it was', async () => (await bucketOf(server, 'e1-points')) === 'landing');
			await until('with the keyboard on that', () => page.evaluate(() => !!document.activeElement.closest('[data-verdict="e1-points"] [data-bucket-choice="landing"]')));
			assert.equal(await page.locator('[data-discard-line], [data-dropped-line]').count(), 0);
			// One that had none: on the first of them, not away from the verdict (there the arrows would change the tab).
			await page.locator('[data-verdict="e1-points-v2"] [data-bucket-choice="drop"]').click();
			await page.locator('[data-undo]').click();
			await until('it has none again', async () => (await bucketOf(server, 'e1-points-v2')) === null);
			await until('with the keyboard on its verdict', () => page.evaluate(() => !!document.activeElement.closest('[data-verdict="e1-points-v2"] [data-bucket-choice]')));
			// With the keyboard, it stays on what was pressed.
			await verdict.locator('[data-bucket-choice="drop"]').focus();
			await page.keyboard.press('Enter');
			await page.locator('[data-undo]').waitFor();
			assert.equal(await focused(page), '버림');
			// The line is for the tab it was pressed on.
			await openTab(page, /^시안/);
			await page.locator('[data-studies-grid]').waitFor();
			assert.equal(await page.locator('[data-discard-line]').count(), 0);
		});

		it('비교: in a note the keys write; left with Esc, they are the recordings’ again', async ({ go, server }) => {
			const page = await go('?v=compare&of=e1-points-v2,e1-points-v3');
			await loaded(page);
			const side = page.locator('[data-about="e1-points-v2"]');
			await side.locator('[data-note]').click();
			await page.keyboard.type('a b');
			await page.keyboard.press('ArrowLeft');
			await page.keyboard.press('ArrowRight');
			assert.deepEqual([(await clips(page)).some((c) => c.runs), await place(page)], [false, 0]);
			await page.keyboard.press('Escape');
			await until('it is saved', async () => (await server.read()).items['e1-points-v2']?.note === 'a b');
			await page.keyboard.press('ArrowRight');
			const next = await until('they step on', () => place(page));
			// Along the buckets the arrows move the keyboard, and choose nothing.
			await side.getByRole('radio', { name: '랜딩' }).focus();
			await page.keyboard.press('ArrowRight');
			await until('the bucket beside it has the keyboard', async () => (await focused(page)) === '부품');
			assert.equal(await place(page), next);
			assert.equal(await bucketOf(server, 'e1-points-v2'), null);
			await side.getByRole('button', { name: '좋아요' }).focus();
			await page.keyboard.press('ArrowRight');
			await until('from 좋아요 they step on', async () => (await place(page)) > next);
			assert.equal((await server.read()).items['e1-points-v2'].like ?? 0, 0);
		});

		for (const width of [640, 768, 870, 1440])
			it(
				`비교: four judged side by side in a window of ${width}px, with nothing cut and nothing wider than its column`,
				async ({ go, server }) => {
					const four = ['e1-points', 'e1-points-v2', 'e1-points-v3', 'r1-films'];
					// (with what else a verdict may show: the reasons, and what is discarded)
					for (const slug of four) await put(server, slug, { like: -1 });
					await put(server, 'e1-points-v2', { bucket: 'drop' });
					const page = await go(`?v=compare&of=${four}`);
					await until('each has its reasons', async () => (await page.locator('[data-verdict] [data-reasons]').count()) === 4);
					const cut = await page.locator('[data-verdict] button').evaluateAll((all) =>
						all.flatMap((x) => {
							const words = document.createRange();
							words.selectNodeContents(x);
							const [box, its] = [x.getBoundingClientRect(), words.getBoundingClientRect()];
							return its.left < box.left + 1 || its.right > box.right - 1 || its.height > box.height ? [x.textContent.trim()] : [];
						})
					);
					assert.deepEqual(cut, []);
					const wide = await page.locator('[data-about]').evaluateAll((all) => all.flatMap((x) => (x.scrollWidth > x.clientWidth ? [`${x.dataset.about}: ${x.scrollWidth} in ${x.clientWidth}`] : [])));
					assert.deepEqual(wide, []);
					assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
					// A title with no room beside its label goes under it whole, not its last word alone. (Beside the two buttons
					// over a small picture there may be less than a title takes: only there is one in two lines.)
					const titles = page.locator(':is([data-name], [data-whose]) .inline-block');
					assert.equal(await titles.count(), 8);
					const parted = await titles.evaluateAll((all) =>
						all.flatMap((x) => {
							if (x.offsetHeight < 1.5 * parseFloat(getComputedStyle(x).lineHeight)) return [];
							const room = x.parentElement.getBoundingClientRect().width;
							x.style.whiteSpace = 'nowrap';
							const whole = x.offsetWidth;
							x.style.whiteSpace = '';
							return whole > room && x.closest('[data-name]') ? [] : [`${x.textContent}: ${whole} in ${room}`];
						})
					);
					assert.deepEqual(parted, []);
				},
				{ viewport: { width, height: 900 } }
			);
	});
}
