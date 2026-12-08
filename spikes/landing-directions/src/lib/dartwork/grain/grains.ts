// The hand-over between two fields. The drawing lets go of its subject, crosses the screen as
// grains, and settles as the next drawing. Grains are taken from the pixels of the two drawings and
// paired left to right, so the crossing keeps the order of the picture.

import { W, H } from './engine.js';

export type Grain = { x: number; y: number; c: [number, number, number] };
export type Pair = { from: Grain[]; to: Grain[] };
/** How a pair is played: across (one drawing to the next), in (onto the first), out (off the last). */
export type Play = 'across' | 'in' | 'out';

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

/** `n` grains from the lit pixels of a drawing (a canvas showing the whole stage), left to right. */
export function sample(drawing: HTMLCanvasElement, n = GRAINS): Grain[] {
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
	const out: Grain[] = [];
	for (let j = 0; j < n && lit.length; j++) {
		const k = lit[Math.floor(hash(j * 1.37 + lit.length) * lit.length)];
		out.push({ x: (k % SW) * 2 + 2 * hash(j + 0.3), y: Math.floor(k / SW) * 2 + 2 * hash(j + 0.7), c: [d[4 * k], d[4 * k + 1], d[4 * k + 2]] });
	}
	return out.sort((a, b) => a.x - b.x);
}

/** Where the grains of the first drawing come from: beyond the left edge, near their own height. */
export function entering(to: Grain[]): Grain[] {
	return to.map((b, j) => ({ x: -70 - 560 * hash(j * 4.3 + 0.2), y: b.y + (hash(j * 6.1 + 0.4) - 0.5) * 320, c: b.c }));
}

/** Where the grains of the last drawing go: on to the right and up, thinning out as they leave. */
export function leaving(from: Grain[]): Grain[] {
	return from.map((a, j) => ({ x: a.x + 240 + 520 * hash(j * 4.3 + 0.2), y: a.y - 40 - 220 * hash(j * 6.1 + 0.4), c: a.c }));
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
export function drawGrains(g: CanvasRenderingContext2D, pair: Pair, t: number, screen: Screen, play: Play = 'across', every = 1) {
	const { vw, vh, s } = screen;
	const sx = (x: number) => vw / 2 + (x - W / 2) * s,
		sy = (y: number) => vh / 2 + (y - H / 2) * s;
	const n = Math.min(pair.from.length, pair.to.length),
		show = smooth(0, 0.08, t) * (1 - smooth(0.9, 1, t));
	if (show <= 0) return;
	for (let j = 0; j < n; j += every) {
		const a = pair.from[j],
			b = pair.to[j];
		// The left of the picture goes first. Coming in, that is the left of where the grains are going.
		const lead = play === 'in' ? b.x : a.x;
		const wait = 0.3 * (lead / W) + 0.06 * hash(j),
			u = smooth(0, 1, clamp((t - 0.05 - wait) / 0.56, 0, 1));
		const arc = Math.sin(Math.PI * u),
			turn = 6.2832 * hash(j * 3.1),
			reach = 30 + 150 * hash(j * 5.7);
		const x = lerp(a.x, b.x, u) + Math.cos(turn + 2.4 * u) * reach * arc;
		const y = lerp(a.y, b.y, u) + Math.sin(turn + 2.4 * u) * reach * arc - 60 * arc;
		const c0 = Math.round(lerp(a.c[0], b.c[0], u)),
			c1 = Math.round(lerp(a.c[1], b.c[1], u)),
			c2 = Math.round(lerp(a.c[2], b.c[2], u));
		// Leaving, a grain thins out as it goes; there is nothing for it to settle into.
		const gone = play === 'out' ? 1 - smooth(0.2, 0.92, u) : 1;
		g.fillStyle = `rgba(${c0},${c1},${c2},${show * gone * (0.7 + 0.3 * hash(j * 9.1))})`;
		const size = (1.7 + 1.5 * hash(j * 2.3)) * s;
		g.fillRect(sx(x) - size / 2, sy(y) - size / 2, size, size);
	}
}
