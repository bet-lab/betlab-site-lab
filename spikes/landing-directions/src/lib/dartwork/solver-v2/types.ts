// Shared shapes for the solver. Everything on the page is one grid of values (`field`), solved by
// whichever problem is on stage and drawn as one material every time.

/** The grid. Lengths are in cells unless a name says px. */
export type Layout = {
	/** Viewport in CSS px. */
	W: number;
	H: number;
	nx: number;
	ny: number;
	/** CSS px per cell. */
	h: number;
	portrait: boolean;
	/** On a tall screen, where the picture's part of the screen begins under the text, CSS px. */
	top: number;
};

/** The share of a tall screen's height the text was drawn for. */
const TEXT = 0.33;

/**
 * A height on a tall screen. The compositions are written as fractions of a screen whose text
 * ends a third of the way down; this carries them to where the text really ends.
 */
export function rise(L: Layout, f: number): number {
	return L.top + ((f - TEXT) / (1 - TEXT)) * (L.H - L.top);
}

/** How much the picture's part of a tall screen is squeezed against the one it was drawn for. */
export function squeeze(L: Layout): number {
	return (L.H - L.top) / ((1 - TEXT) * L.H);
}

/** Where on the screen a scene's field lives, in CSS px. */
export type Stage = {
	/** Centre and radii of the body. Radii past the screen make the field run off its edges. */
	cx: number;
	cy: number;
	rx: number;
	ry: number;
	/** The text keeps one side: the field comes in between t0 and t1 (x on a wide screen, y on a tall one). */
	t0: number;
	t1: number;
	/** How much of the field still shows under the text (0–1). */
	dim: number;
	gain: number;
};

/** The same stage in cells, with a reference half-size, for a problem to place its things in. */
export type Region = {
	cx: number;
	cy: number;
	R: number;
	x0: number;
	x1: number;
	y0: number;
	y1: number;
};

/** The pointer, or a slow wandering stand-in while nobody is pointing. */
export type Probe = { x: number; y: number; on: boolean };

/** A small mark drawn over the field. Positions in cells. */
export type Glyph =
	| { kind: 'bond'; x: number; y: number; x2: number; y2: number; a: number }
	| { kind: 'atom'; x: number; y: number; s: number; a: number }
	| { kind: 'rod'; x: number; y: number; r: number; a: number }
	| { kind: 'clue'; x: number; y: number; a: number; age: number }
	| { kind: 'gate'; x: number; y: number; dx: number; dy: number; on: number; a: number }
	| { kind: 'ring'; x: number; y: number; r: number; a: number };

export interface Problem {
	/** The solution, one value per cell, nominally within ±1. */
	readonly field: Float32Array;
	/** Advance one frame. `p` is how far the visitor has scrolled through this problem (0–1). */
	step(p: number, probe: Probe, t: number): void;
	/** The marks that sit on the field. */
	glyphs(out: Glyph[], probe: Probe): void;
	/** A click or tap on the field. */
	tap?(x: number, y: number): void;
	/** Back on stage after having been off it. */
	enter?(): void;
	/** Velocity (cells a frame), for problems with a flow: the grain of the field runs along it. */
	readonly vx?: Float32Array;
	readonly vy?: Float32Array;
	/** Per cell, 0–1: how unsure the solution is there. Unsure parts are drawn as haze. */
	readonly soft?: Float32Array;
	/** A ring of light passing over the field (cells): centre, radius, strength. */
	readonly pulse?: { x: number; y: number; r: number; a: number };
}

export function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function gauss(rand: () => number): number {
	let u = 0;
	while (u === 0) u = rand();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

/** Halton sequence, bases 2 and 3: points that fill a box evenly in the order they come. */
export function halton(i: number, base: number): number {
	let f = 1;
	let r = 0;
	let k = i;
	while (k > 0) {
		f /= base;
		r += f * (k % base);
		k = Math.floor(k / base);
	}
	return r;
}

/**
 * The media question that puts the text above the picture instead of beside it. The stylesheet
 * asks the same one, word for word, so the two cannot disagree at a fractional width.
 */
export const STACKED = '(max-width: 859.98px), (max-aspect-ratio: 9/10)';

/**
 * `portrait`: the answer to `STACKED`. `clear`: where the text above the picture ends on such a
 * screen, CSS px (0 if not known).
 */
export function layoutFor(W: number, H: number, portrait: boolean, clear = 0): Layout {
	const target = Math.min(10, Math.max(6, Math.sqrt((W * H) / 24000)));
	const nx = Math.max(32, Math.round(W / target / 16) * 16);
	const h = W / nx;
	const ny = Math.max(32, Math.ceil(H / h / 16) * 16);
	const top = Math.min(0.62 * H, Math.max(TEXT * H, clear + 12));
	return { W, H, nx, ny, h, portrait, top };
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

/** Bilinear sample of a grid at a point given in cells (cell centres sit at +0.5). */
export function sample(f: Float32Array, nx: number, ny: number, x: number, y: number): number {
	let fx = x - 0.5;
	let fy = y - 0.5;
	if (fx < 0) fx = 0;
	else if (fx > nx - 1.001) fx = nx - 1.001;
	if (fy < 0) fy = 0;
	else if (fy > ny - 1.001) fy = ny - 1.001;
	const i = fx | 0;
	const j = fy | 0;
	const tx = fx - i;
	const ty = fy - j;
	const k = j * nx + i;
	return (
		(f[k] * (1 - tx) + f[k + 1] * tx) * (1 - ty) + (f[k + nx] * (1 - tx) + f[k + nx + 1] * tx) * ty
	);
}
