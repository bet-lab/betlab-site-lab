// A small incompressible flow over a scene's open air, with the buildings as solid cells
// (stable fluids: semi-Lagrangian advection, a pressure projection, vorticity confinement and
// a buoyant temperature). Units are grid cells and steps; the scene decides what they look like.
import { grids } from '../geo.js';

export type Grid = { w: number; h: number; solid: Uint8Array };

/** The solid cells of a scene frame, unpacked from the run lengths in geo.ts. */
export const gridOf = (key: string): Grid => {
	const g = grids[key];
	const solid = new Uint8Array(g.w * g.h);
	g.rows.split('|').forEach((row, j) => {
		let i = 0;
		let on = false;
		for (const n of row.split('.').map(Number)) {
			if (on) solid.fill(1, j * g.w + i, j * g.w + i + n);
			i += n;
			on = !on;
		}
	});
	return { w: g.w, h: g.h, solid };
};

export type FlowSettings = {
	/** inflow speed at the top of the left edge, cells per step */
	wind: number;
	/** how strongly warm air rises */
	buoyancy: number;
	/** vorticity confinement: keeps the eddies the coarse grid would smear out */
	swirl: number;
	/** the share of the temperature lost to the surroundings each step */
	cooling: number;
	/** pressure iterations */
	iterations: number;
};

export class Flow {
	readonly w: number;
	readonly h: number;
	readonly solid: Uint8Array;
	u: Float32Array;
	v: Float32Array;
	T: Float32Array;
	private u0: Float32Array;
	private v0: Float32Array;
	private T0: Float32Array;
	private p: Float32Array;
	private div: Float32Array;
	private curl: Float32Array;
	/** for each column, the open rows at the left edge get the wind */
	private inflow: number[];
	constructor(
		grid: Grid,
		public s: FlowSettings
	) {
		this.w = grid.w;
		this.h = grid.h;
		this.solid = grid.solid;
		const n = this.w * this.h;
		this.u = new Float32Array(n);
		this.v = new Float32Array(n);
		this.T = new Float32Array(n);
		this.u0 = new Float32Array(n);
		this.v0 = new Float32Array(n);
		this.T0 = new Float32Array(n);
		this.p = new Float32Array(n);
		this.div = new Float32Array(n);
		this.curl = new Float32Array(n);
		this.inflow = [];
		for (let j = 0; j < this.h; j++) if (!this.solid[j * this.w]) this.inflow.push(j);
		// start from the wind already blowing over the open air
		for (let j = 0; j < this.h; j++)
			for (let i = 0; i < this.w; i++) {
				const k = j * this.w + i;
				if (!this.solid[k]) this.u[k] = this.profile(j);
			}
	}

	/** the wind gets stronger with height, as over a city */
	profile(j: number) {
		return this.s.wind * (0.55 + 0.45 * (1 - j / this.h));
	}

	isOpen(x: number, y: number) {
		const i = x | 0;
		const j = y | 0;
		if (i < 0 || j < 0 || i >= this.w || j >= this.h) return false;
		return !this.solid[j * this.w + i];
	}

	/** bilinear sample of a cell-centred field at a point in cell units */
	sample(f: Float32Array, x: number, y: number) {
		const w = this.w;
		const h = this.h;
		x = Math.min(Math.max(x - 0.5, 0), w - 1.001);
		y = Math.min(Math.max(y - 0.5, 0), h - 1.001);
		const i = x | 0;
		const j = y | 0;
		const a = x - i;
		const b = y - j;
		const k = j * w + i;
		return (1 - b) * ((1 - a) * f[k] + a * f[k + 1]) + b * ((1 - a) * f[k + w] + a * f[k + w + 1]);
	}

	/** traces each cell back along the velocity of the step's start (u0, v0) */
	private advect(dst: Float32Array, src: Float32Array, dt: number) {
		const { w, h, u0: u, v0: v, solid } = this;
		for (let j = 0; j < h; j++)
			for (let i = 0; i < w; i++) {
				const k = j * w + i;
				if (solid[k]) {
					dst[k] = 0;
					continue;
				}
				dst[k] = this.sample(src, i + 0.5 - dt * u[k], j + 0.5 - dt * v[k]);
			}
	}

	private confine(dt: number) {
		const { w, h, u, v, curl, solid } = this;
		for (let j = 1; j < h - 1; j++)
			for (let i = 1; i < w - 1; i++) {
				const k = j * w + i;
				curl[k] = solid[k] ? 0 : 0.5 * (v[k + 1] - v[k - 1] - (u[k + w] - u[k - w]));
			}
		const e = this.s.swirl * dt;
		for (let j = 2; j < h - 2; j++)
			for (let i = 2; i < w - 2; i++) {
				const k = j * w + i;
				if (solid[k]) continue;
				const nx = 0.5 * (Math.abs(curl[k + 1]) - Math.abs(curl[k - 1]));
				const ny = 0.5 * (Math.abs(curl[k + w]) - Math.abs(curl[k - w]));
				const len = Math.hypot(nx, ny) + 1e-5;
				u[k] += e * (ny / len) * curl[k];
				v[k] -= e * (nx / len) * curl[k];
			}
	}

	private project() {
		const { w, h, u, v, p, div, solid } = this;
		for (let j = 0; j < h; j++)
			for (let i = 0; i < w; i++) {
				const k = j * w + i;
				if (solid[k]) {
					div[k] = 0;
					continue;
				}
				const ur = i < w - 1 && !solid[k + 1] ? u[k + 1] : i < w - 1 ? 0 : u[k];
				const ul = i > 0 && !solid[k - 1] ? u[k - 1] : i > 0 ? 0 : u[k];
				const vd = j < h - 1 && !solid[k + w] ? v[k + w] : 0;
				const vu = j > 0 && !solid[k - w] ? v[k - w] : 0;
				div[k] = -0.5 * (ur - ul + vd - vu);
			}
		for (let it = 0; it < this.s.iterations; it++)
			for (let j = 0; j < h; j++)
				for (let i = 0; i < w; i++) {
					const k = j * w + i;
					if (solid[k]) continue;
					// the right edge lets the air out (pressure 0); walls and solids reflect it
					if (i === w - 1) {
						p[k] = 0;
						continue;
					}
					let sum = 0;
					let n = 0;
					if (i > 0 && !solid[k - 1]) {
						sum += p[k - 1];
						n++;
					}
					if (!solid[k + 1]) {
						sum += p[k + 1];
						n++;
					}
					if (j > 0 && !solid[k - w]) {
						sum += p[k - w];
						n++;
					}
					if (j < h - 1 && !solid[k + w]) {
						sum += p[k + w];
						n++;
					}
					p[k] = n ? (div[k] + sum) / n : 0;
				}
		for (let j = 0; j < h; j++)
			for (let i = 0; i < w; i++) {
				const k = j * w + i;
				if (solid[k]) continue;
				const pr = i < w - 1 && !solid[k + 1] ? p[k + 1] : i < w - 1 ? p[k] : 0;
				const pl = i > 0 && !solid[k - 1] ? p[k - 1] : p[k];
				const pd = j < h - 1 && !solid[k + w] ? p[k + w] : p[k];
				const pu = j > 0 && !solid[k - w] ? p[k - w] : p[k];
				u[k] -= 0.5 * (pr - pl);
				v[k] -= 0.5 * (pd - pu);
			}
	}

	private edges() {
		const { w, h, u, v, solid } = this;
		for (const j of this.inflow) {
			for (let i = 0; i < 2; i++) {
				const k = j * w + i;
				if (solid[k]) continue;
				u[k] = this.profile(j);
				v[k] = 0;
			}
		}
		// the top of the frame slips (no flow through it), the ground holds
		for (let i = 0; i < w; i++) {
			v[i] = Math.max(v[i], 0);
			v[(h - 1) * w + i] = Math.min(v[(h - 1) * w + i], 0);
		}
		for (let k = 0; k < w * h; k++)
			if (solid[k]) {
				u[k] = 0;
				v[k] = 0;
			}
	}

	/** one step: forces, swirl, transport of the motion, the pressure, transport of the heat */
	step(dt = 1, heat?: (T: Float32Array) => void) {
		const { u, v, T, solid } = this;
		const n = this.w * this.h;
		const b = this.s.buoyancy * dt;
		if (b) for (let k = 0; k < n; k++) if (!solid[k]) v[k] -= b * T[k];
		this.confine(dt);
		this.edges();
		this.u0.set(u);
		this.v0.set(v);
		this.advect(this.u, this.u0, dt);
		this.advect(this.v, this.v0, dt);
		this.edges();
		this.project();
		this.edges();
		if (heat) {
			heat(T);
			this.T0.set(T);
			this.advect(this.T, this.T0, dt);
			const keep = 1 - this.s.cooling;
			for (let k = 0; k < n; k++) T[k] *= keep;
		}
	}
}
