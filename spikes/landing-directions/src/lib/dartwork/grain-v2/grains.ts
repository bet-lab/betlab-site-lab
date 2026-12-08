// The hand-over between two fields. The drawing lets go of its subject, crosses the screen as
// grains, and settles as the next drawing. Grains are taken from the pixels of the two drawings and
// paired left to right, so the crossing keeps the order of the picture.

import { W, H } from './engine.js';

export type Grain = { x: number; y: number; c: [number, number, number] };
export type Pair = { from: Grain[]; to: Grain[] };

export const GRAINS = 6400;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
const hash = (n: number) => {
	const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

// The drawing is read at half the stage's size.
const SW = W / 2;
const SH = H / 2;
let scratch: CanvasRenderingContext2D | null | undefined;

/**
 * `n` grains from the lit pixels of a drawing (a canvas showing the whole stage), left to right.
 * None when the drawing has fewer than `least` lit pixels to take them from.
 */
export function sample(drawing: HTMLCanvasElement, n = GRAINS, least = 1): Grain[] {
	if (!drawing.width || !drawing.height) return [];
	if (scratch === undefined) {
		const tmp = document.createElement('canvas');
		tmp.width = SW;
		tmp.height = SH;
		scratch = tmp.getContext('2d', { willReadFrequently: true });
	}
	const tg = scratch;
	if (!tg) return [];
	tg.clearRect(0, 0, SW, SH);
	tg.drawImage(drawing, 0, 0, SW, SH);
	const d = tg.getImageData(0, 0, SW, SH).data,
		lit: number[] = [];
	for (let k = 0; k < SW * SH; k++) if (d[4 * k + 3] > 96) lit.push(k);
	if (lit.length < least) return [];
	const out: Grain[] = [];
	for (let j = 0; j < n && lit.length; j++) {
		const k = lit[Math.floor(hash(j * 1.37 + lit.length) * lit.length)];
		out.push({ x: (k % SW) * 2 + 2 * hash(j + 0.3), y: Math.floor(k / SW) * 2 + 2 * hash(j + 0.7), c: [d[4 * k], d[4 * k + 1], d[4 * k + 2]] });
	}
	return out.sort((a, b) => a.x - b.x);
}

export type Screen = {
	/** The canvas's size in CSS px, and CSS px per stage px. */
	vw: number;
	vh: number;
	s: number;
};

/**
 * Draw the grains of a pair at `t` (0 the first drawing, 1 the second). `every`: 1 draws them all,
 * 2 every other one, and so on (a slow machine gets fewer). The context is in CSS px.
 */
export function drawGrains(g: CanvasRenderingContext2D, pair: Pair, t: number, screen: Screen, every = 1) {
	const { vw, vh, s } = screen;
	const sx = (x: number) => vw / 2 + (x - W / 2) * s,
		sy = (y: number) => vh / 2 + (y - H / 2) * s;
	const n = Math.min(pair.from.length, pair.to.length),
		show = smooth(0, 0.08, t) * (1 - smooth(0.9, 1, t));
	if (show <= 0) return;
	for (let j = 0; j < n; j += every) {
		const a = pair.from[j],
			b = pair.to[j];
		// The left of the picture goes first.
		const wait = 0.3 * (a.x / W) + 0.06 * hash(j),
			u = smooth(0, 1, clamp((t - 0.05 - wait) / 0.56, 0, 1));
		const arc = Math.sin(Math.PI * u),
			turn = 6.2832 * hash(j * 3.1),
			reach = 30 + 150 * hash(j * 5.7);
		const x = lerp(a.x, b.x, u) + Math.cos(turn + 2.4 * u) * reach * arc;
		const y = lerp(a.y, b.y, u) + Math.sin(turn + 2.4 * u) * reach * arc - 60 * arc;
		const c0 = Math.round(lerp(a.c[0], b.c[0], u)),
			c1 = Math.round(lerp(a.c[1], b.c[1], u)),
			c2 = Math.round(lerp(a.c[2], b.c[2], u));
		g.fillStyle = `rgba(${c0},${c1},${c2},${show * (0.7 + 0.3 * hash(j * 9.1))})`;
		const size = (1.7 + 1.5 * hash(j * 2.3)) * s;
		g.fillRect(sx(x) - size / 2, sy(y) - size / 2, size, size);
	}
}

/**
 * The last drawing letting go, at `t`: each grain lifts off where it is, drifts on to the right and
 * up, and thins out. There is no drawing for it to settle into.
 */
export function drawLifting(g: CanvasRenderingContext2D, from: Grain[], t: number, screen: Screen, every = 1) {
	const { vw, vh, s } = screen;
	const sx = (x: number) => vw / 2 + (x - W / 2) * s,
		sy = (y: number) => vh / 2 + (y - H / 2) * s;
	const show = smooth(0, 0.06, t);
	if (show <= 0) return;
	for (let j = 0; j < from.length; j += every) {
		const p = from[j];
		const wait = 0.26 * (p.x / W) + 0.1 * hash(j),
			u = smooth(0, 1, clamp((t - 0.03 - wait) / 0.6, 0, 1));
		if (u >= 1) continue;
		const turn = 6.2832 * hash(j * 3.1),
			arc = Math.sin(Math.PI * Math.min(1, u * 1.2));
		const x = p.x + (50 + 230 * hash(j * 1.9)) * u + Math.cos(turn + 2.4 * u) * 44 * arc;
		const y = p.y - (80 + 270 * hash(j * 4.3)) * u * (0.55 + 0.45 * u) + Math.sin(turn + 2.4 * u) * 44 * arc;
		g.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${show * (0.7 + 0.3 * hash(j * 9.1)) * (1 - smooth(0.2, 1, u))})`;
		const size = (1.7 + 1.5 * hash(j * 2.3)) * s;
		g.fillRect(sx(x) - size / 2, sy(y) - size / 2, size, size);
	}
}
