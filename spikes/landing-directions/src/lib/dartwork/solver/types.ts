// Shared shapes for the solver. Everything on the page is one grid of values (`field`), solved by
// whichever problem is on stage and drawn the same way every time.

/** The grid and where on it the action sits. Lengths are in cells unless a name says px. */
export type Layout = {
	/** Viewport in CSS px. */
	W: number;
	H: number;
	nx: number;
	ny: number;
	/** CSS px per cell. */
	h: number;
	portrait: boolean;
	/** Centre of the open part of the screen (the part the text leaves free). */
	cx: number;
	cy: number;
	/** Half-size of that part. */
	R: number;
	/** The box problems place their own points in. */
	x0: number;
	x1: number;
	y0: number;
	y1: number;
};

/** A point a problem owns (an observation, a labelled sample, an ion, a tube) with a sign. */
export type Pt = { x: number; y: number; s: number };

/** What one problem hands to the next: its solution and its points. */
export type Carry = { field: Float32Array; points: Pt[] };

/** The pointer, or a slow wandering stand-in while nobody is pointing. */
export type Probe = { x: number; y: number; on: boolean };

/** A small mark on the field: a clue, a sample, the wall of a tube. */
export type Glyph =
	| { kind: 'clue'; x: number; y: number; a: number }
	| { kind: 'sample'; x: number; y: number; s: number; a: number }
	| { kind: 'tube'; x: number; y: number; r: number; s: number; a: number };

export interface Problem {
	/** The solution, one value per cell, nominally within ±1. */
	readonly field: Float32Array;
	/** Take over from the problem before. */
	start(carry: Carry): void;
	/** Advance one frame. `p` is how far the visitor has scrolled through this problem (0–1). */
	step(p: number, probe: Probe, t: number): void;
	/** The marks that sit on the field. */
	glyphs(out: Glyph[], alpha: number, probe: Probe): void;
	carry(): Carry;
	/** A click or tap on the field. */
	tap?(x: number, y: number): void;
	/** Velocity (cells a frame), for problems with a flow: the grain of the field runs along it. */
	readonly vx?: Float32Array;
	readonly vy?: Float32Array;
	/** How fast that flow runs (multiplies vx, vy). */
	readonly flow?: number;
	/** 0–1: how unsettled the field is; the drawing loosens with it. */
	readonly haze?: number;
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

export function layoutFor(W: number, H: number): Layout {
	const portrait = W < 860 || W / H < 0.9;
	const target = Math.min(10, Math.max(6, Math.sqrt((W * H) / 24000)));
	const nx = Math.max(32, Math.round(W / target / 16) * 16);
	const h = W / nx;
	const ny = Math.max(32, Math.ceil(H / h / 16) * 16);
	let cx: number, cy: number, R: number;
	if (portrait) {
		const top = 0.5 * H;
		const bottom = H - 26;
		R = Math.min(0.45 * W, 0.5 * (bottom - top) - 4);
		cx = 0.5 * W;
		cy = 0.5 * (top + bottom);
	} else {
		R = Math.min(0.265 * W, 0.37 * H);
		cx = 0.675 * W;
		cy = 0.52 * H;
	}
	const ax = portrait ? Math.min(1.08, (0.5 * W - 14) / R) : Math.min(1.2, (W - 28 - cx) / R);
	return {
		W,
		H,
		nx,
		ny,
		h,
		portrait,
		cx: cx / h,
		cy: cy / h,
		R: R / h,
		x0: (cx - ax * R) / h,
		x1: (cx + ax * R) / h,
		y0: (cy - R) / h,
		y1: (cy + R) / h
	};
}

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
