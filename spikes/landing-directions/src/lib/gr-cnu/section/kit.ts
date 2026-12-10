// The drawing kit of the section study: an isometric projection and the few shapes the building is
// made of. Lengths are metres in the world (x along the long front, y the depth, z up) and tenths
// of a metre on the sheet. The camera looks from +x +y +z, so the faces that show are the ones
// facing +y (the front), +x (the end) and +z (the top).

export const U = 10;
const C = Math.cos(Math.PI / 6);

export type P3 = [number, number, number];
export type P2 = [number, number];
/** A rectangle on a face, in the face's own (u, v). */
export type R = { u0: number; u1: number; v0: number; v1: number };
/**
 * One path and its classes: a tone (`a` top · `b` front · `c` end · `k` cut · `g` glass · `i` the
 * dark inside · `y` what keeps heat · `p` a solar cell · `n` no fill) and a line (`x` none ·
 * `h` hair · `d` detail · `e` edge · `o` outline).
 */
export type Shape = { d: string; c: string };

export const pr = (p: P3): P2 => [(p[0] - p[1]) * C * U, ((p[0] + p[1]) * 0.5 - p[2]) * U];
const n = (v: number) => String(Math.round(v * 100) / 100);
const pts = (list: P3[]) => list.map((p) => pr(p).map(n).join(' ')).join('L');
export const path = (list: P3[], close = true) => `M${pts(list)}${close ? 'Z' : ''}`;

export type Plane = 'x' | 'y' | 'z';
/** A face's (u, v) in the world: on a y-face (x, z), on an x-face (y, z), on a z-face (x, y). */
export const on =
	(plane: Plane, c: number) =>
	(u: number, v: number): P3 =>
		plane === 'y' ? [u, c, v] : plane === 'x' ? [c, u, v] : [u, v, c];

export const quad = (plane: Plane, c: number, u0: number, v0: number, u1: number, v1: number) => {
	const f = on(plane, c);
	return path([f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)]);
};
export const rectOf = (plane: Plane, c: number, r: R) => quad(plane, c, r.u0, r.v0, r.u1, r.v1);

/** A face with holes: an outline in (u, v) and the rectangles cut out of it (fill-rule evenodd). */
export const face = (plane: Plane, c: number, outline: P2[], holes: R[] = []) => {
	const f = on(plane, c);
	return path(outline.map(([u, v]) => f(u, v))) + holes.map((h) => rectOf(plane, c, h)).join('');
};

export const seg = (a: P3, b: P3) => path([a, b], false);

/** The three faces of a box that show. */
export const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, line = 'e'): Shape[] => [
	{ d: quad('z', z1, x0, y0, x1, y1), c: `a ${line}` },
	{ d: quad('y', y1, x0, z0, x1, z1), c: `b ${line}` },
	{ d: quad('x', x1, y0, z0, y1, z1), c: `c ${line}` }
];

/** A circle drawn on a face. */
export const disc = (plane: Plane, c: number, cu: number, cv: number, r: number, steps = 36) => {
	const f = on(plane, c);
	const list: P3[] = [];
	for (let i = 0; i < steps; i++) {
		const t = (i / steps) * Math.PI * 2;
		list.push(f(cu + r * Math.cos(t), cv + r * Math.sin(t)));
	}
	return path(list);
};

/** A standing cylinder: its body and its lid. */
export const drum = (cx: number, cy: number, r: number, z0: number, z1: number): Shape[] => {
	const a = n(r * Math.SQRT2 * C * U);
	const b = n(r * Math.SQRT2 * 0.5 * U);
	const [x, yt] = pr([cx, cy, z1]);
	const yb = pr([cx, cy, z0])[1];
	const l = n(x - Number(a));
	const rt = n(x + Number(a));
	return [
		{ d: `M${l} ${n(yt)}L${l} ${n(yb)}A${a} ${b} 0 0 0 ${rt} ${n(yb)}L${rt} ${n(yt)}A${a} ${b} 0 0 1 ${l} ${n(yt)}Z`, c: 'b e' },
		{ d: `M${l} ${n(yt)}A${a} ${b} 0 1 0 ${rt} ${n(yt)}A${a} ${b} 0 1 0 ${l} ${n(yt)}Z`, c: 'a e' }
	];
};

/** What is left of the stretch [a, b] once the stretches in `cuts` are taken out. */
export const without = (a: number, b: number, cuts: [number, number][]) => {
	let left: [number, number][] = [[a, b]];
	for (const [c0, c1] of cuts) {
		left = left.flatMap(([s, e]) => {
			if (c1 <= s || c0 >= e) return [[s, e] as [number, number]];
			const out: [number, number][] = [];
			if (c0 > s) out.push([s, c0]);
			if (c1 < e) out.push([c1, e]);
			return out;
		});
	}
	return left.filter(([s, e]) => e - s > 0.01);
};

/** Lines along u at the heights `vs` on a face, broken where a hole is. */
export const rules = (plane: Plane, c: number, u0: number, u1: number, vs: number[], holes: R[], inside?: (u: number, v: number) => boolean) => {
	const f = on(plane, c);
	let d = '';
	for (const v of vs) {
		const cuts = holes.filter((h) => v > h.v0 - 0.001 && v < h.v1 + 0.001).map((h) => [h.u0, h.u1] as [number, number]);
		for (const [s, e] of without(u0, u1, cuts)) {
			if (inside && !inside((s + e) / 2, v)) continue;
			d += seg(f(s, v), f(e, v));
		}
	}
	return d;
};

/** Lines along v at the places `us` on a face, each from v0 to v1, broken where a hole is. */
export const posts = (plane: Plane, c: number, list: [number, number, number][], holes: R[]) => {
	const f = on(plane, c);
	let d = '';
	for (const [u, v0, v1] of list) {
		const cuts = holes.filter((h) => u > h.u0 - 0.001 && u < h.u1 + 0.001).map((h) => [h.v0, h.v1] as [number, number]);
		for (const [s, e] of without(v0, v1, cuts)) d += seg(f(u, s), f(u, e));
	}
	return d;
};

/** Text laid on a face: the matrix that sets its baseline along `along` and its descent along `down`. */
export const lay = (at: P3, along: P3, down: P3) => {
	const [e, f] = pr(at);
	const [a, b] = pr(along);
	const [c, d] = pr(down);
	return `matrix(${n(a / U)} ${n(b / U)} ${n(c / U)} ${n(d / U)} ${n(e)} ${n(f)})`;
};
