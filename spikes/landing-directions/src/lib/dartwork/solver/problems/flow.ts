// Heat: warm and cold tubes in a stream. The velocity is the potential flow around the tubes;
// temperature is carried by it and diffuses (∂T/∂t + u·∇T = α∇²T), stepped every frame. With the
// stream slow the tubes sit in round halos; as it speeds up the halos are drawn out into wakes.

import type { Carry, Glyph, Layout, Probe, Problem, Pt } from '../types.js';

const ALPHA = 0.16;

type Tube = { x: number; y: number; s: number };

export class Flow implements Problem {
	readonly field: Float32Array;
	readonly vx: Float32Array;
	readonly vy: Float32Array;
	private tmp: Float32Array;
	private baseX: Float32Array;
	private baseY: Float32Array;
	/** 0 outside every tube, otherwise the tube's sign. */
	private solid: Float32Array;
	private tubes: Tube[] = [];
	/** Tube radius in cells. */
	private a: number;
	private win = { i0: 0, i1: -1, j0: 0, j1: -1 };
	private speed = 0;

	constructor(private L: Layout) {
		const n = L.nx * L.ny;
		this.field = new Float32Array(n);
		this.tmp = new Float32Array(n);
		this.vx = new Float32Array(n);
		this.vy = new Float32Array(n);
		this.baseX = new Float32Array(n);
		this.baseY = new Float32Array(n);
		this.solid = new Float32Array(n);
		this.a = 0.104 * L.R;
	}

	start(carry: Carry) {
		const { L, a } = this;
		const { nx, ny } = L;
		let from: Pt[] = carry.points;
		if (from.length < 8) {
			// No points to inherit: a staggered bank, alternating warm and cold.
			from = [];
			const step = 0.4 * L.R;
			for (let r = -2; r <= 2; r++) {
				for (let c = -2; c <= 2; c++) {
					if ((r + c) % 2 !== 0 && Math.abs(r) + Math.abs(c) > 3) continue;
					from.push({
						x: L.cx + (c + (r % 2 === 0 ? 0 : 0.5)) * step,
						y: L.cy + r * step * 0.87,
						s: (r + c) % 2 === 0 ? 1 : -1
					});
				}
			}
		}
		// Take warm and cold in turn, so the spacing rule thins both alike.
		const warm = from.filter((p) => p.s >= 0);
		const cold = from.filter((p) => p.s < 0);
		const turn: Pt[] = [];
		for (let k = 0; k < Math.max(warm.length, cold.length); k++) {
			if (k < warm.length) turn.push(warm[k]);
			if (k < cold.length) turn.push(cold[k]);
		}
		this.tubes = [];
		const gap = 4.5;
		for (const p of turn) {
			if (p.x < a * 2 || p.x > nx - a * 2 || p.y < a * 2 || p.y > ny - a * 2) continue;
			// Only inside the body of the field, where a tube has something to warm.
			const qx = (p.x - L.cx) / (L.R * (L.portrait ? 1.12 : 1.5));
			const qy = (p.y - L.cy) / (L.R * 1.18);
			if (qx * qx + qy * qy > 0.58) continue;
			if (this.tubes.some((t) => (t.x - p.x) ** 2 + (t.y - p.y) ** 2 < (gap * a) ** 2)) continue;
			this.tubes.push({ x: p.x, y: p.y, s: p.s >= 0 ? 1 : -1 });
		}
		// Uniform stream along +x plus one doublet per tube.
		const a2 = a * a;
		this.solid.fill(0);
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) {
				let u = 1;
				let v = 0;
				let inside = 0;
				for (const t of this.tubes) {
					const dx = i + 0.5 - t.x;
					const dy = j + 0.5 - t.y;
					const r2 = dx * dx + dy * dy;
					if (r2 < a2) {
						inside = t.s;
						break;
					}
					const k = a2 / (r2 * r2);
					u -= k * (dx * dx - dy * dy);
					v -= k * 2 * dx * dy;
				}
				const k = j * nx + i;
				this.solid[k] = inside;
				this.baseX[k] = inside ? 0 : u;
				this.baseY[k] = inside ? 0 : v;
			}
		}
		this.vx.set(this.baseX);
		this.vy.set(this.baseY);
		this.win.i1 = -1;
		this.field.set(carry.field);
	}

	/** The pointer is one more warm tube: add its doublet in a window around it. */
	private place(probe: Probe) {
		const { nx, ny } = this.L;
		const { a, win } = this;
		for (let j = win.j0; j <= win.j1; j++) {
			for (let i = win.i0; i <= win.i1; i++) {
				const k = j * nx + i;
				this.vx[k] = this.baseX[k];
				this.vy[k] = this.baseY[k];
			}
		}
		win.i1 = -1;
		win.j1 = -1;
		if (!probe.on) return;
		const reach = Math.ceil(7 * a);
		win.i0 = Math.max(0, Math.floor(probe.x - reach));
		win.i1 = Math.min(nx - 1, Math.ceil(probe.x + reach));
		win.j0 = Math.max(0, Math.floor(probe.y - reach));
		win.j1 = Math.min(ny - 1, Math.ceil(probe.y + reach));
		const a2 = a * a;
		for (let j = win.j0; j <= win.j1; j++) {
			for (let i = win.i0; i <= win.i1; i++) {
				const k = j * nx + i;
				if (this.solid[k]) continue;
				const dx = i + 0.5 - probe.x;
				const dy = j + 0.5 - probe.y;
				const r2 = dx * dx + dy * dy;
				if (r2 < a2) {
					this.vx[k] = 0;
					this.vy[k] = 0;
					continue;
				}
				// Fade the doublet out at the edge of the window so there is no step there.
				const fade = 1 - Math.min(1, Math.sqrt(r2) / reach) ** 4;
				const c = (fade * a2) / (r2 * r2);
				this.vx[k] -= c * (dx * dx - dy * dy);
				this.vy[k] -= c * 2 * dx * dy;
			}
		}
	}

	step(p: number, probe: Probe) {
		const { nx, ny } = this.L;
		const { field: T, tmp, vx, vy, solid, a } = this;
		this.place(probe);
		const speed = (this.speed = 0.1 + 1.05 * p);
		// Carry: trace each cell back along the flow and take the temperature found there.
		for (let j = 1; j < ny - 1; j++) {
			for (let i = 1; i < nx - 1; i++) {
				const k = j * nx + i;
				let fx = i - speed * vx[k];
				let fy = j - speed * vy[k];
				if (fx < 0) fx = 0;
				else if (fx > nx - 1.001) fx = nx - 1.001;
				if (fy < 0) fy = 0;
				else if (fy > ny - 1.001) fy = ny - 1.001;
				const i0 = fx | 0;
				const j0 = fy | 0;
				const tx = fx - i0;
				const ty = fy - j0;
				const m = j0 * nx + i0;
				tmp[k] =
					(T[m] * (1 - tx) + T[m + 1] * tx) * (1 - ty) + (T[m + nx] * (1 - tx) + T[m + nx + 1] * tx) * ty;
			}
		}
		// Spread, then hold the walls: tubes at ±1, the incoming stream and the sides at 0, the
		// outlet free.
		const a2 = a * a;
		for (let j = 1; j < ny - 1; j++) {
			for (let i = 1; i < nx - 1; i++) {
				const k = j * nx + i;
				if (solid[k]) {
					T[k] = solid[k];
					continue;
				}
				T[k] = tmp[k] + ALPHA * (tmp[k - 1] + tmp[k + 1] + tmp[k - nx] + tmp[k + nx] - 4 * tmp[k]);
			}
			T[j * nx] = 0;
			T[j * nx + nx - 1] = T[j * nx + nx - 2];
		}
		if (probe.on) {
			const i0 = Math.max(1, Math.floor(probe.x - a));
			const i1 = Math.min(nx - 2, Math.ceil(probe.x + a));
			const j0 = Math.max(1, Math.floor(probe.y - a));
			const j1 = Math.min(ny - 2, Math.ceil(probe.y + a));
			for (let j = j0; j <= j1; j++) {
				for (let i = i0; i <= i1; i++) {
					if ((i + 0.5 - probe.x) ** 2 + (j + 0.5 - probe.y) ** 2 < a2) T[j * nx + i] = 1;
				}
			}
		}
	}

	get flow(): number {
		return this.speed;
	}

	glyphs(out: Glyph[], alpha: number, probe: Probe) {
		for (const t of this.tubes) out.push({ kind: 'tube', x: t.x, y: t.y, r: this.a, s: t.s, a: alpha });
		if (probe.on) out.push({ kind: 'tube', x: probe.x, y: probe.y, r: this.a, s: 1, a: alpha });
	}

	carry(): Carry {
		return { field: this.field.slice(), points: this.tubes.map((t) => ({ ...t })) };
	}
}
