// The walk on a canvas. Each clip of the walk is a row of frame pictures; where the camera stands
// the page shows a still, sharper than a frame, which is the clip's own end picture. The reel draws
// whatever the walk's time asks for: the still while the camera stands, the nearest frame it has
// while the camera moves, and — where the frames of a clip have not arrived — the stills on either
// side dissolved into each other, so the picture never stops under the scroll.
//
// The reel never holds the whole walk. It keeps the stills and a thin spread of every clip (each
// eighth frame), so a fast scroll or a jump finds something close; every other frame is fetched
// only while the walk's time is near it and let go once the walk has moved away. Frames are fetched
// a few at a time, the nearest first, and frames far from the walk's time never take every place in
// the queue.
import { frame, still, type Cut } from './media.js';
import { RUNS, SEGS, STILLS, focusAt, moment, smooth, stillPlace, type Moment } from './timeline.js';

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
/** Stills that fail before the reel gives up on the walk: one — a place with no picture would leave the
 * last place on the canvas under the next scene's words. */
const GIVE_UP = 1;

/** Where each clip's frames start, counted along the whole walk. */
const OFFSET = RUNS.map((_, r) => RUNS.slice(0, r).reduce((a, run) => a + run.frames, 0));

type Slot = { img: HTMLImageElement | null; state: 0 | 1 | 2 | 3 };
type Place = { run: number; n: number };

export type Reel = {
	/** Draw the walk at this time (0 – 1). */
	draw(p: number): void;
	/** The canvas has another size. */
	fit(): void;
	/** Fetch what the opening needs: the first still. */
	open(): void;
	/** Fetch the rest of the stills, the spread of every clip and the frames near the walk's time. */
	fill(): void;
	stop(): void;
};

/**
 * `onready` is told when the canvas gets its first picture, and again if a new size leaves it
 * empty; `onfail` once, when the pictures are not coming (a still failed, or no canvas to draw on).
 */
export function reel(canvas: HTMLCanvasElement, cut: Cut, onready: (ready: boolean) => void, onfail: () => void): Reel {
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

	const drop = (img: HTMLImageElement) => {
		img.onload = null;
		img.onerror = null;
		img.src = '';
	};

	const fail = () => {
		if (failed || stopped) return;
		const lost = stills.filter((s) => s.state === 3).length;
		if (stills[0].state === 3 || lost >= GIVE_UP) {
			failed = true;
			onfail();
		}
	};
	// No 2D context (the browser could not allocate one): nothing will ever be drawn, so the still
	// layout at once — told after this call returns, so the caller has its handle first.
	if (!ctx)
		queueMicrotask(() => {
			if (failed || stopped) return;
			failed = true;
			onfail();
		});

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
		return { run: Math.max(0, RUNS.findIndex((r) => r.from === at)), n: 0 };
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
		for (let r = 0; r < runs.length; r++) {
			// The opening needs only its still: the frames wait until the page has loaded.
			if (!all) continue;
			for (let n = 0; n < runs[r].length; n++) {
				if (runs[r][n].state !== 0) continue;
				const spread = thin(r, n);
				const d = away(r, n, here);
				if (!spread && (!all || d > NEAR)) continue;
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

	/** Cover the canvas with a picture, holding the crop at `fx` across (0 – 1). */
	const cover = (img: HTMLImageElement, alpha: number, fx: number) => {
		if (!ctx || alpha <= 0 || ctx.isContextLost?.()) return;
		const cw = canvas.width;
		const ch = canvas.height;
		const iw = img.naturalWidth;
		const ih = img.naturalHeight;
		if (!iw || !ih || !cw || !ch) return;
		const scale = Math.max(cw / iw, ch / ih);
		const w = iw * scale;
		const h = ih * scale;
		// The crop holds the picture as CSS object-position does (fx across), so the poster under the
		// canvas and the first picture drawn on it stand in the same place.
		const x = (cw - w) * fx;
		ctx.globalAlpha = Math.min(1, alpha);
		ctx.drawImage(img, x, (ch - h) / 2, w, h);
		wet = true;
	};

	/** The breath of mist on the glass between the two sides of the window. */
	const mist = (alpha: number) => {
		if (!ctx || alpha <= 0 || ctx.isContextLost?.()) return;
		ctx.globalAlpha = alpha;
		ctx.fillStyle = 'rgb(206 214 222)';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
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

	/** A still, or — before it arrives — the end of a clip that shows the same. */
	const standing = (i: number) => {
		if (stills[i].img) return stills[i].img;
		const ending = RUNS.findIndex((r) => r.to === i);
		if (ending >= 0) return nearest(ending, RUNS[ending].frames - 1, 2);
		const starting = RUNS.findIndex((r) => r.from === i);
		return starting >= 0 ? nearest(starting, 0, 2) : null;
	};

	function paint(m: Moment) {
		const s = SEGS[m.seg];
		const fx = cut.cropped ? 0.5 : focusAt(m);
		if (s.kind === 'hold') {
			const img = standing(s.still);
			if (img) cover(img, 1, fx);
			return;
		}
		if (s.kind === 'blend') {
			const a = standing(s.from);
			const b = standing(s.to);
			if (a) cover(a, 1, fx);
			if (b) cover(b, a ? smooth(0.15, 0.85, m.t) : 1, fx);
			if (wet) mist(0.3 * Math.sin(Math.PI * m.t));
			return;
		}
		const run = RUNS[s.run];
		const before = stills[run.from].img;
		const after = stills[run.to].img;
		const got = nearest(s.run, Math.round(m.t * (run.frames - 1)), SPREAD);
		if (got) {
			cover(got, 1, fx);
			// The ends of a clip are the stills themselves: bring them in sharp.
			if (before) cover(before, 1 - smooth(0, 0.06, m.t), fx);
			if (after) cover(after, smooth(0.94, 1, m.t), fx);
		} else if (before) {
			cover(before, 1, fx);
			if (after) cover(after, smooth(0.08, 0.92, m.t), fx);
		} else if (after) {
			cover(after, 1, fx);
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
				.map((s, i) => ({ img: s.img, d: Math.abs(i - at) }))
				.filter((s) => s.img && s.d < 1)
				.sort((a, b) => a.d - b.d)[0];
			if (near?.img) cover(near.img, 1, cut.cropped ? 0.5 : focusAt(m));
		}
		ctx.globalAlpha = 1;
		if (wet) cleared = false;
		const has = wet || (ready && !cleared);
		if (has !== ready) {
			ready = has;
			onready(has);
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
