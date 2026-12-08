// Control: a stream crosses the screen and is asked to pass through a row of gates. The stream is a
// string under tension carried along its own length (a damped, advected wave equation for its
// sideways displacement). Squalls drift across it and push it off its course, and so does the
// pointer. Left alone it wanders wide of the gates; as the feedback gain rises (proportional +
// derivative on the distance to the course) it is pulled back through them, and each squall after
// that only dents it for a moment.

import type { Glyph, Layout, Probe, Problem } from '../types.js';
import { clamp01, mulberry32, rise } from '../types.js';

const NODES = 144;
const TENSION = 0.16; // (nodes per step)²
const CARRY = 0.3; // nodes per step, downstream
const LOSS = 0.035;
const MAX_SQUALLS = 4;

type Squall = { s: number; n: number; vn: number; vs: number; r: number; age: number; life: number; amp: number };

export class Hold implements Problem {
	readonly field: Float32Array;
	readonly vx: Float32Array;
	readonly vy: Float32Array;
	/** Where the stream is across its lane, and how far that is off the course. */
	private d = new Float32Array(NODES);
	private off = new Float32Array(NODES);
	private v = new Float32Array(NODES);
	private course = new Float32Array(NODES);
	private wander: { k: number; ph: number; rate: number; amp: number }[] = [];
	private squalls: Squall[] = [];
	private rand = mulberry32(13);
	private wait = 20;
	/** The lane the stream runs along: origin, unit direction, length, node spacing (cells). */
	private ox: number;
	private oy: number;
	private ex: number;
	private ey: number;
	private len: number;
	private ds: number;
	/** Half-width of the stream, and how far it may be pushed (cells). */
	private sigma: number;
	private limit: number;
	private gates: number[] = [];
	private held: number[] = [];
	private pointer = { s: 0, n: 0, on: 0 };

	constructor(private L: Layout) {
		const { nx, ny, h, portrait } = L;
		const n = nx * ny;
		this.field = new Float32Array(n);
		this.vx = new Float32Array(n);
		this.vy = new Float32Array(n);
		const from = portrait ? [0.82 * nx, rise(L, 0.2) / h] : [-0.08 * nx, 0.72 * ny];
		const to = portrait ? [0.3 * nx, 1.06 * ny] : [1.08 * nx, 0.4 * ny];
		this.len = Math.hypot(to[0] - from[0], to[1] - from[1]);
		this.ox = from[0];
		this.oy = from[1];
		this.ex = (to[0] - from[0]) / this.len;
		this.ey = (to[1] - from[1]) / this.len;
		this.ds = this.len / (NODES - 1);
		this.sigma = Math.min(42, Math.max(19, 0.046 * Math.min(L.W, L.H))) / h;
		this.limit = (portrait ? 0.4 : 0.34) * Math.min(nx, ny);
		const sway = (portrait ? 0.2 : 0.17) * Math.min(nx, ny);
		const turns = portrait ? 1.5 : 1.75;
		for (let m = 0; m < NODES; m++) {
			this.course[m] = sway * Math.sin((2 * Math.PI * turns * m) / (NODES - 1) + (portrait ? 0.4 : 2.2));
		}
		const count = portrait ? 5 : 7;
		for (let k = 0; k < count; k++) {
			this.gates.push(Math.round(((k + 0.62) / count) * (NODES - 1)));
			this.held.push(0);
		}
		for (let j = 0; j < 4; j++) {
			this.wander.push({
				k: ((j + 1.3) * Math.PI) / (NODES - 1),
				ph: this.rand() * 6.283,
				rate: 0.004 + 0.006 * this.rand(),
				amp: 1 / (j + 1)
			});
		}
		this.loose();
		for (let i = 0; i < 90; i++) this.advance(0);
		this.compose(0);
	}

	/** Off course: a slow meander wide of the gates. */
	private loose() {
		const { d, off, v, course, wander } = this;
		for (let m = 0; m < NODES; m++) {
			let far = 0;
			for (const w of wander) far += w.amp * Math.sin(w.k * m * 2.1 + w.ph);
			off[m] = 0.3 * this.limit * far;
			d[m] = course[m] + off[m];
			v[m] = 0;
		}
		this.squalls.length = 0;
		this.wait = 10;
	}

	enter() {
		this.loose();
	}

	private spawn(s: number, n: number, towards: number, strong: number) {
		if (this.squalls.length >= MAX_SQUALLS) this.squalls.shift();
		const r = this.sigma * (1.5 + 0.9 * this.rand());
		this.squalls.push({
			s,
			n,
			vn: towards * this.sigma * (0.075 + 0.04 * this.rand()),
			vs: CARRY * this.ds * (0.2 + 0.3 * this.rand()),
			r,
			age: 0,
			life: 0,
			amp: strong
		});
	}

	/** How much of a squall is at a point (lane coordinates): a blunt head and a long tail behind it. */
	private static reach(q: Squall, s: number, n: number): number {
		const a = (s - q.s) / (0.85 * q.r);
		let b = ((n - q.n) / q.r) * (q.vn < 0 ? -1 : 1);
		if (b < 0) b /= 2.8;
		const e = a * a + b * b;
		return e < 9 ? Math.exp(-0.5 * e) : 0;
	}

	/** Lane coordinates of a point given in cells. */
	private along(x: number, y: number): [number, number] {
		const px = x - this.ox;
		const py = y - this.oy;
		return [px * this.ex + py * this.ey, -px * this.ey + py * this.ex];
	}

	tap(x: number, y: number) {
		const [s, n] = this.along(x, y);
		const m = Math.max(0, Math.min(NODES - 1, Math.round(s / this.ds)));
		const side = n >= this.d[m] ? -1 : 1;
		this.spawn(s, n, side, 1.5);
	}

	private advance(g: number) {
		const { d, off, v, course, squalls, ds, sigma, limit } = this;
		const kp = 0.0004 + 0.012 * g * g;
		const kd = 2 * Math.sqrt(kp) * (0.12 + 0.88 * g);
		const free = (1 - g) * (1 - g);
		for (const w of this.wander) w.ph += w.rate;

		for (const q of squalls) {
			q.age++;
			q.n += q.vn;
			q.s += q.vs;
			const m = Math.max(0, Math.min(NODES - 1, Math.round(q.s / ds)));
			const past = (q.n - d[m]) * Math.sign(q.vn);
			q.life = Math.min(1, q.age / 40) * (1 - clamp01((past - 3.5 * sigma) / (4 * sigma)));
		}
		for (let i = squalls.length - 1; i >= 0; i--) {
			if (squalls[i].age > 40 && squalls[i].life <= 0.001) squalls.splice(i, 1);
		}

		// Everything is solved for how far the stream is off its course, so that on course is rest.
		const ptr = this.pointer;
		for (let sub = 0; sub < 2; sub++) {
			for (let m = 0; m < NODES; m++) {
				const left = off[m > 0 ? m - 1 : 0];
				const right = off[m < NODES - 1 ? m + 1 : NODES - 1];
				let force = TENSION * (left + right - 2 * off[m]) - kp * off[m];
				// With nobody holding it, slow currents carry it about.
				let drift = 0;
				for (const w of this.wander) drift += w.amp * Math.sin(w.k * m * 2.1 + w.ph);
				force += 0.0011 * free * limit * 0.1 * drift;
				const s = m * ds;
				const at = course[m] + off[m];
				for (const q of squalls) force += 0.017 * q.amp * q.life * Math.sign(q.vn) * Hold.reach(q, s, at);
				if (ptr.on > 0) {
					const a = (s - ptr.s) / (2 * sigma);
					const b = (at - ptr.n) / (2 * sigma);
					const e = a * a + b * b;
					if (e < 9) force += 0.02 * ptr.on * (at >= ptr.n ? 1 : -1) * Math.exp(-0.5 * e);
				}
				v[m] = (v[m] + 0.5 * force) / (1 + 0.5 * (LOSS + kd));
			}
			for (let m = NODES - 1; m >= 0; m--) {
				// Carried downstream: each node takes a little of the one before it.
				const up = off[m > 0 ? m - 1 : 0];
				off[m] += 0.5 * (v[m] - CARRY * (off[m] - up));
				const at = course[m] + off[m];
				if (at > limit) {
					off[m] = limit - course[m];
					if (v[m] > 0) v[m] = 0;
				} else if (at < -limit) {
					off[m] = -limit - course[m];
					if (v[m] < 0) v[m] = 0;
				}
				d[m] = course[m] + off[m];
			}
		}
		for (let k = 0; k < this.gates.length; k++) {
			const on = Math.abs(off[this.gates[k]]) < 0.7 * sigma ? 1 : 0;
			this.held[k] += (on - this.held[k]) * 0.12;
		}
	}

	step(p: number, probe: Probe, t: number) {
		const q = clamp01((p - 0.04) / 0.56);
		const g = q * q * (3 - 2 * q);
		const [ps, pn] = this.along(probe.x, probe.y);
		this.pointer.s = ps;
		this.pointer.n = pn;
		this.pointer.on += ((probe.on ? 1 : 0) - this.pointer.on) * 0.1;

		// The world keeps pushing, whatever the gain.
		if (--this.wait <= 0) {
			const { rand } = this;
			const s = (0.3 + 0.62 * rand()) * this.len;
			const m = Math.round(s / this.ds);
			const side = rand() < 0.5 ? -1 : 1;
			this.spawn(s, this.d[m] - side * this.sigma * 6.5, side, 1);
			this.wait = 38 + Math.floor(60 * rand());
		}
		this.advance(g);
		this.compose(t);
	}

	private compose(t: number) {
		const { nx, ny } = this.L;
		const { field, vx, vy, d, squalls, ds, sigma, ex, ey, ox, oy } = this;
		const inv = 1 / (2 * sigma * sigma);
		const reach = 3.3 * sigma;
		const ptr = this.pointer;
		const pr = 1.7 * sigma;
		for (let j = 0; j < ny; j++) {
			const py = j + 0.5 - oy;
			for (let i = 0; i < nx; i++) {
				const px = i + 0.5 - ox;
				const s = px * ex + py * ey;
				const n = -px * ey + py * ex;
				let fm = s / ds;
				if (fm < 0) fm = 0;
				else if (fm > NODES - 1.001) fm = NODES - 1.001;
				const m = fm | 0;
				const off = n - (d[m] + (d[m + 1] - d[m]) * (fm - m));
				let value = 0;
				let flow = 0;
				if (off > -reach && off < reach) {
					flow = Math.exp(-off * off * inv);
					// A slow swell running down the stream.
					value = flow * (0.9 + 0.05 * Math.sin(0.12 * s - 1.3 * t));
				}
				// What pushes shows around the stream, not through it.
				let push = 0;
				for (const q of squalls) push += 0.46 * Math.min(1.2, q.amp) * q.life * Hold.reach(q, s, n);
				if (ptr.on > 0.01) {
					const a = (s - ptr.s) / pr;
					const b = (n - ptr.n) / pr;
					const e = a * a + b * b;
					if (e < 9) push += 0.4 * ptr.on * Math.exp(-0.5 * e);
				}
				value -= push * (1 - flow) * (1 - flow);
				const k = j * nx + i;
				field[k] = value;
				vx[k] = ex * flow * 0.8;
				vy[k] = ey * flow * 0.8;
			}
		}
	}

	/** The gates: two posts either side of the course. They light when the stream runs between them. */
	glyphs(out: Glyph[]) {
		const { gates, course, ds, sigma, ex, ey, ox, oy } = this;
		const gap = 1.95 * sigma;
		for (let k = 0; k < gates.length; k++) {
			const m = gates[k];
			const s = m * ds;
			const n = course[m];
			const x = ox + s * ex - n * ey;
			const y = oy + s * ey + n * ex;
			out.push({ kind: 'gate', x, y, dx: -ey * gap, dy: ex * gap, on: this.held[k], a: 1 });
		}
	}
}
