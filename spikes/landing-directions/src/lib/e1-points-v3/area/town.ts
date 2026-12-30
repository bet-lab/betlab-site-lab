// A dense, low neighbourhood in the round, as the wind tunnel had it: its houses with their roofs, its streets with their
// kerbs and crossings, and the trees along them. x runs along the street towards the east-north-east, y across it towards
// the north-north-west, in metres.
import { clamp, mix, seeded } from './math.js';
import { Faces, Lines, Motes } from './model.js';
import type { RGB } from './stipple.js';
import { houses } from './town-houses.js';

export type P2 = readonly [x: number, y: number];
export type House = { high: number; poly: P2[]; at: P2 };

export const town: readonly House[] = (() => {
	const raw = atob(houses), n = new Int16Array(new Uint8Array([...raw].map((c) => c.charCodeAt(0))).buffer), out: House[] = [];
	for (let i = 0; i < n.length; ) {
		const high = n[i++] / 4, many = n[i++], poly: [number, number][] = [];
		for (let k = 0; k < many; k++) {
			const [x, y] = poly[k - 1] ?? [0, 0];
			poly.push([x + n[i++] / 4, y + n[i++] / 4]);
		}
		out.push({ high, poly, at: [poly.reduce((a, p) => a + p[0] / many, 0), poly.reduce((a, p) => a + p[1] / many, 0)] });
	}
	return out;
})();

const LINE: RGB = [146, 172, 208];
export const LEAF: RGB = [118, 152, 136];
/** how much light a wall catches that looks towards there: most to the south, least to the north */
const sun = (nx: number, ny: number) => 0.5 - 0.5 * (0.2 * nx + 0.98 * ny);
const between = (a: readonly number[], b: readonly number[], k = 0.5) => a.map((v, i) => mix(v, b[i], k));

/** The triangles of a flat roof, whatever its outline: one corner after another is cut off, where nothing of the rest lies in
 *  what is cut. */
export function cut(p: readonly P2[]): P2[][] {
	const left = [...p], out: P2[][] = [], side = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), way = Math.sign(p.reduce((s, q, i) => s + side([0, 0], q, p[(i + 1) % p.length]), 0));
	while (left.length > 2) {
		const three = (k: number) => [left.at(k - 1)!, left[k], left[(k + 1) % left.length]] as const;
		const k = left.findIndex((_, k) => {
			const [a, b, c] = three(k);
			return side(a, b, c) * way > 0 && !left.some((q) => q !== a && q !== b && q !== c && side(a, b, q) * way >= 0 && side(b, c, q) * way >= 0 && side(c, a, q) * way >= 0);
		});
		if (k >= 0) out.push([...three(k)]);
		// (where there is none, what is left lies on one line)
		left.splice(Math.max(0, k), 1);
	}
	return out;
}

/** a house: under a roof with a ridge where it is low and has four corners, or under a flat one with something on it. `roof`:
 *  how much brighter than usual the roofs are: against the dark of the streets they are what the town is read by */
export function house(walls: Faces, lines: Lines, { poly: p, high, at: [cx, cy] }: House, a: number, fine: number, next: () => number, roof = 1) {
	const n = p.length, long = (i: number) => Math.hypot(p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1]);
	const less = Math.min(long(0), long(1)), ridge = n === 4 && high <= 9 && less < 13, eave = ridge ? high - 0.7 : high;
	for (let i = 0; i < n; i++) {
		const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % n], w = long(i) || 1, s = sun((y1 - y0) / w, (x0 - x1) / w);
		walls.face([[x0, y0, 0], [x1, y1, 0], [x1, y1, eave], [x0, y0, eave]], 0.05 + 0.1 * s, 0.015);
		lines.line([x0, y0, 0], [x1, y1, 0], LINE, a * 0.35);
		lines.line([x0, y0, 0], [x0, y0, eave], LINE, a * 0.35, 1, a);
		lines.line([x0, y0, eave], [x1, y1, eave], LINE, a);
	}
	if (ridge) {
		// along its longer sides
		const first = long(0) >= long(1) ? 0 : 1, [A, B, C, D] = [0, 1, 2, 3].map((i) => [...p[(i + first) % 4], eave]), up = eave + less * 0.32, g0 = between(D, A), g1 = between(B, C);
		g0[2] = g1[2] = up;
		for (const [u, v, q, r] of [[A, B, g1, g0], [C, D, g0, g1]]) {
			const w = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
			walls.face([u, v, q, r], roof * (0.1 + 0.11 * sun((v[1] - u[1]) / w, (u[0] - v[0]) / w)));
		}
		walls.face([D, A, g0], 0.09);
		walls.face([B, C, g1], 0.09);
		lines.line(g0, g1, LINE, a * 1.3);
		for (const [u, v] of [[A, g0], [D, g0], [B, g1], [C, g1]]) lines.line(u, v, LINE, a);
		const m = fine > 0.3 ? Math.floor(Math.max(long(0), long(1)) / 1.1) : 0;
		for (let i = 1; i < m; i++) for (const [u, v] of [[A, B], [D, C]]) lines.line(between(u, v, i / m), between(g0, g1, i / m), LINE, a * 0.2 * fine, 0.8);
		return;
	}
	for (const t of cut(p)) walls.face(t.map(([x, y]) => [x, y, high]), 0.13 * roof);
	if (high > 12) storeys(lines, p, high, a);
	if (fine < 0.3) return;
	// the inner edge of its parapet, and the head of its stairs
	const k = 0.93;
	lines.way(p.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k, high]), LINE, a * 0.4, 0.8, true);
	if (n > 6 || long(0) < 7 || long(1) < 7) return;
	const [ux, uy] = [(p[1][0] - p[0][0]) / long(0), (p[1][1] - p[0][1]) / long(0)], o = [cx + (next() - 0.5) * long(0) * 0.4, cy + (next() - 0.5) * long(0) * 0.2], w = 1.6, z = high + 2.3;
	const c = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([s, t]): P2 => [o[0] + s * ux - t * uy, o[1] + s * uy + t * ux]);
	for (let i = 0; i < 4; i++) {
		const [u, v] = [c[i], c[(i + 1) % 4]], s = sun((v[1] - u[1]) / (2 * w), (u[0] - v[0]) / (2 * w));
		walls.face([[...u, high], [...v, high], [...v, z], [...u, z]], 0.06 + 0.09 * s);
		lines.line([...u, high], [...u, z], LINE, a * 0.7, 0.9);
		lines.line([...u, z], [...v, z], LINE, a * 0.8, 0.9);
	}
	walls.face(c.map((q) => [...q, z]), 0.16);
}

/** the floors of what is high, and its windows */
function storeys(lines: Lines, p: readonly P2[], high: number, a: number) {
	p.forEach((u, i) => {
		const v = p[(i + 1) % p.length], w = Math.hypot(v[0] - u[0], v[1] - u[1]), n = Math.floor(w / 3.4), at = (k: number, z: number) => [...between(u, v, k), z];
		for (let z = 0; z < high - 2; z += 3) {
			if (z) lines.line(at(0, z), at(1, z), LINE, a * 0.5, 0.9);
			for (let k = 0; k < n; k++) lines.way([at((k + 0.22) / n, z + 0.8), at((k + 0.78) / n, z + 0.8), at((k + 0.78) / n, z + 2.2), at((k + 0.22) / n, z + 2.2)], LINE, a * 0.42, 0.8, true);
		}
	});
}

/** a line along the middle of the main street, and how wide the way for cars is */
export const STREET: readonly P2[] = [[-150, 24], [-121, 8], [-100, -2.6], [-81, -2.6], [-60, -1.8], [-40, -0.2], [-28, 0.4], [-9, 0.8], [8, 1.8], [33, 3.4], [59, 3.6], [91, 4.4], [133, 7], [170, 10]];
export const HALF = 3;
/** the place `s` m along a way, how it goes on there, and the way's length */
export function along(way: readonly P2[], s: number): { at: P2; to: P2 } {
	for (let i = 1; i < way.length; i++) {
		const [a, b] = [way[i - 1], way[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
		if (s <= d || i === way.length - 1) {
			const k = s / d;
			return { at: [mix(a[0], b[0], k), mix(a[1], b[1], k)], to: [(b[0] - a[0]) / d, (b[1] - a[1]) / d] };
		}
		s -= d;
	}
	return { at: way[0], to: [1, 0] };
}
export const length = (way: readonly P2[]) => way.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0);

/** a street: its kerbs, and dashes along its middle; `gaps`: where along it another one opens into it, m */
export function street(lines: Lines, way: readonly P2[], half: number, a: number, gaps: readonly (readonly [from: number, to: number, side: number])[] = [], dashes = true) {
	const all = length(way), at = (s: number, o: number) => {
		const { at: [x, y], to: [u, v] } = along(way, s);
		return [x - v * o, y + u * o, 0];
	};
	for (const side of [-1, 1])
		for (let s = 0; s < all; s += 2) {
			if (gaps.some(([f, t, w]) => w === side && s + 2 > f && s < t)) continue;
			lines.line(at(s, side * half), at(Math.min(all, s + 2), side * half), LINE, a * 0.8);
		}
	if (dashes) for (let s = 1; s < all; s += 5) if (!gaps.some(([f, t]) => s + 2 > f && s < t)) lines.line(at(s, 0), at(s + 2.2, 0), LINE, a * 0.7, 1);
}
/** a line of dashes round a piece of ground */
export function fence(lines: Lines, corners: readonly P2[], c: RGB, a: number) {
	corners.forEach((p, i) => {
		const q = corners[(i + 1) % corners.length], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2), at = (k: number) => [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n), 0];
		for (let k = 0; k < n; k++) lines.line(at(k), at(k + 0.55), c, a, 1);
	});
}
/** a crossing: its bars lie along the street */
export function crossing(lines: Lines, way: readonly P2[], s: number, half: number, a: number, deep = 3) {
	const { at: [x, y], to: [u, v] } = along(way, s);
	for (let o = -half + 0.5; o < half; o += 0.9) lines.line([x - v * o - (u * deep) / 2, y + u * o - (v * deep) / 2, 0], [x - v * o + (u * deep) / 2, y + u * o + (v * deep) / 2, 0], LINE, a, 1.7);
}

/** a tree: leaves on the outside of its crown, lighter where they look up and to the left */
export function tree(leaves: Motes, x: number, y: number, size: number, dots: number, px: number, a: number, next: () => number, c: RGB = LEAF) {
	for (let i = 0; i < dots; i++) {
		const up = 1 - 1.55 * ((i + 0.5) / dots), t = i * 2.39996 + next() * 0.7, r = Math.sqrt(1 - up * up), k = 0.82 + 0.26 * next(), nx = r * Math.cos(t), ny = r * Math.sin(t);
		const light = clamp(0.5 + 0.55 * up - 0.3 * ny - 0.2 * nx);
		leaves.mote(x + nx * size * k, y + ny * size * k, size * 1.9 + up * size * 0.86 * k, px * (0.75 + 0.45 * next()), c, a * (0.16 + 0.84 * light ** 1.3) * (0.7 + 0.3 * next()));
	}
}

/** where trees stand along the main street: every so many metres, on both of its sides, `off` m from its middle, where nothing else is */
export function planted(from: number, to: number, every: number, off: number, free: (x: number, y: number) => boolean, seed = 5): P2[] {
	const out: P2[] = [], next = seeded(seed);
	for (const side of [-1, 1])
		for (let s = from + (side > 0 ? every / 2 : 0); s < to; s += every) {
			const { at: [x, y], to: [u, v] } = along(STREET, s + (next() - 0.5)), p: P2 = [x - v * off * side, y + u * off * side];
			if (free(...p)) out.push(p);
		}
	return out;
}
/** the other street, behind the first */
const LANE: readonly P2[] = [[-150, 62], [-90, 57], [-30, 56.5], [40, 62.5], [110, 67], [150, 70]];
/** A part of the town as it is drawn where the wind is what counts: roofs that stand out against the dark of the streets.
 *  `at`: where along the main street it is crossed, m */
export function stage(houses: readonly House[], small: boolean, at: readonly number[], next: () => number): { walls: Faces; lines: Lines; ways: Lines } {
	const walls = new Faces(), lines = new Lines(), ways = new Lines(), a = small ? 0.3 : 0.27, fine = small ? 0.3 : 0.5;
	walls.light = [104, 147, 203];
	for (const h of houses) house(walls, lines, h, a, fine, next, 2);
	street(ways, STREET, HALF, 0.34);
	for (const s of at) crossing(ways, STREET, s, HALF, 0.34);
	street(ways, LANE, HALF, 0.28);
	return { walls, lines, ways };
}
/** whether a place is in a house, or nearer to one than that */
export function built(x: number, y: number, near = 0, all: readonly House[] = town): boolean {
	return all.some(({ poly: p, at }) => {
		if (Math.abs(at[0] - x) > 45 || Math.abs(at[1] - y) > 45) return false;
		let inside = false, d = Infinity;
		for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
			const [ax, ay] = p[j], [bx, by] = p[i];
			if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
			const k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1));
			d = Math.min(d, Math.hypot(x - mix(ax, bx, k), y - mix(ay, by, k)));
		}
		return inside || d < near;
	});
}
