// What the drawings share, on the landing and on the pages under it: the few shapes a hand draws again and again on a
// building, on top of the pencil's own moves (../about/pencil.ts). Units are the photographs' own.
import { along, atX, line, run, sides, type Pt, type Quad, type Stroke as Drawn } from '../about/pencil.js';

/** A stroke of the pencil. `fine`: dots, for what lies in the ground and cannot be seen. `thin`: a lighter hand, for
 *  what repeats (the bars of a railing, the seams of a roof, the blades of a grille). `faint`: lighter still, for shading. */
export type Stroke = Drawn & { fine?: boolean; thin?: boolean; faint?: boolean };

/** One drawing: what goes, what comes. */
export type Plan = {
	/** the edge of its paper, where that is in the photograph: the lines stop at it */
	paper?: Quad;
	gone: Stroke[];
	new: Stroke[];
};

/** Several strokes put down together. */
export const all = (...d: (string | string[])[]): string => d.flat().filter(Boolean).join(' ');
/** A new line, and a line for what is taken away. */
export const add = (...d: (string | string[])[]): Stroke => ({ d: all(...d) });
export const off = (...d: (string | string[])[]): Stroke => ({ d: all(...d), dash: true });
export const thin = (...d: (string | string[])[]): Stroke => ({ d: all(...d), thin: true });

/** An upright at `x` from the top side of an opening to its sill. */
export const upright = (q: Quad, x: number, over = 0): string => line(atX(q[0], q[1], x), atX(q[3], q[2], x), over);
/** A level line across an opening, `t` of the way down. */
export const level = (q: Quad, t: number, over = 0): string => line(along(q[0], q[3], t), along(q[1], q[2], t), over);
/** An opening, its uprights, and any other lines in it. Its sides cross at the corners, less on a small one. */
export const opening = (q: Quad, xs: number[], ...more: string[]): Stroke =>
	add(sides(q, Math.min(4, Math.max(1.4, (q[1][0] - q[0][0]) * 0.05))), ...xs.map((x) => upright(q, x)), ...more);
/** A box seen from the front with its left or right side turning away. */
export const box = (q: Quad, side: [number, number, number], left = true): string =>
	all(run(q, true), left ? run([q[0], [side[0], side[1]], [side[0], side[2]], q[3]]) : run([q[1], [side[0], side[1]], [side[0], side[2]], q[2]]));
/** Uprights between two lines, at the given places. */
export const rails = (top: [Pt, Pt], foot: [Pt, Pt], xs: number[]): string => xs.map((x) => line(atX(...top, x), atX(...foot, x))).join(' ');
export const count = (n: number, f: (i: number) => number): number[] => Array.from({ length: n }, (_, i) => f(i));

/** Strokes followed in a photograph and packed as whole tenths: a start, then for every curve its handle and its end. */
export const stems = (packed: string): string =>
	packed
		.split(',')
		.map((s) => {
			const [x, y, ...v] = s.split(' ').map(Number), p = (i: number) => `${(x + v[i]) / 10} ${(y + v[i + 1]) / 10}`;
			let d = `M${x / 10} ${y / 10}`;
			for (let i = 0; i + 3 < v.length; i += 4) d += ` Q${p(i)} ${p(i + 2)}`;
			return d;
		})
		.join(' ');

/** Short straight strokes, packed the same way: a start and how far from there. */
export const ticks = (packed: string): string =>
	packed
		.split(',')
		.map((s) => {
			const [x, y, a, b] = s.split(' ').map(Number);
			return line([x / 10, y / 10], [(x + a) / 10, (y + b) / 10]);
		})
		.join(' ');

/** Strokes of straight pieces, packed the same way: a start, then each point as the way from the one before. */
export const runs = (packed: string): string =>
	packed
		.split(',')
		.map((s) => {
			const v = s.split(' ').map(Number);
			let [x, y] = v;
			let d = `M${x / 10} ${y / 10}`;
			for (let i = 2; i + 1 < v.length; i += 2) {
				x += v[i];
				y += v[i + 1];
				d += ` L${x / 10} ${y / 10}`;
			}
			return d;
		})
		.join(' ');

/** Straight strokes with what lies behind a post left out: every piece between `a` and `b` is dropped, along x or y. */
export function behind(d: string, a: number, b: number, axis: 0 | 1 = 0): string {
	const out: string[] = [];
	for (const sub of d.split('M').slice(1)) {
		const n = (sub.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
		const pts: Pt[] = [];
		for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
		if (/Z/.test(sub)) pts.push(pts[0]);
		for (let i = 0; i + 1 < pts.length; i++) {
			const [p, q] = [pts[i], pts[i + 1]], [s, e] = [p[axis], q[axis]];
			if (s > a && s < b && e > a && e < b) continue;
			if (Math.max(s, e) <= a || Math.min(s, e) >= b) out.push(line(p, q));
			else {
				const cut = (v: number): Pt => along(p, q, (v - s) / (e - s));
				if (Math.min(s, e) < a) out.push(line(s < e ? p : q, cut(a)));
				if (Math.max(s, e) > b) out.push(line(cut(b), s < e ? q : p));
			}
		}
	}
	return out.join(' ');
}
