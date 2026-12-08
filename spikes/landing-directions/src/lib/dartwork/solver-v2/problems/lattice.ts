// Molecules: a sheet of two kinds of atoms bonded in a honeycomb, with a few missing so the sheet
// has pores. Each atom is a mass on springs to its bonded neighbours (and, more weakly, to the
// next ring out, which is what keeps a honeycomb stiff), moving under Langevin dynamics: friction
// plus a random kick whose size is the temperature. Hot, the sheet shakes and its bonds strain;
// as it cools the atoms come to rest on the lattice. The field is the atoms' smeared charge.

import type { Glyph, Layout, Probe, Problem, Region, Stage } from '../types.js';
import { gauss, mulberry32 } from '../types.js';
import { maskAt } from '../scenes.js';

const K1 = 0.3; // bond stiffness
const K2 = 0.07; // next-ring stiffness
const K0 = 0.012; // tether to the atom's own site
const FRICTION = 0.07;
const DT = 0.16;
const STEPS = 6;

export class Lattice implements Problem {
	readonly field: Float32Array;
	private n = 0;
	private px: Float64Array;
	private py: Float64Array;
	private hx: Float64Array;
	private hy: Float64Array;
	private ux: Float64Array;
	private uy: Float64Array;
	private fx: Float64Array;
	private fy: Float64Array;
	private kind: Int8Array;
	/** Bonds, then next-ring pairs: i, j, i, j, … */
	private bonds: Int32Array;
	private seconds: Int32Array;
	/** Bond length in cells. */
	private a: number;
	private cool = 0;
	private rand = mulberry32(41);

	constructor(
		private L: Layout,
		region: Region,
		stage: Stage
	) {
		const { nx, ny, h, W, portrait } = L;
		this.field = new Float32Array(nx * ny);
		const a = (this.a = Math.min(72, Math.max(46, W * 0.048)) / h);
		// Honeycomb sites: two atoms per cell of a triangular lattice, turned a little off the axes.
		const turn = 0.16;
		const ct = Math.cos(turn);
		const st = Math.sin(turn);
		const e1x = Math.sqrt(3) * a;
		const e2x = (Math.sqrt(3) / 2) * a;
		const e2y = 1.5 * a;
		const span = Math.ceil(Math.max(nx, ny) / a) + 2;
		const xs: number[] = [];
		const ys: number[] = [];
		const ks: number[] = [];
		const gaps = mulberry32(portrait ? 19 : 23);
		for (let m = -span; m <= span; m++) {
			for (let q = -span; q <= span; q++) {
				for (let b = 0; b < 2; b++) {
					const lx = q * e1x + m * e2x;
					const ly = m * e2y + b * a;
					const x = region.cx + lx * ct - ly * st;
					const y = region.cy + lx * st + ly * ct;
					if (x < -a || x > nx + a || y < -a || y > ny + a) continue;
					// Only where the sheet shows at all.
					if (maskAt(stage, portrait, x * h, y * h) < 0.02) continue;
					// A few sites are left empty: pores.
					if (gaps() < 0.045) continue;
					xs.push(x);
					ys.push(y);
					ks.push(b ? -1 : 1);
				}
			}
		}
		const n = (this.n = xs.length);
		this.hx = Float64Array.from(xs);
		this.hy = Float64Array.from(ys);
		this.kind = Int8Array.from(ks);
		this.px = new Float64Array(n);
		this.py = new Float64Array(n);
		this.ux = new Float64Array(n);
		this.uy = new Float64Array(n);
		this.fx = new Float64Array(n);
		this.fy = new Float64Array(n);
		const bonds: number[] = [];
		const seconds: number[] = [];
		for (let i = 0; i < n; i++) {
			for (let j = i + 1; j < n; j++) {
				const d = Math.hypot(xs[i] - xs[j], ys[i] - ys[j]);
				if (d < 1.2 * a) bonds.push(i, j);
				else if (d < 1.9 * a) seconds.push(i, j);
			}
		}
		this.bonds = Int32Array.from(bonds);
		this.seconds = Int32Array.from(seconds);
		this.scatter();
	}

	/** Start hot: every atom knocked off its site. */
	private scatter() {
		const { n, a, rand } = this;
		for (let i = 0; i < n; i++) {
			this.px[i] = this.hx[i] + 0.34 * a * gauss(rand);
			this.py[i] = this.hy[i] + 0.34 * a * gauss(rand);
			this.ux[i] = 0;
			this.uy[i] = 0;
		}
		this.paint({ x: 0, y: 0, on: false });
	}

	enter() {
		this.scatter();
	}

	private springs(pairs: Int32Array, k: number, rest: number) {
		const { px, py, fx, fy } = this;
		for (let b = 0; b < pairs.length; b += 2) {
			const i = pairs[b];
			const j = pairs[b + 1];
			const dx = px[j] - px[i];
			const dy = py[j] - py[i];
			const r = Math.sqrt(dx * dx + dy * dy) + 1e-9;
			const f = (k * (r - rest)) / r;
			fx[i] += f * dx;
			fy[i] += f * dy;
			fx[j] -= f * dx;
			fy[j] -= f * dy;
		}
	}

	step(p: number, probe: Probe) {
		const { n, px, py, hx, hy, ux, uy, fx, fy, a, rand } = this;
		const cool = (this.cool = p * p * (3 - 2 * p));
		// Temperature in units where a bond stretched by its own length stores 0.5 K1 a².
		const temperature = K1 * a * a * (0.085 * (1 - cool) * (1 - cool) + 0.0006);
		const kick = Math.sqrt(2 * FRICTION * temperature * DT);
		const reach2 = (2.2 * a) ** 2;
		for (let s = 0; s < STEPS; s++) {
			for (let i = 0; i < n; i++) {
				fx[i] = -K0 * (px[i] - hx[i]);
				fy[i] = -K0 * (py[i] - hy[i]);
			}
			this.springs(this.bonds, K1, a);
			this.springs(this.seconds, K2, Math.sqrt(3) * a);
			if (probe.on) {
				// The pointer pushes the atoms near it aside.
				for (let i = 0; i < n; i++) {
					const dx = px[i] - probe.x;
					const dy = py[i] - probe.y;
					const d2 = dx * dx + dy * dy;
					if (d2 > reach2) continue;
					const push = (0.5 * a * Math.exp(-d2 / (0.9 * a * a))) / (Math.sqrt(d2) + 0.3 * a);
					fx[i] += push * dx;
					fy[i] += push * dy;
				}
			}
			for (let i = 0; i < n; i++) {
				ux[i] += (fx[i] - FRICTION * ux[i]) * DT + kick * gauss(rand);
				uy[i] += (fy[i] - FRICTION * uy[i]) * DT + kick * gauss(rand);
				px[i] += ux[i] * DT;
				py[i] += uy[i] * DT;
			}
		}
		this.paint(probe);
	}

	private paint(_probe: Probe) {
		const { L, a, n, field, px, py, kind } = this;
		const { nx, ny } = L;
		const s = 0.3 * a;
		const reach = Math.ceil(3 * s);
		const inv = 1 / (2 * s * s);
		field.fill(0);
		for (let m = 0; m < n; m++) {
			const x = px[m];
			const y = py[m];
			const q = kind[m];
			const i0 = Math.max(0, Math.floor(x - reach));
			const i1 = Math.min(nx - 1, Math.ceil(x + reach));
			const j0 = Math.max(0, Math.floor(y - reach));
			const j1 = Math.min(ny - 1, Math.ceil(y + reach));
			for (let j = j0; j <= j1; j++) {
				const dy = j + 0.5 - y;
				const ey = q * Math.exp(-dy * dy * inv);
				for (let i = i0; i <= i1; i++) {
					const dx = i + 0.5 - x;
					field[j * nx + i] += ey * Math.exp(-dx * dx * inv);
				}
			}
		}
	}

	glyphs(out: Glyph[]) {
		const { px, py, bonds, a, cool } = this;
		// A bond shows as far as it is near its own length: strained bonds go dark.
		for (let b = 0; b < bonds.length; b += 2) {
			const i = bonds[b];
			const j = bonds[b + 1];
			const strain = Math.abs(Math.hypot(px[j] - px[i], py[j] - py[i]) / a - 1);
			const alpha = Math.max(0, 1 - strain * 3.2) * (0.35 + 0.65 * cool);
			if (alpha <= 0.02) continue;
			// Stop short of the atoms, so each keeps its own light.
			const x1 = px[i] + (px[j] - px[i]) * 0.2;
			const y1 = py[i] + (py[j] - py[i]) * 0.2;
			const x2 = px[i] + (px[j] - px[i]) * 0.8;
			const y2 = py[i] + (py[j] - py[i]) * 0.8;
			out.push({ kind: 'bond', x: x1, y: y1, x2, y2, a: alpha });
		}
		for (let i = 0; i < this.n; i++) out.push({ kind: 'atom', x: px[i], y: py[i], s: this.kind[i], a: 0.9 });
	}
}
