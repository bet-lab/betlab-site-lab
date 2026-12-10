// The film on a canvas. A run of the film is a row of frame pictures; the scenes between the runs
// are stills, twice as sharp as a frame. The reel draws whatever the film's time asks for: a still
// while the building stands, the nearest frame it has while it is worked on, and — where the frames
// of a run have not arrived — the two stills on either side dissolved into each other, so the
// building never stops changing under the scroll.
//
// The reel never holds the whole film. It keeps the stills and a thin spread of every run (each
// eighth frame), so a fast scroll or a jump finds something close; every other frame is fetched
// only while the film's time is near it and let go once the film has moved away. Frames are
// fetched a few at a time, the nearest first, and the frames far from the film's time never take
// every place in the queue: whatever is still on its way from somewhere else, the frames the film
// is at now can start.
import { frame, still, type Cut } from './media.js';
import { RUNS, clamp, moment, smooth, type Moment } from './timeline.js';

/** Frames near the film's time on their way at once… */
const AT_ONCE = 6;
/** …frames far from it (the thin spread of other runs) only while fewer than this are on their way… */
const FAR_AT_ONCE = 4;
/** …and never more frames than this in all: past it, the farthest one on its way gives up its place. */
const MOST = 10;
const SPREAD = 8;
/** Every frame this near the film's time is fetched… */
const NEAR = 20;
/** …and let go once the film is this far from it. */
const HOLD = 32;
/** The window is looked at again once the film has moved this many frames. */
const SHIFT = 4;

type Slot = { img: HTMLImageElement | null; state: 0 | 1 | 2 | 3 };

export type Reel = {
	/** Draw the film at this time (0 – 1). */
	draw(p: number): void;
	/** The canvas has another size. */
	fit(): void;
	/** Fetch what the opening needs: the first two stills and a spread of the first run. */
	open(): void;
	/** Fetch the rest of the stills, the spread of every run and the frames near the film's time. */
	fill(): void;
	/** True while the canvas has a picture on it. */
	readonly ready: boolean;
	stop(): void;
};

/** `onready` is told when the canvas gets its first picture, and again if a new size leaves it empty. */
export function reel(canvas: HTMLCanvasElement, cut: Cut, onready: (ready: boolean) => void): Reel {
	const ctx = canvas.getContext('2d', { alpha: false });
	const stills: Slot[] = Array.from({ length: 5 }, () => ({ img: null, state: 0 }));
	const runs: Slot[][] = RUNS.map(() => Array.from({ length: cut.frames }, () => ({ img: null, state: 0 })));
	/** Pictures on their way, each with the slot it is for and — for a frame — its place in the film. */
	const flying = new Map<HTMLImageElement, { slot: Slot; at?: [number, number] }>();
	let all = false;
	let stopped = false;
	let now = 0;
	/** The place the window was last set around. */
	let anchor = 0;
	/** The canvas was painted in the draw that is running. */
	let wet = false;
	/** The canvas took a new size and has not been painted since. */
	let cleared = false;
	let ready = false;

	const drop = (img: HTMLImageElement) => {
		img.onload = null;
		img.onerror = null;
		img.src = '';
	};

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
			// A frame the film has left behind while it was on its way is not kept.
			if (ok && at && !thin(at[1]) && away(at[0], at[1], place(now)) > HOLD) {
				drop(img);
				slot.state = 0;
			} else {
				slot.state = ok ? 2 : 3;
				if (ok) {
					slot.img = img;
					draw(now);
				}
			}
			pump();
		};
		img.onload = () => {
			// Decoded off the main thread before it is drawn, where the browser can. A picture the
			// browser would not decode ahead of time is still good if it has a size.
			if (img.decode) img.decode().then(() => done(true), () => done(img.naturalWidth > 0));
			else done(img.naturalWidth > 0);
		};
		img.onerror = () => done(false);
		img.src = src;
	};

	/** The frame of a run nearest the film's time, as a place in that run's row. */
	const place = (p: number) => {
		const m = moment(p);
		const run = clamp(m.run, 0, RUNS.length - 1);
		return { run, n: m.run < 0 ? 0 : Math.round(clamp(m.t) * (cut.frames - 1)) };
	};
	/** Frames between a frame and a place, counted along the whole film. */
	const away = (r: number, n: number, here: { run: number; n: number }) =>
		Math.abs((r - here.run) * cut.frames + (n - here.n));
	/** A frame of the thin spread: kept for as long as the reel runs. */
	const thin = (n: number) => n % SPREAD === SPREAD - 1 || n === cut.frames - 1;

	type Place = { run: number; n: number };

	/**
	 * What to fetch next: lower is sooner. The stills are always offered (they are few); a frame is
	 * offered only if its kind — near the film's time, or far from it — is let in.
	 */
	function next(here: Place, near: boolean, far: boolean): (() => void) | null {
		let best: (() => void) | null = null;
		let low = Infinity;
		const offer = (score: number, go: () => void) => {
			if (score < low) {
				low = score;
				best = go;
			}
		};
		for (let s = 0; s < stills.length; s++) {
			if (stills[s].state !== 0) continue;
			if (!all && s > 1) continue;
			const d = Math.abs(s - (here.run + (here.n > cut.frames / 2 ? 1 : 0)));
			offer(d * 30 - 200, () => fetchInto(stills[s], still(cut, s)));
		}
		if (!near && !far) return best;
		for (let r = 0; r < runs.length; r++) {
			if (!all && r > 0) continue;
			for (let n = 0; n < cut.frames; n++) {
				if (runs[r][n].state !== 0) continue;
				const spread = thin(n);
				const d = away(r, n, here);
				if (!spread && (!all || d > NEAR)) continue;
				if (d <= HOLD ? !near : !far) continue;
				offer(d - (spread ? 3 * cut.frames : 0), () => fetchInto(runs[r][n], frame(cut, r, n), [r, n]));
			}
		}
		return best;
	}

	/** The frames on their way: how many are near the film's time, how many far, and the farthest. */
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
				// Everything on its way is from somewhere the film has left, and it is not arriving:
				// the farthest gives up its place to a frame the film is at.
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

	/** Let go of the frames the film has left behind — the ones still on their way too. A frame of
	    the thin spread is wanted wherever the film is, so one on its way is left to finish. */
	function prune() {
		const here = place(now);
		for (const [img, { slot, at }] of flying) {
			if (!at || thin(at[1]) || away(at[0], at[1], here) <= HOLD) continue;
			flying.delete(img);
			drop(img);
			slot.state = 0;
		}
		for (let r = 0; r < runs.length; r++) {
			for (let n = 0; n < cut.frames; n++) {
				const slot = runs[r][n];
				if (slot.state !== 2 || thin(n) || away(r, n, here) <= HOLD) continue;
				if (slot.img) drop(slot.img);
				slot.img = null;
				slot.state = 0;
			}
		}
	}

	/** Cover the canvas with a picture, holding the cut's focus. */
	const cover = (img: HTMLImageElement, alpha: number) => {
		// A context the browser has taken away draws nothing.
		if (!ctx || alpha <= 0 || ctx.isContextLost?.()) return;
		const cw = canvas.width;
		const ch = canvas.height;
		const iw = img.naturalWidth;
		const ih = img.naturalHeight;
		if (!iw || !ih || !cw || !ch) return;
		const scale = Math.max(cw / iw, ch / ih);
		const w = iw * scale;
		const h = ih * scale;
		ctx.globalAlpha = alpha;
		ctx.drawImage(img, (cw - w) * cut.focus[0], (ch - h) * cut.focus[1], w, h);
		wet = true;
	};

	/** The loaded frame of a run nearest to n, no farther than `reach` away. */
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

	function paint(m: Moment) {
		const before = stills[Math.max(0, m.run)].img;
		const after = stills[Math.min(4, m.run + 1)].img;
		if (m.run < 0) {
			// Before the first run: the first still, or the frame the run starts on, which shows the same.
			const first = before ?? nearest(0, 0, SPREAD);
			if (first) cover(first, 1);
			return;
		}
		// Standing after a run: the still alone.
		if (m.t >= 1 && after) {
			cover(after, 1);
			return;
		}
		const n = Math.round(m.t * (cut.frames - 1));
		const got = nearest(m.run, n, SPREAD);
		if (got) {
			cover(got, 1);
			// The ends of a run are the stills themselves: bring them in sharp.
			if (before) cover(before, 1 - smooth(0, 0.05, m.t));
			if (after) cover(after, smooth(0.95, 1, m.t));
		} else if (before) {
			cover(before, 1);
			if (after) cover(after, smooth(0.08, 0.92, m.t));
		} else if (after) {
			cover(after, 1);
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
			// Nothing this moment asks for has arrived: the still that stands nearest, if any has.
			const near = stills
				.map((s, i) => ({ img: s.img, d: Math.abs(i - (m.run + m.t)) }))
				.filter((s) => s.img)
				.sort((a, b) => a.d - b.d)[0];
			if (near?.img) cover(near.img, 1);
		}
		ctx.globalAlpha = 1;
		if (wet) cleared = false;
		// Ready means a picture is on the canvas — whichever one arrived first. A canvas that took a
		// new size with nothing to paint is empty again, and says so (the poster shows through).
		const has = wet || (ready && !cleared);
		if (has !== ready) {
			ready = has;
			onready(has);
		}
	}

	// The browser can take the canvas's picture away and give the canvas back later. While it is
	// gone the canvas is empty — the draw paints nothing, so the poster shows through — and when it
	// is back the film is drawn again.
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
			// The film has moved: what is near it has changed. What is already on its way finishes,
			// what was left behind is let go, and the next picks start from here.
			const here = place(p);
			const at = here.run * cut.frames + here.n;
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
		get ready() {
			return ready;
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
