/** What happens when, as a function of how far the page has been scrolled.
 *
 *  `t` counts screens scrolled since the scene was pinned. Everything here is a pure function of
 *  `t` and the size of the screen, so the scene can be entered at any point and read the same. */
import type { Box, Plate } from './plate.js';

/** screens the scene stays pinned for */
export const TRAVEL = 3.9;

/** where the camera looks: centre in plate px, and CSS px per plate px */
export interface Cam {
	cx: number;
	cy: number;
	s: number;
}

/** a rectangle of the screen, as fractions of its width and height */
type Rect = readonly [number, number, number, number];

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
/** 0 → 1 between `a` and `b`, eased at both ends */
export const ramp = (v: number, a: number, b: number) => {
	const x = clamp((v - a) / (b - a));
	return x * x * x * (x * (x * 6 - 15) + 10);
};

/** The camera that puts `box` inside `rect`, as large as it goes, held to the rect's right and
 *  bottom edges (the model stands on the lower right, the words on the upper left). */
export function fit(box: Box, rect: Rect, vw: number, vh: number, alignX = 1, alignY = 1): Cam {
	const [x0, y0, x1, y1] = box;
	const rw = (rect[2] - rect[0]) * vw;
	const rh = (rect[3] - rect[1]) * vh;
	const s = Math.min(rw / (x1 - x0), rh / (y1 - y0));
	const left = rect[0] * vw + (rw - (x1 - x0) * s) * alignX;
	const top = rect[1] * vh + (rh - (y1 - y0) * s) * alignY;
	return { cx: x0 + (vw / 2 - left) / s, cy: y0 + (vh / 2 - top) / s, s };
}

/** Where on the screen each stop holds the model. Wide screens keep the upper left for words;
 *  tall screens keep the top. */
const RECTS: Record<Plate['key'], { a: Rect; b: Rect; c: Rect }> = {
	land: {
		a: [0.36, 0.14, 1.0, 0.97],
		b: [0.38, 0.17, 0.985, 0.9],
		c: [0.4, 0.11, 0.985, 0.975]
	},
	port: {
		a: [0.03, 0.42, 0.97, 0.985],
		b: [0.03, 0.42, 0.97, 0.985],
		c: [0.03, 0.37, 0.97, 0.985]
	}
};

interface Key {
	t: number;
	cam: Cam;
}

/** `from` moved a fraction of the way to `to`: the slow drift that keeps a held stop alive */
const toward = (from: Cam, to: Cam, k: number): Cam => ({
	cx: from.cx + (to.cx - from.cx) * k,
	cy: from.cy + (to.cy - from.cy) * k,
	s: from.s * Math.pow(to.s / from.s, k)
});

/** The camera's keys for this plate and screen. `hero` is measured from the page, so the first
 *  frame the canvas draws lies exactly on the picture that was painted before it. */
export function keys(plate: Plate, hero: Cam, vw: number, vh: number): Key[] {
	const r = RECTS[plate.key];
	const centred = plate.key === 'port' ? 0.5 : 1;
	const a = fit(plate.stops.a, r.a, vw, vh, centred);
	const b = fit(plate.stops.b, r.b, vw, vh, centred);
	const c = fit(plate.stops.c, r.c, vw, vh, centred);
	const end = plate.key === 'port' ? fit(plate.model, r.c, vw, vh, 0.5) : hero;
	return [
		{ t: 0, cam: hero },
		{ t: 0.14, cam: hero },
		{ t: 0.64, cam: a },
		{ t: 1.18, cam: toward(a, b, 0.12) },
		{ t: 1.68, cam: b },
		{ t: 2.14, cam: toward(b, c, 0.12) },
		{ t: 2.64, cam: c },
		{ t: 3.08, cam: toward(c, end, 0.08) },
		{ t: 3.56, cam: end },
		{ t: TRAVEL, cam: end }
	];
}

/** Camera at `t`: a smooth curve through the keys (cubic Hermite, tangents limited so it never
 *  swings past a key), in x, y and the logarithm of the scale. */
export function cameraAt(ks: Key[], t: number): Cam {
	const n = ks.length;
	if (t <= ks[0].t) return ks[0].cam;
	if (t >= ks[n - 1].t) return ks[n - 1].cam;
	let i = 0;
	while (i < n - 2 && t > ks[i + 1].t) i++;
	const get = (k: Key, d: 0 | 1 | 2) => (d === 0 ? k.cam.cx : d === 1 ? k.cam.cy : Math.log(k.cam.s));
	const slope = (j: number, d: 0 | 1 | 2) => {
		if (j <= 0 || j >= n - 1) return 0;
		const d0 = (get(ks[j], d) - get(ks[j - 1], d)) / (ks[j].t - ks[j - 1].t);
		const d1 = (get(ks[j + 1], d) - get(ks[j], d)) / (ks[j + 1].t - ks[j].t);
		if (d0 * d1 <= 0) return 0;
		return (2 * d0 * d1) / (d0 + d1);
	};
	const h = ks[i + 1].t - ks[i].t;
	const u = (t - ks[i].t) / h;
	const u2 = u * u;
	const u3 = u2 * u;
	const at = (d: 0 | 1 | 2) =>
		(2 * u3 - 3 * u2 + 1) * get(ks[i], d) +
		(u3 - 2 * u2 + u) * h * slope(i, d) +
		(-2 * u3 + 3 * u2) * get(ks[i + 1], d) +
		(u3 - u2) * h * slope(i + 1, d);
	return { cx: at(0), cy: at(1), s: Math.exp(at(2)) };
}

/** Where the line between lit and unlit stands at `t`. Everything is lit on arrival; moving in on
 *  the open question the light draws back to the one test borehole, then it follows the camera
 *  along the board until the whole system runs. */
export function frontAt(plate: Plate, t: number): number {
	const f = plate.front;
	if (t < 1) return f.all + (f.a - f.all) * ramp(t, 0.16, 0.6);
	if (t < 2) return f.a + (f.b - f.a) * ramp(t, 1.2, 1.68);
	return f.b + (f.all - f.b) * ramp(t, 2.18, 2.68);
}

/** On a tall screen the model runs on above the part the camera holds, under the words. While
 *  it does, the top of the picture is given back to the paper. */
export function veilAt(plate: Plate, t: number): number {
	if (plate.key !== 'port') return 0;
	return ramp(t, 0.3, 0.6) * (1 - ramp(t, 2.25, 2.6));
}

export interface Beats {
	/** opening words: opacity and lift in px */
	hero: { o: number; y: number };
	/** the four stops, in the order of `steps` in copy.ts */
	steps: { o: number; y: number }[];
}

/** Which words are on screen at `t`. One block at a time; each leaves before the next arrives. */
export function beats(t: number): Beats {
	const enter = (a: number) => ramp(t, a, a + 0.2);
	const leave = (a: number) => 1 - ramp(t, a, a + 0.2);
	const block = (inAt: number, outAt: number) => {
		const o = Math.min(enter(inAt), leave(outAt));
		return { o, y: (1 - enter(inAt)) * 18 - (1 - leave(outAt)) * 18 };
	};
	const hero = 1 - ramp(t, 0.1, 0.36);
	return {
		hero: { o: hero, y: -(1 - hero) * 28 },
		// each block arrives as the camera settles on its stop and leaves as the camera sets off
		steps: [block(0.5, 1.2), block(1.46, 2.08), block(2.46, 3.04), block(3.42, 99)]
	};
}
