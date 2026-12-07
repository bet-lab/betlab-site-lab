// Control: the field is now a membrane that rings (a damped wave equation). It starts as the
// solution handed over and is asked to hold an ordered form instead: even bands that keep a slow,
// steady heading. Left alone it sloshes; as the feedback gain rises (proportional + derivative, with
// the target's own motion fed forward) it settles into the bands and stays there while the pointer
// keeps pushing it off.

import type { Carry, Glyph, Layout, Probe, Problem } from '../types.js';

const C2 = 0.22; // wave speed squared, cells² per step²
const LOSS = 0.003;

export class Control implements Problem {
	readonly field: Float32Array;
	private vel: Float32Array;
	private ref: Float32Array;
	private before: Float32Array;
	private error = 1;
	private seen = false;

	constructor(private L: Layout) {
		const n = L.nx * L.ny;
		this.field = new Float32Array(n);
		this.vel = new Float32Array(n);
		this.ref = new Float32Array(n);
		this.before = new Float32Array(n);
	}

	start(carry: Carry) {
		this.field.set(carry.field);
		this.vel.fill(0);
		this.seen = false;
	}

	step(p: number, probe: Probe, t: number) {
		const { nx, ny, R } = this.L;
		const { field: u, vel: v, ref, before } = this;
		// The target: bands across the body, slightly bowed, turning and advancing slowly.
		const { cx, cy } = this.L;
		const th = 0.5 + 0.11 * t;
		const ct = Math.cos(th);
		const st = Math.sin(th);
		const wave = (2 * Math.PI) / (0.62 * R);
		const ph = 0.5 * t;
		before.set(ref);
		for (let j = 0; j < ny; j++) {
			const y = j + 0.5 - cy;
			for (let i = 0; i < nx; i++) {
				const x = i + 0.5 - cx;
				const along = x * ct + y * st;
				const across = -x * st + y * ct;
				ref[j * nx + i] = 0.82 * Math.sin(wave * (along + (0.2 * across * across) / R) - ph);
			}
		}
		if (!this.seen) {
			before.set(ref);
			this.seen = true;
		}
		const g = p * p * (3 - 2 * p);
		const kp = 0.0004 + 0.05 * g * g;
		const kd = 2 * Math.sqrt(kp) * (0.12 + 0.88 * g);
		// The pointer pushes the membrane up where it is.
		// With nothing holding the membrane yet, a full push would only inflate it.
		const push = 0.004 + 0.031 * g * g;
		const pr = 0.1 * R;
		const inv = 1 / (2 * pr * pr);
		let err = 0;
		let norm = 1e-6;
		for (let s = 0; s < 2; s++) {
			for (let j = 1; j < ny - 1; j++) {
				const dy = j + 0.5 - probe.y;
				for (let i = 1; i < nx - 1; i++) {
					const k = j * nx + i;
					const lap = u[k - 1] + u[k + 1] + u[k - nx] + u[k + nx] - 4 * u[k];
					// Half of the target's per-frame change is its velocity for this half-step.
					const rdot = 0.5 * (ref[k] - before[k]);
					let force = C2 * lap + kp * (ref[k] - u[k]) + kd * rdot;
					if (probe.on) {
						const dx = i + 0.5 - probe.x;
						const d2 = (dx * dx + dy * dy) * inv;
						if (d2 < 8) force += push * Math.exp(-d2);
					}
					v[k] = (v[k] + force) / (1 + LOSS + kd);
				}
			}
			for (let k = 0; k < u.length; k++) u[k] += v[k];
		}
		for (let k = 0; k < u.length; k += 7) {
			err += (u[k] - ref[k]) ** 2;
			norm += ref[k] * ref[k];
		}
		this.error = Math.min(1, Math.sqrt(err / norm));
	}

	get haze(): number {
		return this.error;
	}

	glyphs(_out: Glyph[]) {}

	carry(): Carry {
		return { field: this.field.slice(), points: [] };
	}
}
