// The day on a canvas. A run of the time-lapse is a row of frame pictures; the moments between runs
// are stills, sharper than a frame. The reel draws whatever the day's place asks for: a still while
// the moment stands, the nearest frame it has while time passes, and — where the frames of a run have
// not arrived — the two stills on either side dissolved into each other, so the street never stops
// changing under the scroll. The camera does not move: the reel only leans in on the place that
// speaks (a crop of the same frame) and lets the rest of the frame fall a little darker.
//
// The reel never holds the whole day. It keeps the stills and a thin spread of every run (each eighth
// frame), so a fast scroll or a jump finds something close; every other frame is fetched only while
// the day is near it and let go once the day has moved away. Frames are fetched a few at a time, the
// nearest first, and the frames far from the day never take every place in the queue.
import { frame, still, type Cut } from './media.js';
import { RUNS, clamp, smooth, type View } from './timeline.js';

const STILLS = RUNS + 1;
/** Frames near the day's place on their way at once… */
const AT_ONCE = 6;
/** …frames far from it (the thin spread of other runs) only while fewer than this are on their way… */
const FAR_AT_ONCE = 4;
/** …and never more frames than this in all: past it, the farthest one on its way gives up its place. */
const MOST = 10;
const SPREAD = 8;
/** Every frame this near the day's place is fetched… */
const NEAR = 18;
/** …and let go once the day is this far from it. */
const HOLD = 30;
/** The window is looked at again once the day has moved this many frames. */
const SHIFT = 4;

type Slot = { img: HTMLImageElement | null; state: 0 | 1 | 2 | 3 };

export type Reel = {
	/** Draw the day at place f (0 – RUNS), looking at `view`, the rest of the frame dimmed by `dim` (0 – 1). */
	draw(f: number, view: View, dim: number): void;
	/** The canvas has another size. */
	fit(): void;
	/** Fetch what the opening needs: the first two stills and a spread of the first run. */
	open(): void;
	/** Fetch the rest of the stills, the spread of every run and the frames near the day's place. */
	fill(): void;
	readonly ready: boolean;
	stop(): void;
};

/** `onready` is told when the canvas gets its first picture, and again if a new size leaves it empty. */
/** `onbroken` is told when a still cannot be had: the page then stands the day as stills, without the reel. */
export function reel(canvas: HTMLCanvasElement, cut: Cut, onready: (ready: boolean) => void, onbroken: () => void): Reel {
	const ctx = canvas.getContext('2d', { alpha: false });
	const stills: Slot[] = Array.from({ length: STILLS }, () => ({ img: null, state: 0 }));
	const runs: Slot[][] = Array.from({ length: RUNS }, () => Array.from({ length: cut.frames }, () => ({ img: null, state: 0 })));
	const flying = new Map<HTMLImageElement, { slot: Slot; at?: [number, number] }>();
	let all = false;
	let stopped = false;
	let now = 0;
	let look: View = { x: 0.5, y: 0.5, z: 1 };
	let shade = 0;
	let anchor = 0;
	let wet = false;
	let cleared = false;
	let ready = false;

	const drop = (img: HTMLImageElement) => {
		img.onload = null;
		img.onerror = null;
		img.src = '';
	};

	/** The frame of a run nearest the day's place. */
	const place = (f: number) => {
		const run = clamp(Math.floor(f), 0, RUNS - 1);
		return { run, n: Math.round(clamp(f - run) * (cut.frames - 1)) };
	};
	const away = (r: number, n: number, here: { run: number; n: number }) => Math.abs((r - here.run) * cut.frames + (n - here.n));
	const thin = (n: number) => n % SPREAD === SPREAD - 1 || n === 0 || n === cut.frames - 1;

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
			if (ok && at && !thin(at[1]) && away(at[0], at[1], place(now)) > HOLD) {
				drop(img);
				slot.state = 0;
			} else {
				slot.state = ok ? 2 : 3;
				if (!ok && !at) onbroken();
				if (ok) {
					slot.img = img;
					draw(now, look, shade);
				}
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

	type Place = { run: number; n: number };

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

	/** Where a picture of the frame's shape lands on the canvas, looking at `look`. */
	const rect = (iw: number, ih: number) => {
		const cw = canvas.width;
		const ch = canvas.height;
		const s = Math.max(cw / iw, ch / ih) * look.z;
		const w = iw * s;
		const h = ih * s;
		const x = clamp(cw / 2 - look.x * w, cw - w, 0);
		const y = clamp(ch / 2 - look.y * h, ch - h, 0);
		return { x, y, w, h };
	};

	const cover = (img: HTMLImageElement, alpha: number) => {
		if (!ctx || alpha <= 0 || ctx.isContextLost?.()) return;
		const iw = img.naturalWidth;
		const ih = img.naturalHeight;
		if (!iw || !ih || !canvas.width || !canvas.height) return;
		const r = rect(iw, ih);
		ctx.globalAlpha = alpha;
		ctx.drawImage(img, r.x, r.y, r.w, r.h);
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

	function paint(f: number) {
		const k = clamp(Math.floor(f), 0, RUNS);
		const t = f - k;
		if (t <= 0 || k >= RUNS) {
			// A moment that stands: its still, or the frame a run starts or ends on, which shows the same.
			const s = stills[k].img ?? (k < RUNS ? nearest(k, 0, SPREAD) : null) ?? (k > 0 ? nearest(k - 1, cut.frames - 1, SPREAD) : null);
			if (s) cover(s, 1);
			return;
		}
		const before = stills[k].img;
		const after = stills[k + 1].img;
		const n = Math.round(t * (cut.frames - 1));
		const got = nearest(k, n, SPREAD);
		if (got) {
			cover(got, 1);
			// the ends of a run are the stills themselves: bring them in sharp
			if (before) cover(before, 1 - smooth(0, 0.06, t));
			if (after) cover(after, smooth(0.94, 1, t));
		} else if (before) {
			cover(before, 1);
			if (after) cover(after, smooth(0.08, 0.92, t));
		} else if (after) {
			cover(after, 1);
		}
	}

	/** The rest of the frame a little darker than the place that speaks: one soft round falloff. */
	function darken() {
		if (!ctx || shade <= 0.001 || !wet) return;
		const cw = canvas.width;
		const ch = canvas.height;
		const r = rect(1000, 1250);
		const cx = r.x + look.x * r.w;
		const cy = r.y + look.y * r.h;
		const m = Math.max(cw, ch);
		const g = ctx.createRadialGradient(cx, cy, m * 0.16, cx, cy, m * 0.78);
		g.addColorStop(0, 'rgba(0,0,0,0)');
		g.addColorStop(1, `rgba(0,0,0,${(0.34 * shade).toFixed(3)})`);
		ctx.globalAlpha = 1;
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, cw, ch);
	}

	function draw(f: number, view: View, dim: number) {
		now = f;
		look = view;
		shade = dim;
		if (!ctx) return;
		wet = false;
		if (ctx.isContextLost?.()) cleared = true;
		paint(f);
		if (!wet) {
			// nothing this place asks for has arrived: the still that stands nearest, if any has
			const near = stills
				.map((s, i) => ({ img: s.img, d: Math.abs(i - f) }))
				.filter((s) => s.img)
				.sort((a, b) => a.d - b.d)[0];
			if (near?.img) cover(near.img, 1);
		}
		darken();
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
		draw(now, look, shade);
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
		draw(now, look, shade);
	};

	return {
		draw(f, view, dim) {
			draw(f, view, dim);
			const here = place(f);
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
