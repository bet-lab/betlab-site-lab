// One strand's path at full detail, and how it is brought down to the fixed number of points the
// renderer draws. Every shape of the bundle is written with this pen.
import { INK, type RGB } from './strands.js';

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number) => {
	const t = clamp01((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};

/** Values kept for each point: x, y, depth, looseness, r, g, b, alpha, corner, detail. */
const F = 10;

export class Path {
	private d: number[] = [];
	/** The pen: what the next points are drawn with. */
	col: RGB = INK;
	alpha = 0.3;
	/** Depth, −1 (far) … 1 (near): how far the point shifts as the bundle is turned. */
	depth = 0;
	/** How much the point may drift with time, 0 (held: an outline) … 1. */
	loose = 1;
	/** How many more of the drawn points this stretch gets than its length alone would. */
	detail = 1;

	get length() {
		return this.d.length / F;
	}
	get firstX() {
		return this.d[0];
	}
	get firstY() {
		return this.d[1];
	}
	get lastX() {
		return this.d[this.d.length - F];
	}
	get lastY() {
		return this.d[this.d.length - F + 1];
	}

	to(x: number, y: number, corner = false) {
		this.d.push(x, y, this.depth, this.loose, this.col[0], this.col[1], this.col[2], this.alpha, corner ? 1 : 0, this.detail);
		return this;
	}

	/** Sets every point's depth from its place. */
	depths(of: (x: number, y: number) => number) {
		for (let i = 0; i < this.d.length; i += F) this.d[i + 2] = of(this.d[i], this.d[i + 1]);
		return this;
	}

	/** Continues with another path's points. */
	join(q: Path) {
		for (const v of q.d) this.d.push(v);
		return this;
	}

	/** A straight run, cut into steps so that what the pen changes along it is kept. */
	line(x: number, y: number, step = 24) {
		const n = Math.max(1, Math.ceil(Math.hypot(x - this.lastX, y - this.lastY) / step));
		const x0 = this.lastX;
		const y0 = this.lastY;
		for (let i = 1; i <= n; i++) this.to(lerp(x0, x, i / n), lerp(y0, y, i / n));
		return this;
	}

	/** A quarter turn from the pen's place, heading (dx, dy), to (x, y), through the corner at (cx, cy). */
	turn(cx: number, cy: number, x: number, y: number, n = 7) {
		const x0 = this.lastX;
		const y0 = this.lastY;
		for (let i = 1; i <= n; i++) {
			const t = i / n;
			const u = 1 - t;
			this.to(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y);
		}
		return this;
	}

	/**
	 * The path as `n` points, evenly spaced along its length (stretches with more `detail` get
	 * more), with a point exactly on every corner. Fills `pos` (x, y, depth, looseness) and
	 * `col` (r, g, b, alpha as bytes) at row `row`.
	 */
	sample(n: number, pos: Float32Array, col: Uint8Array, row: number) {
		const d = this.d;
		const m = this.length;
		const acc = new Float64Array(m);
		for (let i = 1; i < m; i++) {
			const a = (i - 1) * F;
			const b = i * F;
			const len = Math.hypot(d[b] - d[a], d[b + 1] - d[a + 1]);
			acc[i] = acc[i - 1] + len * Math.max(d[b + 9], 0.05) + 1e-6;
		}
		const total = acc[m - 1];
		const at = new Float64Array(n);
		for (let j = 0; j < n; j++) at[j] = (j / (n - 1)) * total;
		// a drawn point on each corner: the nearest one moves there
		let taken = 0;
		for (let i = 1; i < m - 1; i++) {
			if (!d[i * F + 8]) continue;
			let j = Math.round((acc[i] / total) * (n - 1));
			if (j <= taken) j = taken + 1;
			if (j >= n - 1) break;
			at[j] = acc[i];
			taken = j;
		}
		// moved points may have passed their neighbours
		for (let j = 1; j < n; j++) if (at[j] < at[j - 1]) at[j] = at[j - 1];
		let seg = 1;
		for (let j = 0; j < n; j++) {
			const want = at[j];
			while (seg < m - 1 && acc[seg] < want) seg++;
			const a = (seg - 1) * F;
			const b = seg * F;
			const span = acc[seg] - acc[seg - 1];
			const k = span > 0 ? clamp01((want - acc[seg - 1]) / span) : 0;
			const o = (row * n + j) * 4;
			pos[o] = lerp(d[a], d[b], k);
			pos[o + 1] = lerp(d[a + 1], d[b + 1], k);
			pos[o + 2] = lerp(d[a + 2], d[b + 2], k);
			pos[o + 3] = lerp(d[a + 3], d[b + 3], k);
			col[o] = Math.round(255 * clamp01(lerp(d[a + 4], d[b + 4], k)));
			col[o + 1] = Math.round(255 * clamp01(lerp(d[a + 5], d[b + 5], k)));
			col[o + 2] = Math.round(255 * clamp01(lerp(d[a + 6], d[b + 6], k)));
			col[o + 3] = Math.round(255 * clamp01(lerp(d[a + 7], d[b + 7], k)));
		}
	}
}

/** A smooth curve through waypoints (Catmull–Rom), as `n` points with their unit normals and the
 *  distance travelled, 0…1. */
export const through = (way: readonly (readonly [number, number])[], n: number) => {
	const xs = new Float64Array(n);
	const ys = new Float64Array(n);
	const last = way.length - 1;
	const at = (i: number) => way[Math.max(0, Math.min(last, i))];
	for (let j = 0; j < n; j++) {
		const u = (j / (n - 1)) * last;
		const i = Math.min(last - 1, Math.floor(u));
		const t = u - i;
		const p0 = at(i - 1);
		const p1 = at(i);
		const p2 = at(i + 1);
		const p3 = at(i + 2);
		const t2 = t * t;
		const t3 = t2 * t;
		const f = (a: number, b: number, c: number, d: number) =>
			0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
		xs[j] = f(p0[0], p1[0], p2[0], p3[0]);
		ys[j] = f(p0[1], p1[1], p2[1], p3[1]);
	}
	const nx = new Float64Array(n);
	const ny = new Float64Array(n);
	const s = new Float64Array(n);
	for (let j = 0; j < n; j++) {
		const a = Math.max(0, j - 1);
		const b = Math.min(n - 1, j + 1);
		const dx = xs[b] - xs[a];
		const dy = ys[b] - ys[a];
		const l = Math.hypot(dx, dy) || 1;
		nx[j] = -dy / l;
		ny[j] = dx / l;
		if (j) s[j] = s[j - 1] + Math.hypot(xs[j] - xs[j - 1], ys[j] - ys[j - 1]);
	}
	const total = s[n - 1] || 1;
	for (let j = 0; j < n; j++) s[j] /= total;
	return { xs, ys, nx, ny, s, total };
};

/**
 * A silhouette standing on a ground line, written left to right as (x, height) corners; a wall is
 * two corners with the same x. Heights grow upwards.
 */
export type Chain = { x: number[]; h: number[] };

export const chain = (...pts: (readonly [number, number])[]): Chain => ({ x: pts.map((p) => p[0]), h: pts.map((p) => p[1]) });

/** The silhouette grown outwards by `d` on every side, corners kept square (a mitred offset). */
export const grown = (c: Chain, d: number): Chain => {
	const n = c.x.length;
	const x: number[] = [];
	const h: number[] = [];
	const normal = (i: number): [number, number] | null => {
		if (i < 0 || i >= n - 1) return null;
		const dx = c.x[i + 1] - c.x[i];
		const dh = c.h[i + 1] - c.h[i];
		const l = Math.hypot(dx, dh);
		return l ? [-dh / l, dx / l] : null;
	};
	for (let i = 0; i < n; i++) {
		const a = normal(i - 1) ?? normal(i)!;
		const b = normal(i) ?? normal(i - 1)!;
		let mx = a[0] + b[0];
		let mh = a[1] + b[1];
		const l = Math.hypot(mx, mh) || 1;
		mx /= l;
		mh /= l;
		const k = d / Math.max(0.35, mx * a[0] + mh * a[1]);
		x.push(c.x[i] + mx * k);
		h.push(c.h[i] + mh * k);
	}
	// the offset may fold back on itself in x at narrow gaps: keep it a walk to the right
	for (let i = 1; i < n; i++) if (x[i] < x[i - 1]) x[i] = x[i - 1];
	return { x, h };
};

/** The same for a silhouette hanging from above (a ceiling): grown downwards. */
export const grownDown = (c: Chain, d: number): Chain => {
	const g = grown({ x: c.x, h: c.h.map((v) => -v) }, d);
	return { x: g.x, h: g.h.map((v) => -v) };
};

/** A silhouette's height at x (the higher side at a wall). */
export const heightOf = (c: Chain, x: number) => {
	let h = 0;
	for (let i = 0; i < c.x.length - 1; i++) {
		const a = c.x[i];
		const b = c.x[i + 1];
		if (x < a || x > b) continue;
		h = Math.max(h, a === b ? Math.max(c.h[i], c.h[i + 1]) : lerp(c.h[i], c.h[i + 1], (x - a) / (b - a)));
	}
	return h;
};

/**
 * A silhouette as the flow passing over it meets it: the same outline at several softnesses. Each
 * softer one is the outline widened and then smoothed by the same distance, so it never falls
 * inside the outline itself.
 */
export type Relief = { x0: number; step: number; n: number; soft: number[]; levels: Float64Array[] };

export const relief = (c: Chain, x0: number, x1: number, step: number, soft: number[]): Relief => {
	const n = Math.ceil((x1 - x0) / step) + 1;
	const H = new Float64Array(n);
	for (let i = 0; i < n; i++) H[i] = heightOf(c, x0 + i * step);
	const levels = soft.map((s) => {
		const r = Math.round((1.5 * s) / step);
		if (r < 1) return H;
		const wide = new Float64Array(n);
		for (let i = 0; i < n; i++) {
			let m = 0;
			for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) if (H[k] > m) m = H[k];
			wide[i] = m;
		}
		const w = new Float64Array(2 * r + 1);
		let sum = 0;
		for (let k = -r; k <= r; k++) sum += w[k + r] = 1 + Math.cos((Math.PI * k) / (r + 1));
		const out = new Float64Array(n);
		for (let i = 0; i < n; i++) {
			let v = 0;
			for (let k = -r; k <= r; k++) {
				const j = i + k;
				if (j >= 0 && j < n) v += w[k + r] * wide[j];
			}
			out[i] = v / sum;
		}
		return out;
	});
	return { x0, step, n, soft, levels };
};

/** The relief's height at x, at softness `s`. */
export const reliefAt = (f: Relief, x: number, s: number) => {
	const u = (x - f.x0) / f.step;
	if (u <= 0 || u >= f.n - 1) return 0;
	const i = Math.floor(u);
	const k = u - i;
	let l = 0;
	while (l < f.soft.length - 2 && f.soft[l + 1] < s) l++;
	const m = clamp01((s - f.soft[l]) / (f.soft[l + 1] - f.soft[l]));
	const a = lerp(f.levels[l][i], f.levels[l][i + 1], k);
	const b = lerp(f.levels[l + 1][i], f.levels[l + 1][i + 1], k);
	return lerp(a, b, m);
};

/** A cursor over a chain: its height just before and just after each x, walking to the right. */
const walker = (c: Chain | undefined, outside: number) => {
	let i = 0;
	return (x: number): [number, number] => {
		if (!c || x < c.x[0] || x > c.x[c.x.length - 1]) return [outside, outside];
		while (i < c.x.length - 2 && c.x[i + 1] < x) i++;
		// at a wall both corners share this x
		let j = i;
		while (j < c.x.length - 1 && c.x[j + 1] <= x) j++;
		const before = c.x[i + 1] === c.x[i] ? c.h[i] : lerp(c.h[i], c.h[i + 1], clamp01((x - c.x[i]) / (c.x[i + 1] - c.x[i])));
		const after = j === c.x.length - 1 ? c.h[j] : c.x[j + 1] === c.x[j] ? c.h[j + 1] : lerp(c.h[j], c.h[j + 1], clamp01((x - c.x[j]) / (c.x[j + 1] - c.x[j])));
		if (x === c.x[0]) return [outside, after];
		if (x === c.x[c.x.length - 1]) return [before, outside];
		return [before, after];
	};
};

/**
 * Draws a strand that would run at height `base(x)` but keeps above the silhouette `over` and
 * below the silhouette `under`: it climbs their walls and lies along their tops, and so draws
 * them. `ground` is the y of height 0; `pen` is called before each point so the caller can change
 * the ink along the way.
 */
export const drape = (
	p: Path,
	x0: number,
	x1: number,
	ground: number,
	base: (x: number) => number,
	over?: Chain,
	under?: Chain,
	pen?: (x: number, h: number, held: boolean) => void,
	step = 5
) => {
	const xs: number[] = [];
	for (let x = x0; x < x1; x += step) xs.push(x);
	xs.push(x1);
	for (const c of [over, under]) if (c) for (const v of c.x) if (v > x0 && v < x1) xs.push(v);
	xs.sort((a, b) => a - b);
	const corners = new Set<number>([...(over?.x ?? []), ...(under?.x ?? [])]);
	const lo = walker(over, -1e9);
	const hi = walker(under, 1e9);
	let wasHeld = false;
	let prev = NaN;
	for (const x of xs) {
		if (x === prev) continue;
		prev = x;
		const b = base(x);
		const [lb, la] = lo(x);
		const [hb, ha] = hi(x);
		const before = Math.min(hb, Math.max(lb, b));
		const after = Math.min(ha, Math.max(la, b));
		const held = after !== b;
		const edge = held !== wasHeld;
		if (Math.abs(before - after) > 0.01) {
			pen?.(x, before, true);
			p.to(x, ground - before, true);
			pen?.(x, after, true);
			p.to(x, ground - after, true);
		} else {
			pen?.(x, after, held);
			p.to(x, ground - after, edge || (held && corners.has(x)));
		}
		wasHeld = held;
	}
	return p;
};
