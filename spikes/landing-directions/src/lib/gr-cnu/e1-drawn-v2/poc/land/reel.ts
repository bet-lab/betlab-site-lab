// The walk on a canvas. Each clip of the walk is a row of frame pictures; where the camera stands
// the page shows a still, sharper than a frame, which is the clip's own end picture. Between two
// stills with no clip the reel joins them itself — it enlarges the window picture until its paper
// fills the screen (and back), lets the paper come away from the glass (and back), or lets the
// building as it will be take the place of the building as it is — inside the sheet of paper first,
// then round it.
//
// The reel also says which part of which picture is on the canvas now (`view`), so the layer of
// pencil lines above it can lie exactly on the same wall, window or roof.
//
// The reel never holds the whole walk. It keeps the stills and a thin spread of every clip (each
// eighth frame), so a fast scroll or a jump finds something close; every other frame is fetched only
// while the walk's time is near it and let go once the walk has moved away.
import type { Quad } from '../../about/pencil.js';
import { between, cover, frame, fromSpace, region, spaceOf, still, toSpace, type Cut, type Rect } from './media.js';
import { SHEETS, fxOf, paperOf, type Words } from './sheets.js';
import { FIX_AT, RUNS, SEGS, STILLS, fxAt, moment, sheetAt, smooth, stillPlace, type Moment } from './timeline.js';

/** Frames near the walk's time on their way at once… */
const AT_ONCE = 6;
/** …frames far from it (the thin spread of other clips) only while fewer than this are on their way… */
const FAR_AT_ONCE = 4;
/** …and never more frames than this in all: past it, the farthest one on its way gives up its place. */
const MOST = 10;
const SPREAD = 8;
/** Every frame this near the walk's time is fetched… */
const NEAR = 20;
/** …and let go once the walk is this far from it. */
const HOLD = 32;
/** The window is looked at again once the walk has moved this many frames. */
const SHIFT = 4;
/** How far the opening's slow push goes toward the paper while the camera stands at the window. */
export const DRIFT = 0.06;

/** Where each clip's frames start, counted along the whole walk. */
const OFFSET = RUNS.map((_, r) => RUNS.slice(0, r).reduce((a, run) => a + run.frames, 0));

type Slot = { img: HTMLImageElement | null; state: 0 | 1 | 2 | 3 };
type Place = { run: number; n: number };

/** What the canvas shows now: a part of a picture's space (null while a clip plays, or before that picture has come). */
export type View = { space: string; rect: Rect } | null;

export type Reel = {
	/** Draw the walk at this time (0 – 1). */
	draw(p: number): void;
	/** The canvas has another size. */
	fit(): void;
	/** Fetch what the opening needs: the first still. */
	open(): void;
	/** Fetch the rest of the stills, the spread of every clip and the frames near the walk's time. */
	fill(): void;
	/** What the canvas shows at the time last drawn. */
	view(): View;
	stop(): void;
};

/** What the reel tells of itself. */
export type Told = {
	/** The canvas has its first picture, or a new size has left it empty again. */
	ready(on: boolean): void;
	/** A still has come, and is on the canvas if this moment of the walk shows it. */
	came(): void;
	/** Once: the pictures are not coming (a still failed, or no canvas to draw on). */
	fail(): void;
};

/** `words` says where the words stand on this screen, which the papers keep clear of. */
export function reel(canvas: HTMLCanvasElement, cut: Cut, words: () => Words, told: Told): Reel {
	const ctx = canvas.getContext('2d', { alpha: false });
	const stills: Slot[] = STILLS.map(() => ({ img: null, state: 0 }));
	const runs: Slot[][] = RUNS.map((run) => Array.from({ length: run.frames }, () => ({ img: null, state: 0 })));
	const flying = new Map<HTMLImageElement, { slot: Slot; at?: [number, number] }>();
	let all = false;
	let stopped = false;
	let failed = false;
	let now = 0;
	let anchor = 0;
	let wet = false;
	let cleared = false;
	let ready = false;
	let shown: View = null;

	const drop = (img: HTMLImageElement) => {
		img.onload = null;
		img.onerror = null;
		img.src = '';
	};

	const fail = () => {
		if (failed || stopped) return;
		failed = true;
		told.fail();
	};
	// No 2D context (the browser could not allocate one): nothing will ever be drawn, so the still
	// layout at once — told after this call returns, so the caller has its handle first.
	if (!ctx) queueMicrotask(fail);

	const fetchInto = (slot: Slot, src: string, at?: [number, number]) => {
		slot.state = 1;
		const img = new Image();
		img.decoding = 'async';
		flying.set(img, { slot, at });
		const done = (ok: boolean) => {
			if (!flying.delete(img)) return;
			img.onload = null;
			img.onerror = null;
			if (stopped) return;
			// A frame the walk has left behind while it was on its way is not kept.
			if (ok && at && !thin(at[0], at[1]) && away(at[0], at[1], place(now)) > HOLD) {
				drop(img);
				slot.state = 0;
			} else {
				slot.state = ok ? 2 : 3;
				if (ok) {
					slot.img = img;
					draw(now);
					if (!at) told.came();
				} else if (!at) fail();
			}
			pump();
		};
		img.onload = () => {
			if (img.decode) img.decode().then(() => done(true), () => done(img.naturalWidth > 0));
			else done(img.naturalWidth > 0);
		};
		img.onerror = () => done(false);
		img.src = src;
	};

	/** The frame nearest the walk's time, as a clip and a place in its row. */
	function place(p: number): Place {
		const m = moment(p);
		const s = SEGS[m.seg];
		if (s.kind === 'run') return { run: s.run, n: Math.round(m.t * (RUNS[s.run].frames - 1)) };
		const at = s.kind === 'hold' ? s.still : s.from;
		const ending = RUNS.findIndex((r) => r.to === at);
		if (ending >= 0) return { run: ending, n: RUNS[ending].frames - 1 };
		const starting = RUNS.findIndex((r) => r.from >= at);
		if (starting >= 0) return { run: starting, n: 0 };
		return { run: RUNS.length - 1, n: RUNS[RUNS.length - 1].frames - 1 };
	}
	const away = (r: number, n: number, here: Place) => Math.abs(OFFSET[r] + n - (OFFSET[here.run] + here.n));
	/** A frame of the thin spread: kept for as long as the reel runs. */
	const thin = (r: number, n: number) => n % SPREAD === SPREAD - 1 || n === 0 || n === RUNS[r].frames - 1;

	function next(here: Place, near: boolean, far: boolean): (() => void) | null {
		let best: (() => void) | null = null;
		let low = Infinity;
		const offer = (score: number, go: () => void) => {
			if (score < low) {
				low = score;
				best = go;
			}
		};
		const at = stillPlace(moment(now));
		for (let s = 0; s < stills.length; s++) {
			if (stills[s].state !== 0) continue;
			if (!all && s > 0) continue;
			offer(Math.abs(s - at) * 30 - 200, () => fetchInto(stills[s], still(cut, s)));
		}
		if (!near && !far) return best;
		if (!all) return best;
		for (let r = 0; r < runs.length; r++) {
			for (let n = 0; n < runs[r].length; n++) {
				if (runs[r][n].state !== 0) continue;
				const spread = thin(r, n);
				const d = away(r, n, here);
				if (!spread && d > NEAR) continue;
				if (d <= HOLD ? !near : !far) continue;
				offer(d - (spread ? 3 * 50 : 0), () => fetchInto(runs[r][n], frame(cut, r, n), [r, n]));
			}
		}
		return best;
	}

	function onTheWay(here: Place) {
		let near = 0;
		let far = 0;
		let farthest: HTMLImageElement | null = null;
		let most = HOLD;
		for (const [img, { at }] of flying) {
			if (!at) continue;
			const d = away(at[0], at[1], here);
			if (d <= HOLD) near++;
			else far++;
			if (d > most) {
				most = d;
				farthest = img;
			}
		}
		return { near, far, farthest };
	}

	function pump() {
		while (!stopped) {
			const here = place(now);
			const { near, far, farthest } = onTheWay(here);
			const room = near + far < MOST;
			let go = next(here, room && near < AT_ONCE, near + far < FAR_AT_ONCE);
			if (!go && !room && near < AT_ONCE && farthest && next(here, true, false)) {
				const left = flying.get(farthest);
				flying.delete(farthest);
				drop(farthest);
				if (left) left.slot.state = 0;
				go = next(here, true, false);
			}
			if (!go) return;
			go();
		}
	}

	/** Let go of the frames the walk has left behind — the ones still on their way too. */
	function prune() {
		const here = place(now);
		for (const [img, { slot, at }] of flying) {
			if (!at || thin(at[0], at[1]) || away(at[0], at[1], here) <= HOLD) continue;
			flying.delete(img);
			drop(img);
			slot.state = 0;
		}
		for (let r = 0; r < runs.length; r++) {
			for (let n = 0; n < runs[r].length; n++) {
				const slot = runs[r][n];
				if (slot.state !== 2 || thin(r, n) || away(r, n, here) <= HOLD) continue;
				if (slot.img) drop(slot.img);
				slot.img = null;
				slot.state = 0;
			}
		}
	}

	/**
	 * Draw the part `part` (in the still's own units) of still i's picture over the whole canvas. A
	 * part reaching past the picture's edge is cut to it first: some browsers draw nothing at all for
	 * a source rectangle outside the image.
	 */
	const show = (i: number, img: HTMLImageElement, part: Rect, alpha: number) => {
		if (!ctx || alpha <= 0 || ctx.isContextLost?.()) return;
		const cw = canvas.width;
		const ch = canvas.height;
		const iw = img.naturalWidth;
		const ih = img.naturalHeight;
		if (!iw || !ih || !cw || !ch) return;
		const r = region(cut, i);
		const kx = iw / r.w;
		const ky = ih / r.h;
		const x0 = Math.max(part.x, r.x);
		const y0 = Math.max(part.y, r.y);
		const x1 = Math.min(part.x + part.w, r.x + r.w);
		const y1 = Math.min(part.y + part.h, r.y + r.h);
		if (x1 <= x0 || y1 <= y0) return;
		const dx = ((x0 - part.x) / part.w) * cw;
		const dy = ((y0 - part.y) / part.h) * ch;
		const dw = ((x1 - x0) / part.w) * cw;
		const dh = ((y1 - y0) / part.h) * ch;
		ctx.globalAlpha = Math.min(1, alpha);
		ctx.drawImage(img, (x0 - r.x) * kx, (y0 - r.y) * ky, (x1 - x0) * kx, (y1 - y0) * ky, dx, dy, dw, dh);
		wet = true;
	};

	/**
	 * Still i over the canvas from the left edge to a soft edge that has come `u` (0 – 1) of the way
	 * across: whole up to the edge's start, fading out across its width.
	 */
	const sweep = (i: number, img: HTMLImageElement, part: Rect, u: number) => {
		if (!ctx || u <= 0) return;
		const cw = canvas.width;
		const ch = canvas.height;
		const soft = cw * 0.22;
		const end = u * (cw + soft);
		const strip = (x0: number, x1: number, alpha: number) => {
			if (x1 <= x0 || alpha <= 0 || !ctx) return;
			ctx.save();
			ctx.beginPath();
			ctx.rect(x0, 0, x1 - x0, ch);
			ctx.clip();
			show(i, img, part, alpha);
			ctx.restore();
		};
		strip(0, Math.min(cw, end - soft), 1);
		const steps = 12;
		for (let j = 0; j < steps; j++) {
			const x0 = end - soft + (soft * j) / steps;
			strip(Math.max(0, x0), Math.min(cw, x0 + soft / steps), 1 - (j + 0.5) / steps);
		}
	};

	/** A frame of a clip over the whole canvas, as `object-fit: cover` holds it. */
	const film = (img: HTMLImageElement, alpha: number, fx: number) => {
		if (!ctx || alpha <= 0 || ctx.isContextLost?.()) return;
		const cw = canvas.width;
		const ch = canvas.height;
		const iw = img.naturalWidth;
		const ih = img.naturalHeight;
		if (!iw || !ih || !cw || !ch) return;
		const s = Math.max(cw / iw, ch / ih);
		const w = iw * s;
		const h = ih * s;
		ctx.globalAlpha = Math.min(1, alpha);
		ctx.drawImage(img, (cw - w) * (cut.cropped ? 0.5 : fx), (ch - h) / 2, w, h);
		wet = true;
	};

	const nearest = (run: number, n: number, reach: number) => {
		const row = runs[run];
		for (let d = 0; d <= reach; d++) {
			const a = row[n - d];
			if (a && a.state === 2) return a.img;
			const b = row[n + d];
			if (b && b.state === 2) return b.img;
		}
		return null;
	};

	/** The part of still i that covers the canvas now. */
	const coverOf = (i: number, fx: number) => cover(cut, i, canvas.width, canvas.height, fx);

	/** Where the crop holds now, for the shape the canvas has. */
	const holdAt = (m: Moment) => {
		const { w } = coverOf(0, 0);
		return fxAt(m, (i) => fxOf(i, w, words()));
	};

	/**
	 * More light on what is already drawn, whites kept: `by` 0 – 1 of the way to half as bright again. (A filter
	 * would do it, but not every browser has one on a canvas.)
	 */
	const lift = (by: number) => {
		if (!ctx || by <= 0) return;
		ctx.globalCompositeOperation = 'color-dodge';
		ctx.globalAlpha = Math.min(1, by);
		ctx.fillStyle = 'rgb(85 85 85)';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.globalCompositeOperation = 'source-over';
	};

	/** Whatever `go` draws, only inside the paper `q` lying on the part `part` of the picture. */
	const inside = (q: Quad, part: Rect, go: () => void) => {
		if (!ctx) return;
		ctx.save();
		ctx.beginPath();
		q.forEach(([x, y], n) => ctx[n ? 'lineTo' : 'moveTo'](((x - part.x) / part.w) * canvas.width, ((y - part.y) / part.h) * canvas.height));
		ctx.closePath();
		ctx.clip();
		go();
		ctx.restore();
	};

	/** Where the opening's push ends: the close view of the paper, in the window's space. */
	const pushEnd = (to: number, fx: number) => toSpace(to, coverOf(to, fx));

	function paint(m: Moment) {
		const s = SEGS[m.seg];
		const fx = holdAt(m);
		shown = null;
		if (s.kind === 'hold') {
			const img = stills[s.still].img;
			let part = coverOf(s.still, fx);
			// the window drifts toward its paper while the camera stands at it
			if (m.seg === 0) {
				const push = SEGS[1];
				if (push.kind === 'push') {
					const space = between(toSpace(0, part), pushEnd(push.to, fx), DRIFT * m.t);
					part = fromSpace(0, space);
				}
			}
			if (img) show(s.still, img, part, 1);
			// the opening's window has its poster there before the canvas has a picture
			if (img || s.still === 0) shown = { space: spaceOf(s.still), rect: toSpace(s.still, part) };
			return;
		}
		if (s.kind === 'push' || s.kind === 'pull') {
			const out = s.kind === 'pull';
			// the push runs from the window (drifted) to the close view; the pull from the close view to the window
			const wide = out ? s.to : s.from;
			const close = out ? s.from : s.to;
			const a = toSpace(wide, coverOf(wide, fx));
			const b = pushEnd(close, fx);
			const startWide = out ? a : between(a, b, DRIFT);
			const u = smooth(0, 1, m.t);
			const space = out ? between(b, startWide, u) : between(startWide, b, u);
			const wideImg = stills[wide].img;
			const closeImg = stills[close].img;
			const closeAlpha = out ? 1 - smooth(0.02, 0.3, m.t) : smooth(0.7, 0.98, m.t);
			if (wideImg) show(wide, wideImg, fromSpace(wide, space), 1);
			if (closeImg) show(close, closeImg, fromSpace(close, space), wideImg ? closeAlpha : 1);
			if (wideImg || closeImg) shown = { space: 'window', rect: space };
			return;
		}
		if (s.kind === 'veil' || s.kind === 'fix') {
			const a = stills[s.from].img;
			const b = stills[s.to].img;
			const part = coverOf(s.from, fx);
			const sheet = s.kind === 'fix' ? sheetAt(m.t) : null;
			if (a) show(s.from, a, part, 1);
			if (b) {
				const there = coverOf(s.to, fx);
				show(s.to, b, there, a ? (sheet ? sheet.outside : smooth(0.15, 0.85, m.t)) : 1);
				if (a && sheet && sheet.inside > 0 && sheet.outside < 1) {
					const plan = SHEETS[FIX_AT.indexOf(m.seg) + 1];
					inside(paperOf(plan, part, words()), part, () => {
						show(s.to, b, there, sheet.inside);
						// the light goes as the change spreads past the paper, so the sheet comes off a picture that is one
						lift((plan.lift ?? 0) * sheet.inside * (1 - sheet.outside));
					});
				}
			}
			if (a || b) shown = { space: spaceOf(s.from), rect: toSpace(s.from, part) };
			return;
		}
		if (s.kind === 'turn') {
			// the neighbourhood after the work sweeps in from the left under the drawing, edge soft
			const a = stills[s.from].img;
			const b = stills[s.to].img;
			const part = coverOf(s.from, fx);
			if (a) show(s.from, a, part, 1);
			if (b) {
				if (a) sweep(s.to, b, coverOf(s.to, fx), smooth(0.4, 0.88, m.t));
				else show(s.to, b, coverOf(s.to, fx), 1);
			}
			if (a || b) shown = { space: spaceOf(s.from), rect: toSpace(s.from, part) };
			return;
		}
		if (s.kind !== 'run') return;
		const run = RUNS[s.run];
		const before = stills[run.from].img;
		const after = stills[run.to].img;
		const got = nearest(s.run, Math.round(m.t * (run.frames - 1)), SPREAD);
		if (got) {
			film(got, 1, fx);
			// The ends of a clip are the stills themselves: bring them in sharp.
			if (before) show(run.from, before, coverOf(run.from, fx), 1 - smooth(0, 0.06, m.t));
			if (after) show(run.to, after, coverOf(run.to, fx), smooth(0.94, 1, m.t));
		} else if (before) {
			show(run.from, before, coverOf(run.from, fx), 1);
			if (after) show(run.to, after, coverOf(run.to, fx), smooth(0.08, 0.92, m.t));
		} else if (after) {
			show(run.to, after, coverOf(run.to, fx), 1);
		}
	}

	function draw(p: number) {
		now = p;
		if (!ctx) return;
		const m = moment(p);
		wet = false;
		if (ctx.isContextLost?.()) cleared = true;
		paint(m);
		if (!wet) {
			// Nothing this moment asks for has arrived: a still of the same stretch of the walk, if one
			// has. A picture of another place is never put up in its stead — the canvas keeps what it
			// showed, or the poster shows through.
			const at = stillPlace(m);
			const near = stills
				.map((s, i) => ({ img: s.img, i, d: Math.abs(i - at) }))
				.filter((s) => s.img && s.d < 1)
				.sort((a, b) => a.d - b.d)[0];
			if (near?.img) show(near.i, near.img, coverOf(near.i, holdAt(m)), 1);
		}
		ctx.globalAlpha = 1;
		if (wet) cleared = false;
		const has = wet || (ready && !cleared);
		if (has !== ready) {
			ready = has;
			told.ready(has);
		}
	}

	const emptied = () => {
		cleared = true;
		draw(now);
	};
	canvas.addEventListener('contextlost', emptied);
	canvas.addEventListener('contextrestored', emptied);

	const fit = () => {
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		const w = Math.round(canvas.clientWidth * ratio);
		const h = Math.round(canvas.clientHeight * ratio);
		if (w && h && (canvas.width !== w || canvas.height !== h)) {
			canvas.width = w;
			canvas.height = h;
			cleared = true;
		}
		draw(now);
	};

	return {
		draw(p) {
			draw(p);
			const here = place(p);
			const at = OFFSET[here.run] + here.n;
			if (Math.abs(at - anchor) < SHIFT) return;
			anchor = at;
			prune();
			pump();
		},
		fit,
		open: pump,
		fill() {
			all = true;
			pump();
		},
		view: () => shown,
		stop() {
			stopped = true;
			canvas.removeEventListener('contextlost', emptied);
			canvas.removeEventListener('contextrestored', emptied);
			for (const img of flying.keys()) drop(img);
			flying.clear();
			for (const s of [...stills, ...runs.flat()]) {
				if (s.img) drop(s.img);
				s.img = null;
			}
		}
	};
}
