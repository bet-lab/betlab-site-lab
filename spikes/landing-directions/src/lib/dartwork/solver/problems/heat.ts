// Steady heat with a loss term: ∇²u − κu = −q. Solved by successive over-relaxation, a few sweeps
// a frame, so a source that moves is followed by a field that has to settle again.
//
// A source holds the cells under it near a target value (a heated or chilled element), which keeps
// the solution within ±1 whatever the layout.

import type { Carry, Glyph, Layout, Probe, Problem, Pt } from '../types.js';

type Source = { x: number; y: number; s: number; r: number };

const OMEGA = 1.6;

export class Heat implements Problem {
	readonly field: Float32Array;
	private beta: Float32Array;
	private target: Float32Array;
	private fixed: Source[];
	private kappa: number;
	private last = { x: -1, y: -1, on: false };

	/** `sources`: positions in units of the open part's half-size, around its centre. */
	constructor(
		private L: Layout,
		sources: [x: number, y: number, s: number][]
	) {
		const n = L.nx * L.ny;
		this.field = new Float32Array(n);
		this.beta = new Float32Array(n);
		this.target = new Float32Array(n);
		const lambda = L.R / 4.2;
		this.kappa = 1 / (lambda * lambda);
		this.fixed = sources.map(([x, y, s]) => ({
			x: L.cx + x * L.R,
			y: L.cy + y * L.R,
			s,
			r: 0.07 * L.R
		}));
	}

	start(carry: Carry) {
		this.field.set(carry.field);
		this.last.on = false;
		this.last.x = -1;
	}

	private stamp(probe: Probe) {
		const { nx, ny, R } = this.L;
		this.beta.fill(0);
		this.target.fill(0);
		const all: Source[] = probe.on
			? [...this.fixed, { x: probe.x, y: probe.y, s: 1, r: 0.085 * R }]
			: this.fixed;
		for (const src of all) {
			const reach = Math.ceil(src.r * 3);
			const i0 = Math.max(1, Math.floor(src.x - reach));
			const i1 = Math.min(nx - 2, Math.ceil(src.x + reach));
			const j0 = Math.max(1, Math.floor(src.y - reach));
			const j1 = Math.min(ny - 2, Math.ceil(src.y + reach));
			for (let j = j0; j <= j1; j++) {
				for (let i = i0; i <= i1; i++) {
					const dx = i + 0.5 - src.x;
					const dy = j + 0.5 - src.y;
					const b = 1.5 * Math.exp(-(dx * dx + dy * dy) / (2 * src.r * src.r));
					const k = j * nx + i;
					// Where two sources overlap the stronger pull wins, weighted.
					this.target[k] = (this.target[k] * this.beta[k] + src.s * b) / (this.beta[k] + b + 1e-9);
					this.beta[k] += b;
				}
			}
		}
	}

	step(_p: number, probe: Probe) {
		if (probe.on !== this.last.on || probe.x !== this.last.x || probe.y !== this.last.y) {
			this.stamp(probe);
			this.last = { ...probe };
		}
		const { nx, ny } = this.L;
		const u = this.field;
		const beta = this.beta;
		const target = this.target;
		const kappa = this.kappa;
		for (let s = 0; s < 4; s++) {
			for (let j = 1; j < ny - 1; j++) {
				let k = j * nx + 1;
				for (let i = 1; i < nx - 1; i++, k++) {
					const b = beta[k];
					const gs = (u[k - 1] + u[k + 1] + u[k - nx] + u[k + nx] + b * target[k]) / (4 + kappa + b);
					u[k] += OMEGA * (gs - u[k]);
				}
			}
		}
	}

	glyphs(_out: Glyph[]) {}

	carry(): Carry {
		const points: Pt[] = this.fixed.map((s) => ({ x: s.x, y: s.y, s: Math.sign(s.s) }));
		return { field: this.field.slice(), points };
	}
}
