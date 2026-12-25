// How the neighbourhood of the heat that is shared is drawn: many pieces of line as one, faces that catch a little
// light, and the ways of its paths, its river and its greens.
import type { Field, Ink, Stroke } from './ink.js';
import type { Pt } from './footprint.js';
import type { RGB } from './stipple.js';

/** a place on the paper that words keep free */
export type Box = { x0: number; y0: number; x1: number; y1: number };

/** Many pieces of line as one stroke: between them it goes on out of sight. */
export class Pen {
	private readonly x: number[] = [];
	private readonly y: number[] = [];
	private readonly a: number[] = [];
	constructor(
		private readonly seen: (x: number, y: number) => number,
		private readonly clear: Box[]
	) {}
	private put(x: number, y: number, a: number) {
		this.x.push(x);
		this.y.push(y);
		this.a.push(a);
	}
	add(pieces: Pt[][], a: number) {
		for (const piece of pieces.flatMap(parts)) {
			// what fades, and what a name stands on, needs places on the way
			const p: Pt[] = [piece[0]];
			for (let i = 1; i < piece.length; i++) {
				const [b, c] = [piece[i - 1], piece[i]], long = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.ceil(long / (this.clear.length && long > 70 ? 12 : 60));
				for (let k = 1; k <= n; k++) p.push([b[0] + ((c[0] - b[0]) * k) / n, b[1] + ((c[1] - b[1]) * k) / n]);
			}
			const on = p.map(([x, y]) => (this.clear.some((r) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) ? 0 : a * this.seen(x, y)));
			if (p.length < 2 || on.every((v) => v < 0.012)) continue;
			const n = p.length - 1, end = (i: number, j: number) => {
				const l = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) || 1;
				for (const d of i ? [0.4, 0.9] : [0.9, 0.4]) this.put(p[i][0] - ((p[j][0] - p[i][0]) / l) * d, p[i][1] - ((p[j][1] - p[i][1]) / l) * d, 0);
			};
			end(0, 1);
			p.forEach(([x, y], i) => this.put(x, y, on[i]));
			end(n, n - 1);
		}
	}
	draw(ink: Ink, c: RGB, w: number): Stroke {
		const s = ink.stroke(Math.max(2, this.x.length), c, w);
		this.x.forEach((x, i) => {
			s.to(i, x, this.y[i]);
			s.a[i] = this.a[i];
		});
		s.ton = 1;
		s.arrive();
		return s;
	}
}

/** a line taken apart where it turns sharply: there its corner would stand out */
function parts(piece: Pt[]): Pt[][] {
	const out: Pt[][] = [[piece[0]]];
	for (let i = 1; i < piece.length; i++) {
		out[out.length - 1].push(piece[i]);
		if (i === piece.length - 1) break;
		const [a, b, c] = [piece[i - 1], piece[i], piece[i + 1]], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
		if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1) < -0.3) out.push([b]);
	}
	return out;
}
/** many faces of four corners as one field */
export function quads(ink: Ink, list: [Pt, Pt, Pt, Pt][], c: RGB, top: number, low: number): Field {
	const f = ink.field(Math.max(2, 4 * list.length), c, top, low);
	list.forEach(([p, q, r, s], i) => {
		// from one to the next by way of a point: nothing shows between
		f.to(4 * i, p[0], p[1], p[1]);
		f.to(4 * i + 1, p[0], p[1], r[1], r[0]);
		f.to(4 * i + 2, q[0], q[1], s[1], s[0]);
		f.to(4 * i + 3, s[0], s[1], s[1]);
	});
	f.ton = 1;
	f.arrive();
	return f;
}
/** a box with round corners */
export function pillow(u0: number, v0: number, u1: number, v1: number): Pt[] {
	return arcs([[(u0 + u1) / 2, v0, 0], [u1, v0, 12], [u1, v1, 12], [u0, v1, 12], [u0, v0, 12], [(u0 + u1) / 2, v0, 0]]);
}
/** a smooth way through places */
export function spline(p: readonly (readonly [number, number])[], per: number): Pt[] {
	const out: Pt[] = [];
	for (let i = 0; i < p.length - 1; i++) {
		const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
		for (let k = 0; k < per; k++) {
			const t = k / per, at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
			out.push([at(0), at(1)]);
		}
	}
	out.push(p[p.length - 1]);
	return out;
}
/** a way of straight pieces that turns by the radius given with each of its places; its turns are square */
export function arcs(pts: readonly (readonly [number, number, number])[]): Pt[] {
	const out: Pt[] = [[pts[0][0], pts[0][1]]];
	for (let i = 1; i < pts.length - 1; i++) {
		const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, d = Math.min(b[2], i > 1 ? la / 2 : la, i < pts.length - 2 ? lc / 2 : lc);
		const p: Pt = [b[0] + ((a[0] - b[0]) / la) * d, b[1] + ((a[1] - b[1]) / la) * d], q: Pt = [b[0] + ((c[0] - b[0]) / lc) * d, b[1] + ((c[1] - b[1]) / lc) * d], m: Pt = [p[0] + q[0] - b[0], p[1] + q[1] - b[1]];
		for (let k = 0; k <= 6; k++) {
			const t = (k / 12) * Math.PI;
			out.push([m[0] + (p[0] - m[0]) * Math.cos(t) + (q[0] - m[0]) * Math.sin(t), m[1] + (p[1] - m[1]) * Math.cos(t) + (q[1] - m[1]) * Math.sin(t)]);
		}
	}
	out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
	return out;
}
