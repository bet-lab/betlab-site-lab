// The computations the pictures lean on. No DOM here.

import type { Stream } from './signal.js';

// ---------------------------------------------------------------------------------------------
// Learning: a predictor fitted to the record by repeated passes (conjugate gradients on a linear
// autoregressive model). How far it still misses after each pass sets how rough each practice
// loop of the Learning picture is.
// ---------------------------------------------------------------------------------------------

export type LearnerOptions = {
	dec: number; // the model works on every dec-th sample
	lags: number;
	ridge: number;
	passes: number;
};

export class Learner {
	readonly o: LearnerOptions;
	private readonly G: Float64Array;
	private readonly b: Float64Array;
	private readonly w: Float64Array;
	private readonly r: Float64Array;
	private readonly d: Float64Array;
	private readonly q: Float64Array;
	private x = new Float64Array(0);
	/** Mean squared miss on the record after each pass (loss[0]: before any). */
	readonly loss: Float64Array;

	constructor(o: LearnerOptions) {
		this.o = o;
		const p = o.lags;
		this.G = new Float64Array(p * p);
		this.b = new Float64Array(p);
		this.w = new Float64Array(p);
		this.r = new Float64Array(p);
		this.d = new Float64Array(p);
		this.q = new Float64Array(p);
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

		const w = this.w;
		const r = this.r;
		const d = this.d;
		const q = this.q;
		w.fill(0);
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
				w[i] += al * d[i];
				r[i] -= al * q[i];
				rr2 += r[i] * r[i];
				wb += w[i] * b[i];
			}
			for (let i = 0; i < p; i++) wGw += w[i] * (b[i] - r[i]);
			this.loss[s] = Math.max((yy - 2 * wb + wGw) / rows, 0);
			const be = rr > 1e-300 ? rr2 / rr : 0;
			for (let i = 0; i < p; i++) d[i] = r[i] + be * d[i];
			rr = rr2;
		}
	}
}

// ---------------------------------------------------------------------------------------------
// Inference: where a hidden point must be, given a few noisy sightlines toward it
// (weighted least squares over the lines, and the ellipse of doubt that is left)
// ---------------------------------------------------------------------------------------------

export type Fix = {
	x: number;
	z: number;
	/** The ellipse of doubt: half-axes and the direction of the long one. */
	a: number;
	b: number;
	dir: number;
};

/**
 * Sightline i starts at (px[i], pz[i]) and points along angle th[i]; weight[i] is how much it
 * counts (0: not taken yet), sd[i] how far off its angle may be, reach[i] roughly how far away the
 * point is. `cap` bounds the ellipse when the lines barely cross.
 */
export function fix(
	n: number,
	px: Float64Array,
	pz: Float64Array,
	th: Float64Array,
	weight: Float64Array,
	sd: Float64Array,
	reach: Float64Array,
	cap: number,
	out: Fix
): Fix {
	let a11 = 1e-6;
	let a12 = 0;
	let a22 = 1e-6;
	let b1 = 0;
	let b2 = 0;
	for (let i = 0; i < n; i++) {
		if (weight[i] <= 0) continue;
		const nx = -Math.sin(th[i]);
		const nz = Math.cos(th[i]);
		const s = sd[i] * reach[i];
		const w = weight[i] / (s * s);
		const c = nx * px[i] + nz * pz[i];
		a11 += w * nx * nx;
		a12 += w * nx * nz;
		a22 += w * nz * nz;
		b1 += w * nx * c;
		b2 += w * nz * c;
	}
	const det = a11 * a22 - a12 * a12;
	out.x = (a22 * b1 - a12 * b2) / det;
	out.z = (a11 * b2 - a12 * b1) / det;
	// Covariance = inverse of the normal matrix; its eigenvectors are the ellipse's axes.
	const c11 = a22 / det;
	const c12 = -a12 / det;
	const c22 = a11 / det;
	const tr = (c11 + c22) / 2;
	const df = Math.sqrt(Math.max(((c11 - c22) / 2) ** 2 + c12 * c12, 0));
	out.a = Math.min(cap, Math.sqrt(Math.max(tr + df, 0)));
	out.b = Math.min(cap, Math.sqrt(Math.max(tr - df, 0)));
	out.dir = 0.5 * Math.atan2(2 * c12, c11 - c22);
	return out;
}
