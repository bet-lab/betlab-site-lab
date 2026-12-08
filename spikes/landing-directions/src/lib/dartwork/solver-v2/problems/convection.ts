// Heat: glowing rods in still air. The air they warm is lighter and rises; what has cooled sinks.
// Solved every frame as an incompressible flow with buoyancy (Boussinesq): velocity and temperature
// are carried along the flow, temperature spreads and is lost a little, and a pressure solve keeps
// the flow divergence-free. The plumes that roll off the rods are the solution, not a drawing.

import type { Glyph, Layout, Probe, Problem, Region } from '../types.js';

const JACOBI = 18;
const SPREAD = 0.035;
const MAX_SPEED = 2.2;

type Rod = { x: number; y: number; r: number };

export class Convection implements Problem {
	readonly field: Float32Array;
	readonly vx: Float32Array;
	readonly vy: Float32Array;
	private tx: Float32Array;
	private ty: Float32Array;
	private tt: Float32Array;
	private pr: Float32Array;
	private pn: Float32Array;
	private div: Float32Array;
	private rods: Rod[] = [];
	private power = 0;

	constructor(
		private L: Layout,
		region: Region
	) {
		const n = L.nx * L.ny;
		this.field = new Float32Array(n);
		this.vx = new Float32Array(n);
		this.vy = new Float32Array(n);
		this.tx = new Float32Array(n);
		this.ty = new Float32Array(n);
		this.tt = new Float32Array(n);
		this.pr = new Float32Array(n);
		this.pn = new Float32Array(n);
		this.div = new Float32Array(n);
		// A row of rods near the floor, a little uneven so the plumes do not march in step.
		const count = L.portrait ? 4 : 5;
		const y = L.ny * (L.portrait ? 0.88 : 0.8);
		const r = Math.max(2.2, (L.portrait ? 0.034 : 0.016) * L.nx);
		const x0 = region.x0 + (region.x1 - region.x0) * (L.portrait ? 0.2 : 0.14);
		const x1 = region.x0 + (region.x1 - region.x0) * (L.portrait ? 0.8 : 0.92);
		for (let i = 0; i < count; i++) {
			const f = i / (count - 1);
			this.rods.push({
				x: x0 + (x1 - x0) * f + (i % 2 ? 0.6 : -0.4) * r,
				y: y + (i % 2 ? -1.4 : 1.1) * r * (i === 2 ? 0.3 : 1),
				r
			});
		}
		// Arrive with the plumes already up.
		const still: Probe = { x: 0, y: 0, on: false };
		for (let i = 0; i < 150; i++) this.step(0.35, still);
	}

	private heat(x: number, y: number, r: number, to: number) {
		const { nx, ny } = this.L;
		const T = this.field;
		const reach = Math.ceil(r * 2.2);
		const i0 = Math.max(1, Math.floor(x - reach));
		const i1 = Math.min(nx - 2, Math.ceil(x + reach));
		const j0 = Math.max(1, Math.floor(y - reach));
		const j1 = Math.min(ny - 2, Math.ceil(y + reach));
		const inv = 1 / (r * r);
		for (let j = j0; j <= j1; j++) {
			for (let i = i0; i <= i1; i++) {
				const d2 = ((i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2) * inv;
				const hold = Math.exp(-d2 * 0.9);
				const k = j * nx + i;
				T[k] += (to - T[k]) * Math.min(1, hold * 0.6);
			}
		}
	}

	private carry(src: Float32Array, dst: Float32Array) {
		const { nx, ny } = this.L;
		const { vx, vy } = this;
		for (let j = 1; j < ny - 1; j++) {
			for (let i = 1; i < nx - 1; i++) {
				const k = j * nx + i;
				let fx = i - vx[k];
				let fy = j - vy[k];
				if (fx < 0.5) fx = 0.5;
				else if (fx > nx - 1.5) fx = nx - 1.5;
				if (fy < 0.5) fy = 0.5;
				else if (fy > ny - 1.5) fy = ny - 1.5;
				const i0 = fx | 0;
				const j0 = fy | 0;
				const ax = fx - i0;
				const ay = fy - j0;
				const m = j0 * nx + i0;
				dst[k] =
					(src[m] * (1 - ax) + src[m + 1] * ax) * (1 - ay) + (src[m + nx] * (1 - ax) + src[m + nx + 1] * ax) * ay;
			}
		}
	}

	step(p: number, probe: Probe) {
		const { nx, ny } = this.L;
		const { field: T, vx, vy, tx, ty, tt, div } = this;
		const power = (this.power = 0.62 + 0.5 * p);
		const lift = 0.02 + 0.03 * p;

		for (const rod of this.rods) this.heat(rod.x, rod.y, rod.r, power);
		if (probe.on) this.heat(probe.x, probe.y, this.rods[0].r * 0.9, power);
		// The ceiling is cold: what reaches it comes back down.
		for (let i = 1; i < nx - 1; i++) {
			T[nx + i] += (-0.3 - T[nx + i]) * 0.2;
			T[2 * nx + i] += (-0.3 - T[2 * nx + i]) * 0.08;
		}

		// Buoyancy (y runs down the screen), then a little damping.
		for (let k = 0; k < T.length; k++) {
			vy[k] = (vy[k] - lift * T[k]) * 0.99;
			vx[k] *= 0.985;
		}

		// Carry the velocity along itself.
		this.carry(vx, tx);
		this.carry(vy, ty);
		vx.set(tx);
		vy.set(ty);

		// Walls: nothing passes through them.
		for (let i = 0; i < nx; i++) {
			vy[i] = 0;
			vy[nx + i] = 0;
			vy[(ny - 1) * nx + i] = 0;
			vy[(ny - 2) * nx + i] = 0;
		}
		for (let j = 0; j < ny; j++) {
			vx[j * nx] = 0;
			vx[j * nx + nx - 1] = 0;
		}

		// Pressure: make the flow divergence-free.
		for (let j = 1; j < ny - 1; j++) {
			for (let i = 1; i < nx - 1; i++) {
				const k = j * nx + i;
				div[k] = 0.5 * (vx[k + 1] - vx[k - 1] + vy[k + nx] - vy[k - nx]);
			}
		}
		let pa = this.pr;
		let pb = this.pn;
		for (let s = 0; s < JACOBI; s++) {
			for (let j = 1; j < ny - 1; j++) {
				let k = j * nx + 1;
				for (let i = 1; i < nx - 1; i++, k++) {
					pb[k] = 0.25 * (pa[k - 1] + pa[k + 1] + pa[k - nx] + pa[k + nx] - div[k]);
				}
			}
			// Walls take the pressure of the cell beside them.
			for (let i = 0; i < nx; i++) {
				pb[i] = pb[nx + i];
				pb[(ny - 1) * nx + i] = pb[(ny - 2) * nx + i];
			}
			for (let j = 0; j < ny; j++) {
				pb[j * nx] = pb[j * nx + 1];
				pb[j * nx + nx - 1] = pb[j * nx + nx - 2];
			}
			const swap = pa;
			pa = pb;
			pb = swap;
		}
		this.pr = pa;
		this.pn = pb;
		for (let j = 1; j < ny - 1; j++) {
			for (let i = 1; i < nx - 1; i++) {
				const k = j * nx + i;
				let u = vx[k] - 0.5 * (pa[k + 1] - pa[k - 1]);
				let v = vy[k] - 0.5 * (pa[k + nx] - pa[k - nx]);
				const sp = u * u + v * v;
				if (sp > MAX_SPEED * MAX_SPEED) {
					const c = MAX_SPEED / Math.sqrt(sp);
					u *= c;
					v *= c;
				}
				vx[k] = u;
				vy[k] = v;
			}
		}

		// Carry the temperature, let it spread, and lose a little: less on a tall screen, where the
		// plumes have further to climb.
		const keep = 1 - (this.L.portrait ? 0.006 : 0.011);
		this.carry(T, tt);
		for (let j = 1; j < ny - 1; j++) {
			let k = j * nx + 1;
			for (let i = 1; i < nx - 1; i++, k++) {
				const c = tt[k];
				T[k] = (c + SPREAD * (tt[k - 1] + tt[k + 1] + tt[k - nx] + tt[k + nx] - 4 * c)) * keep;
			}
		}
	}

	glyphs(out: Glyph[], probe: Probe) {
		const a = 0.55 + 0.45 * Math.min(1, this.power);
		for (const rod of this.rods) out.push({ kind: 'rod', x: rod.x, y: rod.y, r: rod.r * 0.62, a });
		if (probe.on) out.push({ kind: 'rod', x: probe.x, y: probe.y, r: this.rods[0].r * 0.5, a: a * 0.9 });
	}
}
