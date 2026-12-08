// One grid, one field on screen, and a list of problems that take turns solving it. When the
// visitor moves on, the next problem arrives behind a front that crosses the screen; while it
// crosses, both problems are being solved and the field shows each on its own side of the front.

import type { Glyph, Layout, Probe, Problem } from './types.js';
import { smooth } from './types.js';
import { frontFor, maskAt, orderAt, regionFor, stageFor, taken, type Front, type Kind } from './scenes.js';
import { Sources } from './problems/sources.js';
import { Lattice } from './problems/lattice.js';
import { Convection } from './problems/convection.js';
import { Reveal } from './problems/reveal.js';
import { Spiral } from './problems/spiral.js';
import { Hold } from './problems/hold.js';

export type { Kind };

function make(kind: Kind, L: Layout): Problem {
	const region = regionFor(kind, L);
	switch (kind) {
		case 'sources':
			return new Sources(L, region, 'opening');
		case 'molecules':
			return new Lattice(L, region, stageFor(kind, L));
		case 'heat':
			return new Convection(L, region);
		case 'inference':
			return new Reveal(L, region);
		case 'learning':
			return new Spiral(L, region);
		case 'control':
		case 'rest':
			return new Hold(L);
		case 'open':
			return new Sources(L, region, 'closing');
	}
}

export class Engine {
	/** RGBA per cell for the renderer: value, flow x, flow y, haze. */
	readonly data: Float32Array;
	readonly glyphs: Glyph[] = [];
	/** Which scene's marks each glyph belongs to (0 outgoing, 1 incoming), by index. */
	readonly glyphScene: number[] = [];
	pulse = { x: 0, y: 0, r: 0, a: 0 };
	private problems: (Problem | null)[];
	private orders: (Float32Array | null)[];
	private fronts: Front[];
	private onStage = new Set<number>();

	constructor(
		readonly L: Layout,
		readonly kinds: Kind[]
	) {
		this.data = new Float32Array(L.nx * L.ny * 4);
		this.problems = kinds.map(() => null);
		this.orders = kinds.map(() => null);
		this.fronts = kinds.map((kind) => frontFor(kind, L));
	}

	private ensure(k: number): Problem {
		let problem = this.problems[k];
		if (problem) return problem;
		// 'rest' is the scene before it, still running, in another place on the screen.
		if (this.kinds[k] === 'rest' && k > 0) problem = this.ensure(k - 1);
		else problem = make(this.kinds[k], this.L);
		this.problems[k] = problem;
		return problem;
	}

	/** When the front that brings scene `k` in reaches each cell. */
	private order(k: number): Float32Array {
		let o = this.orders[k];
		if (o) return o;
		const { nx, ny, h } = this.L;
		o = this.orders[k] = new Float32Array(nx * ny);
		const front = this.fronts[k];
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) o[j * nx + i] = orderAt(front, this.L, (i + 0.5) * h, (j + 0.5) * h);
		}
		return o;
	}

	/** Build a scene before it is needed, so that its first frame does not stall the scroll. */
	prepare(k: number) {
		if (k < 0 || k >= this.kinds.length || this.problems[k]) return;
		this.ensure(k);
		this.order(k);
	}

	front(k: number): Front {
		return this.fronts[Math.max(0, Math.min(this.kinds.length - 1, k))];
	}

	/**
	 * Advance one frame. Scene `a` is on stage; `w` (0–1) is how far scene `a + 1` has come in.
	 * `pa`, `pb`: scroll progress within each.
	 */
	frame(a: number, w: number, pa: number, pb: number, probe: Probe, t: number, head = 0, foot = 0) {
		const { L } = this;
		const last = this.kinds.length - 1;
		a = Math.max(0, Math.min(last, a));
		if (a === last) w = 0;
		const A = this.ensure(a);
		const B = w > 0 ? this.ensure(a + 1) : null;
		const same = B === A;

		const now = new Set<number>([a]);
		if (B) now.add(a + 1);
		for (const k of now) if (!this.onStage.has(k)) this.problems[k]?.enter?.();
		this.onStage = now;

		if (w < 1 || same) A.step(same ? Math.max(pa, pb) : pa, probe, t);
		if (B && !same) B.step(pb, probe, t);

		const n = L.nx * L.ny;
		const d = this.data;
		const fa = A.field;
		if (B && !same) {
			const fb = B.field;
			const front = this.fronts[a + 1];
			const o = this.order(a + 1);
			const ax = A.vx;
			const ay = A.vy;
			const bx = B.vx;
			const by = B.vy;
			const as = A.soft;
			const bs = B.soft;
			for (let k = 0, m = 0; k < n; k++, m += 4) {
				const u = taken(front, w, o[k]);
				d[m] = fa[k] + (fb[k] - fa[k]) * u;
				d[m + 1] = (ax ? ax[k] : 0) * (1 - u) + (bx ? bx[k] : 0) * u;
				d[m + 2] = (ay ? ay[k] : 0) * (1 - u) + (by ? by[k] : 0) * u;
				d[m + 3] = (as ? as[k] : 0) * (1 - u) + (bs ? bs[k] : 0) * u;
			}
		} else {
			const { vx, vy, soft } = A;
			for (let k = 0, m = 0; k < n; k++, m += 4) {
				d[m] = fa[k];
				d[m + 1] = vx ? vx[k] : 0;
				d[m + 2] = vy ? vy[k] : 0;
				d[m + 3] = soft ? soft[k] : 0;
			}
		}

		// Marks: each scene's own, faded by its stage and by which side of the front they are on.
		this.glyphs.length = 0;
		this.glyphScene.length = 0;
		const mark = (problem: Problem, k: number, incoming: boolean) => {
			const from = this.glyphs.length;
			problem.glyphs(this.glyphs, probe);
			const stage = stageFor(this.kinds[k], L);
			// The same problem carried to another place: its marks follow it there.
			const next = same ? stageFor(this.kinds[a + 1], L) : null;
			const ease = w * w * (3 - 2 * w);
			const front = this.fronts[a + 1];
			for (let i = from; i < this.glyphs.length; i++) {
				const g = this.glyphs[i];
				const x = g.x * L.h;
				const y = g.y * L.h;
				let alpha = maskAt(stage, L.portrait, x, y);
				if (next) alpha += (maskAt(next, L.portrait, x, y) - alpha) * ease;
				// Where the field is held low behind text, its marks go altogether.
				alpha *= smooth(0.25, 0.6, alpha);
				// Clear of the header, and of the footer when it is on screen.
				alpha *= smooth(head * 0.9, head * 2, y);
				if (foot > 0) alpha *= 1 - smooth(L.H - foot - 60, L.H - foot, y);
				if (B && !same) {
					const u = taken(front, w, orderAt(front, L, x, y));
					alpha *= incoming ? u : 1 - u;
				}
				g.a *= alpha;
				this.glyphScene.push(incoming ? 1 : 0);
			}
		};
		mark(A, a, false);
		if (B && !same) mark(B, a + 1, true);

		const pulse = (w > 0.5 && B ? B : A).pulse;
		if (pulse) {
			this.pulse.x = pulse.x;
			this.pulse.y = pulse.y;
			this.pulse.r = pulse.r;
			this.pulse.a = pulse.a * (B && !same ? Math.abs(2 * w - 1) : 1);
		} else {
			this.pulse.a = 0;
		}
	}

	tap(a: number, w: number, x: number, y: number) {
		const k = Math.max(0, Math.min(this.kinds.length - 1, w > 0.5 ? a + 1 : a));
		this.problems[k]?.tap?.(x, y);
	}
}
