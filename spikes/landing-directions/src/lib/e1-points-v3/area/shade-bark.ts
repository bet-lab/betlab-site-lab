// The bark of the trees that stand near, in dots like those the people are made of: spread evenly over the trunk and the
// thick limbs, and lit as round things are, from the side on which the street is open to the sky, and by the sun where it
// gets to them. As a tree gets thicker more of them come, so that they are always as close to one another.
import { AMBER, GLOW } from './build.js';
import { mix, seeded, smooth } from './math.js';
import type { Tree } from './shade-tree.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const BARK: RGB = [178, 188, 198], SUN = tint(AMBER, GLOW, 0.25);
/** a sequence of places in a square of which any first part fills it evenly */
const P = 0.7548776662466927, Q = 0.5698402909980532;
/** in how many heights of the trunk the sun is looked for */
const HIGH = 7;

/** how wide a trunk is at a height, to half its width: more where it goes into the ground, and opening into the limbs */
export const swell = (h: number, tall: number) => 1 + 0.75 * Math.exp(-h * 5) + 0.5 * Math.exp((h - tall) * 4);

/** Moves the dots of a strip apart that lie too near to one another, so that they lie like those of a photograph. */
function spread(x: Float32Array, y: Float32Array, n: number, apart: number, wide: (i: number) => number, long: number) {
	const cell = 1.2 * apart, near = 1.12 * apart;
	for (let turn = 0; turn < 7; turn++) {
		const at = new Map<number, number[]>(), key = (a: number, b: number) => a * 4096 + b + 2048;
		for (let i = 0; i < n; i++) {
			const k = key(Math.floor(x[i] / cell), Math.floor(y[i] / cell)), l = at.get(k);
			if (l) l.push(i);
			else at.set(k, [i]);
		}
		for (let i = 0; i < n; i++) {
			const a = Math.floor(x[i] / cell), b = Math.floor(y[i] / cell);
			for (let p = -1; p < 2; p++)
				for (let q = -1; q < 2; q++)
					for (const j of at.get(key(a + p, b + q)) ?? []) {
						if (j <= i) continue;
						const dx = x[j] - x[i], dy = y[j] - y[i], d = Math.sqrt(dx * dx + dy * dy) || 0.01;
						if (d >= near) continue;
						const by = (0.42 * (near - d)) / d;
						x[i] -= dx * by;
						y[i] -= dy * by;
						x[j] += dx * by;
						y[j] += dy * by;
					}
		}
		for (let i = 0; i < n; i++) {
			const w = wide(i);
			x[i] = Math.max(0, Math.min(long, x[i]));
			y[i] = Math.max(-w, Math.min(w, y[i]));
		}
	}
}

/** a piece of a limb: from a place of the frame to the next, how long it is on the paper and half as wide, px */
export type Piece = readonly [a: number, b: number, long: number, wide: number];

export class Bark {
	/** by dot: the place of the frame it is before and the one after (0 and 0 for the trunk), how far from the one to the
	 *  other or up the trunk, how far across, −1…1, and how light its spot of the bark is */
	private readonly a: Int16Array;
	private readonly b: Int16Array;
	private readonly t: Float32Array;
	private readonly v: Float32Array;
	private readonly k: Float32Array;
	/** how strongly it shows, how much light it has, and how much it looks to the west and to the south, for the sun */
	private readonly on: Float32Array;
	private readonly lit: Float32Array;
	private readonly first: number;
	private readonly n: number;
	private readonly full: number;
	private readonly sun = new Float32Array(HIGH);
	constructor(
		private readonly s: Stipple,
		private readonly tree: Tree,
		/** how long the trunk is when it is as thick as it gets, and half as wide, px */
		[tall, stout]: readonly [number, number],
		/** the pieces of the limbs that can be seen */
		private readonly pieces: readonly Piece[],
		/** how large a dot is, how far they are apart, px, and how many the limbs have at most */
		private readonly dot: number,
		apart: number,
		most: number,
		seed: number
	) {
		const next = seeded(seed), all = pieces.reduce((q, p) => q + 2 * p[2] * p[3], 0), stem = (this.stem = Math.round((2.1 * tall * stout) / apart ** 2)), limbs = Math.min(most, Math.round((0.95 * all) / apart ** 2)), n = (this.n = stem + limbs);
		this.a = new Int16Array(n);
		this.b = new Int16Array(n);
		[this.t, this.v, this.k, this.on, this.lit] = Array.from({ length: 5 }, () => new Float32Array(n));
		this.first = s.n;
		this.full = all;
		// first the trunk as a strip, then the limbs one behind the other as another
		const x = new Float32Array(Math.max(stem, limbs)), y = new Float32Array(x.length), off = () => 0.6 * apart * (next() - 0.5);
		for (let i = 0; i < stem; i++) {
			x[i] = ((0.5 + i * P) % 1) * tall + off();
			y[i] = (2 * ((0.5 + i * Q) % 1) - 1) * stout + off();
		}
		spread(x, y, stem, apart, () => stout, tall);
		for (let i = 0; i < stem; i++) [this.t[i], this.v[i]] = [x[i] / tall, y[i] / stout];
		// by how much of the paper they take, so that all are as close, and by how long they are to lay them out
		const much: number[] = [], from: number[] = [];
		let sum = 0, long = 0;
		for (const p of pieces) {
			from.push(long);
			much.push((sum += 2 * p[2] * p[3]));
			long += p[2];
		}
		const find = (l: readonly number[], to: number) => {
			let lo = 0, hi = l.length - 1;
			while (lo < hi) {
				const mid = (lo + hi) >> 1;
				if (l[mid] < to) lo = mid + 1;
				else hi = mid;
			}
			return lo;
		};
		for (let i = 0; i < limbs; i++) {
			const u = ((0.5 + i * P) % 1) * all, j = find(much, u), [, , l, w] = pieces[j];
			x[i] = from[j] + l * (1 - (much[j] - u) / (2 * l * w)) + off();
			y[i] = (2 * ((0.5 + i * Q) % 1) - 1) * w + off();
		}
		const ends = pieces.map((p, j) => from[j] + p[2]), on = (i: number) => pieces[find(ends, x[i])];
		spread(x, y, limbs, apart, (i) => on(i)[3], long);
		for (let i = 0; i < limbs; i++) {
			const j = find(ends, x[i]), [a, b, l, w] = pieces[j];
			this.a[stem + i] = a;
			this.b[stem + i] = b;
			this.t[stem + i] = Math.max(0, Math.min(1, (x[i] - from[j]) / l));
			this.v[stem + i] = Math.max(-1, Math.min(1, y[i] / w));
		}
		for (let i = 0; i < n; i++) s.put(0, 0, dot, BARK, 0, (this.k[i] = next()), 7);
	}
	private readonly stem: number;
	/** `px`, `py`, `pm`: the places of the frame on the paper and how large a metre is there; `x`, `m`, `y0`: the foot of the
	 *  trunk; `rad`, `tall`: half its width and its height, m; `side`: where the street is, −1 to the left; `thick`: how thick
	 *  the trunk is as a part of what it will be */
	grow(px: Float32Array, py: Float32Array, pm: Float32Array, x: number, y0: number, m: number, rad: number, tall: number, side: number, thick: number, shows: (x: number, y: number) => number) {
		const { s, tree, a, b, t, v, k, on, lit, first, n, stem, pieces, full } = this;
		let now = 0;
		for (const [, j, long, wide] of pieces) if (tree.on[j] > 0) now += (2 * long * wide * tree.girth(j)) / Math.max(0.01, tree.grown(j));
		const some = stem * Math.min(1, thick * 1.05), limbs = (n - stem) * Math.min(1, full ? (now / full) * thick : 0);
		for (let i = 0; i < n; i++) {
			const d = first + i, w = v[i], round = Math.sqrt(1 - w * w);
			let qx: number, qy: number, nx = 1, ny = 0, here: number;
			if (i < stem) {
				const h = tall * t[i];
				qx = x + w * rad * swell(h, tall) * m;
				qy = y0 - h * m;
				here = smooth((some - i) / 6 + 0.5);
			} else {
				const p = a[i], q = b[i], dx = px[q] - px[p], dy = py[q] - py[p], l = Math.sqrt(dx * dx + dy * dy), u = t[i];
				if (l < 0.3 || tree.on[q] <= 0) {
					on[i] = 0;
					continue;
				}
				const wide = rad * mix(pm[p] * tree.girth(p || q), pm[q] * tree.girth(q), u);
				nx = -dy / l;
				ny = dx / l;
				qx = px[p] + u * dx + w * wide * nx;
				qy = py[p] + u * dy + w * wide * ny;
				here = smooth((limbs - i + stem) / 6 + 0.5) * smooth((wide - 0.5) / 0.7);
			}
			s.x[d] = s.tx[d] = qx;
			s.y[d] = s.ty[d] = qy;
			// the light of the sky from the street's side and from above, a little round the edge, and the bark in long streaks
			const face = Math.max(0, w * (0.82 * side * nx - 0.42 * ny) + 0.34 * round), rim = 0.16 * (1 - round), streak = 0.5 + 0.5 * Math.sin(w * 9 + 2.4 * Math.sin((i < stem ? t[i] * 11 : i) + k[i]));
			lit[i] = Math.min(1, 0.1 + 0.8 * face * (0.76 + 0.24 * streak) + rim);
			on[i] = here * shows(qx, qy);
		}
	}
	/** `at`: the sun at a height of the trunk; `inside`: how much of it gets to the limbs; `west`, `south`: where it is */
	light(at: (h: number) => number, tall: number, inside: number, west: number, south: number) {
		const { s, t, v, on, lit, first, n, stem, sun, dot, k } = this, l = Math.hypot(west, south) || 1, c: [number, number, number] = [0, 0, 0];
		for (let i = 0; i < HIGH; i++) sun[i] = at((tall * (i + 0.5)) / HIGH);
		for (let i = 0; i < n; i++) {
			const d = first + i;
			if (on[i] < 0.01) {
				s.ta[d] = 0;
				continue;
			}
			const w = v[i], face = Math.max(0, (-w * west + Math.sqrt(1 - w * w) * south) / l), q = t[i] * HIGH - 0.5, j = Math.max(0, Math.min(HIGH - 2, Math.floor(q))), here = i < stem ? mix(sun[j], sun[j + 1], Math.max(0, Math.min(1, q - j))) : inside * sun[HIGH - 1], warm = here * smooth(face * 1.5);
			for (let e = 0; e < 3; e++) c[e] = mix(BARK[e], SUN[e], warm);
			s.tr[d] = dot * (0.62 + 0.55 * Math.max(lit[i], warm) + 0.2 * k[i]);
			s.ink(d, c, on[i] * mix(0.13 + 0.72 * lit[i], 0.95, warm));
		}
	}
}
