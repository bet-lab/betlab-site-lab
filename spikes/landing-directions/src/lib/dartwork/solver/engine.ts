// One grid, one field on screen, and a list of problems that take turns solving it. A problem that
// comes on stage starts from whatever is on screen at that moment, so the field is never reset:
// the last solution is always the next problem's starting point.

import type { Carry, Glyph, Layout, Probe, Problem } from './types.js';
import { Heat } from './problems/heat.js';
import { Ions } from './problems/ions.js';
import { Flow } from './problems/flow.js';
import { Inference } from './problems/gp.js';
import { Learning } from './problems/mlp.js';
import { Control } from './problems/control.js';

export type Kind = 'sources' | 'molecules' | 'heat' | 'inference' | 'learning' | 'control' | 'open';

/** The opening field: warm and cool elements, placed in units of the open part's half-size. */
const OPENING: [number, number, number][] = [
	[-0.62, -0.5, 1],
	[-0.05, -0.72, -0.8],
	[0.55, -0.6, 0.9],
	[1.05, -0.2, -0.7],
	[-0.5, 0.12, -1],
	[0.12, -0.08, 1],
	[0.66, 0.22, -0.9],
	[-0.72, 0.66, 0.7],
	[-0.1, 0.62, -0.8],
	[0.5, 0.78, 1],
	[1.1, 0.6, 0.6]
];

function make(kind: Kind, L: Layout): Problem {
	switch (kind) {
		case 'sources':
			return new Heat(L, OPENING);
		case 'molecules':
			return new Ions(L);
		case 'heat':
			return new Flow(L);
		case 'inference':
			return new Inference(L);
		case 'learning':
			return new Learning(L);
		case 'control':
			return new Control(L);
		case 'open':
			return new Heat(L, []);
	}
}

export class Engine {
	/** RGBA per cell for the renderer: value, flow x, flow y, unused. */
	readonly data: Float32Array;
	readonly glyphs: Glyph[] = [];
	haze = 0;
	private shown: Float32Array;
	private problems: (Problem | null)[];
	private current = -1;

	constructor(
		readonly L: Layout,
		readonly kinds: Kind[]
	) {
		this.data = new Float32Array(L.nx * L.ny * 4);
		this.shown = new Float32Array(L.nx * L.ny);
		this.problems = kinds.map(() => null);
	}

	private ensure(k: number): Problem {
		let problem = this.problems[k];
		if (problem) return problem;
		problem = this.problems[k] = make(this.kinds[k], this.L);
		const from = this.current >= 0 ? this.problems[this.current] : null;
		const carry: Carry = from ? from.carry() : { field: this.shown.slice(), points: [] };
		problem.start(carry);
		if (this.current < 0 && this.kinds[k] === 'sources') {
			// The very first field arrives already settled, so the page opens on a finished picture.
			const still: Probe = { x: 0, y: 0, on: false };
			for (let i = 0; i < 110; i++) problem.step(0, still, 0);
		}
		return problem;
	}

	/**
	 * Advance one frame. Scene `a` is on stage; `w` (0–1) is how far scene `a + 1` has come in.
	 * `pa`, `pb`: scroll progress within each.
	 */
	frame(a: number, w: number, pa: number, pb: number, probe: Probe, t: number) {
		const last = this.kinds.length - 1;
		a = Math.max(0, Math.min(last, a));
		if (a === last) w = 0;
		if (this.current < 0 && a > 0) {
			// Opened part-way down the page: the opening field is still where everything starts.
			this.ensure(0);
			this.current = 0;
		}
		const A = this.ensure(a);
		if (this.current < 0) this.current = a;
		const B = w > 0 ? this.ensure(a + 1) : null;
		if (w < 1) A.step(pa, probe, t);
		if (B) B.step(pb, probe, t);

		const n = this.shown.length;
		const fa = A.field;
		const d = this.data;
		const shown = this.shown;
		if (B) {
			const fb = B.field;
			for (let k = 0; k < n; k++) shown[k] = fa[k] + (fb[k] - fa[k]) * w;
		} else {
			shown.set(fa);
		}
		for (let k = 0, m = 0; k < n; k++, m += 4) {
			d[m] = shown[k];
			d[m + 1] = 0;
			d[m + 2] = 0;
		}
		for (const [problem, weight] of [
			[A, 1 - w],
			[B, w]
		] as [Problem | null, number][]) {
			if (!problem || !problem.vx || !problem.vy || weight <= 0) continue;
			const s = weight * (problem.flow ?? 1);
			const { vx, vy } = problem;
			for (let k = 0, m = 0; k < n; k++, m += 4) {
				d[m + 1] += s * vx[k];
				d[m + 2] += s * vy[k];
			}
		}
		this.haze = (A.haze ?? 0) * (1 - w) + (B?.haze ?? 0) * w;
		this.glyphs.length = 0;
		A.glyphs(this.glyphs, 1 - w, probe);
		if (B) B.glyphs(this.glyphs, w, probe);
		this.current = w < 0.5 || !B ? a : a + 1;
	}

	tap(x: number, y: number) {
		if (this.current >= 0) this.problems[this.current]?.tap?.(x, y);
	}
}
