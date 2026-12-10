// The film on a canvas. A run of the film is a row of frame pictures; the scenes between the runs
// are stills, twice as sharp as a frame. The reel draws whatever the film's time asks for: a still
// while the building stands, the nearest frame it has while it is worked on, and — where the frames
// of a run have not arrived — the two stills on either side dissolved into each other, so the
// building never stops changing under the scroll.
//
// Frames are fetched a few at a time, the ones nearest the film's time first, and a thin spread
// of every run (each eighth frame) before the rest, so a fast scroll finds something close.
import { frame, still, type Cut } from './media.js';
import { RUNS, clamp, moment, smooth } from './timeline.js';

const AT_ONCE = 6;
const SPREAD = 8;

type Slot = { img: HTMLImageElement | null; state: 0 | 1 | 2 | 3 };

export type Reel = {
	/** Draw the film at this time (0 – 1). */
	draw(p: number): void;
	/** The canvas has another size. */
	fit(): void;
	/** Fetch what the opening needs: the first two stills and a spread of the first run. */
	open(): void;
	/** Fetch everything else, nearest first. */
	fill(): void;
	/** True once the first still can be drawn. */
	readonly ready: boolean;
	stop(): void;
};

export function reel(canvas: HTMLCanvasElement, cut: Cut, onready: () => void): Reel {
	const ctx = canvas.getContext('2d', { alpha: false });
	const stills: Slot[] = Array.from({ length: 5 }, () => ({ img: null, state: 0 }));
	const runs: Slot[][] = RUNS.map(() => Array.from({ length: cut.frames }, () => ({ img: null, state: 0 })));
	let loading = 0;
	let all = false;
	let stopped = false;
	let now = 0;
	let ready = false;

	const fetchInto = (slot: Slot, src: string) => {
		slot.state = 1;
		loading++;
		const img = new Image();
		img.decoding = 'async';
		const done = (ok: boolean) => {
			loading--;
			if (stopped) return;
			slot.state = ok ? 2 : 3;
			if (ok) {
				slot.img = img;
				if (slot === stills[0] && !ready) {
					ready = true;
					onready();
				}
				draw(now);
			}
			pump();
		};
		img.onload = () => {
			// Decoded off the main thread before it is drawn, where the browser can.
			if (img.decode) img.decode().then(() => done(true), () => done(true));
			else done(true);
		};
		img.onerror = () => done(false);
		img.src = src;
	};

	/** The frame of a run nearest the film's time, as a place in that run's row. */
	const place = (p: number) => {
		const m = moment(p);
		const run = clamp(m.run, 0, RUNS.length - 1);
		return { run, n: m.run < 0 ? 0 : Math.round(m.t * (cut.frames - 1)) };
	};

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
				const thin = n % SPREAD === SPREAD - 1 || n === cut.frames - 1;
				if (!all && !thin) continue;
				const away = Math.abs((r - here.run) * cut.frames + (n - here.n));
				offer(away - (thin ? 3 * cut.frames : 0), () => fetchInto(runs[r][n], frame(cut, r, n)));
			}
		}
		return best;
	}

	function pump() {
		while (!stopped && loading < AT_ONCE) {
			const go = next();
			if (!go) return;
			go();
		}
	}

	/** Cover the canvas with a picture, holding the cut's focus. */
	const cover = (img: HTMLImageElement, alpha: number) => {
		if (!ctx || alpha <= 0) return;
		const cw = canvas.width;
		const ch = canvas.height;
		const iw = img.naturalWidth;
		const ih = img.naturalHeight;
		if (!iw || !ih) return;
		const scale = Math.max(cw / iw, ch / ih);
		const w = iw * scale;
		const h = ih * scale;
		ctx.globalAlpha = alpha;
		ctx.drawImage(img, (cw - w) * cut.focus[0], (ch - h) * cut.focus[1], w, h);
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

	function draw(p: number) {
		now = p;
		if (!ctx) return;
		const m = moment(p);
		const before = stills[Math.max(0, m.run)].img;
		const after = stills[Math.min(4, m.run + 1)].img;
		if (m.run < 0) {
			if (before) cover(before, 1);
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
		ctx.globalAlpha = 1;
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
			const moved = Math.abs(p - now) > 0.02;
			draw(p);
			// A jump along the film changes what is nearest: what is already being fetched finishes,
			// and the next picks start from here.
			if (moved) pump();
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
			for (const s of [...stills, ...runs.flat()]) {
				if (s.img) s.img.src = '';
				s.img = null;
			}
		}
	};
}
