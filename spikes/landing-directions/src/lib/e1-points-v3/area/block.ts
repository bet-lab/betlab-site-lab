// A piece of a neighbourhood with the ground under it, seen from the side the noon sun stands on and a little from
// above. Its buildings are drawn in fine lines, and what one of them stands before is left out. From their roofs the
// ways of the heat run down the walls, along the streets, and into boreholes.
import { clamp, seeded } from './math.js';

/** a place: across (down to the right), along (down to the left) and up, in steps of about nine metres */
export type Spot = readonly [u: number, v: number, z: number];
export type Pt = [number, number];

/** how much of a step shows down the page, and how much of one up */
const FLAT = 0.3;
export const UP = 1.35;
/** what the eye rises by for a step towards it */
const RISE = (2 * FLAT) / UP;

export class View {
	constructor(
		readonly x: number,
		readonly y: number,
		/** px a step across shows */
		readonly a: number
	) {}
	readonly at = ([u, v, z]: Spot): Pt => [this.x + (u - v) * this.a, this.y + (u + v) * FLAT * this.a - z * UP * this.a];
}

export type Lot = {
	kind: 'house' | 'flats' | 'hall';
	box: readonly [u0: number, v0: number, u1: number, v1: number];
	/** up to its eaves */
	tall: number;
	floors: number;
	/** where its pipes go: into the street along before it (s), or straight on to the rows of boreholes that lie to its right (e) or its left (w) */
	way: 's' | 'e' | 'w';
	pipes: number;
	/** where a pipe turns towards the front, if not under the wall it comes down */
	turn?: number;
};
export type Site = {
	wide: number;
	long: number;
	/** the middle of the street along, of the streets across, and half their width */
	along: number;
	across: number[];
	half: number;
	lots: Lot[];
	/** the boreholes: the middle of their field, how many across and along, and how far apart */
	store: { u: number; v: number; cols: number; rows: number; step: number };
	/** where the sun stands over it, from the far corner on: across the page, and how low in midwinter */
	sun: readonly [x: number, low: number];
	/** trees: where, and how big */
	trees: Spot[];
};

/** how deep the pipes lie under the streets, how far down the boreholes go, and the ground is shown */
export const PIPE = -0.34, FOOT = -2.05, DEEP = -2.35;
/** how far the eaves stand out */
const OUT = 0.07;

const row = (n: number, from: number, step: number) => Array.from({ length: n }, (_, i) => from + i * step);
const house = (u: number, v: number, way: Lot['way'], w = 1.06, d = 0.96, turn?: number): Lot => ({ kind: 'house', box: [u, v, u + w, v + d], tall: 0.52, floors: 2, way, pipes: 1, turn });

export const WIDE: Site = {
	wide: 12,
	long: 8,
	along: 4.05,
	across: [4.3, 8.72],
	half: 0.33,
	lots: [
		...row(3, 0.35, 1.2).map((u) => house(u, 0.4, 's', 1.02)),
		...row(3, 0.35, 1.2).map((u) => house(u, 2.35, 's', 1.02)),
		{ kind: 'hall', box: [4.95, 1.25, 8.05, 3.2], tall: 0.74, floors: 2, way: 's', pipes: 3 },
		{ kind: 'flats', box: [9.3, 0.4, 11.75, 1.36], tall: 1.95, floors: 7, way: 's', pipes: 2 },
		{ kind: 'flats', box: [9.3, 2.35, 11.75, 3.28], tall: 1.4, floors: 5, way: 's', pipes: 2 },
		{ kind: 'flats', box: [2.5, 4.5, 3.46, 6.86], tall: 1.12, floors: 4, way: 'e', pipes: 2 },
		{ kind: 'flats', box: [0.4, 4.5, 1.36, 6.86], tall: 1.68, floors: 6, way: 'e', pipes: 2 },
		house(9.4, 4.85, 'w'),
		house(10.72, 4.85, 'w', 1.06, 0.96, 10.1),
		house(10.72, 6.45, 'w')
	],
	store: { u: 6.5, v: 6.2, cols: 8, rows: 7, step: 0.45 },
	sun: [7, 1],
	trees: [
		...row(7, 5.0, 0.52).map((u): Spot => [u, 0.7, 0.23 + 0.04 * Math.sin(u * 9)]),
		...row(6, 4.86, 0.66).map((u): Spot => [u, 4.58, 0.22]),
		...row(4, 5.3, 0.66).map((v): Spot => [4.8, v, 0.23]),
		...row(4, 5.3, 0.66).map((v): Spot => [8.2, v, 0.22]),
		[5.6, 7.72, 0.25], [6.45, 7.78, 0.22], [7.3, 7.72, 0.24], [1.93, 5.2, 0.2], [1.93, 6.2, 0.22], [1.93, 7.2, 0.2], [9.8, 1.85, 0.21], [10.55, 1.85, 0.2], [11.3, 1.85, 0.21], [0.9, 1.86, 0.17], [2.1, 1.86, 0.17], [3.3, 1.86, 0.17], [9.35, 6.75, 0.24], [9.95, 7.2, 0.26], [9.5, 7.6, 0.2], [11.72, 6.15, 0.18]
	]
};
export const TALL: Site = {
	wide: 7.6,
	long: 5.9,
	along: 2.62,
	across: [3.75],
	half: 0.28,
	lots: [
		...row(3, 0.16, 1.12).map((u) => house(u, 1.15, 's', 0.98, 0.9)),
		{ kind: 'flats', box: [4.5, 0.6, 7.3, 1.95], tall: 1.75, floors: 6, way: 's', pipes: 3 },
		{ kind: 'flats', box: [2.1, 3.05, 3.15, 4.8], tall: 1.25, floors: 4, way: 'e', pipes: 2 },
		house(0.4, 3.35, 'e', 1.05, 1)
	],
	store: { u: 5.8, v: 4.35, cols: 6, rows: 6, step: 0.47 },
	sun: [0.7, -0.5],
	trees: [...row(5, 4.4, 0.62).map((u): Spot => [u, 3.12, 0.22]), ...row(4, 3.6, 0.6).map((v): Spot => [7.35, v, 0.23]), [4.9, 5.6, 0.25], [5.8, 5.65, 0.23], [6.7, 5.6, 0.25], [0.9, 0.55, 0.22], [2.2, 0.55, 0.2], [1.1, 5.0, 0.24]]
};

export type Line = { pts: Spot[]; a: number; wide?: number };
export type Built = {
	lines: Line[];
	/** the cells of its panels: the four corners, the upper edge first */
	panels: { quad: [Spot, Spot, Spot, Spot]; power: boolean }[];
	/** the middles of its windows and how tall they are */
	panes: { at: Spot; tall: number }[];
	/** the edges snow lies on, and the strips of roof the panels leave free */
	ledges: [Spot, Spot][];
	/** its outline as it is seen, and how high it is in all */
	hull: Pt[];
	top: number;
};

const quad = (a: Spot, b: Spot, c: Spot, d: Spot): Spot[] => [a, b, c, d, a];
const between = (a: Spot, b: Spot, k: number): Spot => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** panels on a sloping face given by its upper and its lower edge: their lines, and the cells between them */
function tiles(out: Built, a: Spot, b: Spot, c: Spot, d: Spot, cols: number, rows: number, power: boolean) {
	const at = (i: number, j: number) => between(between(a, b, i / cols), between(c, d, i / cols), j / rows);
	for (let j = 0; j <= rows; j++) out.lines.push({ pts: [at(0, j), at(cols, j)], a: j % rows ? 0.4 : 0.8 });
	for (let i = 0; i <= cols; i++) out.lines.push({ pts: [at(i, 0), at(i, rows)], a: i % cols ? 0.4 : 0.8 });
	for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) out.panels.push({ quad: [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], power });
}

export function build(lot: Lot, view: View): Built {
	const [u0, v0, u1, v1] = lot.box, h = lot.tall, out: Built = { lines: [], panels: [], panes: [], ledges: [], hull: [], top: h };
	const line = (a: number, ...pts: Spot[]) => out.lines.push({ pts, a });
	const floor = h / lot.floors;
	if (lot.kind === 'house') {
		const vm = (v0 + v1) / 2, r = (vm - v0) * 0.8, e = h - 0.05, s0 = v0 - OUT, s1 = v1 + OUT, g0 = u0 - OUT, g1 = u1 + OUT;
		out.top = h + r;
		line(0.6, [u0, v1, e], [u0, v1, 0], [u1, v1, 0], [u1, v1, e]);
		line(0.6, [u1, v1, 0], [u1, v0, 0], [u1, v0, e]);
		line(0.95, [g0, s1, e], [g1, s1, e], [g1, vm, h + r], [g0, vm, h + r], [g0, s1, e]);
		line(0.7, [g1, vm, h + r], [g1, s0, e]);
		const on = (u: number, k: number): Spot => [u, s1 + (vm - s1) * k, e + (h + r - e) * k];
		tiles(out, on(u0 + 0.1, 0.88), on(u1 - 0.1, 0.88), on(u0 + 0.1, 0.2), on(u1 - 0.1, 0.2), 6, 2, false);
		for (const k of [0, 0.05, 0.1, 0.15, 0.93, 1]) out.ledges.push([on(g0, k), on(g1, k)]);
		out.ledges.push([[g1, vm, h + r], [g1, s0, e]]);
		for (const k of [0.2, 0.5, 0.8]) for (const z of [0.14, 0.36]) if (z > 0.2 || k !== 0.5) out.panes.push({ at: [u0 + (u1 - u0) * k, v1, z], tall: 0.11 });
		line(0.45, [u0 + (u1 - u0) * 0.44, v1, 0], [u0 + (u1 - u0) * 0.44, v1, 0.2], [u0 + (u1 - u0) * 0.56, v1, 0.2], [u0 + (u1 - u0) * 0.56, v1, 0]);
		for (const k of [0.27, 0.73]) for (const z of [0.14, 0.36]) out.panes.push({ at: [u1, v0 + (v1 - v0) * k, z], tall: 0.11 });
		out.panes.push({ at: [u1, vm, h + r * 0.3], tall: 0.1 });
		out.hull = hull([[u0, v1, 0], [u1, v1, 0], [u1, v0, 0], [g0, s1, e], [g1, s1, e], [g1, s0, e], [g0, vm, h + r], [g1, vm, h + r]].map((p) => view.at(p as unknown as Spot)));
		return out;
	}
	const lip = 0.07;
	line(0.8, [u0, v1, h], [u0, v1, 0], [u1, v1, 0], [u1, v1, h]);
	line(0.8, [u1, v1, 0], [u1, v0, 0], [u1, v0, h]);
	line(0.95, ...quad([u0, v0, h], [u1, v0, h], [u1, v1, h], [u0, v1, h]));
	line(0.4, [u0, v1, h - lip], [u1, v1, h - lip], [u1, v0, h - lip]);
	out.ledges.push([[u0, v1, h], [u1, v1, h]], [[u1, v1, h], [u1, v0, h]], [[u0, v0, h], [u1, v0, h]], [[u0, v0, h], [u0, v1, h]], [[u0 + 0.06, v1 - 0.05, h], [u1 - 0.06, v1 - 0.05, h]], [[u1 - 0.07, v1, h], [u1 - 0.07, v0, h]]);
	const bays = (n: number, a: number, b: number) => row(n, a + (b - a) / n / 2, (b - a) / n);
	const step = lot.kind === 'hall' ? 0.23 : 0.3, front = bays(Math.round((u1 - u0) / step), u0 + 0.04, u1 - 0.04), side = bays(Math.round((v1 - v0) / step), v0 + 0.04, v1 - 0.04);
	for (let f = 0; f < lot.floors; f++) {
		const z = f * floor, mid = z + floor * 0.52;
		if (f) line(0.26, [u0, v1, z], [u1, v1, z], [u1, v0, z]);
		for (const u of front) out.panes.push({ at: [u, v1, mid], tall: floor * 0.44 });
		for (const v of side) out.panes.push({ at: [u1, v, mid], tall: floor * 0.44 });
	}
	// rows of panels that lean to the sun: heat in the ones before, electricity in the ones behind
	const n = Math.max(1, Math.floor((v1 - v0 - 0.1) / 0.62)), lean = 0.12, cols = Math.max(2, Math.round((u1 - u0 - 0.3) / 0.32));
	for (let i = 0; i < n; i++) {
		const v = v1 - 0.14 - i * 0.62, back = v - 0.36;
		tiles(out, [u0 + 0.15, back, h + 0.03 + lean], [u1 - 0.15, back, h + 0.03 + lean], [u0 + 0.15, v, h + 0.03], [u1 - 0.15, v, h + 0.03], cols, 1, i > 0);
	}
	out.top = h + 0.05;
	out.hull = hull([[u0, v1, 0], [u1, v1, 0], [u1, v0, 0], [u0, v1, h], [u1, v0, h], [u0, v0, h], [u1, v1, h]].map((p) => view.at(p as unknown as Spot)));
	return out;
}

/** the corners a set of places has around it, in turn */
function hull(pts: Pt[]): Pt[] {
	const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const half = (list: Pt[]) => {
		const out: Pt[] = [];
		for (const q of list) {
			while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
			out.push(q);
		}
		return out.slice(0, -1);
	};
	return [...half(p), ...half(p.reverse())];
}
const inside = (poly: Pt[], [x, y]: Pt): boolean => {
	for (let i = 0; i < poly.length; i++) {
		const a = poly[i], b = poly[(i + 1) % poly.length];
		if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0.4) return false;
	}
	return true;
};

/** what stands before what */
export class Sight {
	constructor(
		readonly view: View,
		private readonly lots: { lot: Lot; built: Built }[]
	) {}
	/** whether a place is behind one of the buildings; `own`: the one it is part of */
	hidden(p: Spot, own?: Lot): boolean {
		const at = this.view.at(p);
		for (const { lot, built } of this.lots) {
			if (lot === own || p[0] > lot.box[2] - 0.01 || p[1] > lot.box[3] - 0.01 || p[2] > built.top) continue;
			// from the place towards the eye: does it leave the building through its top before it has come to it?
			const far = Math.min(lot.box[2] - p[0], lot.box[3] - p[1]);
			if (far * RISE + p[2] < 0) continue;
			if (inside(built.hull, at)) return true;
		}
		return false;
	}
	/** the parts of a line that can be seen */
	cut(pts: readonly Spot[], own?: Lot): Pt[][] {
		const out: Pt[][] = [];
		let now: Pt[] = [], last: Pt | undefined;
		const end = () => {
			if (last) now.push(last);
			if (now.length > 1) out.push(now);
			now = [];
			last = undefined;
		};
		for (let i = 1; i < pts.length; i++) {
			const [a, b] = [this.view.at(pts[i - 1]), this.view.at(pts[i])], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6));
			for (let k = i > 1 ? 1 : 0; k <= n; k++) {
				const p = between(pts[i - 1], pts[i], k / n), at = this.view.at(p);
				if (this.hidden(p, own)) end();
				else if (!now.length || k === n) {
					now.push(at);
					last = undefined;
				} else last = at;
			}
		}
		end();
		return out;
	}
}

export type Way = {
	lot: number;
	/** from its beginning on the roof to its last borehole; the corners it has, and the same rounded */
	corners: Spot[];
	pts: Spot[];
	/** the boreholes it goes over: where each begins, and which of its points that is */
	drops: { at: Spot; i: number }[];
};
/** the places of the boreholes, column by column */
export function holes({ store: { u, v, cols, rows, step } }: Site): [number, number][] {
	return row(cols, u - ((cols - 1) * step) / 2, step).flatMap((x) => row(rows, v - ((rows - 1) * step) / 2, step).map((y): [number, number] => [x, y]));
}

/** a pipe on its way: where on its wall it comes down, where it turns to the boreholes, over which it goes, and its lane in the street */
type Net = { lot: number; j: number; at: number; to: number; over: [number, number][]; lane: number };
/** gives every pipe in the street a lane, so that none crosses another; they come in in the order they go out in */
function lanes(nets: Net[]): number {
	for (const dir of [1, -1]) {
		const done: Net[] = [];
		for (const n of nets.filter((n) => (n.to >= n.at ? 1 : -1) === dir).sort((a, b) => (b.at - a.at) * dir)) {
			const lo = Math.min(n.at, n.to) - 0.04, hi = Math.max(n.at, n.to) + 0.04;
			n.lane = 1 + Math.max(-1, ...done.filter((o) => Math.min(o.at, o.to) < hi && Math.max(o.at, o.to) > lo).map((o) => o.lane));
			done.push(n);
		}
	}
	return 1 + Math.max(0, ...nets.map((n) => n.lane));
}
/** `n` things given out evenly over `m` places, in turn */
const share = (n: number, m: number) => Array.from({ length: m }, (_, i) => Math.floor(((i + 1) * n) / m) - Math.floor((i * n) / m));
/** a row of boreholes cut into `n` pieces, the first of which is the nearest to where the pipes come from */
const pieces = <T>(list: T[], n: number): T[][] => share(list.length, n).map((k, i, all) => list.slice(all.slice(0, i).reduce((p, q) => p + q, 0)).slice(0, k));

/**
 * The way of every pipe: down its wall and over a row of boreholes. Those that come from the street along run in it in
 * a lane of their own and go over the far part of the field; the others go straight over the rows before it.
 * `beside` and `apart`: how far from one another they run down a wall and along a street
 */
export function ways(site: Site, beside: number, apart: number): Way[] {
	const { lots, along } = site, { cols, rows } = site.store, all = holes(site), hole = (c: number, r: number) => all[c * rows + r];
	const nets = (way: Lot['way']): Net[] => lots.flatMap((l, lot) => (l.way === way ? Array.from({ length: l.pipes }, (_, j): Net => ({ lot, j, at: (l.box[0] + l.box[2]) / 2 + (way === 'e' ? -1 : 1) * beside * (j - (l.pipes - 1) / 2), to: 0, over: [], lane: 0 })) : []));
	const [e, w, s] = [nets('e'), nets('w'), nets('s').sort((a, b) => a.at - b.at)], low = Math.ceil(Math.max(e.length, w.length) / 2), half = w.length ? cols / 2 : cols;
	// two at most to a row, the one behind the other
	for (const [list, from, step] of [[e, 0, 1], [w, cols - 1, -1]] as const) {
		let k = 0;
		share(list.length, low).reverse().forEach((n, i) => {
			const own = Array.from({ length: half }, (_, c) => hole(from + step * c, rows - low + i));
			pieces(own, n).forEach((over, j) => Object.assign(list[k++], { over, to: own[0][1] + (j - (n - 1) / 2) * apart }));
		});
	}
	let k = 0;
	share(s.length, cols).forEach((n, c) => {
		const own = Array.from({ length: rows - low }, (_, r) => hole(c, r));
		pieces(own, n).forEach((over, j) => {
			const net = Object.assign(s[k++], { over, to: own[0][0] + (j - (n - 1) / 2) * apart }), [u0, , u1] = lots[net.lot].box;
			// a wall that stands over against its boreholes sends them there straight
			if (lots[net.lot].kind === 'hall' && net.to > u0 + 0.1 && net.to < u1 - 0.1) net.at = net.to;
		});
	});
	const wide = lanes(s.filter((n) => n.at !== n.to)), gap = Math.min(apart, 1 / wide);
	return [...e, ...w, ...s].map((n): Way => {
		const l = lots[n.lot], [u0, v0, u1, v1] = l.box, out = l.kind === 'house' ? OUT : 0.01, face = v1 + out, eave = l.kind === 'house' ? l.tall - 0.05 : l.tall;
		// it begins at an end of the panels and gathers along their lower edge
		const side = n.at === n.to ? -0.5 : (n.j % 2 ? 1 : -1) * (u1 - u0), from = clamp(n.at + side, u0 + 0.16, u1 - 0.16), vm = (v0 + v1) / 2, edge = 0.2, z = l.kind === 'house' ? eave + (vm - v0) * 0.8 * edge : l.tall + 0.03, v = l.kind === 'house' ? face + (vm - face) * edge : v1 - 0.12;
		const turn = l.turn ?? n.at, lane = along + (n.lane - (wide - 1) / 2) * gap, over = n.over.map(([hu, hv]): Spot => (l.way === 's' ? [n.to, hv, PIPE] : [hu, n.to, PIPE]));
		const corners: Spot[] = [[from, v, z], [n.at, v, z], [n.at, face, eave], [n.at, face, PIPE]];
		if (l.way !== 's') {
			if (l.turn) corners.push([n.at, face + 0.14, PIPE], [turn, face + 0.14, PIPE]);
			corners.push([turn, n.to, PIPE]);
		} else if (n.at !== n.to) corners.push([n.at, lane, PIPE], [n.to, lane, PIPE]);
		const pts = soft([...corners, over[0]], 0.13), drops = [{ at: over[0], i: pts.length - 1 }];
		for (const p of over.slice(1)) {
			pts.push(between(pts[pts.length - 1], p, 0.5), p);
			drops.push({ at: p, i: pts.length - 1 });
		}
		return { lot: n.lot, corners: [...corners, over[over.length - 1]], pts, drops };
	});
}
/** a way with its corners rounded, and points enough on its long pieces */
function soft(pts: Spot[], r: number): Spot[] {
	const long = (a: Spot, b: Spot) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), out: Spot[] = [pts[0]];
	const to = (b: Spot) => {
		const a = out[out.length - 1], n = Math.ceil(long(a, b) / 0.34);
		for (let k = 1; k <= n; k++) out.push(between(a, b, k / n));
	};
	for (let i = 1; i < pts.length - 1; i++) {
		const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = long(a, b), lc = long(b, c);
		if (la < 0.02 || lc < 0.02) continue;
		const d = Math.min(r, la / 2, lc / 2), p = between(b, a, d / la), q = between(b, c, d / lc);
		to(p);
		for (let k = 1; k <= 4; k++) out.push(between(between(p, b, k / 4), between(b, q, k / 4), k / 4));
	}
	to(pts[pts.length - 1]);
	return out;
}

/** places in the ground of the store, each with how far it is from the nearest borehole and from the middle (0…1) */
export function grains(site: Site, n: number, seed: number): { at: Spot; near: number; out: number }[] {
	const { u, v, cols, rows, step } = site.store, all = holes(site), next = seeded(seed);
	const ru = (cols * step) / 2 + step * 0.7, rv = (rows * step) / 2 + step * 0.7;
	return Array.from({ length: n }, () => {
		const a = 2 * next() - 1, b = 2 * next() - 1, at: Spot = [u + a * ru, v + b * rv, PIPE - 0.06 + (FOOT - 0.16 - PIPE) * next()];
		let near = Infinity;
		for (const [hu, hv] of all) near = Math.min(near, Math.hypot(hu - at[0], hv - at[1]));
		return { at, near: clamp(near / (step * 1.5)), out: Math.max(Math.abs(a), Math.abs(b)) };
	});
}
