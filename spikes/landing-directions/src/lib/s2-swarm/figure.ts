// A "figure" is one shape the swarm can take: a set of groups (a curve the dots stream along,
// a filled rectangle, a grid…), each with a share of the dots. Slots are sorted left to right so
// dot k (the k-th dot from the left of the photo) always takes the k-th slot from the left — a
// dot keeps its side of the screen from figure to figure and colours stay where the photo had them.
import { rng } from './geom.js';

/** per-slot output: x, y, size multiplier, alpha, r, g, b, colour mix */
export type Out = Float64Array;
export type PosFn = (a: number, b: number, c: number, t: number, focus: number, o: Out) => void;
export type Gen = (k: number, n: number, r: () => number) => [number, number, number];
export type Group = { w: number; gen: Gen; pos: PosFn };


export class Fig {
	n: number;
	gi: Uint8Array;
	a: Float64Array;
	b: Float64Array;
	c: Float64Array;
	groups: Group[];
	X: Float32Array;
	Y: Float32Array;
	S: Float32Array;
	A: Float32Array;
	R: Float32Array;
	G: Float32Array;
	B: Float32Array;
	M: Float32Array;
	private o = new Float64Array(8);

	constructor(n: number, groups: Group[], seed = 7) {
		this.n = n;
		this.groups = groups;
		const r = rng(seed);
		const total = groups.reduce((s, g) => s + g.w, 0);
		// largest-remainder allocation so the counts add up to n exactly
		const raw = groups.map((g) => (g.w / total) * n);
		const counts = raw.map(Math.floor);
		let left = n - counts.reduce((s, c) => s + c, 0);
		const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((p, q) => q[0] - p[0]);
		for (let j = 0; left > 0; j = (j + 1) % order.length, left--) counts[order[j][1]]++;

		type S = { g: number; a: number; b: number; c: number; bx: number };
		const slots: S[] = [];
		const o = this.o;
		groups.forEach((g, gi) => {
			for (let k = 0; k < counts[gi]; k++) {
				const [a, b, c] = g.gen(k, counts[gi], r);
				resetOut(o);
				g.pos(a, b, c, 0, 0, o);
				slots.push({ g: gi, a, b, c, bx: o[0] + o[1] * 0.08 });
			}
		});
		slots.sort((p, q) => p.bx - q.bx);
		this.gi = new Uint8Array(n);
		this.a = new Float64Array(n);
		this.b = new Float64Array(n);
		this.c = new Float64Array(n);
		slots.forEach((s, i) => {
			this.gi[i] = s.g;
			this.a[i] = s.a;
			this.b[i] = s.b;
			this.c[i] = s.c;
		});
		this.X = new Float32Array(n);
		this.Y = new Float32Array(n);
		this.S = new Float32Array(n);
		this.A = new Float32Array(n);
		this.R = new Float32Array(n);
		this.G = new Float32Array(n);
		this.B = new Float32Array(n);
		this.M = new Float32Array(n);
	}

	place(t: number, focus: number, ox = 0, oy = 0) {
		const o = this.o;
		const gs = this.groups;
		for (let i = 0; i < this.n; i++) {
			resetOut(o);
			gs[this.gi[i]].pos(this.a[i], this.b[i], this.c[i], t, focus, o);
			this.X[i] = o[0] + ox;
			this.Y[i] = o[1] + oy;
			this.S[i] = o[2];
			this.A[i] = o[3];
			this.R[i] = o[4];
			this.G[i] = o[5];
			this.B[i] = o[6];
			this.M[i] = o[7];
		}
	}
}

export function resetOut(o: Out) {
	o[0] = 0;
	o[1] = 0;
	o[2] = 1;
	o[3] = 1;
	o[4] = 0;
	o[5] = 0;
	o[6] = 0;
	o[7] = 0;
}

/** Vector overlay drawn over a settled figure. Delays (d0) are fractions of the draw-in. */
export type Stroke = { d: string; kind: 'main' | 'aux' | 'dash' | 'fine'; d0: number };
export type Label = {
	x: number;
	y: number;
	t: string;
	a?: 'start' | 'middle' | 'end';
	d0: number;
	kind?: 'note' | 'tag' | 'num';
};
export type Mark = { x: number; y: number; r: number; d0: number; fill?: boolean };
export type Vec = { strokes: Stroke[]; labels: Label[]; marks: Mark[] };
export const emptyVec = (): Vec => ({ strokes: [], labels: [], marks: [] });
