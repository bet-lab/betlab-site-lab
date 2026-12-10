// The film on a canvas. A run of the film is a row of frame pictures; the scenes between the runs
// are stills, twice as sharp as a frame. The reel draws whatever the film's time asks for: a still
// while the building stands, the nearest frame it has while it is worked on, and — where the frames
// of a run have not arrived — the two stills on either side dissolved into each other, so the
// building never stops changing under the scroll.
//
// The reel never holds the whole film. It keeps the stills and a thin spread of every run (each
// eighth frame), so a fast scroll or a jump finds something close; every other frame is fetched
// only while the film's time is near it and let go once the film has moved away. Frames are
// fetched a few at a time, the nearest first.
import { frame, still, type Cut } from './media.js';
import { RUNS, clamp, moment, smooth, type Moment } from './timeline.js';

const AT_ONCE = 6;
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
	/** True once the canvas has a picture on it. */
	readonly ready: boolean;
	stop(): void;
};

export function reel(canvas: HTMLCanvasElement, cut: Cut, onready: () => void): Reel {
	const ctx = canvas.getContext('2d', { alpha: false });
	const stills: Slot[] = Array.from({ length: 5 }, () => ({ img: null, state: 0 }));
	const runs: Slot[][] = RUNS.map(() => Array.from({ length: cut.frames }, () => ({ img: null, state: 0 })));
	/** Pictures on their way. */
	const flying = new Set<HTMLImageElement>();
	let all = false;
	let stopped = false;
	let now = 0;
	/** The place the window was last set around. */
	let anchor = 0;
	let painted = false;
	let ready = false;

	const drop = (img: HTMLImageElement) => {
		img.onload = null;
		img.onerror = null;
		img.src = '';
	};

	const fetchInto = (slot: Slot, src: string) => {
		slot.state = 1;
		const img = new Image();
		img.decoding = 'async';
		flying.add(img);
		const done = (ok: boolean) => {
			if (!flying.delete(img)) return;
			img.onload = null;
			img.onerror = null;
			if (stopped) return;
			slot.state = ok ? 2 : 3;
			if (ok) {
				slot.img = img;
				draw(now);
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

	/** What to fetch next: lower is sooner. */
	function next(): (() => void) | null {
		const here = place(now);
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
			const near = Math.abs(s - (here.run + (here.n > cut.frames / 2 ? 1 : 0)));
			if (!all && s > 1) continue;
			offer(near * 30 - 200, () => fetchInto(stills[s], still(cut, s)));
		}
		for (let r = 0; r < runs.length; r++) {
			if (!all && r > 0) continue;
			for (let n = 0; n < cut.frames; n++) {
				if (runs[r][n].state !== 0) continue;
				const spread = thin(n);
				const far = away(r, n, here);
				if (!spread && (!all || far > NEAR)) continue;
				offer(far - (spread ? 3 * cut.frames : 0), () => fetchInto(runs[r][n], frame(cut, r, n)));
			}
		}
		return best;
	}

	function pump() {
		while (!stopped && flying.size < AT_ONCE) {
			const go = next();
			if (!go) return;
			go();
		}
	}

	/** Let go of the frames the film has left behind. */
	function prune() {
		const here = place(now);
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
		if (!ctx || alpha <= 0) return;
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
		painted = true;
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
		paint(moment(p));
		ctx.globalAlpha = 1;
		// Ready means a picture is on the canvas — whichever one arrived first.
		if (painted && !ready) {
			ready = true;
			onready();
		}
	}

	const fit = () => {
		const ratio = Math.min(2, window.devicePixelRatio || 1);
		const w = Math.round(canvas.clientWidth * ratio);
		const h = Math.round(canvas.clientHeight * ratio);
		if (w && h && (canvas.width !== w || canvas.height !== h)) {
			canvas.width = w;
			canvas.height = h;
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
			for (const img of flying) drop(img);
			flying.clear();
			for (const s of [...stills, ...runs.flat()]) {
				if (s.img) drop(s.img);
				s.img = null;
			}
		}
	};
}
