// Geometry helpers and the scene accumulator: builders push polylines, `finish` resamples them
// to M points at uniform arc length, sorts lines top-to-bottom and packs the typed arrays.
import type { Pt, Scene } from './types.js';

export function rng(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function gauss(r: () => number): number {
	const u = Math.max(1e-9, r());
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x: number) => {
	const t = clamp01(x);
	return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n: number, skipFirst = false): Pt[] {
	const out: Pt[] = [];
	for (let i = skipFirst ? 1 : 0; i <= n; i++) {
		const t = i / n;
		const m = 1 - t;
		out.push([
			m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0],
			m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]
		]);
	}
	return out;
}

export function line(a: Pt, b: Pt, n: number, skipFirst = false): Pt[] {
	const out: Pt[] = [];
	for (let i = skipFirst ? 1 : 0; i <= n; i++) {
		const t = i / n;
		out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
	}
	return out;
}

/** Rounds the interior corners of a polyline with quadratic arcs of radius r. */
export function roundCorners(v: Pt[], r: number): Pt[] {
	const out: Pt[] = [v[0]];
	for (let i = 1; i < v.length - 1; i++) {
		const a = v[i - 1];
		const b = v[i];
		const c = v[i + 1];
		const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
		const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
		const rr = Math.min(r, l1 / 2, l2 / 2);
		const p: Pt = [b[0] - ((b[0] - a[0]) / l1) * rr, b[1] - ((b[1] - a[1]) / l1) * rr];
		const q: Pt = [b[0] + ((c[0] - b[0]) / l2) * rr, b[1] + ((c[1] - b[1]) / l2) * rr];
		for (let k = 0; k <= 8; k++) {
			const t = k / 8;
			const m = 1 - t;
			out.push([m * m * p[0] + 2 * m * t * b[0] + t * t * q[0], m * m * p[1] + 2 * m * t * b[1] + t * t * q[1]]);
		}
	}
	out.push(v[v.length - 1]);
	return out;
}

/** Orthogonal route a -> (xm, a.y) -> (xm, b.y) -> b with rounded corners. */
export function ortho(a: Pt, b: Pt, xm: number, r: number): Pt[] {
	if (Math.abs(b[1] - a[1]) < 1) return [a, b];
	return roundCorners([a, [xm, a[1]], [xm, b[1]], b], r);
}

/** Offsets a polyline sideways by d px (positive = left of the travel direction in screen space). */
export function offset(pts: Pt[], d: number): Pt[] {
	const n = pts.length;
	return pts.map((p, i) => {
		const a = pts[Math.max(0, i - 1)];
		const b = pts[Math.min(n - 1, i + 1)];
		let tx = b[0] - a[0];
		let ty = b[1] - a[1];
		const l = Math.hypot(tx, ty) || 1;
		tx /= l;
		ty /= l;
		return [p[0] + ty * d, p[1] - tx * d] as Pt;
	});
}

export function pathD(pts: Pt[]): string {
	return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
}

/** Resample a polyline (and an optional per-point colour) to M points at uniform arc length. */
function resample(pts: Pt[], cols: number[], M: number, out: Float32Array, oc: Float32Array, base: number): number {
	const n = pts.length;
	const cum = new Float64Array(n);
	for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
	const total = cum[n - 1] || 1;
	let j = 0;
	for (let k = 0; k < M; k++) {
		const s = (total * k) / (M - 1);
		while (j < n - 2 && cum[j + 1] < s) j++;
		const seg = cum[j + 1] - cum[j] || 1;
		const f = Math.min(1, Math.max(0, (s - cum[j]) / seg));
		out[(base + k) * 2] = lerp(pts[j][0], pts[j + 1]?.[0] ?? pts[j][0], f);
		out[(base + k) * 2 + 1] = lerp(pts[j][1], pts[j + 1]?.[1] ?? pts[j][1], f);
		oc[base + k] = lerp(cols[j], cols[j + 1] ?? cols[j], f);
	}
	return total;
}

type Item = {
	pts: Pt[];
	cols: number[];
	alt?: Pt[];
	altCols?: number[];
	alpha: number;
	spd: number;
	group: number;
	key: number;
};

export type ColSpec = number | ((x: number, y: number, s: number) => number);

const colsFor = (pts: Pt[], c: ColSpec) =>
	pts.map((p, i) => (typeof c === 'number' ? c : c(p[0], p[1], i / Math.max(1, pts.length - 1))));

export class Acc {
	items: Item[] = [];
	add(
		pts: Pt[],
		o: { alpha: number; spd: number; group?: number; col: ColSpec; alt?: Pt[]; altCol?: ColSpec; key?: number }
	) {
		if (pts.length < 2) return;
		const mid = pts[Math.floor(pts.length / 2)];
		this.items.push({
			pts,
			cols: colsFor(pts, o.col),
			alt: o.alt,
			altCols: o.alt ? colsFor(o.alt, o.altCol ?? o.col) : undefined,
			alpha: o.alpha,
			spd: o.spd,
			group: o.group ?? 0,
			key: o.key ?? mid[1]
		});
	}
	finish(
		L: number,
		M: number,
		r: () => number,
		rest: Pick<Scene, 'tail' | 'marks'> & Partial<Pick<Scene, 'gate' | 'altGate' | 'anchor' | 'fade'>>
	): Scene {
		const items = this.items.slice();
		// pad with invisible copies so every scene has exactly L lines
		const base = items.length;
		while (items.length < L && base > 0) {
			const src = items[Math.floor(r() * base)];
			items.push({ ...src, alpha: 0 });
		}
		while (items.length > L) items.splice(Math.floor(r() * items.length), 1);
		items.sort((a, b) => a.key - b.key);
		const hasAlt = items.some((it) => it.alt);
		const pts = new Float32Array(L * M * 2);
		const col = new Float32Array(L * M);
		const len = new Float32Array(L);
		const alt = hasAlt ? new Float32Array(L * M * 2) : undefined;
		const altCol = hasAlt ? new Float32Array(L * M) : undefined;
		const altLen = hasAlt ? new Float32Array(L) : undefined;
		const alpha = new Float32Array(L);
		const spd = new Float32Array(L);
		const group = new Uint8Array(L);
		items.forEach((it, i) => {
			len[i] = resample(it.pts, it.cols, M, pts, col, i * M);
			if (alt && altCol && altLen) {
				altLen[i] = resample(it.alt ?? it.pts, it.altCols ?? it.cols, M, alt, altCol, i * M);
			}
			alpha[i] = it.alpha;
			spd[i] = it.spd;
			group[i] = it.group;
		});
		return { L, M, pts, col, len, alpha, spd, group, alt, altCol, altLen, ...rest };
	}
}
