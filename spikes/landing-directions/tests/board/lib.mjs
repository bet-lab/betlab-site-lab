// What the board's tests share: a preview server of its own for each test (its own state folder and
// port, on loopback), one browser per engine, and waiting for a condition.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import playwright from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const serve = path.resolve(here, '../../serve/serve.mjs');
const { BOARD_TEST_BUILD: build, BOARD_TEST_WORK: work } = process.env;
if (!build || !work) throw new Error('run these with: pnpm test:board');

export const BOARD = '/sites/betlab/board/';
const API = '/sites/betlab/api/board';
/** Studies with a recording in the tests (of B3 v9, one scene is an element of its own and the others are another version's). */
export const RECORDED = ['b3-cinematic-v9', 'e1-points', 'e1-points-v2', 'e1-points-v3'];

/** How many tests of a suite run at the same time: as many as leave a core to the browser they share, and never more than three. */
export const TOGETHER = Math.max(1, Math.min(3, os.availableParallelism() - 1));

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Asks until the answer is truthy, and gives it; fails with what it last was. */
export async function until(what, ask, ms = 8000) {
	const end = Date.now() + ms;
	let last;
	do {
		last = await ask();
		if (last) return last;
		await sleep(40);
	} while (Date.now() < end);
	throw new Error(`not in ${ms} ms: ${what} (last: ${JSON.stringify(last)})`);
}

/** Another tab or app in front of the page, or the page back in front. */
export const turn = (page, to) =>
	page.evaluate((to) => {
		Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => to });
		document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
	}, to);
export const hide = (page) => turn(page, 'hidden');
/**
 * A tab the browser can keep when it is left, and bring back (Back). The engines here do not do that themselves: the
 * page gets the events of it, and does not hear in between what other pages keep.
 */
export async function keptTab(context) {
	const page = await context.newPage();
	await page.addInitScript(() => addEventListener('storage', (e) => window.left && e.stopImmediatePropagation(), true));
	const goes = (left) =>
		page.evaluate((left) => {
			window.left = left;
			dispatchEvent(new PageTransitionEvent(left ? 'pagehide' : 'pageshow', { persisted: true }));
		}, left);
	return {
		page,
		leave: () => goes(true).then(() => hide(page)),
		comeBack: () => turn(page, 'visible').then(() => goes(false))
	};
}

/**
 * A page that takes a press for made when the test says (`pressedAt`, in ms of its own clock), however long the machine
 * takes to bring it there: the two of a double press are as close as they are said to be, also where a second goes by
 * between them.
 */
export async function timedPresses(context) {
	const page = await context.newPage();
	await page.addInitScript(() => {
		const { get } = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp');
		Object.defineProperty(Event.prototype, 'timeStamp', {
			configurable: true,
			get() {
				return window.pressedAt ?? get.call(this);
			}
		});
	});
	return { page, pressedAt: (ms) => page.evaluate((ms) => void (window.pressedAt = ms), ms) };
}

const freePort = () =>
	new Promise((done, fail) => {
		const s = net.createServer();
		s.on('error', fail);
		s.listen(0, '127.0.0.1', () => {
			const { port } = s.address();
			s.close(() => done(port));
		});
	});

/** A picture in place of a recording's. */
export const STILL = path.join(here, 'fixtures/still.jpg');
/** A recording the engine can play: Playwright's Chromium has no H.264, Safari's engine on a Mac no VP8. */
const clipFor = (engine) => path.join(here, 'fixtures', engine === 'webkit' && process.platform === 'darwin' ? 'clip.mp4' : 'clip.webm');

/** A folder of recordings the engine can play. */
function mediaFor(engine) {
	const dir = path.join(work, `media-${engine}`);
	const to = path.join(dir, 'sites/betlab/k/media');
	fs.mkdirSync(to, { recursive: true });
	for (const slug of RECORDED) {
		fs.copyFileSync(clipFor(engine), path.join(to, `${slug}.mp4`));
		for (const kind of ['', '.thumb', '.strip', '.strip-wide']) fs.copyFileSync(STILL, path.join(to, `${slug}${kind}.jpg`));
	}
	return dir;
}

async function startServer(t, media) {
	const port = await freePort();
	const state = fs.mkdtempSync(path.join(work, 'state-'));
	const base = `http://127.0.0.1:${port}`;
	let child;
	// Also when the test runs out of time or its engine stops answering: one left behind keeps the whole run from ending.
	t.after(() => child?.kill('SIGKILL'));
	const up = async () => {
		child = spawn(process.execPath, [serve, '--root', build, '--port', String(port), '--state', state, '--media', media], { stdio: 'ignore' });
		await until('the server answers', () => fetch(`${base}/healthz`).then((r) => r.ok, () => false));
	};
	const down = async () => {
		const gone = once(child, 'exit');
		child.kill();
		await gone;
	};
	await up();
	return {
		base,
		up,
		/** Away: what a page sends is lost, also what it sends as it closes (a route set on the page lets that through). */
		down,
		read: async (api = API) => (await fetch(base + api)).json(),
		post: async (op, api = API) => {
			const r = await fetch(base + api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(op) });
			if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
			return r.json();
		},
		/** Takes what is sent to it, and answers only when it goes on. */
		pause: () => child.kill('SIGSTOP'),
		resume: () => child.kill('SIGCONT')
	};
}

/** A long plain page in place of a study in the live view: quick to draw, with a link to a place on itself. */
const STUDY = `<!doctype html><meta charset="utf-8"><title>study</title>
<body style="margin:0;height:900vh"><a href="#there" style="display:block;padding:40px">there</a><p id="there" style="margin-top:300vh">place</p>`;

export function harness(engine) {
	const media = mediaFor(engine);
	let browser;
	return {
		open: async () => void (browser = await playwright[engine].launch()),
		close: () => browser.close(),
		/** Runs a test with its own server and browser context. */
		with: (run, options = {}) => async (t) => {
			const server = await startServer(t, media);
			const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', ...options });
			context.setDefaultTimeout(8000);
			await context.route(/\/sites\/betlab\/[a-z0-9-]+\/$/, (route) =>
				route.request().frame().parentFrame() ? route.fulfill({ contentType: 'text/html', body: STUDY }) : route.continue()
			);
			/** The board at a query, or another page of the hub at its path, once it has read the board's state. */
			const go = async (query = '', page) => {
				page ??= await context.newPage();
				// (waited for together: the one that does not come is what the test fails with)
				await Promise.all([
					page.waitForResponse((r) => r.url().endsWith(API) && r.request().method() === 'GET'),
					page.goto(server.base + (query.startsWith('/') ? query : BOARD + query))
				]);
				await page.locator('[data-study-card], [data-tile], [data-board] [role=tabpanel] *, [data-hub] [role=tabpanel] *').filter({ visible: true }).first().waitFor();
				// (those hidden until then are there a frame later, for buttons ease whatever changes of them: later than one
				// that is new, and before that they take no keyboard)
				await until('its buttons are there', () =>
					page.evaluate(() => !document.getAnimations().some((a) => a.transitionProperty === 'visibility' && getComputedStyle(a.effect.target).visibility === 'hidden'))
				);
				return page;
			};
			/** Puts a recording where the site has none in the tests: at this path of an address. */
			const record = (pathname) => {
				const to = path.join(media, pathname);
				fs.mkdirSync(path.dirname(to), { recursive: true });
				fs.copyFileSync(clipFor(engine), to);
			};
			try {
				await run({ engine, context, server, go, record });
			} finally {
				// For a while only: an engine that has stopped answering does not close it either.
				await Promise.race([context.close(), new Promise((done) => setTimeout(done, 5000).unref())]);
			}
		}
	};
}
