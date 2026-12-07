// What the large word does while it is on screen. An act only ever changes three things about a
// letter: the two axes of the variable font (weight, width), where the letter sits, and how
// present it is. `a` runs from 0 to 1 with the scroll; `t` is seconds, for the little that keeps
// moving when the page is still.

export type ActId = 'lattice' | 'warm' | 'focus' | 'shape' | 'settle';

export type Offset = {
	/** Displacement of the letter's centre, px. */
	dx: number;
	dy: number;
	sc: number;
	/** Presence of the letter itself, 0..1. */
	o: number;
	/** How far its echoes sit from it, px, and how present they are. */
	spread: number;
	echo: number;
	/** Or: where each echo sits, in the letter's own px, and how present it is. */
	echoes?: Echo[];
};
export type Echo = { dx: number; dy: number; o: number };

export type ActCtx = {
	n: number;
	/** Font size of the word, px. */
	em: number;
	/** Centre of each letter where the line of type puts it (at a = 0). */
	nat: { x: number; y: number }[];
	/** The free part of the stage the word may use. */
	area: { l: number; t: number; w: number; h: number };
	/** Displacement a pointer has given each letter, px. */
	kick: Float32Array;
};

export type Act = {
	/** Echoes drawn behind each letter. */
	echoes: number;
	/** Keeps moving while the page is still. */
	live: boolean;
	/** Answers to the pointer. */
	spring: boolean;
	axes(a: number, t: number, i: number, n: number): [wght: number, wdth: number];
	pose(a: number, t: number, i: number, ctx: ActCtx): Offset;
};

export const REGULAR: [number, number] = [430, 100];

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
	const x = clamp(v);
	return x * x * (3 - 2 * x);
};
const ease = (v: number) => {
	const x = clamp(v);
	return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** A fixed number in 0..1 for letter i, stream k. */
export const rnd = (i: number, k: number) => {
	const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
	return s - Math.floor(s);
};
const none = (): Offset => ({ dx: 0, dy: 0, sc: 1, o: 1, spread: 0, echo: 0 });

/** The letters of one line lock into a unit cell, and the cell repeats: a crystal grows. */
const CELL_X = 0.7;
const CELL_Y = 0.82;
const TILES = 6;
type Tiling = {
	cols: number;
	rows: number;
	sc: number;
	/** How many cells stand above one another. */
	deep: number;
	tiles: { x: number; y: number; far: number }[];
};
const tilings = new WeakMap<object, Tiling>();
/** How the cell is repeated over the free part of the stage: the arrangement that covers most of it. */
const tiling = (n: number, em: number, area: ActCtx['area']): Tiling => {
	const made = tilings.get(area);
	if (made) return made;
	const cols = Math.ceil(Math.sqrt(n));
	const rows = Math.ceil(n / cols);
	const perX = cols * CELL_X * em;
	const perY = rows * CELL_Y * em;
	let best = { tx: 1, ty: 1, sc: 0.7, cover: 0 };
	for (let tx = 1; tx <= TILES; tx++) {
		for (let ty = 1; tx * ty <= TILES; ty++) {
			if (tx * ty < Math.min(4, TILES)) continue;
			const sc = Math.min(area.w / (tx * perX), (area.h * 0.98) / (ty * perY), 1.5);
			const cover = tx * ty * sc * sc;
			if (cover > best.cover) best = { tx, ty, sc, cover };
		}
	}
	const tiles: Tiling['tiles'] = [];
	for (let y = 0; y < best.ty; y++) {
		for (let x = 0; x < best.tx; x++) {
			if (x + y > 0) tiles.push({ x: x * perX, y: y * perY, far: x + y });
		}
	}
	const out = { cols, rows, sc: best.sc, deep: best.ty, tiles };
	tilings.set(area, out);
	return out;
};
const lattice: Act = {
	echoes: TILES - 1,
	live: true,
	spring: false,
	axes: () => REGULAR,
	pose(a, t, i, { n, em, nat, area }) {
		const { cols, rows, sc, deep, tiles } = tiling(n, em, area);
		const col = i % cols;
		const row = Math.floor(i / cols);
		const tx = area.l + (col + 0.5) * CELL_X * em * sc;
		const ty = area.t + area.h / 2 + (row - (rows * deep - 1) / 2) * CELL_Y * em * sc;
		const e = ease(a * 2.1 - i * 0.05);
		const hum = e * em * 0.004;
		return {
			...none(),
			dx: (tx - nat[i].x) * e + Math.sin(t * 2.3 + i * 1.7) * hum,
			dy: (ty - nat[i].y) * e + Math.cos(t * 1.9 + i * 2.3) * hum,
			sc: 1 + (sc - 1) * e,
			echoes: tiles.map((c) => ({
				dx: c.x,
				dy: c.y,
				o: 0.44 * Math.pow(0.6, c.far - 1) * smooth((a - 0.36 - 0.13 * (c.far - 1) - i * 0.012) / 0.22)
			}))
		};
	}
};

/** Thin, narrow letters warm from the left: each grows heavier and wider, and the word expands. */
const warmth = (a: number, i: number, n: number) => smooth((a * 1.25 - (i / n) * 0.7) / 0.55);
const warm: Act = {
	echoes: 0,
	live: true,
	spring: false,
	axes(a, t, i, n) {
		const h = warmth(a, i, n);
		return [220 + 250 * h + 12 * h * Math.sin(t * 1.5 + i * 1.3), 82 + 32 * h];
	},
	pose(a, t, i, { n, em }) {
		return { ...none(), dy: -0.025 * em * warmth(a, i, n) };
	}
};

/** Letters that are smeared over several places come to rest in one. */
const focus: Act = {
	echoes: 5,
	live: true,
	spring: false,
	axes: (a) => [170 + 260 * Math.pow(clamp(a), 1.2), 100],
	pose(a, t, i, { em }) {
		const e = ease(a);
		return {
			...none(),
			o: 0.08 + 0.92 * Math.pow(clamp(a), 2),
			spread: (1 - e) * 0.2 * em,
			echo: 0.3 * Math.pow(1 - clamp(a), 0.7)
		};
	}
};

/** Letters that each start out a different weight, width and height are corrected in four passes. */
const PASSES = 4;
const error = (a: number) => {
	const u = clamp(a) * PASSES;
	const k = Math.min(PASSES - 1, Math.floor(u));
	const f = ease((u - k) / 0.62);
	return Math.pow(0.5, k + f) * (1 - smooth((a - 0.8) / 0.2));
};
const shape: Act = {
	echoes: 0,
	live: false,
	spring: false,
	axes(a, _t, i) {
		const err = error(a);
		return [430 + (140 + 440 * rnd(i, 1) - 430) * err, 100 + (64 + 58 * rnd(i, 2) - 100) * err];
	},
	pose(a, _t, i, { em }) {
		const err = error(a);
		return {
			...none(),
			dy: (rnd(i, 3) - 0.5) * 0.34 * em * err,
			sc: 1 + (0.76 + 0.5 * rnd(i, 4) - 1) * err
		};
	}
};

/** Letters riding a wave come to rest on one line. A pointer can set them off again. */
const settle: Act = {
	echoes: 0,
	live: true,
	spring: true,
	axes: () => REGULAR,
	pose(a, t, i, { em, kick }) {
		const env = Math.pow(1 - clamp(a), 2);
		return {
			...none(),
			dy:
				env * em * (0.2 * Math.sin(Math.PI * 2 * a * 2.2 + i * 0.85) + 0.025 * Math.sin(t * 1.4 + i)) +
				kick[i]
		};
	}
};

export const ACTS: Record<ActId, Act> = { lattice, warm, focus, shape, settle };
