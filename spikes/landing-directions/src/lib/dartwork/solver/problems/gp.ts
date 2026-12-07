// Inference: the solution handed over becomes a truth that can only be read at a few points
// (clues). The field on screen is a draw from a Gaussian-process posterior given those clues:
// where nothing is known it wanders, near a clue it is pinned to the truth. Each new clue leaves
// less room to wander.
//
// The draw is exact (pathwise conditioning): a draw from the prior, corrected by the kernel
// weights that make it pass through the clues.

import type { Carry, Glyph, Layout, Probe, Problem, Pt } from '../types.js';
import { gauss, halton, mulberry32, sample } from '../types.js';

const BASES = 6;
const FEATURES = 20;
const SIGMA = 0.6; // prior standard deviation
const NOISE = 0.02;
const SCROLL_CLUES = 20;
const TAPPED = 10;

type Clue = { x: number; y: number; y0: number; g: Float32Array; ex: Float32Array; ey: Float32Array; e: number };

export class Inference implements Problem {
	readonly field: Float32Array;
	private truth: Float32Array;
	private bases: Float32Array[] = [];
	private phase: number[] = [];
	private rate: number[] = [];
	private len: number;
	private pool: Clue[] = [];
	private tapped: Clue[] = [];
	private live: Clue;
	private shown = 0;
	private rand = mulberry32(97);
	private unsettled = 1;
	private tick = 0;

	constructor(private L: Layout) {
		const { nx, ny } = L;
		this.field = new Float32Array(nx * ny);
		this.truth = new Float32Array(nx * ny);
		this.len = 0.3 * L.R;
		// Prior draws as sums of random plane waves, built from 1-D tables.
		const amp = SIGMA * Math.sqrt(2 / FEATURES);
		const cx = new Float32Array(nx);
		const sx = new Float32Array(nx);
		const cy = new Float32Array(ny);
		const sy = new Float32Array(ny);
		for (let b = 0; b < BASES; b++) {
			const f = new Float32Array(nx * ny);
			for (let m = 0; m < FEATURES; m++) {
				const wx = gauss(this.rand) / this.len;
				const wy = gauss(this.rand) / this.len;
				const ph = this.rand() * Math.PI * 2;
				for (let i = 0; i < nx; i++) {
					cx[i] = Math.cos(wx * (i + 0.5));
					sx[i] = Math.sin(wx * (i + 0.5));
				}
				for (let j = 0; j < ny; j++) {
					cy[j] = amp * Math.cos(wy * (j + 0.5) + ph);
					sy[j] = amp * Math.sin(wy * (j + 0.5) + ph);
				}
				for (let j = 0; j < ny; j++) {
					const c = cy[j];
					const s = sy[j];
					let k = j * nx;
					for (let i = 0; i < nx; i++, k++) f[k] += cx[i] * c - sx[i] * s;
				}
			}
			this.bases.push(f);
		}
		for (let b = 0; b < BASES / 2; b++) {
			this.phase.push(this.rand() * Math.PI * 2);
			this.rate.push(0.34 + 0.21 * b);
		}
		this.live = this.clue(0, 0);
	}

	private clue(x: number, y: number): Clue {
		const { nx, ny } = this.L;
		const c: Clue = {
			x,
			y,
			y0: 0,
			g: new Float32Array(BASES),
			ex: new Float32Array(nx),
			ey: new Float32Array(ny),
			e: NOISE * gauss(this.rand)
		};
		this.aim(c, x, y);
		return c;
	}

	private aim(c: Clue, x: number, y: number) {
		const { nx, ny } = this.L;
		c.x = x;
		c.y = y;
		c.y0 = sample(this.truth, nx, ny, x, y);
		for (let b = 0; b < BASES; b++) c.g[b] = sample(this.bases[b], nx, ny, x, y);
		const inv = 1 / (2 * this.len * this.len);
		for (let i = 0; i < nx; i++) c.ex[i] = SIGMA * Math.exp(-((i + 0.5 - x) ** 2) * inv);
		for (let j = 0; j < ny; j++) c.ey[j] = SIGMA * Math.exp(-((j + 0.5 - y) ** 2) * inv);
	}

	start(carry: Carry) {
		const { L } = this;
		let top = 1e-6;
		for (let k = 0; k < carry.field.length; k++) top = Math.max(top, Math.abs(carry.field[k]));
		const scale = top > 0.05 ? 1 / Math.max(top, 0.6) : 1;
		for (let k = 0; k < carry.field.length; k++) this.truth[k] = carry.field[k] * scale;
		this.pool = [];
		for (let i = 1; i <= SCROLL_CLUES; i++) {
			const x = L.x0 + (0.06 + 0.88 * halton(i + 3, 2)) * (L.x1 - L.x0);
			const y = L.y0 + (0.06 + 0.88 * halton(i + 3, 3)) * (L.y1 - L.y0);
			this.pool.push(this.clue(x, y));
		}
		this.tapped = [];
		this.shown = 0;
	}

	tap(x: number, y: number) {
		if (this.tapped.length >= TAPPED) this.tapped.shift();
		this.tapped.push(this.clue(x, y));
	}

	private active(probe: Probe): Clue[] {
		const list = this.pool.slice(0, this.shown).concat(this.tapped);
		if (probe.on) {
			this.aim(this.live, probe.x, probe.y);
			list.push(this.live);
		}
		return list;
	}

	private kernel(a: Clue, b: Clue): number {
		const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
		return SIGMA * SIGMA * Math.exp(-d2 / (2 * this.len * this.len));
	}

	/** Cholesky factor of K + noise, packed row-major. */
	private factor(list: Clue[]): Float64Array {
		const n = list.length;
		const A = new Float64Array(n * n);
		for (let i = 0; i < n; i++) {
			for (let j = 0; j <= i; j++) {
				let s = this.kernel(list[i], list[j]) + (i === j ? NOISE * NOISE + 1e-6 : 0);
				for (let k = 0; k < j; k++) s -= A[i * n + k] * A[j * n + k];
				A[i * n + j] = i === j ? Math.sqrt(Math.max(s, 1e-9)) : s / A[j * n + j];
			}
		}
		return A;
	}

	private solve(A: Float64Array, n: number, b: Float64Array): Float64Array {
		const x = new Float64Array(n);
		for (let i = 0; i < n; i++) {
			let s = b[i];
			for (let k = 0; k < i; k++) s -= A[i * n + k] * x[k];
			x[i] = s / A[i * n + i];
		}
		for (let i = n - 1; i >= 0; i--) {
			let s = x[i];
			for (let k = i + 1; k < n; k++) s -= A[k * n + i] * x[k];
			x[i] = s / A[i * n + i];
		}
		return x;
	}

	private add(list: Clue[], w: Float64Array) {
		const { nx, ny } = this.L;
		const f = this.field;
		for (let o = 0; o < list.length; o++) {
			const { ex, ey } = list[o];
			const wo = w[o];
			for (let j = 0; j < ny; j++) {
				const wy = wo * ey[j];
				if (Math.abs(wy) < 1e-5) continue;
				let k = j * nx;
				for (let i = 0; i < nx; i++, k++) f[k] += wy * ex[i];
			}
		}
	}

	step(p: number, probe: Probe, t: number) {
		this.shown = Math.round(p * SCROLL_CLUES);
		const list = this.active(probe);
		const n = list.length;
		// The prior draw drifts: three pairs of bases, each pair turning like a clock hand.
		const mix = new Float64Array(BASES);
		const w3 = 1 / Math.sqrt(BASES / 2);
		for (let b = 0; b < BASES / 2; b++) {
			const th = this.phase[b] + this.rate[b] * t;
			mix[2 * b] = w3 * Math.cos(th);
			mix[2 * b + 1] = w3 * Math.sin(th);
		}
		const f = this.field;
		const b0 = this.bases;
		for (let k = 0; k < f.length; k++) {
			f[k] =
				mix[0] * b0[0][k] +
				mix[1] * b0[1][k] +
				mix[2] * b0[2][k] +
				mix[3] * b0[3][k] +
				mix[4] * b0[4][k] +
				mix[5] * b0[5][k];
		}
		if (n === 0) {
			this.unsettled = 1;
			return;
		}
		const A = this.factor(list);
		const rhs = new Float64Array(n);
		for (let o = 0; o < n; o++) {
			let g = 0;
			for (let b = 0; b < BASES; b++) g += mix[b] * list[o].g[b];
			rhs[o] = list[o].y0 - g - list[o].e;
		}
		this.add(list, this.solve(A, n, rhs));
		if (this.tick++ % 6 === 0) this.unsettled = this.spread(list, A);
	}

	/** Mean posterior standard deviation over the box, as a fraction of the prior's. */
	private spread(list: Clue[], A: Float64Array): number {
		const { L } = this;
		const n = list.length;
		const k = new Float64Array(n);
		let sum = 0;
		let m = 0;
		for (let gy = 0; gy < 7; gy++) {
			for (let gx = 0; gx < 9; gx++) {
				const x = L.x0 + ((gx + 0.5) / 9) * (L.x1 - L.x0);
				const y = L.y0 + ((gy + 0.5) / 7) * (L.y1 - L.y0);
				for (let o = 0; o < n; o++) {
					const d2 = (list[o].x - x) ** 2 + (list[o].y - y) ** 2;
					k[o] = SIGMA * SIGMA * Math.exp(-d2 / (2 * this.len * this.len));
				}
				// v = L⁻¹ k, variance = σ² − v·v
				let vv = 0;
				const v = new Float64Array(n);
				for (let i = 0; i < n; i++) {
					let s = k[i];
					for (let q = 0; q < i; q++) s -= A[i * n + q] * v[q];
					v[i] = s / A[i * n + i];
					vv += v[i] * v[i];
				}
				sum += Math.sqrt(Math.max(0, SIGMA * SIGMA - vv)) / SIGMA;
				m++;
			}
		}
		return sum / m;
	}

	get haze(): number {
		return this.unsettled;
	}

	glyphs(out: Glyph[], alpha: number, probe: Probe) {
		for (let i = 0; i < this.shown; i++) out.push({ kind: 'clue', x: this.pool[i].x, y: this.pool[i].y, a: alpha });
		for (const c of this.tapped) out.push({ kind: 'clue', x: c.x, y: c.y, a: alpha });
		if (probe.on) out.push({ kind: 'clue', x: probe.x, y: probe.y, a: alpha * 0.8 });
	}

	/** The posterior mean given the clues placed so far: the best single estimate. */
	carry(): Carry {
		const list = this.pool.slice(0, Math.max(this.shown, 12)).concat(this.tapped);
		const n = list.length;
		const A = this.factor(list);
		const y = new Float64Array(n);
		for (let o = 0; o < n; o++) y[o] = list[o].y0;
		const keep = this.field.slice();
		this.field.fill(0);
		this.add(list, this.solve(A, n, y));
		const mean = this.field.slice();
		this.field.set(keep);
		const points: Pt[] = list.map((c) => ({ x: c.x, y: c.y, s: c.y0 >= 0 ? 1 : -1 }));
		return { field: mean, points };
	}
}
