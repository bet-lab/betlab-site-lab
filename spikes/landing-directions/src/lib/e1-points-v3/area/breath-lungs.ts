// One breath, as it lies in a pair of lungs: the windpipe parts into two, each of these into two again and so on down
// to a thousand fine ends. As many of them are red as parts in a thousand of that breath somebody has breathed out before.
import type { Ink, Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { spline } from './quarter-pen.js';
import { tint, type RGB, type Stipple } from './stipple.js';

type Pt = readonly [number, number];
const LINE: RGB = [170, 188, 214], CLEAN: RGB = [138, 162, 194], OLD: RGB = tint([236, 92, 66], [255, 150, 110], 0.2);
export const ENDS = 1000;
/** the outlines as they are seen from the front, the one with room for the heart on the right; y: down from the top */
const LEFT: readonly Pt[] = [[-0.36, 0.0], [-0.57, 0.13], [-0.74, 0.44], [-0.86, 0.86], [-0.93, 1.3], [-0.91, 1.56], [-0.72, 1.46], [-0.46, 1.36], [-0.24, 1.37], [-0.14, 1.44], [-0.13, 1.1], [-0.17, 0.72], [-0.14, 0.4], [-0.2, 0.1], [-0.36, 0.0]];
const RIGHT: readonly Pt[] = [[0.36, 0.0], [0.57, 0.13], [0.74, 0.44], [0.86, 0.86], [0.93, 1.32], [0.92, 1.6], [0.74, 1.51], [0.54, 1.44], [0.42, 1.46], [0.44, 1.26], [0.34, 1.02], [0.21, 0.84], [0.17, 0.66], [0.14, 0.4], [0.2, 0.1], [0.36, 0.0]];
const HILA: readonly Pt[] = [[-0.25, 0.6], [0.27, 0.6]], FORK: Pt = [0, 0.36], TOP: Pt = [0, -0.34];
/** how many times the way parts at the most; the deeper, the finer */
const SIZES = [2.2, 1.5, 1.05, 0.75] as const, STRONG = [0.85, 0.72, 0.56, 0.4] as const;

type Bit = { a: Pt; b: Pt; deep: number; /** how far it is from the throat, 0…1 */ far: number };
const inside = ([x, y]: Pt, p: readonly Pt[]) => {
	let on = false;
	for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on;
	return on;
};
let had: { bits: Bit[]; ends: { p: Pt; far: number }[]; rims: Pt[][] } | undefined;
function grow() {
	if (had) return had;
	const next = seeded(31), bits: Bit[] = [], ends: { p: Pt; far: number }[] = [], rims = [LEFT, RIGHT].map((o) => spline(o, 7));
	const part = (at: Pt, set: Pt[], deep: number, long: number, was: Pt) => {
		if (set.length === 1) {
			bits.push({ a: at, b: set[0], deep, far: long });
			ends.push({ p: set[0], far: long + Math.hypot(set[0][0] - at[0], set[0][1] - at[1]) });
			return;
		}
		// across the way the set is longest
		const cx = set.reduce((a, p) => a + p[0], 0) / set.length, cy = set.reduce((a, p) => a + p[1], 0) / set.length;
		let xx = 0, yy = 0, xy = 0;
		for (const [x, y] of set) {
			xx += (x - cx) ** 2;
			yy += (y - cy) ** 2;
			xy += (x - cx) * (y - cy);
		}
		const t = 0.5 * Math.atan2(2 * xy, xx - yy), u: Pt = [Math.cos(t), Math.sin(t)], sorted = [...set].sort((a, b) => a[0] * u[0] + a[1] * u[1] - b[0] * u[0] - b[1] * u[1]), cut = clamp(Math.round(set.length * (0.38 + 0.24 * next())), 1, set.length - 1);
		for (const half of [sorted.slice(0, cut), sorted.slice(cut)]) {
			const hx = half.reduce((a, p) => a + p[0], 0) / half.length, hy = half.reduce((a, p) => a + p[1], 0) / half.length, k = half.length === 1 ? 0 : 0.42;
			if (!k) {
				part(at, half, deep + 1, long, was);
				continue;
			}
			// a branch leaves a little in the direction its stem had
			const b: Pt = [mix(at[0], hx, k) + 0.1 * was[0], mix(at[1], hy, k) + 0.1 * was[1]], l = Math.hypot(b[0] - at[0], b[1] - at[1]);
			bits.push({ a: at, b, deep, far: long });
			part(b, half, deep + 1, long + l, [b[0] - at[0], b[1] - at[1]]);
		}
	};
	[540, 460].forEach((n, i) => {
		const rim = rims[i], set: Pt[] = [], xs = rim.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
		// each the best of a few: spread evenly
		while (set.length < n) {
			let best: Pt | undefined, far = -1;
			for (let j = 0; j < 9; ) {
				const p: Pt = [mix(x0, x1, next()), 1.62 * next()];
				if (!inside(p, rim)) continue;
				j++;
				let d = Infinity;
				for (const q of set) d = Math.min(d, (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2);
				for (const q of rim) d = Math.min(d, 2.2 * ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2));
				if (d > far) [best, far] = [p, d];
			}
			set.push(best!);
		}
		const h = HILA[i], stem = Math.hypot(h[0] - FORK[0], h[1] - FORK[1]);
		part(h, set, 0, 0.7 + stem, [h[0] - FORK[0], h[1] - FORK[1]]);
	});
	const most = Math.max(...ends.map((e) => e.far));
	for (const b of bits) b.far /= most;
	for (const e of ends) e.far /= most;
	return (had = { bits, ends, rims });
}

export class Lungs {
	private s!: Stipple;
	private x = 0;
	private y = 0;
	private k = 1;
	private small = false;
	private trees: { line: Stroke; bits: Bit[]; a: number }[] = [];
	private pipe: { line: Stroke; at: Pt[]; a: number }[] = [];
	private dots: number[] = [];
	private rank: Uint16Array = new Uint16Array(0);
	private t = 0;
	/** how high a pair `w` wide is */
	static tall = (w: number) => (w / 1.88) * 1.98;
	/** `x`: the middle; `y`: the upper end of the windpipe */
	lay(s: Stipple, ink: Ink, x: number, y: number, w: number, small: boolean) {
		const { bits, ends, rims } = grow(), next = seeded(3), k = w / 1.88;
		Object.assign(this, { s, x, y: y - TOP[1] * k, k, small });
		this.pipe = [];
		const add = (at: Pt[], a: number, wide: number) => {
			const line = ink.stroke(at.length, LINE, wide);
			line.ton = line.on = 1;
			line.a.fill(a);
			this.pipe.push({ line, at, a });
		};
		for (const r of rims) add(r, 0.34, small ? 0.8 : 1);
		// the windpipe: two walls and its rings, and how it forks
		const half = 0.058, arm = 0.042, off = (i: number, side: number): Pt => {
			const h = HILA[i], d = i ? 1 : -1, l = Math.hypot(h[0], h[1] - FORK[1]), nx = -(h[1] - FORK[1]) / l, ny = h[0] / l;
			return [h[0] * 0.98 + nx * arm * side * d, h[1] + ny * arm * side * d];
		};
		for (const d of [0, 1]) {
			const e = d ? 1 : -1;
			add(spline([[e * half, TOP[1]], [e * half, 0.1], [e * half, 0.27], [e * (half + 0.035), 0.36], off(d, -1)], 5), 0.85, small ? 0.9 : 1.15);
		}
		add(spline([off(0, 1), [-0.05, 0.475], [0, 0.43], [0.05, 0.475], off(1, 1)], 5), 0.85, small ? 0.9 : 1.15);
		for (let i = 0; i < 9; i++) add([[-half, TOP[1] + 0.03 + i * 0.064], [0, TOP[1] + 0.045 + i * 0.064], [half, TOP[1] + 0.03 + i * 0.064]], 0.4, 0.8);
		this.trees = SIZES.map((size, i) => {
			const mine = bits.filter((b) => (b.deep < 2 ? 0 : b.deep < 4 ? 1 : b.deep < 6 ? 2 : 3) === i), line = ink.stroke(2 * mine.length, LINE, size * (small ? 0.75 : 1) * clamp(k / 110, 0.8, 1.5));
			line.cut = 2;
			line.ton = line.on = 1;
			return { line, bits: mine, a: STRONG[i] };
		});
		// which end is red first, second, …: the same for every share, so that a cleaner breath only loses some
		const order = Array.from({ length: ENDS }, (_, i) => i);
		for (let i = ENDS - 1; i > 0; i--) {
			const j = Math.floor(next() * (i + 1));
			[order[i], order[j]] = [order[j], order[i]];
		}
		this.rank = new Uint16Array(ENDS);
		order.forEach((e, i) => (this.rank[e] = i));
		this.dots = ends.map(() => s.put(0, 0, 0.8, CLEAN, 0, next(), 7));
	}
	/** `share`: how much of the breath somebody has breathed out before */
	live(dt: number, share: number, still: boolean) {
		this.t += dt;
		const { s, x, y, k, t, small } = this, { ends } = grow(), u = (t / 4.4) % 1;
		// in for a little less than half of the time, then out
		const full = still ? 1 : u < 0.42 ? smooth(u / 0.42) : 1 - smooth((u - 0.46) / 0.5), wide = 1 + 0.035 * (full - 1), front = u < 0.5 ? (u / 0.42) * 1.25 : 9;
		const px = (p: Pt) => x + p[0] * k * wide, py = (p: Pt) => y + (p[1] < 0.4 ? p[1] : 0.4 + (p[1] - 0.4) * wide) * k, wave = (far: number) => (still || front > 8 ? 0 : Math.exp(-(((far - front) / 0.16) ** 2)));
		for (const { line, at, a } of this.pipe)
			at.forEach((p, i) => {
				line.x[i] = line.tx[i] = px(p);
				line.y[i] = line.ty[i] = py(p);
				line.a[i] = a;
			});
		for (const { line, bits, a } of this.trees)
			bits.forEach((b, i) => {
				const j = 2 * i, up = a * (0.72 + 0.28 * full + 0.8 * wave(b.far));
				line.x[j] = line.tx[j] = px(b.a);
				line.y[j] = line.ty[j] = py(b.a);
				line.x[j + 1] = line.tx[j + 1] = px(b.b);
				line.y[j + 1] = line.ty[j + 1] = py(b.b);
				line.a[j] = line.a[j + 1] = up;
			});
		const n = Math.round(share * ENDS), size = (small ? 0.8 : 0.9) * clamp(k / 110, 0.9, 1.4);
		ends.forEach((e, i) => {
			const d = this.dots[i], old = this.rank[i] < n, up = 0.55 * wave(e.far);
			s.x[d] = s.tx[d] = px(e.p);
			s.y[d] = s.ty[d] = py(e.p);
			s.tr[d] = old ? size * 2.1 : size * 0.8;
			s.ink(d, old ? OLD : CLEAN, old ? 0.72 + 0.28 * full : 0.42 + 0.2 * full + up);
			if (still) s.a[d] = s.ta[d];
		});
	}
}
