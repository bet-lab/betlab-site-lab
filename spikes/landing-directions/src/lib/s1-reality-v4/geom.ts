// Small geometry kit shared by the S1 figures: deterministic random numbers, polylines resampled
// to equal arc length (so dots can ride them at constant speed), rounded orthogonal pipes, curves.
// Pure TS, no DOM — figures are built the same way for the GPU and for the SVG overlay.

export type Pt = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

/** Samples per GPU path. */
export const SAMPLES = 256;

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

export function rng(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function gauss(r: () => number) {
	return Math.sqrt(-2 * Math.log(Math.max(1e-7, r()))) * Math.cos(6.283185 * r());
}

export function length(pts: Pt[]) {
	let L = 0;
	for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
	return L;
}

/** Resample a polyline to `n` points spaced equally along its length. */
export function resample(pts: Pt[], n = SAMPLES): Pt[] {
	const cum = [0];
	for (let i = 1; i < pts.length; i++)
		cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
	const L = cum[cum.length - 1] || 1;
	const out: Pt[] = [];
	let j = 1;
	for (let k = 0; k < n; k++) {
		const d = (k / (n - 1)) * L;
		while (j < pts.length - 1 && cum[j] < d) j++;
		const a = pts[j - 1];
		const b = pts[j];
		const seg = cum[j] - cum[j - 1] || 1;
		const t = clamp((d - cum[j - 1]) / seg);
		out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
	}
	return out;
}

/** Orthogonal (or any) polyline with each corner replaced by a circular-ish fillet of radius r. */
export function rounded(pts: Pt[], r: number, seg = 10): Pt[] {
	if (pts.length < 3) return pts.slice();
	const out: Pt[] = [pts[0]];
	for (let i = 1; i < pts.length - 1; i++) {
		const p = pts[i - 1];
		const c = pts[i];
		const n = pts[i + 1];
		const d1 = Math.hypot(c.x - p.x, c.y - p.y);
		const d2 = Math.hypot(n.x - c.x, n.y - c.y);
		const rr = Math.min(r, d1 / 2, d2 / 2);
		const a = { x: c.x + ((p.x - c.x) / d1) * rr, y: c.y + ((p.y - c.y) / d1) * rr };
		const b = { x: c.x + ((n.x - c.x) / d2) * rr, y: c.y + ((n.y - c.y) / d2) * rr };
		for (let k = 0; k <= seg; k++) {
			const t = k / seg;
			// quadratic bezier a -> c -> b approximates the fillet closely for right angles
			const u = 1 - t;
			out.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y });
		}
	}
	out.push(pts[pts.length - 1]);
	return out;
}

export function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 64): Pt[] {
	const out: Pt[] = [];
	for (let k = 0; k <= n; k++) {
		const t = k / n;
		const u = 1 - t;
		out.push({
			x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
			y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
		});
	}
	return out;
}

/** A function y = f(x) sampled between x0 and x1. */
export function fn(x0: number, x1: number, f: (x: number) => number, n = 128): Pt[] {
	const out: Pt[] = [];
	for (let k = 0; k <= n; k++) {
		const x = lerp(x0, x1, k / n);
		out.push({ x, y: f(x) });
	}
	return out;
}

export function circle(cx: number, cy: number, r: number, n = 96, a0 = -Math.PI / 2): Pt[] {
	const out: Pt[] = [];
	for (let k = 0; k <= n; k++) {
		const a = a0 + (k / n) * Math.PI * 2;
		out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
	}
	return out;
}

export function roundRect(x: number, y: number, w: number, h: number, r: number): Pt[] {
	return rounded(
		[
			{ x: x + w / 2, y },
			{ x: x + w, y },
			{ x: x + w, y: y + h },
			{ x, y: y + h },
			{ x, y },
			{ x: x + w / 2, y }
		],
		r,
		8
	);
}

/** Point and unit normal at fraction s of a resampled path. */
export function at(pts: Pt[], s: number): { p: Pt; n: Pt } {
	const f = clamp(s) * (pts.length - 1);
	const i = Math.min(pts.length - 2, Math.floor(f));
	const t = f - i;
	const a = pts[i];
	const b = pts[i + 1];
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const l = Math.hypot(dx, dy) || 1;
	return { p: { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }, n: { x: -dy / l, y: dx / l } };
}

export function toD(pts: Pt[], close = false): string {
	if (!pts.length) return '';
	let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
	for (let i = 1; i < pts.length; i++) d += `L${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
	return close ? d + 'Z' : d;
}

export const hex = (h: string): [number, number, number] => {
	const v = parseInt(h.replace('#', ''), 16);
	return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};
