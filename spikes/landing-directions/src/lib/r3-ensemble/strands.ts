// The strands of the bundle: what each one is, apart from the shape it is drawn in. Seeded, so the
// prerendered still and the browser draw the same strands.
import { topics } from '#lib/site/topics.js';

export type RGB = readonly [number, number, number];

const hex = (h: string): RGB => [
	parseInt(h.slice(1, 3), 16) / 255,
	parseInt(h.slice(3, 5), 16) / 255,
	parseInt(h.slice(5, 7), 16) / 255
];

/** The sheet the bundle is drawn on. */
export const PAPER_HEX = '#f1f3f6';
export const PAPER = hex(PAPER_HEX);
/** The blue-black most strands are drawn in. */
export const INK = hex('#161b33');
/** What a strand fades to as its quantity runs out. */
export const ASH = hex('#8d919c');
/** One ink for each research area, in the order of `topics`. */
export const INKS_HEX = ['#5b3fe0', '#0f6fe8', '#e8391a', '#e2920a', '#0a9fb5'] as const;
export const INKS: readonly RGB[] = INKS_HEX.map(hex);
export const AREAS = topics.length;

export const mix = (a: RGB, b: RGB, k: number): RGB => [
	a[0] + (b[0] - a[0]) * k,
	a[1] + (b[1] - a[1]) * k,
	a[2] + (b[2] - a[2]) * k
];

export const rng = (seed: number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

/** The standard normal value at quantile p (Acklam's approximation). */
export const probit = (p: number) => {
	const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
	const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
	const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
	const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
	const lo = 0.02425;
	if (p < lo) {
		const q = Math.sqrt(-2 * Math.log(p));
		return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
	}
	if (p > 1 - lo) {
		const q = Math.sqrt(-2 * Math.log(1 - p));
		return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
	}
	const q = p - 0.5;
	const r = q * q;
	return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};

export type Strand = {
	i: number;
	/** Which research area's thread it is (the fifth of the bundle it belongs to). */
	area: number;
	/** Drawn in its area's ink where the shape lets the areas show; the rest stay blue-black. */
	tinted: boolean;
	/** Its place across the bundle, 0…1, even over all strands, and the normal value there. */
	q: number;
	g: number;
	/** The same within its own area's fifth. */
	qa: number;
	ga: number;
	/** Independent draws, 0…1. */
	r: readonly number[];
	/** Line width, CSS px. */
	width: number;
};

const shuffled = (n: number, rand: () => number) => {
	const a = Array.from({ length: n }, (_, i) => i);
	for (let i = n - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
};

export const makeStrands = (n: number, seed = 20261209): Strand[] => {
	const rand = rng(seed);
	const order = shuffled(n, rand);
	const per = Math.ceil(n / AREAS);
	const inArea = Array.from({ length: AREAS }, () => shuffled(per, rand));
	const out: Strand[] = [];
	for (let i = 0; i < n; i++) {
		const area = i % AREAS;
		const q = (order[i] + 0.5) / n;
		const qa = (inArea[area][Math.floor(i / AREAS)] + 0.5) / per;
		const r = Array.from({ length: 10 }, rand);
		out.push({
			i,
			area,
			tinted: r[9] < 0.46,
			q,
			g: probit(q),
			qa,
			ga: probit(qa),
			r,
			width: 0.85 + 0.75 * r[8] * r[8]
		});
	}
	return out;
};

/** A slow wander for one strand: a few sines with its own phases. `k` picks an independent one. */
export const wander = (s: Strand, x: number, k = 0) => {
	const a = s.r[(k + 1) % 8] * 6.283;
	const b = s.r[(k + 3) % 8] * 6.283;
	const c = s.r[(k + 5) % 8] * 6.283;
	return (
		0.55 * Math.sin(x * (1.7 + s.r[(k + 2) % 8] * 1.6) + a) +
		0.3 * Math.sin(x * (4.1 + s.r[(k + 4) % 8] * 2.4) + b) +
		0.15 * Math.sin(x * (9.3 + s.r[(k + 6) % 8] * 5) + c)
	);
};
