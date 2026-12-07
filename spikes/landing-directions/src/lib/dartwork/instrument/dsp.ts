// The computations behind the page. Every line that moves and every number shown comes out of
// these functions, run on the samples of the signal (signal.ts). No DOM here.

import { FS, uniform, type Stream } from './signal.js';

// ---------------------------------------------------------------------------------------------
// Inference: what the record must have been, given only a few of its samples
// (Gaussian-process regression: a slow, large component plus a quick, smaller one)
// ---------------------------------------------------------------------------------------------

const GP = { s1: 0.55, l1: 4.8, s2: 0.42, l2: 0.38, noise: 0.085 };

function kern(r: number): number {
	const a = r / GP.l1;
	const b = r / GP.l2;
	return GP.s1 * GP.s1 * Math.exp(-0.5 * a * a) + GP.s2 * GP.s2 * Math.exp(-0.5 * b * b);
}

export type Posterior = {
	n: number; // clues in use
	obsN: Int32Array; // their sample numbers
	obsY: Float64Array;
	len: number; // the posterior covers the samples n0 .. n0 + len - 1
	n0: number;
	mean: Float64Array;
	sd: Float64Array;
	doubt: number; // average half-width of the 95 % interval over the window
};

/**
 * The answer and how sure it is, over the last `len` samples, from the clues whose rank is below
 * `density`. Candidate clues sit every 4th sample and each has a fixed rank, so raising the
 * density only ever adds clues.
 */
export class Estimator {
	private readonly L: Float64Array;
	private readonly alpha: Float64Array;
	private readonly v: Float64Array;
	private readonly ks: Float64Array;
	private readonly gm: Float64Array;
	private readonly gs: Float64Array;
	private readonly maxObs: number;
	private readonly every: number;
	readonly post: Posterior;

	/** `every`: the posterior is solved at every `every`-th sample and interpolated in between. */
	constructor(maxLen: number, maxObs: number, every = 3) {
		this.maxObs = maxObs;
		this.every = every;
		this.post = {
			n: 0,
			obsN: new Int32Array(maxObs),
			obsY: new Float64Array(maxObs),
			len: 0,
			n0: 0,
			mean: new Float64Array(maxLen),
			sd: new Float64Array(maxLen),
			doubt: 0
		};
		const g = Math.ceil(maxLen / every) + 2;
		this.gm = new Float64Array(g);
		this.gs = new Float64Array(g);
		this.L = new Float64Array(maxObs * maxObs);
		this.alpha = new Float64Array(maxObs);
		this.v = new Float64Array(maxObs);
		this.ks = new Float64Array(maxObs);
	}

	run(stream: Stream, len: number, density: number): Posterior {
		const p = this.post;
		const head = stream.head;
		const first = head - len + 1;
		const m = this.maxObs;
		let n = 0;
		let sum = 0;
		// Newest first, so that when there are more clues than the solver takes the old ones go.
		// A margin before the window keeps the answer from flaring at its left edge.
		for (let c = Math.floor(head / 4) * 4; c >= first - 64 && n < m; c -= 4) {
			if (uniform(c, 7) >= density) continue;
			p.obsN[n] = c;
			n++;
		}
		for (let i = 0, j = n - 1; i < j; i++, j--) {
			const t = p.obsN[i];
			p.obsN[i] = p.obsN[j];
			p.obsN[j] = t;
		}
		for (let i = 0; i < n; i++) {
			p.obsY[i] = stream.at(p.obsN[i]);
			sum += p.obsY[i];
		}
		p.n = n;
		const prior = n ? sum / n : 0;
		p.n0 = first;
		p.len = len;

		const L = this.L;
		for (let i = 0; i < n; i++) {
			for (let j = 0; j <= i; j++) {
				let s = kern((p.obsN[i] - p.obsN[j]) / FS);
				if (i === j) s += GP.noise * GP.noise;
				for (let q = 0; q < j; q++) s -= L[i * m + q] * L[j * m + q];
				L[i * m + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j * m + j];
			}
		}
		const a = this.alpha;
		for (let i = 0; i < n; i++) {
			let s = p.obsY[i] - prior;
			for (let q = 0; q < i; q++) s -= L[i * m + q] * a[q];
			a[i] = s / L[i * m + i];
		}
		for (let i = n - 1; i >= 0; i--) {
			let s = a[i];
			for (let q = i + 1; q < n; q++) s -= L[q * m + i] * a[q];
			a[i] = s / L[i * m + i];
		}
		const k0 = kern(0);
		const ks = this.ks;
		const v = this.v;
		const ev = this.every;
		const g = Math.floor((len - 1) / ev) + 2;
		for (let gi = 0; gi < g; gi++) {
			const tn = first + gi * ev;
			let mu = prior;
			let lo = -1;
			for (let i = 0; i < n; i++) {
				const r = (tn - p.obsN[i]) / FS;
				// Clues further than five long length scales away do not matter.
				ks[i] = Math.abs(r) > 24 ? 0 : kern(r);
				if (lo < 0 && ks[i] !== 0) lo = i;
				mu += ks[i] * a[i];
			}
			let vv = 0;
			if (lo >= 0) {
				for (let i = lo; i < n; i++) {
					let s = ks[i];
					for (let q = lo; q < i; q++) s -= L[i * m + q] * v[q];
					v[i] = s / L[i * m + i];
					vv += v[i] * v[i];
				}
			}
			this.gm[gi] = mu;
			this.gs[gi] = Math.sqrt(Math.max(k0 - vv, 0));
		}
		let acc = 0;
		for (let i = 0; i < len; i++) {
			const f = i / ev;
			const g0 = Math.floor(f);
			const fr = f - g0;
			p.mean[i] = this.gm[g0] * (1 - fr) + this.gm[g0 + 1] * fr;
			p.sd[i] = this.gs[g0] * (1 - fr) + this.gs[g0 + 1] * fr;
			acc += p.sd[i];
		}
		p.doubt = (1.96 * acc) / len;
		return p;
	}
}

// ---------------------------------------------------------------------------------------------
// Learning: a predictor fitted to the record by repeated passes (conjugate gradients on a linear
// autoregressive model), then asked to draw what comes next
// ---------------------------------------------------------------------------------------------

export type LearnerOptions = {
	dec: number; // the model works on every dec-th sample
	lags: number;
	ridge: number;
	passes: number; // conjugate-gradient passes kept (weights after 0 .. passes)
};

export class Learner {
	readonly o: LearnerOptions;
	private readonly G: Float64Array;
	private readonly b: Float64Array;
	private readonly W: Float64Array;
	private readonly r: Float64Array;
	private readonly d: Float64Array;
	private readonly q: Float64Array;
	private readonly w: Float64Array;
	private x = new Float64Array(0);
	private hist = new Float64Array(0);
	private mean = 0;
	private count = 0;
	/** Sample number of the newest sample the model has seen. */
	head = 0;
	/** Mean squared miss on the record after each pass. */
	readonly loss: Float64Array;

	constructor(o: LearnerOptions) {
		this.o = o;
		const p = o.lags;
		this.G = new Float64Array(p * p);
		this.b = new Float64Array(p);
		this.W = new Float64Array((o.passes + 1) * p);
		this.r = new Float64Array(p);
		this.d = new Float64Array(p);
		this.q = new Float64Array(p);
		this.w = new Float64Array(p);
		this.loss = new Float64Array(o.passes + 1);
	}

	/** Fit x[k] ≈ Σ w_j x[k - 1 - j] on the last `train` samples (decimated). */
	fit(stream: Stream, train: number): void {
		const { dec, lags: p, passes, ridge } = this.o;
		const head = Math.floor(stream.head / dec) * dec;
		const nt = Math.floor(train / dec);
		if (this.x.length < nt) this.x = new Float64Array(nt);
		const x = this.x;
		const start = head - (nt - 1) * dec;
		let mean = 0;
		for (let i = 0; i < nt; i++) {
			x[i] = stream.at(start + i * dec);
			mean += x[i];
		}
		mean /= nt;
		for (let i = 0; i < nt; i++) x[i] -= mean;
		this.mean = mean;
		this.count = nt;
		this.head = head;

		const G = this.G;
		const b = this.b;
		G.fill(0);
		b.fill(0);
		let rows = 0;
		let yy = 0;
		for (let k = p; k < nt; k++) {
			const y = x[k];
			yy += y * y;
			rows++;
			for (let i = 0; i < p; i++) {
				const xi = x[k - 1 - i];
				b[i] += xi * y;
				for (let j = 0; j <= i; j++) G[i * p + j] += xi * x[k - 1 - j];
			}
		}
		for (let i = 0; i < p; i++) {
			for (let j = 0; j < i; j++) G[j * p + i] = G[i * p + j];
			G[i * p + i] += ridge * rows;
		}

		const W = this.W;
		const r = this.r;
		const d = this.d;
		const q = this.q;
		W.fill(0, 0, p);
		let rr = 0;
		for (let i = 0; i < p; i++) {
			r[i] = b[i];
			d[i] = b[i];
			rr += r[i] * r[i];
		}
		this.loss[0] = yy / rows;
		for (let s = 1; s <= passes; s++) {
			let dq = 0;
			for (let i = 0; i < p; i++) {
				let a = 0;
				for (let j = 0; j < p; j++) a += G[i * p + j] * d[j];
				q[i] = a;
				dq += d[i] * a;
			}
			const al = dq > 1e-300 ? rr / dq : 0;
			let rr2 = 0;
			let wb = 0;
			let wGw = 0;
			for (let i = 0; i < p; i++) {
				const wi = W[(s - 1) * p + i] + al * d[i];
				W[s * p + i] = wi;
				r[i] -= al * q[i];
				rr2 += r[i] * r[i];
				wb += wi * b[i];
			}
			for (let i = 0; i < p; i++) wGw += W[s * p + i] * (b[i] - r[i]);
			this.loss[s] = Math.max((yy - 2 * wb + wGw) / rows, 0);
			const be = rr > 1e-300 ? rr2 / rr : 0;
			for (let i = 0; i < p; i++) d[i] = r[i] + be * d[i];
			rr = rr2;
		}
	}

	private weights(pass: number): Float64Array {
		const { lags: p, passes } = this.o;
		const s0 = Math.max(0, Math.min(Math.floor(pass), passes));
		const s1 = Math.min(s0 + 1, passes);
		const fr = Math.max(0, Math.min(pass, passes)) - s0;
		const w = this.w;
		const W = this.W;
		for (let i = 0; i < p; i++) w[i] = W[s0 * p + i] * (1 - fr) + W[s1 * p + i] * fr;
		return w;
	}

	/**
	 * Draw the next `count` decimated samples after `head`, each from the ones before it (its own
	 * earlier output included), with the model as it stood after `pass` passes.
	 */
	ahead(pass: number, count: number, out: Float64Array): void {
		const p = this.o.lags;
		const w = this.weights(pass);
		if (this.hist.length < p + count) this.hist = new Float64Array(p + count);
		const h = this.hist;
		const x = this.x;
		const nt = this.count;
		for (let i = 0; i < p; i++) h[i] = x[nt - p + i];
		for (let k = 0; k < count; k++) {
			let y = 0;
			for (let i = 0; i < p; i++) y += w[i] * h[p + k - 1 - i];
			// A half-learned model can run away; the record itself never leaves this range.
			if (y > 2.2) y = 2.2;
			else if (y < -2.2) y = -2.2;
			h[p + k] = y;
			out[k] = y + this.mean;
		}
	}

	/**
	 * What the model expected each of the last `count` decimated samples to be, one step before it
	 * arrived. out[count - 1] is the expectation for the sample at `head`. Reads the record itself, so
	 * it can reach further back than the stretch the model was fitted on.
	 */
	trace(stream: Stream, pass: number, count: number, out: Float64Array): void {
		const { dec, lags: p } = this.o;
		const w = this.weights(pass);
		const need = count + p;
		if (this.hist.length < need) this.hist = new Float64Array(need);
		const h = this.hist;
		const start = this.head - (need - 1) * dec;
		for (let i = 0; i < need; i++) h[i] = stream.at(start + i * dec) - this.mean;
		for (let c = 0; c < count; c++) {
			const k = c + p;
			let y = 0;
			for (let i = 0; i < p; i++) y += w[i] * h[k - 1 - i];
			out[c] = y + this.mean;
		}
	}
}

// ---------------------------------------------------------------------------------------------
// Heat: the record as a temperature at the surface of a solid, conducted into its depth
// (a chain of layers, implicit Euler, one tridiagonal solve per sample)
// ---------------------------------------------------------------------------------------------

export class Conduction {
	readonly layers: number;
	/** rows[k][i]: temperature of layer k at sample n0 + i (layer 0 is the surface itself). */
	readonly rows: Float32Array[];
	/** How strongly each layer is moving: root mean square about its own mean. */
	readonly swing: Float64Array;
	n0 = 0;
	len = 0;
	private readonly T: Float64Array;
	private readonly cp: Float64Array;
	private readonly dp: Float64Array;

	constructor(layers: number, maxLen: number) {
		this.layers = layers;
		this.rows = Array.from({ length: layers }, () => new Float32Array(maxLen));
		this.swing = new Float64Array(layers);
		this.T = new Float64Array(layers);
		this.cp = new Float64Array(layers);
		this.dp = new Float64Array(layers);
	}

	/**
	 * `rate` is the conductance between neighbouring layers over their capacity, in 1/s: the higher
	 * it is, the deeper the surface's movement reaches. The state at the start of the window comes
	 * from running the `lead` samples before it.
	 */
	run(stream: Stream, len: number, rate: number, lead: number): void {
		const K = this.layers;
		const T = this.T;
		const cp = this.cp;
		const dp = this.dp;
		const r = rate / FS;
		const n0 = stream.head - len + 1;
		this.n0 = n0;
		this.len = len;
		let s0 = 0;
		for (let n = n0 - lead; n < n0 - lead + 64; n++) s0 += stream.at(n);
		T.fill(s0 / 64);
		const sum = new Float64Array(K);
		const sq = new Float64Array(K);
		for (let n = n0 - lead; n <= stream.head; n++) {
			const surf = stream.at(n);
			// Unknowns T[1..K-1]; T[0] = surf is given; the last layer is insulated behind.
			// -r T[k-1] + (1 + 2r) T[k] - r T[k+1] = T_old[k]
			for (let k = 1; k < K; k++) {
				const last = k === K - 1;
				const diag = last ? 1 + r : 1 + 2 * r;
				const rhs = T[k] + (k === 1 ? r * surf : 0);
				if (k === 1) {
					cp[k] = last ? 0 : -r / diag;
					dp[k] = rhs / diag;
				} else {
					const den = diag + r * cp[k - 1];
					cp[k] = last ? 0 : -r / den;
					dp[k] = (rhs + r * dp[k - 1]) / den;
				}
			}
			T[0] = surf;
			T[K - 1] = dp[K - 1];
			for (let k = K - 2; k >= 1; k--) T[k] = dp[k] - cp[k] * T[k + 1];
			const i = n - n0;
			if (i >= 0) {
				for (let k = 0; k < K; k++) {
					this.rows[k][i] = T[k];
					sum[k] += T[k];
					sq[k] += T[k] * T[k];
				}
			}
		}
		for (let k = 0; k < K; k++) {
			const mu = sum[k] / len;
			this.swing[k] = Math.sqrt(Math.max(sq[k] / len - mu * mu, 0));
		}
	}
}
