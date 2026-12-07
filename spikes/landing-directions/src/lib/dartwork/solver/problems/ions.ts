// Molecules: a couple of dozen charged particles under Langevin dynamics. Opposite charges pull
// together, a soft core keeps them apart, and as the bath cools they lock into an alternating
// lattice. The field is their smeared charge: one lobe per particle, a dark seam between unlike
// neighbours.

import type { Carry, Glyph, Layout, Probe, Problem, Pt } from '../types.js';
import { gauss, halton, mulberry32, sample } from '../types.js';

const CORE = 1 / 8; // U = CORE / r^8 + q q' / r has its minimum at r = 1 for unlike charges
const DT = 0.006;
const FRICTION = 1.2;
const TRAP = 0.22;

export class Ions implements Problem {
	readonly field: Float32Array;
	private n = 0;
	private px = new Float64Array(0);
	private py = new Float64Array(0);
	private vx_ = new Float64Array(0);
	private vy_ = new Float64Array(0);
	private q = new Float64Array(0);
	private fx = new Float64Array(0);
	private fy = new Float64Array(0);
	/** Lattice spacing in cells. */
	private r0: number;
	private rand = mulberry32(41);

	constructor(private L: Layout) {
		this.field = new Float32Array(L.nx * L.ny);
		this.r0 = 0.4 * L.R;
	}

	start(carry: Carry) {
		const { L, r0 } = this;
		const want = 12;
		const chosen: Pt[] = [];
		const far = (x: number, y: number) =>
			chosen.every((c) => (c.x - x) ** 2 + (c.y - y) ** 2 > (0.45 * r0) ** 2);
		// Points the last problem left behind come first; the rest are drawn where its field is
		// warm (for +) or cool (for −), strongest first.
		for (const sign of [1, -1]) {
			let got = 0;
			for (const p of carry.points) {
				if (got >= want) break;
				if (p.s === sign && far(p.x, p.y)) {
					chosen.push({ x: p.x, y: p.y, s: sign });
					got++;
				}
			}
			const cand: { x: number; y: number; f: number }[] = [];
			for (let i = 1; i <= 360; i++) {
				const x = L.x0 + halton(i, 2) * (L.x1 - L.x0);
				const y = L.y0 + halton(i, 3) * (L.y1 - L.y0);
				cand.push({ x, y, f: sign * sample(carry.field, L.nx, L.ny, x, y) });
			}
			cand.sort((a, b) => b.f - a.f);
			for (const c of cand) {
				if (got >= want) break;
				if (far(c.x, c.y)) {
					chosen.push({ x: c.x, y: c.y, s: sign });
					got++;
				}
			}
		}
		const n = (this.n = chosen.length);
		this.px = new Float64Array(n);
		this.py = new Float64Array(n);
		this.vx_ = new Float64Array(n);
		this.vy_ = new Float64Array(n);
		this.q = new Float64Array(n);
		this.fx = new Float64Array(n);
		this.fy = new Float64Array(n);
		chosen.forEach((c, i) => {
			this.px[i] = (c.x - L.cx) / r0;
			this.py[i] = (c.y - L.cy) / r0;
			this.q[i] = c.s;
		});
		this.paint({ x: 0, y: 0, on: false });
	}

	private forces(probe: Probe) {
		const { n, px, py, q, fx, fy, L, r0 } = this;
		for (let i = 0; i < n; i++) {
			fx[i] = -TRAP * px[i];
			fy[i] = -TRAP * py[i];
		}
		for (let i = 0; i < n; i++) {
			for (let j = i + 1; j < n; j++) {
				const dx = px[i] - px[j];
				const dy = py[i] - py[j];
				const r2 = Math.max(dx * dx + dy * dy, 0.3);
				const r = Math.sqrt(r2);
				const r4 = r2 * r2;
				const f = (8 * CORE) / (r4 * r4 * r2) + (q[i] * q[j]) / (r2 * r);
				fx[i] += f * dx;
				fy[i] += f * dy;
				fx[j] -= f * dx;
				fy[j] -= f * dy;
			}
		}
		if (probe.on) {
			// The pointer is one more positive charge, held in place.
			const bx = (probe.x - L.cx) / r0;
			const by = (probe.y - L.cy) / r0;
			for (let i = 0; i < n; i++) {
				const dx = px[i] - bx;
				const dy = py[i] - by;
				const r2 = Math.max(dx * dx + dy * dy, 0.5);
				const r = Math.sqrt(r2);
				const r4 = r2 * r2;
				const f = (8 * CORE) / (r4 * r4 * r2) + (1.4 * q[i]) / (r2 * r);
				fx[i] += f * dx;
				fy[i] += f * dy;
			}
		}
	}

	step(p: number, probe: Probe) {
		const { n, px, py, vx_, vy_, fx, fy, rand } = this;
		const temperature = 0.3 * (1 - p) * (1 - p) + 0.004;
		const kick = Math.sqrt(2 * FRICTION * temperature * DT);
		for (let s = 0; s < 10; s++) {
			this.forces(probe);
			for (let i = 0; i < n; i++) {
				vx_[i] += (fx[i] - FRICTION * vx_[i]) * DT + kick * gauss(rand);
				vy_[i] += (fy[i] - FRICTION * vy_[i]) * DT + kick * gauss(rand);
				px[i] += vx_[i] * DT;
				py[i] += vy_[i] * DT;
			}
		}
		this.paint(probe);
	}

	private paint(probe: Probe) {
		const { L, r0, n, field } = this;
		const { nx, ny } = L;
		const s = 0.36 * r0;
		const reach = Math.ceil(3.2 * s);
		const inv = 1 / (2 * s * s);
		field.fill(0);
		const lobe = (x: number, y: number, q: number) => {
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
		};
		for (let i = 0; i < n; i++) lobe(L.cx + this.px[i] * r0, L.cy + this.py[i] * r0, this.q[i]);
		if (probe.on) lobe(probe.x, probe.y, 1);
	}

	glyphs(_out: Glyph[]) {}

	carry(): Carry {
		const { L, r0 } = this;
		const points: Pt[] = [];
		for (let i = 0; i < this.n; i++) {
			points.push({ x: L.cx + this.px[i] * r0, y: L.cy + this.py[i] * r0, s: this.q[i] });
		}
		return { field: this.field.slice(), points };
	}
}
