// Small geometry kit shared by the dot formations and the vector overlay, so a dot that
// settles on a curve and the stroke drawn over it come from the same numbers.

export type Pt = { x: number; y: number };

/** Deterministic random so every load draws the same swarm. */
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

export function gauss(r: () => number, clampAt = 2.6) {
	const g = Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(6.2831853 * r());
	return Math.max(-clampAt, Math.min(clampAt, g));
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => {
	const t = clamp(x);
	return t * t * (3 - 2 * t);
};
export const sstep = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function bezier(a: Pt, b: Pt, c: Pt, d: Pt, n = 48): Pt[] {
	const out: Pt[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		const u = 1 - t;
		out.push({
			x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
			y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y
		});
	}
	return out;
}

/** A polyline with an arc-length table; `at` samples position and unit normal by fraction. */
export class Poly {
	xs: Float64Array;
	ys: Float64Array;
	cum: Float64Array;
	len: number;
	closed: boolean;
	constructor(pts: Pt[], closed = false) {
		const p = closed ? [...pts, pts[0]] : pts;
		this.closed = closed;
		this.xs = new Float64Array(p.length);
		this.ys = new Float64Array(p.length);
		this.cum = new Float64Array(p.length);
		let L = 0;
		for (let i = 0; i < p.length; i++) {
			this.xs[i] = p[i].x;
			this.ys[i] = p[i].y;
			if (i > 0) L += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
			this.cum[i] = L;
		}
		this.len = Math.max(1e-6, L);
	}
	/** writes x, y, nx, ny into o[0..3] for fraction s (wrapped when closed, clamped otherwise) */
	at(s: number, o: Float64Array) {
		let f = this.closed ? s - Math.floor(s) : clamp(s);
		const d = f * this.len;
		const c = this.cum;
		let lo = 0;
		let hi = c.length - 1;
		while (hi - lo > 1) {
			const m = (lo + hi) >> 1;
			if (c[m] < d) lo = m;
			else hi = m;
		}
		const seg = c[hi] - c[lo] || 1;
		f = (d - c[lo]) / seg;
		const dx = this.xs[hi] - this.xs[lo];
		const dy = this.ys[hi] - this.ys[lo];
		const l = Math.hypot(dx, dy) || 1;
		o[0] = this.xs[lo] + dx * f;
		o[1] = this.ys[lo] + dy * f;
		o[2] = -dy / l;
		o[3] = dx / l;
	}
	d(): string {
		let s = '';
		for (let i = 0; i < this.xs.length; i++) {
			s += `${i ? 'L' : 'M'}${this.xs[i].toFixed(1)} ${this.ys[i].toFixed(1)}`;
		}
		return s;
	}
}

export function pathD(pts: Pt[], close = false): string {
	let s = '';
	pts.forEach((p, i) => (s += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`));
	return close ? s + 'Z' : s;
}

/** Rounded rectangle as a polyline (clockwise from the top-left after the corner). */
export function roundRect(x: number, y: number, w: number, h: number, r: number, seg = 6): Pt[] {
	const pts: Pt[] = [];
	const rr = Math.min(r, w / 2, h / 2);
	const corner = (cx: number, cy: number, a0: number) => {
		for (let i = 0; i <= seg; i++) {
			const a = a0 + (i / seg) * (Math.PI / 2);
			pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
		}
	};
	corner(x + w - rr, y + rr, -Math.PI / 2);
	corner(x + w - rr, y + h - rr, 0);
	corner(x + rr, y + h - rr, Math.PI / 2);
	corner(x + rr, y + rr, Math.PI);
	return pts;
}

export function circle(cx: number, cy: number, r: number, n = 48): Pt[] {
	const pts: Pt[] = [];
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 - Math.PI / 2;
		pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
	}
	return pts;
}

export type Box = { x: number; y: number; w: number; h: number };
export const inBox = (b: Box, u: number, v: number): Pt => ({ x: b.x + u * b.w, y: b.y + v * b.h });
