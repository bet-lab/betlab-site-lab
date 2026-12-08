// Inference: there is a form here that cannot be seen, only read at a few points (clues). The
// field on screen is a draw from a Gaussian-process posterior given those clues: where nothing is
// known the draw wanders, near a clue it is pinned to the truth. The posterior's own spread is
// computed alongside and handed to the renderer, so what is still unknown shows as drifting haze
// and what the clues have settled stands out sharp. Each new clue clears a little more.
//
// The draw is exact (pathwise conditioning): a draw from the prior, corrected by the kernel
// weights that make it pass through the clues.

import type { Glyph, Layout, Probe, Problem, Region } from '../types.js';
import { gauss, halton, mulberry32, sample } from '../types.js';

const BASES = 6;
const FEATURES = 20;
const SIGMA = 0.55; // prior standard deviation
const NOISE = 0.02;
const SCROLL_CLUES = 26;
const FIRST = 4;
/** Radius of the hidden ring, in units of the region's half-size. */
const RING = 0.62;
/** How much of the draw's wandering is shown where nothing is known. */
const WANDER = 0.45;
const TAPPED = 8;
/** The spread is computed on a coarse grid of this many cells a side, then read smoothly. */
const COARSE = 4;

type Clue = {
	x: number;
	y: number;
	y0: number;
	g: Float32Array;
	ex: Float32Array;
	ey: Float32Array;
	e: number;
	born: number;
};

export class Reveal implements Problem {
	readonly field: Float32Array;
	readonly soft: Float32Array;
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
	private tick = 0;
	private now = 0;
	private cw: number;
	private ch: number;
	private coarse: Float32Array;

	constructor(
		private L: Layout,
		private region: Region
	) {
		const { nx, ny } = L;
		this.field = new Float32Array(nx * ny);
		this.soft = new Float32Array(nx * ny).fill(1);
		this.truth = new Float32Array(nx * ny);
		this.cw = Math.ceil(nx / COARSE) + 1;
		this.ch = Math.ceil(ny / COARSE) + 1;
		this.coarse = new Float32Array(this.cw * this.ch).fill(1);
		const R = region.R;
		this.len = 0.24 * R;

		// The hidden form: one clean ring, and nothing anywhere else.
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) {
				const r = Math.hypot(i + 0.5 - region.cx, j + 0.5 - region.cy) / R;
				this.truth[j * nx + i] = 0.9 * Math.exp(-(((r - RING) / 0.17) ** 2));
			}
		}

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
			this.rate.push(0.3 + 0.19 * b);
		}

		// Clues: two on the ring, then one off it, going round, so the ring is found a stretch at a
		// time and the ground beside it is settled as it goes. The rest fill in what is left.
		const spots: [number, number][] = [];
		const around = 12;
		const off: [number, number][] = [[0, 0]];
		for (let i = 0; i < 5; i++) {
			const th = -2.1 + (i + 0.5) * ((2 * Math.PI) / 5);
			off.push(i % 2 ? [0.26 * Math.cos(th), 0.26 * Math.sin(th)] : [1.02 * Math.cos(th), 1.02 * Math.sin(th)]);
		}
		for (let i = 0; i < around; i++) {
			const th = -2.5 + i * ((2 * Math.PI) / around);
			spots.push([RING * Math.cos(th), RING * Math.sin(th)]);
			if (i % 2 === 1) spots.push(off[(i - 1) / 2]);
		}
		for (let i = 1; spots.length < SCROLL_CLUES; i++) {
			const x = -1.2 + 2.4 * halton(i + 5, 2);
			const y = -1.2 + 2.4 * halton(i + 5, 3);
			if (spots.every(([sx0, sy0]) => (sx0 - x) ** 2 + (sy0 - y) ** 2 > 0.3 ** 2)) spots.push([x, y]);
			if (i > 400) break;
		}
		for (const [x, y] of spots) this.pool.push(this.clue(region.cx + x * R, region.cy + y * R));
		this.live = this.clue(0, 0);
	}

	enter() {
		this.shown = 0;
		this.tapped = [];
		for (const c of this.pool) c.born = -1;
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
			e: NOISE * gauss(this.rand),
			born: -1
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

	tap(x: number, y: number) {
		if (this.tapped.length >= TAPPED) this.tapped.shift();
		const c = this.clue(x, y);
		c.born = this.now;
		this.tapped.push(c);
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
		this.now = t;
		// Slowly at first: half way through, a third of the ring is still open.
		const want = FIRST + Math.round(Math.pow(p, 1.4) * (SCROLL_CLUES - FIRST));
		for (let i = 0; i < want; i++) if (this.pool[i].born < 0) this.pool[i].born = t - (i < this.shown || this.shown === 0 ? 2 : 0);
		for (let i = want; i < SCROLL_CLUES; i++) this.pool[i].born = -1;
		this.shown = want;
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
		// The draw is the posterior mean plus a deviation; the deviation is shown at part strength,
		// so what is known stands clear of what is only wandering.
		for (let k = 0; k < f.length; k++) {
			f[k] =
				WANDER *
				(mix[0] * b0[0][k] +
					mix[1] * b0[1][k] +
					mix[2] * b0[2][k] +
					mix[3] * b0[3][k] +
					mix[4] * b0[4][k] +
					mix[5] * b0[5][k]);
		}
		if (n === 0) {
			this.soft.fill(1);
			return;
		}
		const A = this.factor(list);
		const rhs = new Float64Array(n);
		for (let o = 0; o < n; o++) {
			let g = 0;
			for (let b = 0; b < BASES; b++) g += mix[b] * list[o].g[b];
			rhs[o] = list[o].y0 - WANDER * (g + list[o].e);
		}
		this.add(list, this.solve(A, n, rhs));
		// The spread costs more than the draw, so it is refreshed in thirds.
		this.spread(list, A, this.tick++ % 3);
	}

	/** Posterior standard deviation as a fraction of the prior's, on the coarse grid, then per cell. */
	private spread(list: Clue[], A: Float64Array, third: number) {
		const { cw, ch, coarse, len } = this;
		const { nx, ny } = this.L;
		const n = list.length;
		const k = new Float64Array(n);
		const v = new Float64Array(n);
		const inv = 1 / (2 * len * len);
		const cut = (3.2 * len) ** 2;
		for (let cj = third; cj < ch; cj += 3) {
			const y = cj * COARSE;
			for (let ci = 0; ci < cw; ci++) {
				const x = ci * COARSE;
				let near = false;
				for (let o = 0; o < n; o++) {
					const d2 = (list[o].x - x) ** 2 + (list[o].y - y) ** 2;
					k[o] = d2 < cut ? SIGMA * SIGMA * Math.exp(-d2 * inv) : 0;
					if (d2 < cut) near = true;
				}
				let s = 1;
				if (near) {
					// v = L⁻¹ k, variance = σ² − v·v
					let vv = 0;
					for (let i = 0; i < n; i++) {
						let acc = k[i];
						for (let q = 0; q < i; q++) acc -= A[i * n + q] * v[q];
						v[i] = acc / A[i * n + i];
						vv += v[i] * v[i];
					}
					s = Math.sqrt(Math.max(0, SIGMA * SIGMA - vv)) / SIGMA;
				}
				const m = cj * cw + ci;
				coarse[m] += (s - coarse[m]) * 0.5;
			}
		}
		const soft = this.soft;
		for (let j = 0; j < ny; j++) {
			const fy = (j + 0.5) / COARSE;
			const j0 = Math.min(ch - 2, fy | 0);
			const ty = fy - j0;
			for (let i = 0; i < nx; i++) {
				const fx = (i + 0.5) / COARSE;
				const i0 = Math.min(cw - 2, fx | 0);
				const tx = fx - i0;
				const m = j0 * cw + i0;
				const s =
					(coarse[m] * (1 - tx) + coarse[m + 1] * tx) * (1 - ty) +
					(coarse[m + cw] * (1 - tx) + coarse[m + cw + 1] * tx) * ty;
				// Haze only where the answer is really open; a nearly settled place already reads sharp.
				const c = (s - 0.28) / 0.6;
				soft[j * nx + i] = c < 0 ? 0 : c > 1 ? 1 : c;
			}
		}
	}

	glyphs(out: Glyph[], probe: Probe) {
		for (let i = 0; i < this.shown; i++) {
			const c = this.pool[i];
			out.push({ kind: 'clue', x: c.x, y: c.y, a: 1, age: this.now - c.born });
		}
		for (const c of this.tapped) out.push({ kind: 'clue', x: c.x, y: c.y, a: 1, age: this.now - c.born });
		if (probe.on) out.push({ kind: 'clue', x: probe.x, y: probe.y, a: 0.85, age: 9 });
	}
}
