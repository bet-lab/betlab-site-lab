// Learning: a small network (2 → 28 sine units → 28 → 1) is trained by gradient descent to draw a
// two-armed spiral it has only seen as scattered samples. It starts from random weights, so the
// first attempts are shapeless. The field shows the network's own answer, redrawn pass after pass:
// every pass a ring of light crosses the field and leaves the latest answer behind it, each a
// little closer. A few of the earlier attempts are kept beside it, small, in the order they were
// made. Once the form holds, the same trained network is asked about another place, and the form
// appears there at once, without being learned again.

import type { Glyph, Layout, Probe, Problem, Region } from '../types.js';
import { gauss, mulberry32, rise, sample, squeeze } from '../types.js';

const H1 = 28;
const H2 = 28;
const BATCH = 72;
const STEPS = 5;
/** Frames in one pass. */
const PASS = 44;
/** Frames of a pass spent evaluating the network for the next one. */
const EVAL = 16;

const O_W1 = 0;
const O_B1 = O_W1 + 2 * H1;
const O_W2 = O_B1 + H1;
const O_B2 = O_W2 + H1 * H2;
const O_W3 = O_B2 + H2;
const O_B3 = O_W3 + H2;
const SIZE = O_B3 + 1;

const act = (x: number) => x / Math.sqrt(1 + x * x);
const dact = (x: number) => {
	const d = 1 + x * x;
	return 1 / (d * Math.sqrt(d));
};

type Copy = { x: number; y: number; scale: number; turn: number; from: number };
/** An earlier attempt, kept: where it sits, how small, after which pass it was taken, and how far it has faded in. */
type Draft = { x: number; y: number; scale: number; pass: number; snap: Float32Array; taken: boolean; show: number };

/** Passes after which an attempt is kept. */
const KEEP = [0, 1, 3];

export class Spiral implements Problem {
	readonly field: Float32Array;
	readonly pulse = { x: 0, y: 0, r: 0, a: 0 };
	private theta = new Float64Array(SIZE);
	private grad = new Float64Array(SIZE);
	private m1 = new Float64Array(SIZE);
	private m2 = new Float64Array(SIZE);
	private steps = 0;
	private rand = mulberry32(7);
	private z1 = new Float64Array(H1);
	private a1 = new Float64Array(H1);
	private z2 = new Float64Array(H2);
	private a2 = new Float64Array(H2);
	private d2 = new Float64Array(H2);
	/** The network's answer at half the grid's resolution: the one on screen, and the one being made. */
	private hx: number;
	private hy: number;
	private shownNet: Float32Array;
	private nextNet: Float32Array;
	private making: Float32Array;
	/** The main form on the full grid, before the copies are added. */
	private main: Float32Array;
	private dist: Float32Array;
	private tick = 0;
	private passes = 0;
	private copies: Copy[];
	private drafts: Draft[];
	private reach = 0.6;
	private p = 0;
	/** The main form: its centre and the length its coordinates are measured in (cells). */
	private region: { cx: number; cy: number; R: number };

	constructor(
		private L: Layout,
		_stage: Region
	) {
		const { nx, ny, W, H, h, portrait } = L;
		this.field = new Float32Array(nx * ny);
		this.main = new Float32Array(nx * ny);
		this.hx = nx >> 1;
		this.hy = ny >> 1;
		const n = this.hx * this.hy;
		this.shownNet = new Float32Array(n);
		this.nextNet = new Float32Array(n);
		this.making = new Float32Array(n);
		this.dist = new Float32Array(n);
		// The main form takes the lower part of its side; the attempts line up above it.
		const at = (x: number, y: number) => [(x * W) / h, (portrait ? rise(L, y) : y * H) / h];
		const [cx, cy] = portrait ? at(0.5, 0.715) : at(0.725, 0.615);
		const R = (portrait ? 0.43 * W * Math.min(1, squeeze(L)) : 0.3 * H) / h;
		this.region = { cx, cy, R };
		for (let j = 0; j < this.hy; j++) {
			for (let i = 0; i < this.hx; i++) {
				this.dist[j * this.hx + i] = Math.hypot(2 * i + 1 - cx, 2 * j + 1 - cy) / R;
			}
		}
		this.pulse.x = cx;
		this.pulse.y = cy;
		const row = portrait ? 0.39 : 0.215;
		const spots = portrait
			? [at(0.2, row), at(0.5, row - 0.004), at(0.8, row)]
			: [at(0.47, row + 0.012), at(0.6, row), at(0.74, row - 0.014)];
		const sizes = portrait ? [0.23, 0.26, 0.29] : [0.24, 0.27, 0.3];
		this.drafts = KEEP.map((pass, i) => ({
			x: spots[i][0],
			y: spots[i][1],
			scale: sizes[i],
			pass,
			snap: new Float32Array(n),
			taken: false,
			show: 0
		}));
		const [tx, ty] = portrait ? at(0.82, 0.955) : at(0.94, 0.3);
		this.copies = [{ x: tx, y: ty, scale: portrait ? 0.27 : 0.25, turn: 1.1, from: 0.55 }];
		this.reset();
	}

	private reset() {
		const { theta } = this;
		const rand = (this.rand = mulberry32(7));
		for (let i = 0; i < SIZE; i++) theta[i] = 0;
		for (let i = O_W1; i < O_B1; i++) theta[i] = gauss(rand) * 3.2;
		for (let i = O_B1; i < O_W2; i++) theta[i] = rand() * Math.PI * 2;
		for (let i = O_W2; i < O_B2; i++) theta[i] = gauss(rand) / Math.sqrt(H1);
		for (let i = O_W3; i < O_B3; i++) theta[i] = (gauss(rand) * 1.6) / Math.sqrt(H2);
		this.m1.fill(0);
		this.m2.fill(0);
		this.grad.fill(0);
		this.steps = 0;
		this.tick = 0;
		this.passes = 0;
		// The untrained network's answer is what is on screen first.
		this.evaluate(0, this.hy, this.shownNet);
		this.nextNet.set(this.shownNet);
		for (const d of this.drafts) {
			d.taken = false;
			d.show = 0;
		}
		this.keep();
		this.compose(0);
	}

	/** Keep the answer just finished, if this is one of the passes to keep. */
	private keep() {
		for (const d of this.drafts) {
			if (!d.taken && this.passes >= d.pass) {
				d.snap.set(this.nextNet);
				d.taken = true;
			}
		}
	}

	enter() {
		this.reset();
	}

	/** What the network is asked to learn: two warm and two cool arms winding out from the centre. */
	private wanted(x: number, y: number): number {
		const r = Math.hypot(x, y);
		const th = Math.atan2(y, x);
		const arms = Math.sin(2 * th - 5.2 * Math.pow(r, 0.85) + 0.6);
		const inner = r < 0.14 ? r / 0.14 : 1;
		const outer = r > this.reach ? Math.max(0, 1 - (r - this.reach) / 0.22) : 1;
		return 0.95 * arms * inner * outer;
	}

	private forward(x: number, y: number): number {
		const { theta, z1, a1, z2, a2 } = this;
		for (let h = 0; h < H1; h++) {
			z1[h] = theta[O_W1 + 2 * h] * x + theta[O_W1 + 2 * h + 1] * y + theta[O_B1 + h];
			a1[h] = Math.sin(z1[h]);
		}
		let out = theta[O_B3];
		for (let h = 0; h < H2; h++) {
			let s = theta[O_B2 + h];
			const row = O_W2 + h * H1;
			for (let g = 0; g < H1; g++) s += theta[row + g] * a1[g];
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
		for (let h = 0; h < H2; h++) {
			grad[O_W3 + h] += dz * a2[h];
			d2[h] = dz * theta[O_W3 + h] * dact(z2[h]);
		}
		for (let g = 0; g < H1; g++) {
			let s = 0;
			for (let h = 0; h < H2; h++) s += d2[h] * theta[O_W2 + h * H1 + g];
			const d1 = s * Math.cos(z1[g]);
			grad[O_W1 + 2 * g] += d1 * x;
			grad[O_W1 + 2 * g + 1] += d1 * y;
			grad[O_B1 + g] += d1;
		}
		for (let h = 0; h < H2; h++) {
			grad[O_B2 + h] += d2[h];
			const row = O_W2 + h * H1;
			for (let g = 0; g < H1; g++) grad[row + g] += d2[h] * a1[g];
		}
	}

	private adam(rate: number, n: number) {
		const { theta, grad, m1, m2 } = this;
		this.steps++;
		const c1 = 1 - 0.9 ** this.steps;
		const c2 = 1 - 0.999 ** this.steps;
		for (let i = 0; i < SIZE; i++) {
			const g = grad[i] / n;
			m1[i] = 0.9 * m1[i] + 0.1 * g;
			m2[i] = 0.999 * m2[i] + 0.001 * g * g;
			theta[i] -= (rate * (m1[i] / c1)) / (Math.sqrt(m2[i] / c2) + 1e-8);
			grad[i] = 0;
		}
	}

	private evaluate(row0: number, row1: number, into: Float32Array) {
		const { hx, region } = this;
		const R = region.R;
		for (let j = row0; j < row1; j++) {
			const y = (2 * j + 1 - region.cy) / R;
			for (let i = 0; i < hx; i++) into[j * hx + i] = this.forward((2 * i + 1 - region.cx) / R, y);
		}
	}

	step(p: number, probe: Probe) {
		this.p = p;
		// The samples reach further out as the visitor scrolls: the arms grow.
		this.reach = 0.8 + 0.3 * p;
		const { rand } = this;
		const span = this.reach + 0.3;
		// Training slows as it goes, so the first passes change most.
		const rate = 0.012 / (1 + this.steps / 1400);
		for (let s = 0; s < STEPS; s++) {
			for (let b = 0; b < BATCH; b++) {
				// Samples, denser towards the centre.
				const r = span * Math.sqrt(rand());
				const th = rand() * Math.PI * 2;
				const x = r * Math.cos(th);
				const y = r * Math.sin(th);
				const z = this.forward(x, y);
				this.backward(x, y, 2 * (z - this.wanted(x, y)));
			}
			this.adam(rate, BATCH);
		}

		// One pass: evaluate the network a few rows a frame, and let the ring carry the previous
		// evaluation out across the field.
		const { hy } = this;
		const f = this.tick % PASS;
		if (f < EVAL) this.evaluate(Math.floor((f * hy) / EVAL), Math.floor(((f + 1) * hy) / EVAL), this.making);
		this.tick++;
		const out = (f + 1) / PASS;
		for (const d of this.drafts) if (d.taken && d.show < 1) d.show = Math.min(1, d.show + 1 / 40);
		this.compose(out);
		if (f === PASS - 1) {
			this.shownNet.set(this.nextNet);
			this.nextNet.set(this.making);
			this.passes++;
			this.keep();
		}
		this.pulse.r = out * span * 1.25 * this.region.R;
		// The ring is strong while the answer is still changing and fades as it settles.
		this.pulse.a = Math.sin(Math.PI * Math.min(1, out * 1.1)) * (0.35 + 0.65 / (1 + this.passes / 5));
		void probe;
	}

	/** Field = what the ring has already passed over shows the newer answer; then the copies. */
	private compose(out: number) {
		const { L, hx, hy, shownNet, nextNet, dist, main, field, region } = this;
		const { nx, ny } = L;
		const span = this.reach + 0.3;
		const front = out * span * 1.25;
		const edge = this.reach + 0.12;
		// Blend at half resolution into `making`'s sibling buffer, then interpolate up.
		for (let j = 0; j < ny; j++) {
			const fy = Math.min(hy - 1.001, Math.max(0, (j - 0.5) / 2));
			const j0 = fy | 0;
			const ty = fy - j0;
			for (let i = 0; i < nx; i++) {
				const fx = Math.min(hx - 1.001, Math.max(0, (i - 0.5) / 2));
				const i0 = fx | 0;
				const tx = fx - i0;
				const m = j0 * hx + i0;
				const d =
					(dist[m] * (1 - tx) + dist[m + 1] * tx) * (1 - ty) + (dist[m + hx] * (1 - tx) + dist[m + hx + 1] * tx) * ty;
				let u = (front - d) / 0.16;
				u = u < 0 ? 0 : u > 1 ? 1 : u;
				const a =
					(shownNet[m] * (1 - tx) + shownNet[m + 1] * tx) * (1 - ty) +
					(shownNet[m + hx] * (1 - tx) + shownNet[m + hx + 1] * tx) * ty;
				const b =
					(nextNet[m] * (1 - tx) + nextNet[m + 1] * tx) * (1 - ty) +
					(nextNet[m + hx] * (1 - tx) + nextNet[m + hx + 1] * tx) * ty;
				// Beyond where there are samples the network has nothing to say.
				const fade = d > edge ? Math.max(0, 1 - (d - edge) / 0.2) : 1;
				main[j * nx + i] = (a + (b - a) * u) * fade;
			}
		}
		field.set(main);
		const R = region.R;
		// Earlier attempts, small: each is the whole answer as it stood after that pass.
		for (const c of this.drafts) {
			if (c.show <= 0) continue;
			const size = c.scale * R * 1.1;
			const i0 = Math.max(0, Math.floor(c.x - size));
			const i1 = Math.min(nx - 1, Math.ceil(c.x + size));
			const j0 = Math.max(0, Math.floor(c.y - size));
			const j1 = Math.min(ny - 1, Math.ceil(c.y + size));
			const open = c.show * 1.3;
			for (let j = j0; j <= j1; j++) {
				for (let i = i0; i <= i1; i++) {
					const dx = (i + 0.5 - c.x) / c.scale;
					const dy = (j + 0.5 - c.y) / c.scale;
					const d = Math.hypot(dx, dy) / R;
					if (d > 1.05) continue;
					const rim = d > 0.8 ? Math.max(0, 1 - (d - 0.8) / 0.25) : 1;
					const gate = Math.min(1, Math.max(0, (open - d / 1.05) / 0.25));
					// The kept answers live on the half grid.
					const v = sample(c.snap, hx, hy, (region.cx + dx) / 2, (region.cy + dy) / 2);
					field[j * nx + i] += v * rim * gate;
				}
			}
		}
		// The same answer, asked for somewhere else.
		for (const c of this.copies) {
			const show = Math.min(1, Math.max(0, (this.p - c.from) / 0.16));
			if (show <= 0) continue;
			const cr = Math.cos(c.turn);
			const sr = Math.sin(c.turn);
			const size = c.scale * R * 1.5;
			const i0 = Math.max(0, Math.floor(c.x - size));
			const i1 = Math.min(nx - 1, Math.ceil(c.x + size));
			const j0 = Math.max(0, Math.floor(c.y - size));
			const j1 = Math.min(ny - 1, Math.ceil(c.y + size));
			// It opens outward from its own centre.
			const open = show * 1.3;
			for (let j = j0; j <= j1; j++) {
				for (let i = i0; i <= i1; i++) {
					const dx = (i + 0.5 - c.x) / c.scale;
					const dy = (j + 0.5 - c.y) / c.scale;
					const d = Math.hypot(dx, dy) / R;
					if (d > 1.3) continue;
					const sx = region.cx + dx * cr - dy * sr;
					const sy = region.cy + dx * sr + dy * cr;
					const rim = d > 1.0 ? Math.max(0, 1 - (d - 1.0) / 0.25) : 1;
					const gate = Math.min(1, Math.max(0, (open - d / 1.3) / 0.25));
					field[j * nx + i] += sample(main, nx, ny, sx, sy) * rim * gate;
				}
			}
		}
	}

	glyphs(_out: Glyph[]) {}
}
