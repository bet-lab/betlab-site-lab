// A zelkova as it grows: a short trunk from which the limbs go up like the ribs of a fan, and fork, and fork again.
// Its frame is grown once, as large as it will ever be, towards light spread through a round crown. At an age it is as
// much of that frame as lies within the crown of that age, so that a tree of ten years stands inside the one of forty,
// a branch stays where it is and only gets longer, and leaves are always at the ends of the twigs there are.
import { clamp, mix, seeded, smooth } from './math.js';
import { OLD, tree } from './shade.js';

/** how large the crown is at an age, m: half its width and half its height, and how high its lowest branches are */
export const crown = (y: number) => {
	const t = tree(y);
	return { r: t.wide / 2, up: (t.high - t.low) / 2, low: t.low, high: t.high };
};
const FULL = crown(OLD).up;
/** m: how far a branch grows at a time, and how near to a light it takes it */
const STEP = 0.3, TAKES = 0.5;
/** how much more it goes on the way it went than towards the light */
const KEEPS = 2.1;

/** what a twig, a branch and a limb are, by how many ends hang on them */
export const KINDS = 4;
const kind = (n: number) => (n < 2.5 ? 3 : n < 9 ? 2 : n < 42 ? 1 : 0);

/** how many tufts its leaves are in, and how wide and how thick one is, half of it, m */
export const TUFTS = 420;
const WIDE = 0.66, THICK = 0.24;
/** a tuft: the ends its twig goes along, from the first to the last, and how near to the edge of the crown it is, 0…1 */
type Tuft = { way: Int16Array; near: number };
/** the frame at an age: where each of its places is, m from the foot of the crown */
export class Tree {
	/** by place: where it is when it has grown, whose it is, how large the crown is when it comes, how many ends hang on it */
	private readonly px: number[] = [];
	private readonly py: number[] = [];
	private readonly pz: number[] = [];
	private readonly from: number[] = [];
	private readonly born: number[] = [];
	private readonly ends: number[] = [];
	/** the pieces of each kind, from place to place */
	readonly pieces: number[][][] = Array.from({ length: KINDS }, () => []);
	private readonly tufts: Tuft[];
	/** By leaf where it is in its tuft, as parts of the tuft's size, and a number of its own. Leaf i is one of tuft i % TUFTS,
	 *  so that the first of them, however many, are spread over the whole crown. */
	readonly dx: Float32Array;
	readonly dy: Float32Array;
	readonly dz: Float32Array;
	readonly k: Float32Array;
	/** how near to the top of its tuft it is, 0…1 */
	readonly lift: Float32Array;
	x!: Float32Array;
	y!: Float32Array;
	z!: Float32Array;
	/** how much of the way to it there is, 0…1 */
	on!: Float32Array;
	/** by tuft where its middle is, and how large all of them are at the age */
	readonly tx = new Float32Array(TUFTS);
	readonly ty = new Float32Array(TUFTS);
	readonly tz = new Float32Array(TUFTS);
	wide = WIDE;
	thick = THICK;
	private at = -1;
	constructor(
		seed: number,
		/** how many leaves it can have */
		readonly most: number
	) {
		const next = seeded(seed), { px, py, pz, from, born, ends } = this;
		// light: in rounds that all touch the foot of the crown, as many in a small one as in a large
		const light: [number, number, number][] = [];
		for (let i = 0; i < 560; i++) {
			const r = FULL * (0.1 + 0.9 * next() ** 0.72), a = next() * 6.2832, c = 2 * next() ** 0.8 - 1, s = Math.sqrt(1 - c * c), q = r * (0.9 + 0.1 * next());
			light.push([q * s * Math.cos(a), r + q * c, q * s * Math.sin(a)]);
		}
		const grow = (x: number, y: number, z: number, of: number) => {
			px.push(x);
			py.push(y);
			pz.push(z);
			from.push(of);
			return px.length - 1;
		};
		grow(0, 0, 0, -1);
		// the ribs of the fan: they leave the trunk close to one another
		const ribs = 5 + Math.floor(next() * 2), turn = next() * 6.28;
		let stem = 0;
		for (let i = 0; i < ribs; i++) {
			const a = turn + (i * 6.2832 * 2) / ribs + 0.5 * next(), out = i === ribs - 1 ? 0.12 : 0.5 + 0.35 * next();
			const one = grow(px[stem] + 0.34 * Math.sin(out) * Math.cos(a), py[stem] + 0.34 * Math.cos(out), pz[stem] + 0.34 * Math.sin(out) * Math.sin(a), stem);
			grow(px[one] + 0.36 * Math.sin(out) * Math.cos(a), py[one] + 0.36 * Math.cos(out), pz[one] + 0.36 * Math.sin(out) * Math.sin(a), one);
			if (i % 2) stem = grow(px[stem], py[stem] + 0.16, pz[stem], stem);
		}
		// every light draws the nearest place to itself; a place that is drawn grows a step
		const best = light.map(() => ({ i: -1, d: Infinity }));
		const shoots = new Map<number, number[]>();
		let old = 0;
		for (let turns = 0; turns < 70 && light.some((_, j) => best[j].i !== -2); turns++) {
			light.forEach(([x, y, z], j) => {
				const b = best[j];
				if (b.i === -2) return;
				for (let i = old; i < px.length; i++) {
					const d = Math.hypot(px[i] - x, py[i] - y, pz[i] - z);
					if (d < b.d) [b.i, b.d] = [i, d];
				}
				if (b.d < TAKES) b.i = -2;
			});
			old = px.length;
			const pull = new Map<number, [number, number, number]>();
			light.forEach(([x, y, z], j) => {
				const { i, d } = best[j];
				if (i < 0) return;
				const p = pull.get(i) ?? [0, 0, 0];
				p[0] += (x - px[i]) / d;
				p[1] += (y - py[i]) / d;
				p[2] += (z - pz[i]) / d;
				pull.set(i, p);
			});
			if (!pull.size) break;
			for (const [i, [x, y, z]] of pull) {
				// it goes on the way it went, so that a limb is a long bow; what forks from it later turns to the light
				const kin = shoots.get(i) ?? [], l = Math.hypot(x, y, z) || 1, f = from[i] < 0 ? i : from[i], keeps = (kin.length ? 0.55 : KEEPS) / STEP;
				if (kin.length > (i < 12 ? 2 : 1)) continue;
				const dx = x / l + keeps * (px[i] - px[f]), dy = y / l + 0.25 + keeps * (py[i] - py[f]), dz = z / l + keeps * (pz[i] - pz[f]), m = Math.hypot(dx, dy, dz) || 1;
				const shake = () => 0.16 * (next() - 0.5), nx = px[i] + STEP * (dx / m + shake()), ny = py[i] + STEP * (dy / m + shake()), nz = pz[i] + STEP * (dz / m + shake());
				if (kin.some((j) => Math.hypot(px[j] - nx, py[j] - ny, pz[j] - nz) < 0.6 * STEP)) continue;
				shoots.set(i, [...kin, grow(nx, ny, nz, i)]);
			}
			if (px.length === old || px.length > 1500) break;
		}
		const n = px.length, more: number[][] = Array.from({ length: n }, () => []);
		for (let i = 0; i < n; i++) {
			// the smallest round that has it in it, and nothing comes before what it hangs on
			const r = (px[i] ** 2 + py[i] ** 2 + pz[i] ** 2) / Math.max(0.12, 2 * py[i]);
			born.push(i ? Math.max(born[from[i]] + 0.02, Math.min(r, FULL * 0.995)) : 0);
			ends.push(0);
			if (i) more[from[i]].push(i);
		}
		for (let i = n - 1; i >= 0; i--) {
			if (!more[i].length) ends[i] = 1;
			if (i) ends[from[i]] += ends[i];
		}
		// runs of one kind, each from the place it leaves
		const walk = (i: number) => {
			for (const j of more[i]) {
				if (kind(ends[j]) === kind(ends[i]) && i && more[i].every((o) => ends[o] <= ends[j]) && open[i]) {
					open[i]!.push(j);
					open[j] = open[i];
					open[i] = null;
				} else {
					open[j] = [i, j];
					this.pieces[kind(ends[j])].push(open[j]!);
				}
			}
			for (const j of more[i]) walk(j);
		};
		const open: (number[] | null)[] = Array(n).fill(null);
		walk(0);

		// leaves in flat tufts, domed above, each on the way to an end
		const tips = Array.from({ length: n }, (_, i) => i).filter((i) => !more[i].length && born[i] > 0.5 * FULL);
		this.tufts = Array.from({ length: TUFTS }, (_, k) => {
			const way: number[] = [];
			for (let i = tips[Math.floor(((k + next()) / TUFTS) * tips.length)]; i >= 0; i = from[i]) way.unshift(i);
			return { way: Int16Array.from(way), near: next() < 0.76 ? 0.86 + 0.14 * next() : 0.5 + 0.36 * next() };
		});
		// in no order around the crown, so that a few of them are spread too
		for (let i = TUFTS - 1; i > 0; i--) {
			const j = Math.floor(next() * (i + 1));
			[this.tufts[i], this.tufts[j]] = [this.tufts[j], this.tufts[i]];
		}
		[this.dx, this.dy, this.dz, this.k, this.lift] = Array.from({ length: 5 }, () => new Float32Array(this.most));
		for (let i = 0; i < this.most; i++) {
			const a = next() * 6.2832, q = Math.sqrt(next()), deep = next() ** 1.6;
			this.dx[i] = q * Math.cos(a);
			this.dz[i] = q * Math.sin(a);
			this.dy[i] = 1 - 1.1 * q * q - 1.15 * deep;
			this.lift[i] = 1 - deep;
			this.k[i] = next();
		}
		for (const f of ['x', 'y', 'z', 'on'] as const) this[f] = new Float32Array(n);
	}
	get n() {
		return this.px.length;
	}
	/** where a place is once it is there */
	full = (i: number): [number, number, number] => [this.px[i], this.py[i], this.pz[i]];
	/** how thick it is at a place at the age it is set to, to the trunk, and how thick it gets */
	girth(i: number): number {
		return this.grown(i) * (0.25 + 0.75 * smooth((1.5 * (this.at - this.born[i])) / Math.max(0.6, this.at)));
	}
	grown(i: number): number {
		return (this.ends[i] / this.ends[0]) ** 0.62;
	}
	/** sets the frame to an age */
	set(y: number) {
		const { r, up } = crown(y);
		if (up === this.at) return;
		this.at = up;
		const { px, py, pz, from, born, x, y: high, z, on } = this, wide = r / up;
		for (let i = 0; i < px.length; i++) {
			const f = from[i];
			if (f < 0 || born[i] <= up) {
				x[i] = px[i] * wide;
				high[i] = py[i];
				z[i] = pz[i] * wide;
				on[i] = 1;
			} else {
				// not there yet: it waits where the one it hangs on ends, and comes out of it
				const k = on[f] < 1 ? 0 : clamp((up - born[f]) / Math.max(0.02, born[i] - born[f]));
				x[i] = x[f] + (px[i] * wide - x[f]) * k;
				high[i] = high[f] + (py[i] - high[f]) * k;
				z[i] = z[f] + (pz[i] * wide - z[f]) * k;
				on[i] = k * 0.99;
			}
		}
		const size = Math.min(1, 0.3 + 0.7 * (up / 4.3));
		this.wide = WIDE * size;
		this.thick = THICK * size;
		this.tufts.forEach((l, i) => {
			const at = up * l.near;
			let j = l.way.length - 1;
			while (j > 1 && born[l.way[j - 1]] > at) j--;
			const a = l.way[Math.max(0, j - 1)], b = l.way[j], k = clamp((at - born[a]) / Math.max(0.02, born[b] - born[a]));
			// in a young crown many of them would come to sit on the same few branches: they lean to where they will be
			// when it has grown, as seen from its foot
			const end = l.way[l.way.length - 1], lean = 0.6 * (1 - up / FULL), s = at / Math.max(born[end], at);
			this.tx[i] = mix(px[a] + (px[b] - px[a]) * k, px[end] * s, lean) * wide;
			this.ty[i] = mix(py[a] + (py[b] - py[a]) * k, py[end] * s, lean);
			this.tz[i] = mix(pz[a] + (pz[b] - pz[a]) * k, pz[end] * s, lean) * wide;
		});
	}
	/** where a leaf is at the age, m from the foot of the crown */
	leaf(i: number): [number, number, number] {
		const u = i % TUFTS;
		return [this.tx[u] + this.dx[i] * this.wide, this.ty[u] + this.dy[i] * this.thick, this.tz[u] + this.dz[i] * this.wide];
	}
}
/** how much of a full crown's leaves a tree of that age has */
export const leafy = (y: number) => Math.min(1, 0.04 + 0.96 * (crown(y).up / crown(21).up) ** 1.5);
