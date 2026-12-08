// The opening and the closing field: heat spreading from warm and cold elements through a medium
// that loses it, ∂u/∂t = D∇²u − κu + β(target − u), stepped a few times a frame. It is solved in
// time, not jumped to its equilibrium, so whatever disturbs it leaves a trail that fades and the
// field can be seen settling again.

import type { Glyph, Layout, Probe, Problem, Region } from '../types.js';

type Source = { x: number; y: number; s: number; r: number; ax: number; ay: number; f: number; ph: number };
type Splash = { x: number; y: number; s: number; life: number };

const D = 0.16;
const STEPS = 6;
/** How firmly an element holds the field at its centre, per step. Low, so each stands as a dome. */
const HOLD = 0.07;

/** The opening field: warm and cool elements (x, y, sign and strength, size), in units of the region's half-size. */
const OPENING: [number, number, number, number][] = [
	[-0.56, -0.66, 1, 0.12],
	[0.2, -0.92, -0.9, 0.09],
	[0.84, -0.56, 0.85, 0.08],
	[-0.9, -0.02, -0.8, 0.08],
	[-0.18, -0.1, -1, 0.13],
	[0.5, 0.08, 1, 0.14],
	[1.08, 0.2, -0.85, 0.09],
	[-0.54, 0.6, 0.9, 0.1],
	[0.12, 0.74, -0.85, 0.11],
	[0.8, 0.8, 0.8, 0.09],
	[1.3, -0.3, 0.6, 0.07],
	[-0.2, 1.22, 0.6, 0.08]
];

/** The closing field: a few faint elements that drift; the visitor's pointer is the strong one. */
const CLOSING: [number, number, number, number][] = [
	[-0.7, 0.5, -0.6, 0.12],
	[0.1, 0.78, 0.65, 0.13],
	[0.9, 0.3, -0.65, 0.12],
	[0.55, -0.55, 0.55, 0.11],
	[-0.3, -0.3, 0.5, 0.1]
];

export class Sources implements Problem {
	readonly field: Float32Array;
	private next: Float32Array;
	private beta: Float32Array;
	private target: Float32Array;
	private list: Source[];
	private splashes: Splash[] = [];
	private kappa: number;
	private R: number;

	constructor(
		private L: Layout,
		region: Region,
		private mode: 'opening' | 'closing'
	) {
		const n = L.nx * L.ny;
		this.field = new Float32Array(n);
		this.next = new Float32Array(n);
		this.beta = new Float32Array(n);
		this.target = new Float32Array(n);
		const R = (this.R = region.R);
		const wide = (region.x1 - region.x0) / (2 * R);
		const tall = (region.y1 - region.y0) / (2 * R);
		const lambda = R / (mode === 'opening' ? 4.2 : 3.2);
		this.kappa = D / (lambda * lambda);
		const spots = mode === 'opening' ? OPENING : CLOSING;
		this.list = spots.map(([x, y, s, size], i) => ({
			// Spread to the shape of the region, whatever its proportions.
			x: region.cx + x * R * Math.max(1, wide * 0.8),
			y: region.cy + y * R * Math.max(1, tall * 0.8),
			s: s * 1.5,
			r: size * R,
			ax: (mode === 'opening' ? 0.06 : 0.3) * R,
			ay: (mode === 'opening' ? 0.06 : 0.22) * R,
			f: 0.19 + 0.05 * ((i * 7) % 5),
			ph: i * 2.4
		}));
		// Arrive already settled, so the page opens on a finished picture.
		const still: Probe = { x: 0, y: 0, on: false };
		for (let i = 0; i < 220; i++) this.step(0, still, 0);
	}

	tap(x: number, y: number) {
		if (this.splashes.length >= 6) this.splashes.shift();
		this.splashes.push({ x, y, s: this.splashes.length % 2 ? -1 : 1, life: 1 });
	}

	private stamp(x: number, y: number, s: number, r: number, hold: number) {
		const { nx, ny } = this.L;
		const reach = Math.ceil(r * 3);
		const i0 = Math.max(1, Math.floor(x - reach));
		const i1 = Math.min(nx - 2, Math.ceil(x + reach));
		const j0 = Math.max(1, Math.floor(y - reach));
		const j1 = Math.min(ny - 2, Math.ceil(y + reach));
		const inv = 1 / (2 * r * r);
		for (let j = j0; j <= j1; j++) {
			for (let i = i0; i <= i1; i++) {
				const dx = i + 0.5 - x;
				const dy = j + 0.5 - y;
				const b = hold * Math.exp(-(dx * dx + dy * dy) * inv);
				const k = j * nx + i;
				// Where two elements overlap the stronger pull wins, weighted.
				this.target[k] = (this.target[k] * this.beta[k] + s * b) / (this.beta[k] + b + 1e-9);
				this.beta[k] += b;
			}
		}
	}

	step(_p: number, probe: Probe, t: number) {
		const { nx, ny } = this.L;
		const { beta, target, kappa, R } = this;
		beta.fill(0);
		target.fill(0);
		for (const s of this.list) {
			this.stamp(s.x + s.ax * Math.sin(s.f * t + s.ph), s.y + s.ay * Math.cos(0.8 * s.f * t + 1.7 * s.ph), s.s, s.r, HOLD);
		}
		if (probe.on) this.stamp(probe.x, probe.y, 1.5, 0.1 * R, HOLD * 1.6);
		for (const sp of this.splashes) {
			this.stamp(sp.x, sp.y, sp.s * 1.7, 0.12 * R, HOLD * 2.2 * sp.life);
			sp.life -= 1 / 75;
		}
		this.splashes = this.splashes.filter((sp) => sp.life > 0);
		let u = this.field;
		let v = this.next;
		for (let s = 0; s < STEPS; s++) {
			for (let j = 1; j < ny - 1; j++) {
				let k = j * nx + 1;
				for (let i = 1; i < nx - 1; i++, k++) {
					const c = u[k];
					const b = beta[k];
					// The hold is taken implicitly, so a strong element cannot overshoot.
					v[k] = (c + D * (u[k - 1] + u[k + 1] + u[k - nx] + u[k + nx] - 4 * c) - kappa * c + b * target[k]) / (1 + b);
				}
			}
			const swap = u;
			u = v;
			v = swap;
		}
		if (u !== this.field) this.field.set(u);
	}

	glyphs(_out: Glyph[]) {}
}
