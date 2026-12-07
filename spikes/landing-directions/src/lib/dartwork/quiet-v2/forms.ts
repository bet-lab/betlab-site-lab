// The shapes the one cloud of dots takes. Every shape is computed from the thing it stands for:
// a curved posterior and its contours, clusters in a representation space, the C35H36 diamondoid
// and the lattice it is a fragment of, potential flow through a bank of tubes with heat carried
// off them, an adaptively refined mesh of the L-shaped domain lifted by its singular solution.
//
// A form is one or two keys (start and end of what happens while its field is on screen). Both
// keys of a form list the same dots in the same order, so a dot keeps its place in the structure
// (its contour, its atom, its streamline) from one key to the other. Dots are then ordered along a
// Hilbert curve over the first key, so that between two different forms neighbours stay neighbours.
//
// Local space: x right, y up, z away from the viewer. Pure functions, no DOM: this runs in a worker.

export type FormId =
	| 'cloud'
	| 'bayes'
	| 'ml'
	| 'chem'
	| 'energy'
	| 'mesh'
	| 'path'
	| 'reach';

export type FormParams = {
	count: number;
	/** width / height of the slot the form is laid out for (cloud, path). */
	aspect: number;
	portrait: boolean;
};

export type Key = {
	/** x, y, z, weight — int16, positions normalised by `radius`, weight 0..32767. */
	pos: Int16Array;
	/** colour (0 graphite .. 255 ultramarine), looseness, phase along its line, unused. */
	meta: Uint8Array;
	radius: number;
};

export type Form = {
	keys: Key[];
	/** Half extents and centre of the box (local units) that is fitted into the slot. */
	box: { ax: number; ay: number; cx: number; cy: number };
};

const TAU = Math.PI * 2;

function rng(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Raw dots of one key. */
class Dots {
	p: Float32Array;
	m: Uint8Array;
	constructor(readonly n: number) {
		this.p = new Float32Array(n * 4);
		this.m = new Uint8Array(n * 4);
	}
	set(i: number, x: number, y: number, z: number, w: number, c: number, loose = 0, phase = 0) {
		const k = i * 4;
		this.p[k] = x;
		this.p[k + 1] = y;
		this.p[k + 2] = z;
		this.p[k + 3] = w;
		this.m[k] = Math.max(0, Math.min(255, Math.round(c * 255)));
		this.m[k + 1] = Math.max(0, Math.min(255, Math.round(loose * 255)));
		this.m[k + 2] = Math.round((phase - Math.floor(phase)) * 255);
	}
}

// --- ordering and packing ----------------------------------------------------------------------

function hilbert(x: number, y: number): number {
	// x, y in 0..1023
	let d = 0;
	for (let s = 512; s > 0; s >>= 1) {
		const rx = (x & s) > 0 ? 1 : 0;
		const ry = (y & s) > 0 ? 1 : 0;
		d += s * s * ((3 * rx) ^ ry);
		if (ry === 0) {
			if (rx === 1) {
				x = 1023 - x;
				y = 1023 - y;
			}
			const t = x;
			x = y;
			y = t;
		}
	}
	return d;
}

function order(first: Dots): Uint32Array {
	const n = first.n;
	let x0 = Infinity;
	let x1 = -Infinity;
	let y0 = Infinity;
	let y1 = -Infinity;
	for (let i = 0; i < n; i++) {
		const x = first.p[i * 4];
		const y = first.p[i * 4 + 1];
		if (x < x0) x0 = x;
		if (x > x1) x1 = x;
		if (y < y0) y0 = y;
		if (y > y1) y1 = y;
	}
	const sx = 1023 / Math.max(1e-6, x1 - x0);
	const sy = 1023 / Math.max(1e-6, y1 - y0);
	const keyed = new Float64Array(n);
	const span = 1 << 20;
	for (let i = 0; i < n; i++) {
		const h = hilbert(
			Math.round((first.p[i * 4] - x0) * sx),
			Math.round((first.p[i * 4 + 1] - y0) * sy)
		);
		keyed[i] = h * span + i;
	}
	keyed.sort();
	const out = new Uint32Array(n);
	for (let i = 0; i < n; i++) out[i] = keyed[i] % span;
	return out;
}

function pack(dots: Dots, perm: Uint32Array): Key {
	const n = dots.n;
	let radius = 1e-6;
	for (let i = 0; i < n * 4; i++) {
		if ((i & 3) === 3) continue;
		const v = Math.abs(dots.p[i]);
		if (v > radius) radius = v;
	}
	const pos = new Int16Array(n * 4);
	const meta = new Uint8Array(n * 4);
	const q = 32767 / radius;
	for (let i = 0; i < n; i++) {
		const s = perm[i] * 4;
		const d = i * 4;
		pos[d] = Math.round(dots.p[s] * q);
		pos[d + 1] = Math.round(dots.p[s + 1] * q);
		pos[d + 2] = Math.round(dots.p[s + 2] * q);
		pos[d + 3] = Math.round(Math.max(0, Math.min(1, dots.p[s + 3])) * 32767);
		meta[d] = dots.m[s];
		meta[d + 1] = dots.m[s + 1];
		meta[d + 2] = dots.m[s + 2];
	}
	return { pos, meta, radius };
}

function finish(keys: Dots[], box: Form['box']): Form {
	const perm = order(keys[0]);
	return { keys: keys.map((k) => pack(k, perm)), box };
}

// --- shared pieces -----------------------------------------------------------------------------

/** A folded field: each step bends the lookup of the next, which draws sheets and filaments. */
function fold(x: number, y: number, z: number, t: number, out: Float32Array) {
	let qx = x;
	let qy = y;
	let qz = z;
	let dx = 0;
	let dy = 0;
	let dz = 0;
	let f = 1;
	let a = 1;
	for (let i = 0; i < 3; i++) {
		const k = i + 1;
		const wx = Math.sin(qy * f + 1.3 * k + t * 0.11 * f);
		const wy = Math.sin(qz * f + 4.1 * k - t * 0.08 * f);
		const wz = Math.sin(qx * f + 2.7 * k + t * 0.13 * f);
		dx += wx * a;
		dy += wy * a;
		dz += wz * a;
		qx += wx * 0.9;
		qy += wy * 0.9;
		qz += wz * 0.9;
		f *= 1.9;
		a *= 0.5;
	}
	out[0] = dx;
	out[1] = dy;
	out[2] = dz;
}

const smooth = (a: number, b: number, x: number) => {
	const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

type V3 = [number, number, number];

/** The stream: a wide mouth narrows to a thread, the thread unrolls into a sheet of lanes. */
type Stream = {
	path: [V3, V3, V3, V3];
	up: V3;
	mouth: number;
	thread: number;
	width: number;
	thick: number;
	swell: number;
	bank: number;
	/** where the horn has narrowed, where the sheet starts to open */
	narrow: number;
	open: number;
	/** part of the stream drawn, and how dots are spread along it */
	s: [number, number];
	dist: number;
	/** where order begins and how wide that boundary is */
	front: number;
	frontW: number;
	warp: number;
	dust: number;
	freq: number;
	lanes: number;
	shells: number;
	ink: number;
};

function stream(dots: Dots, from: number, n: number, c: Stream, seed: number) {
	const rand = rng(seed);
	const tmp = new Float32Array(3);
	const [p0, p1, p2, p3] = c.path;
	const lines = c.lanes * c.shells;
	const lineRand = new Float32Array(lines);
	for (let i = 0; i < lines; i++) lineRand[i] = rand();
	const horn = (s: number) =>
		c.thread + (c.mouth - c.thread) * Math.pow(1 - smooth(0, c.narrow, s), 2.2);
	for (let i = 0; i < n; i++) {
		const line = Math.floor(rand() * lines);
		const shell = (line % c.shells) / Math.max(1, c.shells - 1);
		const lane = (Math.floor(line / c.shells) + 0.5) / c.lanes;
		const rl = lineRand[line];
		const u = rand();
		const s = c.s[0] + (c.s[1] - c.s[0]) * Math.pow(u, c.dist);
		const ends = smooth(0, 0.05, u) * (1 - smooth(0.93, 1, u));
		// point and frame on the path
		const m = 1 - s;
		const b0 = m * m * m;
		const b1 = 3 * m * m * s;
		const b2 = 3 * m * s * s;
		const b3 = s * s * s;
		const cx = b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0];
		const cy = b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1];
		const cz = b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2];
		let tx = 3 * m * m * (p1[0] - p0[0]) + 6 * m * s * (p2[0] - p1[0]) + 3 * s * s * (p3[0] - p2[0]);
		let ty = 3 * m * m * (p1[1] - p0[1]) + 6 * m * s * (p2[1] - p1[1]) + 3 * s * s * (p3[1] - p2[1]);
		let tz = 3 * m * m * (p1[2] - p0[2]) + 6 * m * s * (p2[2] - p1[2]) + 3 * s * s * (p3[2] - p2[2]);
		const tl = Math.hypot(tx, ty, tz) || 1;
		tx /= tl;
		ty /= tl;
		tz /= tl;
		// b = t × up, n = b × t
		let bx = ty * c.up[2] - tz * c.up[1];
		let by = tz * c.up[0] - tx * c.up[2];
		let bz = tx * c.up[1] - ty * c.up[0];
		const bl = Math.hypot(bx, by, bz) || 1;
		bx /= bl;
		by /= bl;
		bz /= bl;
		const nx = by * tz - bz * ty;
		const ny = bz * tx - bx * tz;
		const nz = bx * ty - by * tx;
		// cross-section: a ring on the horn, a sheet on the ribbon
		const r = horn(s);
		const th = lane * TAU + 2.2 * Math.log(c.mouth / r) + 6 * s;
		const rho = 0.25 + 0.75 * shell;
		const ringX = rho * r * Math.cos(th);
		const ringY = rho * r * Math.sin(th);
		const fb = smooth(c.open, c.open + 0.22, s);
		const open = smooth(c.open, 1, s);
		const width = 2 * c.thread + (c.width - 2 * c.thread) * (1 - Math.pow(1 - open, 2.4));
		const swell = c.swell * open * Math.sin(lane * 5.2 + s * 9);
		let sx = (shell - 0.5) * (0.03 + (c.thick - 0.03) * open) + swell;
		let sy = (lane - 0.5) * width;
		const bank = c.bank * (1 - smooth(c.open, c.open + 0.4, s));
		const cb = Math.cos(bank);
		const sb = Math.sin(bank);
		const rx = cb * sx - sb * sy;
		sy = sb * sx + cb * sy;
		sx = rx;
		const ox = ringX + (sx - ringX) * fb;
		const oy = ringY + (sy - ringY) * fb;
		let x = cx + nx * ox + bx * oy;
		let y = cy + ny * ox + by * oy;
		let z = cz + nz * ox + bz * oy;
		// order: 0 cloud, 1 on the line
		const r5 = rand();
		const o = smooth(0, 1, (s - c.front) / c.frontW + (rl - 0.5) * 0.5 + (r5 - 0.5) * 0.3);
		const loose = 1 - o;
		if (loose > 0.001) {
			const g = Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-6)));
			const a1 = TAU * rand();
			const a2 = TAU * rand();
			fold(x * c.freq, y * c.freq, z * c.freq + 1.7, 24, tmp);
			const wide = smooth(c.thread * 1.2, c.mouth * 0.42, r);
			const k = loose * (0.12 + 0.88 * wide);
			const d = c.dust * g * (0.35 + 0.65 * loose);
			x += k * (c.warp * tmp[0] + d * Math.cos(a1));
			y += k * (c.warp * tmp[1] + d * Math.sin(a1));
			z += k * (c.warp * tmp[2] + d * Math.cos(a2));
		}
		dots.set(from + i, x, y, z, ends * c.ink, smooth(0.35, 0.95, o), loose, s * 3 + rl);
	}
}

// --- the cloud: a problem that has no form yet -------------------------------------------------

function cloud(p: FormParams, reach: boolean): Form {
	const d = new Dots(p.count);
	const rand = rng(reach ? 91 : 7);
	const tmp = new Float32Array(3);
	// A sheet of long strands, folded over itself. The strands stay strands: the fold is slow
	// enough that a line is still a line, and where the sheet doubles back the lines cross.
	const lanes = reach ? 64 : 84;
	const shells = 3;
	const lines = lanes * shells;
	const lr = new Float32Array(lines);
	for (let i = 0; i < lines; i++) lr[i] = rand();
	const seed = reach ? 5.3 : 0.6;
	let sx = 0;
	let sy = 0;
	let sw = 0;
	for (let i = 0; i < p.count; i++) {
		const line = Math.floor(rand() * lines);
		const shell = (line % shells) / (shells - 1);
		const lane = (Math.floor(line / shells) + 0.5) / lanes;
		const u = rand();
		const dust = rand() < 0.1;
		// the sheet before it is folded: long in u, three strands thick
		const a = (u - 0.5) * 2.7;
		const b = (lane - 0.5) * 1.35;
		const c = (shell - 0.5) * 0.16;
		let x = a * 0.9 + b * 0.3;
		let y = b * 0.86 - a * 0.36;
		let z = c + 0.2 * Math.sin(a * 1.4 + b * 2.1 + seed);
		fold(x * 0.62 + seed, y * 0.62 + 1.1, z * 0.62 + 0.4 + seed, 0, tmp);
		x += 0.46 * tmp[0];
		y += 0.46 * tmp[1];
		z += 0.36 * tmp[2];
		fold(x * 1.25 + 3.1, y * 1.25 + seed, z * 1.25 + 0.7, 0, tmp);
		x += 0.16 * tmp[0];
		y += 0.16 * tmp[1];
		z += 0.14 * tmp[2];
		let w = smooth(0, 0.2, u) * (1 - smooth(0.8, 1, u));
		w *= 0.5 + 0.5 * smooth(0, 0.16, lane) * (1 - smooth(0.84, 1, lane));
		if (dust) {
			const g = Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-6))) * 0.045;
			const a1 = TAU * rand();
			const a2 = TAU * rand();
			x += g * Math.cos(a1);
			y += g * Math.sin(a1);
			z += g * Math.cos(a2);
			w *= 0.6;
		}
		// a few strands already carry the pigment of an answer
		const vein = lr[line] > 0.92 ? 0.9 : 0;
		d.set(i, x, y, z, w, dust ? 0 : vein, dust ? 1 : 0.5, u * 4 + lr[line]);
		sx += x * w;
		sy += y * w;
		sw += w;
	}
	// centre it on its own weight
	sx /= sw;
	sy /= sw;
	for (let i = 0; i < p.count; i++) {
		d.p[i * 4] -= sx;
		d.p[i * 4 + 1] -= sy;
	}
	return finish([d], p.portrait ? { ax: 1.5, ay: 1.25, cx: 0, cy: 0 } : { ax: 1.35, ay: 1.12, cx: 0, cy: 0 });
}

// --- Bayesian inference: a posterior narrows as data arrive -----------------------------------

function bayes(p: FormParams): Form {
	const a = new Dots(p.count);
	const b = new Dots(p.count);
	const rand = rng(11);
	const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-6))) * Math.cos(TAU * rand());
	// A curved ("banana") posterior over two parameters (x, z); density is height (y).
	type Post = { mx: number; mz: number; s1: number; s2: number; bend: number; h: number; rot: number };
	const wide: Post = { mx: -0.1, mz: 0.08, s1: 0.46, s2: 0.19, bend: 0.8, h: 0.32, rot: 0.5 };
	const tight: Post = { mx: 0.16, mz: -0.1, s1: 0.2, s2: 0.1, bend: 0.4, h: 0.74, rot: 0.5 };
	const at = (q: Post, u: number, w: number): [number, number] => {
		// (u, w) in units of the two standard deviations → parameter plane
		const pu = q.s1 * u;
		const pw = q.s2 * w + q.bend * (pu * pu - q.s1 * q.s1);
		const c = Math.cos(q.rot);
		const s = Math.sin(q.rot);
		return [q.mx + c * pu - s * pw, q.mz + s * pu + c * pw];
	};
	const floor = -0.42;
	const levels = 12;
	const n = p.count;
	const nRing = Math.round(n * 0.4);
	const nDraw = Math.round(n * 0.2);
	const nPrior = Math.round(n * 0.13);
	const nMarg = Math.round(n * 0.19);
	const nHdi = Math.round(n * 0.05);
	let i = 0;
	// contours: level sets of the density, stacked at their height — the hill
	const radii: number[] = [];
	let total = 0;
	for (let j = 1; j <= levels; j++) {
		const level = j / (levels + 0.6);
		const r = Math.sqrt(-2 * Math.log(level));
		radii.push(r);
		total += r + 0.25;
	}
	for (let j = 0; j < levels; j++) {
		const level = (j + 1) / (levels + 0.6);
		const r = radii[j];
		const m = Math.round((nRing * (r + 0.25)) / total);
		for (let k = 0; k < m && i < n; k++, i++) {
			const phi = TAU * rand();
			const jit = 1 + 0.006 * gauss();
			const u = r * Math.cos(phi) * jit;
			const w = r * Math.sin(phi) * jit;
			const pa = at(wide, u, w);
			const pb = at(tight, u, w);
			const ink = 0.55 + 0.45 * level;
			a.set(i, pa[0], floor + wide.h * level, pa[1], ink, 1, 0, phi / TAU + j * 0.13);
			b.set(i, pb[0], floor + tight.h * level, pb[1], ink, 1, 0, phi / TAU + j * 0.13);
		}
	}
	// draws from the posterior, on the floor under the hill
	for (let k = 0; k < nDraw && i < n; k++, i++) {
		const u = gauss();
		const w = gauss();
		const pa = at(wide, u, w);
		const pb = at(tight, u, w);
		a.set(i, pa[0], floor, pa[1], 0.5, 0.75, 0.25, rand());
		b.set(i, pb[0], floor, pb[1], 0.5, 0.75, 0.25, rand());
	}
	// the prior: broad, and the same before and after
	for (let k = 0; k < nPrior && i < n; k++, i++) {
		let x = 0;
		let z = 0;
		do {
			x = gauss() * 0.62;
			z = gauss() * 0.62;
		} while (x * x + z * z > 1.5);
		a.set(i, x, floor, z, 0.6, 0, 0.6, rand());
		b.set(i, x, floor, z, 0.5, 0, 0.6, rand());
	}
	// the 95% region on the floor
	for (let k = 0; k < nHdi && i < n; k++, i++) {
		const phi = TAU * rand();
		const r = 2.448 * (1 + 0.004 * gauss());
		const pa = at(wide, r * Math.cos(phi), r * Math.sin(phi));
		const pb = at(tight, r * Math.cos(phi), r * Math.sin(phi));
		a.set(i, pa[0], floor, pa[1], 0.8, 0.15, 0, phi / TAU);
		b.set(i, pb[0], floor, pb[1], 0.8, 0.15, 0, phi / TAU);
	}
	// the two marginals, standing on the far edge and on the left edge
	const edge = 1.22;
	const marg = (q: Post, axis: 0 | 1, quant: number, hfrac: number): [number, number, number] => {
		// marginal of a rotated, bent Gaussian: close to a Gaussian with the projected spread
		const c = Math.cos(q.rot);
		const s = Math.sin(q.rot);
		const sd =
			axis === 0
				? Math.hypot(c * q.s1, s * (q.s2 + q.bend * q.s1 * q.s1))
				: Math.hypot(s * q.s1, c * (q.s2 + q.bend * q.s1 * q.s1));
		const mean = axis === 0 ? q.mx : q.mz;
		const t = quant;
		const dens = Math.exp(-0.5 * t * t);
		const height = 0.125 / sd;
		const v = mean + sd * t;
		return axis === 0
			? [v, floor + Math.min(0.66, height) * dens * hfrac, edge]
			: [-edge, floor + Math.min(0.66, height) * dens * hfrac, v];
	};
	for (let k = 0; k < nMarg && i < n; k++, i++) {
		const axis = (k & 1) as 0 | 1;
		const ridge = rand() < 0.42;
		const t = (rand() * 2 - 1) * 2.3;
		const hf = ridge ? 1 + 0.004 * gauss() : Math.pow(rand(), 0.7);
		const pa = marg(wide, axis, t, hf);
		const pb = marg(tight, axis, t, hf);
		// the tails run out instead of lying on the floor as a long line
		const tail = smooth(0.06, 0.4, Math.exp(-0.5 * t * t));
		const ink = (ridge ? 0.9 : 0.34) * tail;
		const inA = 1 - smooth(edge * 0.8, edge, Math.abs(axis === 0 ? pa[0] : pa[2]));
		const inB = 1 - smooth(edge * 0.8, edge, Math.abs(axis === 0 ? pb[0] : pb[2]));
		a.set(i, pa[0], pa[1], pa[2], ink * inA, ridge ? 1 : 0.1, 0, t * 0.17 + 0.5);
		b.set(i, pb[0], pb[1], pb[2], ink * inB, ridge ? 1 : 0.1, 0, t * 0.17 + 0.5);
	}
	// the estimate: a plumb line through the mode
	for (; i < n; i++) {
		const t = rand();
		const pa = at(wide, 0, 0);
		const pb = at(tight, 0, 0);
		a.set(i, pa[0], floor + wide.h * t, pa[1], 0.8, 1, 0, t);
		b.set(i, pb[0], floor + tight.h * t, pb[1], 0.8, 1, 0, t);
	}
	return finish([a, b], { ax: 1.3, ay: 0.98, cx: 0, cy: 0.1 });
}

// --- Machine learning: a representation space; a target domain is carried onto the source -----

function ml(p: FormParams): Form {
	const a = new Dots(p.count);
	const b = new Dots(p.count);
	const rand = rng(23);
	const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-6))) * Math.cos(TAU * rand());
	// Nine clusters on a curved sheet (a saddle), each stretched its own way.
	type C = { c: V3; ax: V3; s: number; w: number };
	const cs: C[] = [];
	let wsum = 0;
	for (let gx = -1; gx <= 1; gx++)
		for (let gz = -1; gz <= 1; gz++) {
			const x = 0.8 * gx + (rand() - 0.5) * 0.26;
			const z = 0.52 * gz + (rand() - 0.5) * 0.2;
			const y = 0.5 * (gx * gx - gz * gz) * 0.62 + 0.26 * gx * gz + (rand() - 0.5) * 0.18;
			const th = TAU * rand();
			const u = rand() * 2 - 1;
			const q = Math.sqrt(1 - u * u);
			const w = 0.6 + rand() * 0.9;
			wsum += w;
			cs.push({ c: [x, y, z], ax: [q * Math.cos(th), q * Math.sin(th), u], s: 0.06 + 0.045 * rand(), w });
		}
	const K = cs.length;
	const pick = () => {
		let r = rand() * wsum;
		for (let k = 0; k < K; k++) {
			r -= cs[k].w;
			if (r <= 0) return k;
		}
		return K - 1;
	};
	const mean: V3 = [0, 0, 0];
	for (const c of cs) {
		mean[0] += c.c[0] / K;
		mean[1] += c.c[1] / K;
		mean[2] += c.c[2] / K;
	}
	const n = p.count;
	const nTarget = Math.round(n * 0.14);
	const nOut = Math.round(n * 0.03);
	const shift: V3 = [-0.86, -0.62, -0.5];
	let i = 0;
	for (; i < n - nOut; i++) {
		const target = i < nTarget;
		const k = pick();
		const c = cs[k];
		// a dense core and a thin halo
		const halo = rand() < 0.16;
		const sd = c.s * (halo ? 2.0 : 1);
		const along = gauss() * 1.1;
		const ox = sd * (gauss() + c.ax[0] * along);
		const oy = sd * (gauss() + c.ax[1] * along);
		const oz = sd * (gauss() + c.ax[2] * along);
		const ink = halo ? 0.4 : 0.85;
		if (target) {
			// before: its own small space off to one side — the same structure, not yet aligned
			a.set(
				i,
				shift[0] + 0.3 * (c.c[2] - mean[2]) + 1.1 * ox,
				shift[1] + 0.3 * (c.c[0] - mean[0]) + 1.1 * oy,
				shift[2] + 0.3 * (c.c[1] - mean[1]) + 1.1 * oz,
				ink,
				1,
				0.3,
				k / K
			);
			b.set(i, c.c[0] + 0.5 * ox, c.c[1] + 0.5 * oy, c.c[2] + 0.5 * oz, 0.95, 1, 0.08, k / K);
		} else {
			// before: the clusters have not separated
			a.set(
				i,
				mean[0] + 0.56 * (c.c[0] - mean[0]) + 2.1 * ox + 0.2,
				mean[1] + 0.56 * (c.c[1] - mean[1]) + 2.1 * oy + 0.12,
				mean[2] + 0.56 * (c.c[2] - mean[2]) + 2.1 * oz,
				ink * 0.75,
				0,
				0.45,
				k / K
			);
			b.set(i, c.c[0] + ox, c.c[1] + oy, c.c[2] + oz, ink, 0, 0.14, k / K);
		}
	}
	for (; i < n; i++) {
		const x = gauss() * 0.62;
		const y = gauss() * 0.42;
		const z = gauss() * 0.4;
		a.set(i, x * 0.8 + 0.2, y * 0.8 + 0.12, z * 0.8, 0.3, 0, 0.8, rand());
		b.set(i, x, y, z, 0.3, 0, 0.8, rand());
	}
	return finish([a, b], { ax: 1.25, ay: 0.95, cx: 0, cy: 0 });
}

// --- Molecular chemistry: the C35H36 diamondoid, and the lattice it is a fragment of ----------

function chem(p: FormParams): Form {
	const a = new Dots(p.count);
	const b = new Dots(p.count);
	const rand = rng(37);
	const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-6))) * Math.cos(TAU * rand());
	// Diamond cubic in quarter-cell units. A sites: all even, sum divisible by 4. B = A + (1,1,1).
	const off: V3[] = [
		[1, 1, 1],
		[1, -1, -1],
		[-1, 1, -1],
		[-1, -1, 1]
	];
	const isA = (x: number, y: number, z: number) =>
		(x & 1) === 0 && (y & 1) === 0 && (z & 1) === 0 && (((x + y + z) % 4) + 4) % 4 === 0;
	const isB = (x: number, y: number, z: number) => isA(x - 1, y - 1, z - 1);
	const R = 11;
	const ell: V3 = [11, 8.6, 8.2];
	// orient the lattice: no cube axis points at the viewer
	const cz = Math.cos(0.32);
	const sz = Math.sin(0.32);
	const cx = Math.cos(0.5);
	const sx = Math.sin(0.5);
	const turn = (v: V3): V3 => {
		const x = cz * v[0] - sz * v[1];
		const y = sz * v[0] + cz * v[1];
		return [x, cx * y - sx * v[2], sx * y + cx * v[2]];
	};
	const rho = (v: V3) => {
		const t = turn(v);
		return Math.hypot(t[0] / ell[0], t[1] / ell[1], t[2] / ell[2]);
	};
	type Atom = { q: V3; d2: number; fade: number };
	const atoms: Atom[] = [];
	const index = new Map<string, number>();
	for (let x = -R; x <= R; x++)
		for (let y = -R; y <= R; y++)
			for (let z = -R; z <= R; z++) {
				if (!isA(x, y, z) && !isB(x, y, z)) continue;
				const r = rho([x, y, z]);
				if (r > 1) continue;
				index.set(`${x},${y},${z}`, atoms.length);
				atoms.push({ q: [x, y, z], d2: x * x + y * y + z * z, fade: 1 - smooth(0.62, 1, r) });
			}
	type Bond = { i: number; j: number };
	const bonds: Bond[] = [];
	atoms.forEach((at, i) => {
		if (!isA(at.q[0], at.q[1], at.q[2])) return;
		for (const o of off) {
			const j = index.get(`${at.q[0] + o[0]},${at.q[1] + o[1]},${at.q[2] + o[2]}`);
			if (j !== undefined) bonds.push({ i, j });
		}
	});
	const inMol = (at: Atom) => at.d2 <= 16;
	// what each lattice element is in the molecule: itself (carbon), or a hydrogen (one bond out)
	const HYD = 1.09 / 1.54;
	const s1 = 0.168; // molecule scale, local units per quarter cell
	const s2 = 0.112; // lattice scale
	const rC = 0.4;
	const rH = 0.25;
	// hosts in the molecule for the dots of the outer lattice
	type Host =
		| { kind: 'atom'; c: V3; r: number; ink: number; col: number }
		| { kind: 'bond'; p: V3; q: V3; ink: number };
	const hosts: Host[] = [];
	const hostDir: V3[] = [];
	const addHost = (h: Host) => {
		const c: V3 =
			h.kind === 'atom'
				? h.c
				: [(h.p[0] + h.q[0]) / 2, (h.p[1] + h.q[1]) / 2, (h.p[2] + h.q[2]) / 2];
		const l = Math.hypot(c[0], c[1], c[2]) || 1;
		hostDir.push([c[0] / l, c[1] / l, c[2] / l]);
		hosts.push(h);
	};
	const hydrogenOf = (carbon: Atom, other: Atom): V3 => [
		carbon.q[0] + (other.q[0] - carbon.q[0]) * HYD,
		carbon.q[1] + (other.q[1] - carbon.q[1]) * HYD,
		carbon.q[2] + (other.q[2] - carbon.q[2]) * HYD
	];
	for (const at of atoms) if (inMol(at)) addHost({ kind: 'atom', c: at.q, r: rC, ink: 1, col: 1 });
	for (const bd of bonds) {
		const A = atoms[bd.i];
		const B = atoms[bd.j];
		if (inMol(A) && inMol(B)) addHost({ kind: 'bond', p: A.q, q: B.q, ink: 0.8 });
		else if (inMol(A) !== inMol(B)) {
			const carbon = inMol(A) ? A : B;
			const h = hydrogenOf(carbon, inMol(A) ? B : A);
			addHost({ kind: 'atom', c: h, r: rH, ink: 0.85, col: 0 });
			addHost({ kind: 'bond', p: carbon.q, q: h, ink: 0.7 });
		}
	}
	const onSphere = (c: V3, r0: number): V3 => {
		// mostly the surface, some of the inside: a ball, not a ring
		const r = rand() < 0.7 ? r0 : r0 * Math.cbrt(rand());
		const u = rand() * 2 - 1;
		const ph = TAU * rand();
		const s = Math.sqrt(1 - u * u);
		return [c[0] + r * s * Math.cos(ph), c[1] + r * s * Math.sin(ph), c[2] + r * u];
	};
	const onBond = (pp: V3, qq: V3, r0: number, r1: number): V3 => {
		const len = Math.hypot(qq[0] - pp[0], qq[1] - pp[1], qq[2] - pp[2]);
		const t = (r0 + rand() * (len - r0 - r1)) / len;
		const j = 0.035;
		return [
			pp[0] + (qq[0] - pp[0]) * t + j * gauss(),
			pp[1] + (qq[1] - pp[1]) * t + j * gauss(),
			pp[2] + (qq[2] - pp[2]) * t + j * gauss()
		];
	};
	const onHost = (h: Host): [V3, number, number] =>
		h.kind === 'atom'
			? [onSphere(h.c, h.r), h.ink, h.col]
			: [onBond(h.p, h.q, rC * 0.9, rC * 0.6), h.ink, 0];
	const hostFor = (v: V3): Host => {
		const l = Math.hypot(v[0], v[1], v[2]) || 1;
		let best = 0;
		let score = -Infinity;
		for (let k = 0; k < hosts.length; k++) {
			const d = hostDir[k];
			const sc = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / l + rand() * 0.55;
			if (sc > score) {
				score = sc;
				best = k;
			}
		}
		return hosts[best];
	};
	// share the dots over the lattice's elements
	const wAtom = 1.5;
	let total = 0;
	for (const at of atoms) total += wAtom * (0.25 + 0.75 * at.fade);
	for (const bd of bonds) total += 0.25 + 0.75 * Math.min(atoms[bd.i].fade, atoms[bd.j].fade);
	const n = p.count;
	let i = 0;
	const put = (pa: V3, inkA: number, colA: number, pb: V3, inkB: number, colB: number) => {
		if (i >= n) return;
		const ta = turn(pa);
		const tb = turn(pb);
		a.set(i, ta[0] * s1, ta[1] * s1, ta[2] * s1, inkA, colA, 0, rand());
		b.set(i, tb[0] * s2, tb[1] * s2, tb[2] * s2, inkB, colB, 0, rand());
		i++;
	};
	for (const at of atoms) {
		const m = Math.round((n * wAtom * (0.25 + 0.75 * at.fade)) / total);
		const mol = inMol(at);
		// a lattice carbon one bond outside the molecule is a hydrogen there
		let hyd: V3 | null = null;
		if (!mol) {
			const sign = isA(at.q[0], at.q[1], at.q[2]) ? 1 : -1;
			for (const o of off) {
				const j = index.get(`${at.q[0] + sign * o[0]},${at.q[1] + sign * o[1]},${at.q[2] + sign * o[2]}`);
				if (j !== undefined && inMol(atoms[j])) {
					hyd = hydrogenOf(atoms[j], at);
					break;
				}
			}
		}
		for (let k = 0; k < m; k++) {
			const pb = onSphere(at.q, rC);
			if (mol) put(onSphere(at.q, rC), 1, 1, pb, 0.95, 1);
			else if (hyd && rand() < 0.5) put(onSphere(hyd, rH), 0.85, 0, pb, 0.8 * at.fade, 0);
			else {
				const [pa, ink, col] = onHost(hostFor(at.q));
				put(pa, ink, col, pb, 0.8 * at.fade, 0);
			}
		}
	}
	for (const bd of bonds) {
		const A = atoms[bd.i];
		const B = atoms[bd.j];
		const fade = Math.min(A.fade, B.fade);
		const m = Math.round((n * (0.25 + 0.75 * fade)) / total);
		const both = inMol(A) && inMol(B);
		const edge = inMol(A) !== inMol(B);
		for (let k = 0; k < m; k++) {
			const pb = onBond(A.q, B.q, rC * 0.9, rC * 0.9);
			if (both) put(onBond(A.q, B.q, rC * 0.9, rC * 0.9), 0.8, 0, pb, 0.75, 0.6);
			else if (edge && rand() < 0.5) {
				const carbon = inMol(A) ? A : B;
				const h = hydrogenOf(carbon, inMol(A) ? B : A);
				put(onBond(carbon.q, h, rC * 0.9, rH * 0.9), 0.7, 0, pb, 0.65 * fade, 0);
			} else {
				const mid: V3 = [(A.q[0] + B.q[0]) / 2, (A.q[1] + B.q[1]) / 2, (A.q[2] + B.q[2]) / 2];
				const [pa, ink, col] = onHost(hostFor(mid));
				put(pa, ink, col, pb, 0.65 * fade, 0);
			}
		}
	}
	// rounding leaves a few dots over: they join the central atom
	while (i < n) put(onSphere([0, 0, 0], rC), 1, 1, onSphere([0, 0, 0], rC), 0.95, 1);
	return finish([a, b], { ax: 1.24, ay: 0.98, cx: 0, cy: 0 });
}

// --- Energy systems: flow through a bank of tubes, heat carried off them ----------------------

function energy(p: FormParams): Form {
	const a = new Dots(p.count);
	const b = new Dots(p.count);
	const rand = rng(41);
	const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-6))) * Math.cos(TAU * rand());
	const rad = 0.125;
	const tubes: [number, number][] = [
		[-0.62, -0.46],
		[-0.62, 0.46],
		[0.0, 0.0],
		[0.0, 0.92],
		[0.0, -0.92],
		[0.62, -0.46],
		[0.62, 0.46]
	];
	// uniform stream plus a doublet per tube: u = dψ/dy, v = -dψ/dx
	const vel = (x: number, y: number, out: Float32Array) => {
		let u = 1;
		let v = 0;
		for (const t of tubes) {
			const dx = x - t[0];
			const dy = y - t[1];
			const r2 = Math.max(dx * dx + dy * dy, rad * rad * 0.5);
			const k = (rad * rad) / (r2 * r2);
			u -= k * (dx * dx - dy * dy);
			v -= k * 2 * dx * dy;
		}
		out[0] = u;
		out[1] = v;
	};
	const inside = (x: number, y: number) => {
		for (const t of tubes) {
			const dx = x - t[0];
			const dy = y - t[1];
			if (dx * dx + dy * dy < rad * rad) return true;
		}
		return false;
	};
	const tmp = new Float32Array(2);
	const X0 = -1.3;
	const X1 = 1.3;
	// streamlines
	const lines: Float32Array[] = [];
	const lengths: number[] = [];
	const count = 64;
	const ds = 0.006;
	let totalLen = 0;
	for (let k = 0; k < count; k++) {
		let x = X0;
		let y = -0.96 + (1.92 * (k + 0.5)) / count;
		const pts: number[] = [];
		for (let step = 0; step < 900 && x < X1; step++) {
			if (!inside(x, y)) pts.push(x, y);
			vel(x, y, tmp);
			let l = Math.hypot(tmp[0], tmp[1]) || 1;
			const mx = x + (tmp[0] / l) * ds * 0.5;
			const my = y + (tmp[1] / l) * ds * 0.5;
			vel(mx, my, tmp);
			l = Math.hypot(tmp[0], tmp[1]) || 1;
			x += (tmp[0] / l) * ds;
			y += (tmp[1] / l) * ds;
		}
		lines.push(Float32Array.from(pts));
		lengths.push(pts.length / 2);
		totalLen += pts.length / 2;
	}
	const n = p.count;
	const nHeat = Math.round(n * 0.4);
	const nFlow = n - nHeat;
	const sheets = [0];
	const share = [1];
	let i = 0;
	for (let s = 0; s < sheets.length; s++) {
		for (let k = 0; k < count; k++) {
			const m = Math.round((nFlow * share[s] * lengths[k]) / totalLen);
			const pts = lines[k];
			const len = lengths[k];
			const lr = rand();
			for (let j = 0; j < m && i < nFlow; j++, i++) {
				const f = rand() * (len - 1);
				const i0 = Math.floor(f);
				const t = f - i0;
				const x = pts[i0 * 2] + (pts[i0 * 2 + 2] - pts[i0 * 2]) * t;
				const y = pts[i0 * 2 + 1] + (pts[i0 * 2 + 3] - pts[i0 * 2 + 1]) * t;
				const z = sheets[s] + 0.006 * gauss();
				const fade = smooth(X0, X0 + 0.3, x) * (1 - smooth(X1 - 0.3, X1, x));
				const ink = fade * 0.8;
				a.set(i, x, y, z, ink, 0, 0, (f / len) * 3 + lr);
				b.set(i, x, y, z, ink, 0, 0, (f / len) * 3 + lr);
			}
		}
	}
	for (; i < nFlow; i++) {
		// rounding remainder: a faint dust in the stream
		const x = X0 + rand() * (X1 - X0);
		const y = -0.96 + rand() * 1.92;
		a.set(i, x, y, (rand() - 0.5) * 0.3, 0.05, 0, 0.3, rand());
		b.set(i, x, y, (rand() - 0.5) * 0.3, 0.05, 0, 0.3, rand());
	}
	// heat: starts on the tube walls, is carried downstream and spreads as it goes
	const D = 0.00035;
	const dt = 0.012;
	const sig = Math.sqrt(2 * D * dt);
	for (; i < n; i++) {
		const t = tubes[Math.floor(rand() * tubes.length)];
		const phi = TAU * rand();
		const r0 = rad * (1.012 + 0.03 * Math.abs(gauss()));
		const z = (rand() * 2 - 1) * 0.16;
		let x = t[0] + r0 * Math.cos(phi);
		let y = t[1] + r0 * Math.sin(phi);
		a.set(i, x, y, z, 0.85, 1, 0, phi / TAU);
		const stay = rand() < 0.36;
		const steps = stay ? 0 : Math.round(170 * Math.pow(rand(), 1.2));
		for (let s = 0; s < steps; s++) {
			vel(x, y, tmp);
			const mx = x + tmp[0] * dt * 0.5;
			const my = y + tmp[1] * dt * 0.5;
			vel(mx, my, tmp);
			x += tmp[0] * dt + sig * gauss();
			y += tmp[1] * dt + sig * gauss();
			// the walls do not let it back in
			for (const q of tubes) {
				const dx = x - q[0];
				const dy = y - q[1];
				const d = Math.hypot(dx, dy);
				if (d < rad * 1.02) {
					x = q[0] + (dx / d) * rad * 1.02;
					y = q[1] + (dy / d) * rad * 1.02;
				}
			}
		}
		const age = steps / 170;
		const fade = 1 - smooth(X1 - 0.35, X1 + 0.1, x);
		b.set(i, x, y, z, (stay ? 0.85 : 0.7 - 0.3 * age) * fade, 1, stay ? 0 : 0.1 + 0.2 * age, age * 2);
	}
	return finish([a, b], { ax: 1.3, ay: 0.98, cx: 0, cy: 0 });
}

// --- Numerical simulation: the L-shaped domain, refined toward its re-entrant corner ----------

function mesh(p: FormParams): Form {
	const a = new Dots(p.count);
	const b = new Dots(p.count);
	const rand = rng(53);
	// Right-triangle bisection on a (2^k+1)^2 grid (RTIN). A triangle splits at the midpoint of its
	// hypotenuse; split indicators are propagated upward so the mesh stays conforming.
	const k = 7;
	const size = 1 << k;
	const grid = size + 1;
	const world = (g: number) => (g / size) * 2 - 1;
	const want = new Float32Array(grid * grid);
	const coarse = 0.52;
	const target = (x: number, y: number) => {
		const d = Math.hypot(x, y);
		return Math.min(coarse, Math.max(0.026, 0.42 * Math.pow(d, 0.86)));
	};
	type Tri = [number, number, number, number, number, number];
	const levelsT: Tri[][] = [
		[
			[0, 0, size, size, size, 0],
			[size, size, 0, 0, 0, size]
		]
	];
	for (let l = 0; ; l++) {
		const next: Tri[] = [];
		for (const [ax, ay, bx, by, cx, cy] of levelsT[l]) {
			if (Math.abs(ax - cx) + Math.abs(ay - cy) <= 1) continue;
			const mx = (ax + bx) >> 1;
			const my = (ay + by) >> 1;
			next.push([cx, cy, ax, ay, mx, my], [bx, by, cx, cy, mx, my]);
		}
		if (!next.length) break;
		levelsT.push(next);
	}
	for (let l = levelsT.length - 1; l >= 0; l--) {
		for (const [ax, ay, bx, by, cx, cy] of levelsT[l]) {
			const mx = (ax + bx) >> 1;
			const my = (ay + by) >> 1;
			const hyp = (Math.hypot(bx - ax, by - ay) / size) * 2;
			let e = hyp / target(world(mx), world(my));
			if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1) {
				e = Math.max(e, want[((ay + cy) >> 1) * grid + ((ax + cx) >> 1)], want[((by + cy) >> 1) * grid + ((bx + cx) >> 1)]);
			}
			const id = my * grid + mx;
			if (e > want[id]) want[id] = e;
		}
	}
	const inL = (x: number, y: number) => !(x > 1e-9 && y < -1e-9);
	type Edge = { x0: number; y0: number; x1: number; y1: number; len: number };
	const collect = (uniform: boolean): Edge[] => {
		const seen = new Set<number>();
		const edges: Edge[] = [];
		const edge = (ax: number, ay: number, bx: number, by: number) => {
			const i0 = ay * grid + ax;
			const i1 = by * grid + bx;
			const key = i0 < i1 ? i0 * 20000 + i1 : i1 * 20000 + i0;
			if (seen.has(key)) return;
			seen.add(key);
			const x0 = world(ax);
			const y0 = world(ay);
			const x1 = world(bx);
			const y1 = world(by);
			edges.push({ x0, y0, x1, y1, len: Math.hypot(x1 - x0, y1 - y0) });
		};
		const walk = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => {
			const mx = (ax + bx) >> 1;
			const my = (ay + by) >> 1;
			const hyp = (Math.hypot(bx - ax, by - ay) / size) * 2;
			const split =
				Math.abs(ax - cx) + Math.abs(ay - cy) > 1 &&
				(uniform ? hyp > coarse : want[my * grid + mx] > 1);
			if (split) {
				walk(cx, cy, ax, ay, mx, my);
				walk(bx, by, cx, cy, mx, my);
				return;
			}
			const gx = world((ax + bx + cx) / 3);
			const gy = world((ay + by + cy) / 3);
			if (!inL(gx, gy)) return;
			edge(ax, ay, bx, by);
			edge(bx, by, cx, cy);
			edge(cx, cy, ax, ay);
		};
		walk(0, 0, size, size, size, 0);
		walk(size, size, 0, 0, 0, size);
		return edges;
	};
	const fine = collect(false);
	const rough = collect(true);
	// the singular solution of the Laplace problem on this domain: u = r^(2/3) sin(2θ/3)
	const lift = (x: number, y: number) => {
		const r = Math.hypot(x, y);
		let th = Math.atan2(y, x);
		if (th < 0) th += TAU;
		return 0.82 * Math.pow(r, 2 / 3) * Math.sin((2 * th) / 3);
	};
	const nearest = (x: number, y: number): [number, number] => {
		let best = Infinity;
		let ox = x;
		let oy = y;
		for (const e of rough) {
			const dx = e.x1 - e.x0;
			const dy = e.y1 - e.y0;
			const t = Math.max(0, Math.min(1, ((x - e.x0) * dx + (y - e.y0) * dy) / (e.len * e.len)));
			const px = e.x0 + dx * t;
			const py = e.y0 + dy * t;
			const d = (px - x) * (px - x) + (py - y) * (py - y);
			if (d < best) {
				best = d;
				ox = px;
				oy = py;
			}
		}
		return [ox, oy];
	};
	let total = 0;
	for (const e of fine) total += e.len;
	const n = p.count;
	const base = -0.36;
	let i = 0;
	const place = (e: Edge) => {
		const t = rand();
		const x = e.x0 + (e.x1 - e.x0) * t;
		const y = e.y0 + (e.y1 - e.y0) * t;
		const [qx, qy] = nearest(x, y);
		const fineness = 1 - smooth(0.05, 0.3, e.len);
		// plan (x, y) lies on the floor: x right, the plan's y runs away from the viewer
		a.set(i, qx, base, qy, 0.8, 0, 0, t + e.len * 7);
		b.set(i, x, base + lift(x, y), y, 0.62 + 0.3 * fineness, fineness, 0, t + e.len * 7);
		i++;
	};
	for (const e of fine) {
		const m = Math.floor((n * e.len) / total);
		for (let j = 0; j < m && i < n; j++) place(e);
	}
	while (i < n) place(fine[Math.floor(rand() * fine.length)]);
	return finish([a, b], { ax: 1.28, ay: 0.9, cx: 0, cy: 0.06 });
}

// --- the way the work goes: question → experiment and computation → a system that runs --------

function path(p: FormParams): Form {
	const d = new Dots(p.count);
	const across: Stream = {
		path: [
			[-3.25, 0.2, 0.8],
			[-1.5, 0.32, 0.3],
			[-0.2, -0.34, 0.0],
			[3.9, 0.02, -0.35]
		],
		up: [0, 0.34, -0.94],
		mouth: 0.74,
		thread: 0.02,
		width: 1.25,
		thick: 0.02,
		swell: 0.05,
		bank: 0.9,
		narrow: 0.4,
		open: 0.44,
		s: [0, 1],
		dist: 1.1,
		front: 0.24,
		frontW: 0.26,
		warp: 0.34,
		dust: 0.02,
		freq: 1.7,
		lanes: 40,
		shells: 4,
		ink: 0.8
	};
	const down: Stream = {
		...across,
		path: [
			[0.1, 2.9, 0.6],
			[0.34, 1.5, 0.25],
			[-0.3, 0.3, 0.0],
			[0.05, -3.5, -0.3]
		],
		up: [0.34, 0, -0.94],
		mouth: 0.6,
		width: 1.05,
		warp: 0.3
	};
	stream(d, 0, p.count, p.portrait ? down : across, 67);
	return finish(
		[d],
		p.portrait ? { ax: 0.95, ay: 3.1, cx: 0, cy: 0 } : { ax: 3.45, ay: 0.95, cx: 0, cy: 0 }
	);
}

export function makeForm(id: FormId, p: FormParams): Form {
	switch (id) {
		case 'cloud':
			return cloud(p, false);
		case 'reach':
			return cloud(p, true);
		case 'bayes':
			return bayes(p);
		case 'ml':
			return ml(p);
		case 'chem':
			return chem(p);
		case 'energy':
			return energy(p);
		case 'mesh':
			return mesh(p);
		case 'path':
			return path(p);
	}
}
