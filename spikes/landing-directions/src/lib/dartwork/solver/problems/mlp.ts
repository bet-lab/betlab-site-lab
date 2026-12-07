// Learning: a small network (2 → 16 → 16 → 1) is trained, a few gradient steps a frame, to tell
// the warm side of the field from the cool side using only the samples on screen. The field shown
// is the network's own answer at every cell, so the shape is seen taking form as it trains.
//
// It starts from the solution handed over (a short fit to it), not from noise.

import type { Carry, Glyph, Layout, Probe, Problem, Pt } from '../types.js';
import { gauss, halton, mulberry32, sample } from '../types.js';

const H = 16;
const POOL = 64;
const FIRST = 10;
const TAPPED = 8;
const WARM_STEPS = 240;

// Parameter layout: W1 (H×2), b1 (H), W2 (H×H), b2 (H), w3 (H), b3 (1)
const O_W1 = 0;
const O_B1 = O_W1 + 2 * H;
const O_W2 = O_B1 + H;
const O_B2 = O_W2 + H * H;
const O_W3 = O_B2 + H;
const O_B3 = O_W3 + H;
const SIZE = O_B3 + 1;

const act = (x: number) => x / Math.sqrt(1 + x * x);
const dact = (x: number) => {
	const d = 1 + x * x;
	return 1 / (d * Math.sqrt(d));
};

// What is drawn: the output compressed, so that sure regions still show how sure they are.
const shown = (z: number) => 0.3 * Math.sign(z) * Math.log1p(1.5 * Math.abs(z));

export class Learning implements Problem {
	readonly field: Float32Array;
	private truth: Float32Array;
	private theta = new Float64Array(SIZE);
	private grad = new Float64Array(SIZE);
	private m1 = new Float64Array(SIZE);
	private m2 = new Float64Array(SIZE);
	private steps = 0;
	private warm = 0;
	private pool: Pt[] = [];
	private tapped: Pt[] = [];
	private shown = FIRST;
	private rand = mulberry32(7);
	private z1 = new Float64Array(H);
	private a1 = new Float64Array(H);
	private z2 = new Float64Array(H);
	private a2 = new Float64Array(H);
	private d2 = new Float64Array(H);
	private half: Float32Array;
	private hx: number;
	private hy: number;
	private fit: { x: number; y: number; t: number }[] = [];

	constructor(private L: Layout) {
		this.field = new Float32Array(L.nx * L.ny);
		this.truth = new Float32Array(L.nx * L.ny);
		this.hx = L.nx >> 1;
		this.hy = L.ny >> 1;
		this.half = new Float32Array(this.hx * this.hy);
	}

	private u(x: number) {
		return (x - this.L.cx) / this.L.R;
	}
	private v(y: number) {
		return (y - this.L.cy) / this.L.R;
	}

	start(carry: Carry) {
		const { L, rand, theta } = this;
		this.truth.set(carry.field);
		for (let i = 0; i < SIZE; i++) theta[i] = 0;
		for (let i = O_W1; i < O_B1; i++) theta[i] = gauss(rand) * 1.1;
		for (let i = O_B1; i < O_W2; i++) theta[i] = gauss(rand) * 0.6;
		for (let i = O_W2; i < O_B2; i++) theta[i] = gauss(rand) / Math.sqrt(H);
		for (let i = O_W3; i < O_B3; i++) theta[i] = gauss(rand) / Math.sqrt(H);
		this.m1.fill(0);
		this.m2.fill(0);
		this.steps = 0;
		this.warm = WARM_STEPS;
		this.tapped = [];

		// Samples: evenly spread points, each labelled by the side of the truth it falls on.
		const raw: { x: number; y: number; f: number }[] = [];
		for (let i = 1; i <= POOL; i++) {
			const x = L.x0 + (0.04 + 0.92 * halton(i + 11, 2)) * (L.x1 - L.x0);
			const y = L.y0 + (0.04 + 0.92 * halton(i + 11, 3)) * (L.y1 - L.y0);
			raw.push({ x, y, f: sample(this.truth, L.nx, L.ny, x, y) });
		}
		// Split at zero unless that leaves one side nearly empty; then split at the median.
		const pos = raw.filter((r) => r.f > 0).length;
		let cut = 0;
		if (pos < POOL * 0.25 || pos > POOL * 0.75) {
			const sorted = raw.map((r) => r.f).sort((a, b) => a - b);
			cut = sorted[POOL >> 1];
		}
		this.pool = raw.map((r) => ({ x: r.x, y: r.y, s: r.f > cut ? 1 : -1 }));
		this.fit = [];
		let top = 1e-6;
		for (let k = 0; k < this.truth.length; k++) top = Math.max(top, Math.abs(this.truth[k] - cut));
		for (let i = 0; i < 220; i++) {
			const x = L.x0 + (-0.15 + 1.3 * rand()) * (L.x1 - L.x0);
			const y = L.y0 + (-0.15 + 1.3 * rand()) * (L.y1 - L.y0);
			const t = Math.max(-1, Math.min(1, (2.4 * (sample(this.truth, L.nx, L.ny, x, y) - cut)) / top));
			this.fit.push({ x: this.u(x), y: this.v(y), t });
		}
		this.field.set(carry.field);
	}

	tap(x: number, y: number) {
		if (this.tapped.length >= TAPPED) this.tapped.shift();
		this.tapped.push({ x, y, s: 1 });
	}

	private forward(x: number, y: number): number {
		const { theta, z1, a1, z2, a2 } = this;
		for (let h = 0; h < H; h++) {
			z1[h] = theta[O_W1 + 2 * h] * x + theta[O_W1 + 2 * h + 1] * y + theta[O_B1 + h];
			a1[h] = act(z1[h]);
		}
		let out = theta[O_B3];
		for (let h = 0; h < H; h++) {
			let s = theta[O_B2 + h];
			const row = O_W2 + h * H;
			for (let g = 0; g < H; g++) s += theta[row + g] * a1[g];
			z2[h] = s;
			a2[h] = act(s);
			out += theta[O_W3 + h] * a2[h];
		}
		return out;
	}

	/** Add the gradient for one point, given dLoss/dOutput. */
	private backward(x: number, y: number, dz: number) {
		const { theta, grad, z1, a1, z2, a2, d2 } = this;
		grad[O_B3] += dz;
		for (let h = 0; h < H; h++) {
			grad[O_W3 + h] += dz * a2[h];
			d2[h] = dz * theta[O_W3 + h] * dact(z2[h]);
		}
		for (let g = 0; g < H; g++) {
			let s = 0;
			for (let h = 0; h < H; h++) s += d2[h] * theta[O_W2 + h * H + g];
			const d1 = s * dact(z1[g]);
			grad[O_W1 + 2 * g] += d1 * x;
			grad[O_W1 + 2 * g + 1] += d1 * y;
			grad[O_B1 + g] += d1;
		}
		for (let h = 0; h < H; h++) {
			grad[O_B2 + h] += d2[h];
			const row = O_W2 + h * H;
			for (let g = 0; g < H; g++) grad[row + g] += d2[h] * a1[g];
		}
	}

	private adam(rate: number, n: number) {
		const { theta, grad, m1, m2 } = this;
		this.steps++;
		const c1 = 1 - 0.9 ** this.steps;
		const c2 = 1 - 0.999 ** this.steps;
		for (let i = 0; i < SIZE; i++) {
			const g = grad[i] / n + 1e-4 * theta[i];
			m1[i] = 0.9 * m1[i] + 0.1 * g;
			m2[i] = 0.999 * m2[i] + 0.001 * g * g;
			theta[i] -= (rate * (m1[i] / c1)) / (Math.sqrt(m2[i] / c2) + 1e-8);
			grad[i] = 0;
		}
	}

	step(p: number, probe: Probe) {
		this.shown = FIRST + Math.round(p * (POOL - FIRST));
		if (this.warm > 0) {
			// Start from the solution handed over: fit the squashed output to it.
			for (let s = 0; s < 8 && this.warm > 0; s++, this.warm--) {
				for (const q of this.fit) {
					const z = this.forward(q.x, q.y);
					this.backward(q.x, q.y, 2 * (act(z) - q.t) * dact(z));
				}
				this.adam(0.02, this.fit.length);
			}
		} else {
			const batch: Pt[] = this.pool.slice(0, this.shown).concat(this.tapped);
			if (probe.on) batch.push({ x: probe.x, y: probe.y, s: 1 });
			for (let s = 0; s < 4; s++) {
				for (const q of batch) {
					const x = this.u(q.x);
					const y = this.v(q.y);
					const z = this.forward(x, y);
					// Logistic loss log(1 + e^(−s z)).
					this.backward(x, y, -q.s / (1 + Math.exp(q.s * z)));
				}
				this.adam(0.012, batch.length);
			}
		}
		this.paint();
	}

	private paint() {
		const { L, hx, hy, half, field } = this;
		for (let j = 0; j < hy; j++) {
			const y = this.v(2 * j + 1);
			for (let i = 0; i < hx; i++) half[j * hx + i] = shown(this.forward(this.u(2 * i + 1), y));
		}
		// The network is evaluated on every other cell and interpolated to the rest.
		const { nx, ny } = L;
		for (let j = 0; j < ny; j++) {
			const fy = Math.min(hy - 1.001, Math.max(0, (j - 0.5) / 2));
			const j0 = fy | 0;
			const ty = fy - j0;
			for (let i = 0; i < nx; i++) {
				const fx = Math.min(hx - 1.001, Math.max(0, (i - 0.5) / 2));
				const i0 = fx | 0;
				const tx = fx - i0;
				const m = j0 * hx + i0;
				field[j * nx + i] =
					(half[m] * (1 - tx) + half[m + 1] * tx) * (1 - ty) +
					(half[m + hx] * (1 - tx) + half[m + hx + 1] * tx) * ty;
			}
		}
	}

	glyphs(out: Glyph[], alpha: number, probe: Probe) {
		for (let i = 0; i < this.shown; i++) {
			const q = this.pool[i];
			out.push({ kind: 'sample', x: q.x, y: q.y, s: q.s, a: alpha });
		}
		for (const q of this.tapped) out.push({ kind: 'sample', x: q.x, y: q.y, s: 1, a: alpha });
		if (probe.on) out.push({ kind: 'sample', x: probe.x, y: probe.y, s: 1, a: alpha * 0.8 });
	}

	carry(): Carry {
		return { field: this.field.slice(), points: this.pool.slice(0, this.shown).map((q) => ({ ...q })) };
	}
}
