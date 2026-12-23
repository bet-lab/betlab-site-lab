// The buildings of a neighbourhood, a little lifted from its map: the lines of each as they are seen from the side
// and from above, what tells it from the others (the racks of the data centre, the ice of the rink, the lanes of the
// pool, the yard of the school), and the places for its heat. What stands behind something is not drawn.
import { clamp } from './math.js';
import type { Id } from './district.js';

/** a place on the paper, and one in the neighbourhood: across, towards the eye, and up */
export type Pt = readonly [x: number, y: number];
export type Spot = readonly [u: number, v: number, z: number];

/** How the map is seen: turned a little, from half way up, everything in its true measure and nothing smaller for
 *  being far. */
export class View {
	private readonly c: number;
	private readonly s: number;
	private readonly flat: number;
	private readonly up: number;
	/** the way towards the eye */
	readonly eye: Spot;
	constructor(
		public x: number,
		public y: number,
		/** px for a step */
		readonly k: number,
		turn: number,
		tilt: number
	) {
		[this.c, this.s, this.flat, this.up] = [Math.cos(turn), Math.sin(turn), Math.sin(tilt), Math.cos(tilt)];
		this.eye = [-this.s, this.c, Math.tan(tilt)];
	}
	readonly at = (u: number, v: number, z = 0): Pt => [this.x + this.k * (u * this.c + v * this.s), this.y + this.k * ((v * this.c - u * this.s) * this.flat - z * this.up)];
	/** the place on the ground that is seen at a place on the paper */
	readonly ground = (x: number, y: number): Pt => {
		const a = (x - this.x) / this.k, b = (y - this.y) / this.k / this.flat;
		return [a * this.c - b * this.s, a * this.s + b * this.c];
	};
}

/** something that stands before what is behind it: upright, its outline without a dent */
export type Solid = { poly: readonly Pt[]; top: number };
type Kept = { n: [number, number, number][]; top: number; x0: number; y0: number; x1: number; y1: number };
const CELL = 48;
/** What hides what: a place is out of sight where the way from it to the eye goes through something solid. */
export class Sight {
	private readonly cells = new Map<number, Kept[]>();
	constructor(private readonly view: View) {}
	add({ poly, top }: Solid) {
		const n: Kept['n'] = [], turn = area(poly) > 0 ? 1 : -1;
		let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
		poly.forEach(([u, v], i) => {
			const [u1, v1] = poly[(i + 1) % poly.length], l = Math.hypot(u1 - u, v1 - v) || 1, a = (-(v1 - v) / l) * turn, b = ((u1 - u) / l) * turn;
			n.push([a, b, a * u + b * v]);
			for (const z of [0, top]) {
				const [x, y] = this.view.at(u, v, z);
				[x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
			}
		});
		const kept = { n, top, x0, y0, x1, y1 };
		for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
			for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
				const key = i * 4096 + j, list = this.cells.get(key);
				if (list) list.push(kept);
				else this.cells.set(key, [kept]);
			}
	}
	hides(u: number, v: number, z: number): boolean {
		const { eye } = this.view, [x, y] = this.view.at(u, v, z), list = this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL));
		if (list)
			for (const s of list) {
				if (x < s.x0 || x > s.x1 || y < s.y0 || y > s.y1) continue;
				let from = 0.3, to = (s.top - z) / eye[2];
				for (const [a, b, c] of s.n) {
					const at = a * u + b * v - c, way = a * eye[0] + b * eye[1];
					if (Math.abs(way) < 1e-6) {
						if (at < 0.05) to = -1;
					} else if (way > 0) from = Math.max(from, -at / way);
					else to = Math.min(to, -at / way);
				}
				if (to - from > 0.5) return true;
			}
		return false;
	}
	/** the pieces of a way that are in sight, on the paper */
	pieces(way: readonly Spot[], fine = 2): Pt[][] {
		const out: Pt[][] = [];
		let run: Pt[] = [];
		const end = () => {
			if (run.length > 1) out.push(run);
			run = [];
		};
		for (let i = 1; i < way.length; i++) {
			const [a, b] = [way[i - 1], way[i]], p = this.view.at(...a), q = this.view.at(...b), n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / fine));
			let last = -1;
			for (let j = 0; j <= n; j++) {
				const k = clamp(j / n, 0.004, 0.996);
				if (this.hides(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k)) {
					if (last > 0) run.push([p[0] + ((q[0] - p[0]) * last) / n, p[1] + ((q[1] - p[1]) * last) / n]);
					end();
					last = -1;
				} else {
					if (!run.length) run.push([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]);
					last = j;
				}
			}
			if (last > 0) run.push(q);
		}
		end();
		return out;
	}
}
const area = (p: readonly Pt[]) => p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0);

export type Line = { pts: Spot[]; a: number };
export type Form = {
	solids: Solid[];
	lines: Line[];
	/** the faces that catch a little light: four corners each, the upper two first */
	faces: { q: [Spot, Spot, Spot, Spot]; a: number }[];
	/** the places of its heat, the first to be filled first */
	dots: Spot[];
	/** half its width, how far it goes back from its front, and how high it is */
	half: number;
	back: number;
	tall: number;
	/** the half width of the part the pipe comes in to, and where that is */
	door: number;
	at: number;
	/** how far behind its front the door is, and how large its dots are, to those of the others */
	deep: number;
	dot: number;
};

const run = (n: number, step: number, mid = 0) => Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * step);
const box = (u0: number, v0: number, u1: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** a box with round ends, or, where the ends are not as wide as it is, with round corners */
export function pill(u0: number, v0: number, u1: number, v1: number, r: number, per = 8): Pt[] {
	const out: Pt[] = [], q = Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2);
	for (const [cx, cy, a] of [[u1 - q, v0 + q, -0.5], [u1 - q, v1 - q, 0], [u0 + q, v1 - q, 0.5], [u0 + q, v0 + q, 1]] as const) for (let i = 0; i <= per; i++) out.push([cx + q * Math.cos((a + i / per / 2) * Math.PI), cy + q * Math.sin((a + i / per / 2) * Math.PI)]);
	return out;
}
const flat = (p: readonly Pt[], z: number, shut = true): Spot[] => [...p, ...(shut ? [p[0]] : [])].map(([u, v]) => [u, v, z]);

/** A form is put together of upright bodies; only the sides that look to the eye have lines. */
class Maker {
	readonly f: Form = { solids: [], lines: [], faces: [], dots: [], half: 0, back: 0, tall: 0, door: 0, at: 0, deep: 0, dot: 1 };
	constructor(private readonly eye: Spot) {}
	line(a: number, ...pts: Spot[]) {
		this.f.lines.push({ pts, a });
	}
	/** a body on its outline (as the hands of a clock go, seen from above); `parts`: the same without dents; `low`: what it stands on */
	body(outline: readonly Pt[], top: number, a: number, { parts = [outline], low = 0, soft = false }: { parts?: readonly (readonly Pt[])[]; low?: number; soft?: boolean } = {}) {
		const { eye, f } = this, n = outline.length, turn = area(outline) > 0 ? 1 : -1;
		for (const poly of parts) f.solids.push({ poly, top });
		this.line(a, ...flat(outline, top));
		const seen = outline.map(([u, v], i) => {
			const [u1, v1] = outline[(i + 1) % n];
			return ((v1 - v) * eye[0] - (u1 - u) * eye[1]) * turn > 1e-3;
		});
		if (soft) {
			// one line round the foot of it, from where it comes into sight
			const from = seen.findIndex((x, i) => x && !seen[(i + n - 1) % n]), foot = Array.from({ length: seen.filter(Boolean).length + 1 }, (_, i) => outline[(from + i) % n]);
			this.line(a * 0.8, [...foot[0], top], ...foot.map((p): Spot => [...p, low]), [...foot[foot.length - 1], top]);
			return;
		}
		for (let i = 0; i < n; i++) {
			if (!seen[i]) continue;
			const p = outline[i], q = outline[(i + 1) % n], first = !seen[(i + n - 1) % n];
			this.line(a * 0.8, ...(first ? [[...p, top] as Spot] : []), [...p, low], [...q, low], [...q, top]);
			f.faces.push({ q: [[...p, top], [...q, top], [...p, low], [...q, low]], a: 0.75 });
		}
		if (n === 4) f.faces.push({ q: [[...outline[0], top], [...outline[1], top], [...outline[3], top], [...outline[2], top]], a: 1 });
	}
	/** windows over a wall that looks to the eye, storeys from below */
	panes(us: number[], v: number, floors: number, storey: number, low = 0) {
		const mid = (us[0] + us[us.length - 1]) / 2;
		for (let j = 0; j < floors; j++) for (const u of [...us].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))) this.f.dots.push([u, v + 0.2, low + (j + 0.56) * storey]);
	}
	/** the places of the heat in the order in which they are filled */
	order(of: (p: Spot) => number): this {
		this.f.dots = this.f.dots.map((p) => [p, of(p)] as const).sort((a, b) => a[1] - b[1]).map(([p]) => p);
		return this;
	}
	/** how far it reaches */
	size(half: number, back: number, tall: number, door = half * 0.8, at = 0, deep = 0): Form {
		return Object.assign(this.f, { half, back, tall, door, at, deep });
	}
}

/** how far windows are apart, and storeys */
const BAY = 7, STOREY = 10;
/** what the heat that comes in on the side of the street, behind, fills first */
const fromBack = ([u, v]: Spot) => v + 0.06 * Math.abs(u);

function homes(m: Maker, bays: number, floors: number, gap = 46, deep = 13): Form {
	const w = (bays * BAY + 5) / 2, h = floors * STOREY + 3;
	for (const back of [-gap - deep, 0]) {
		const v0 = back - deep, v1 = back;
		m.body(box(-w, v0, w, v1), h, 0.95);
		for (const u of run(Math.max(2, Math.round(w / 20)), 40)) m.body(box(u - 5, v0 + 3, u + 5, v0 + 9), h + 5, 0.5, { low: h });
		for (let j = 1; j < floors; j++) m.line(0.16, [-w, v1, j * STOREY + 1], [w, v1, j * STOREY + 1]);
		m.panes(run(bays, BAY), v1, floors, STOREY);
	}
	return m.order(([u, v, z]) => z + 0.02 * Math.abs(u) - 0.001 * v).size(w, gap + 2 * deep, h + 5);
}
function hospital(m: Maker): Form {
	const w = 58, wing = 31, h = 53, v0 = -62, [b0, b1] = [-46, -20];
	m.body([[-w, v0], [-w + wing, v0], [-w + wing, b0], [w - wing, b0], [w - wing, v0], [w, v0], [w, 0], [w - wing, 0], [w - wing, b1], [-w + wing, b1], [-w + wing, 0], [-w, 0]], h, 0.95, { parts: [box(-w, v0, -w + wing, 0), box(w - wing, v0, w, 0), box(-w + wing, b0, w - wing, b1)] });
	for (const s of [-1, 1]) m.panes(run(4, BAY, s * (w - wing / 2)), 0, 5, STOREY);
	m.panes(run(7, BAY), b1, 5, STOREY);
	m.line(0.7, ...flat(pill(-12, -45, 12, -21, 12), h));
	m.line(0.8, [-4, -38, h], [-4, -28, h]);
	m.line(0.8, [4, -38, h], [4, -28, h]);
	m.line(0.8, [-4, -33, h], [4, -33, h]);
	for (const s of [-1, 1]) m.body(box(s * (w - wing / 2) - 7, -52, s * (w - wing / 2) + 7, -42), h + 6, 0.5, { low: h });
	return m.order(([u, , z]) => z + 0.02 * Math.abs(u)).size(w, 62, h + 6, 22, 0, -b1);
}
function hotel(m: Maker): Form {
	const h = 93;
	m.body(box(-38, -46, 38, 0), 12, 0.85);
	m.body(box(-29, -42, 29, -24), h, 0.95, { low: 12 });
	m.panes(run(8, BAY), -24, 8, STOREY, 12);
	m.body(box(-10, -38, 10, -29), h + 6, 0.5, { low: h });
	// the garden over its hall
	m.line(0.6, ...flat(pill(-24, -17, 6, -7, 5), 12));
	for (const u of [14, 21, 28]) m.line(0.5, ...flat(pill(u - 2, -14, u + 2, -10, 2, 3), 12));
	return m.order(([u, , z]) => z + 0.02 * Math.abs(u)).size(38, 46, h + 6);
}
function school(m: Maker): Form {
	const w = 64, h = 33, v0 = -76, bar = -58, wing = -w + 22;
	m.body([[-w, v0], [w, v0], [w, bar], [wing, bar], [wing, 0], [-w, 0]], h, 0.9, { parts: [box(-w, v0, w, bar), box(-w, bar, wing, 0)] });
	m.panes(run(14, BAY, (wing + w) / 2), bar, 3, STOREY);
	m.panes(run(3, BAY, -w + 11), 0, 3, STOREY);
	// the running track, and a pitch in it
	for (const [d, a] of [[0, 0.8], [5, 0.45], [10, 0.45]] as const) m.line(a, ...flat(pill(wing + 12 + d, -48 + d, w - 2 - d, -4 - d, 40, 12), 0));
	m.line(0.4, [(wing + w + 10) / 2, -38, 0], [(wing + w + 10) / 2, -14, 0]);
	return m.order(([u, , z]) => z + 0.02 * Math.abs(u)).size(w, 76, h);
}
function pool(m: Maker): Form {
	const w = 66, h = 11, v0 = -76;
	m.body(box(-w, v0, w, 0), h, 0.95);
	const [a0, a1, b0, b1] = [-w + 9, w - 9, v0 + 9, -13];
	m.line(0.9, ...flat(box(a0, b0, a1, b1), h));
	for (const v of run(5, 9, (b0 + b1) / 2)) m.line(0.42, [a0, v, h], [a1, v, h]);
	for (const v of run(6, 9, (b0 + b1) / 2)) for (const u of run(16, BAY)) m.f.dots.push([u, v, h]);
	for (const v of run(6, 9, (b0 + b1) / 2)) m.line(0.5, [a1, v - 2, h], [a1 + 4, v - 2, h], [a1 + 4, v + 2, h], [a1, v + 2, h]);
	return m.order(fromBack).size(w, 76, h);
}
function rink(m: Maker): Form {
	const w = 72, h = 15, v0 = -80;
	m.body(pill(-w, v0, w, 0, 40, 12), h, 0.95, { soft: true });
	const [a0, a1, b0, b1] = [-w + 11, w - 11, v0 + 10, -10], mid = (b0 + b1) / 2, r = 26;
	m.line(0.8, ...flat(pill(a0, b0, a1, b1, r, 10), h));
	m.line(0.5, [0, b0, h], [0, b1, h]);
	for (const u of [-24, 24]) m.line(0.4, [u, b0, h], [u, b1, h]);
	m.line(0.5, ...flat(pill(-10, mid - 10, 10, mid + 10, 10), h));
	for (const v of run(8, 6.8, mid)) for (const u of run(18, 6.4)) if (Math.hypot(Math.max(0, Math.abs(u) - (a1 - r)), Math.max(0, Math.abs(v - mid) - ((b1 - b0) / 2 - r))) < r - 3.5) m.f.dots.push([u, v, h]);
	return m.order(fromBack).size(w, 80, h, 44);
}
function data(m: Maker): Form {
	const w = 78, h = 15, v0 = -86;
	m.body(box(-w, v0, w, 0), h, 0.95);
	// rows of racks, and the machines that cool them along the side
	for (const v of run(6, 13, v0 / 2 - 0.5)) {
		m.body(box(-w + 8, v - 4.5, w - 26, v + 4.5), h + 4, 0.5, { low: h });
		// two rows of machines, one between the other
		for (const u of run(23, 5.3, -9)) m.f.dots.push([u - 1.3, v - 2.1, h + 4.2], [u + 1.3, v + 2.1, h + 4.2]);
	}
	for (const v of run(5, 15.6, v0 / 2 - 0.5)) {
		m.body(box(w - 19, v - 5.6, w - 7, v + 5.6), h + 5, 0.6, { low: h });
		m.line(0.6, ...flat(pill(w - 17, v - 4, w - 9, v + 4, 4, 4), h + 5));
	}
	m.f.dot = 0.8;
	return m.order(fromBack).size(w, 86, h + 5, 60, -9);
}
/** along: its tracks go up and down the map, else across it */
function metro(m: Maker, along: boolean): Form {
	const long = 78, wide = 23, h = 17, mid = along ? -long : -wide - 5;
	const at = (a: number, b: number): Pt => (along ? [b, mid + a] : [a, mid + b]);
	const [p, q] = [at(-long, -wide), at(long, wide)];
	m.body(box(p[0], p[1], q[0], q[1]), h, 0.95);
	for (const a of run(10, 15.6)) m.line(0.3, [...at(a, -wide), h], [...at(a, wide), h]);
	m.line(0.7, [...at(-long, 0), h], [...at(long, 0), h]);
	for (const a of run(26, 5.8)) for (const b of [-17, -11, -5.5, 5.5, 11, 17]) m.f.dots.push([...at(a, b), h]);
	return m.order(along ? ([u, v]) => u + 0.06 * Math.abs(v - mid) : fromBack).size(along ? wide : long, along ? 2 * long : 2 * wide + 5, h, along ? 40 : 55);
}
function market(m: Maker): Form {
	const w = 80, h = 17, v0 = -76, wall = 12;
	m.body(box(-w, v0, wall, 0), h, 0.95);
	for (const v of [-58, -38, -18]) m.body(box(-w + 6, v - 5, -w + 16, v + 5), h + 6, 0.6, { low: h });
	for (const v of run(7, 9, v0 / 2)) for (const u of run(10, BAY, (wall - w) / 2 + 8)) m.f.dots.push([u, v, h]);
	// the cars before it
	m.line(0.4, ...flat(box(wall + 6, v0 + 4, w, -2), 0));
	for (const [v, d] of [[v0 + 4, 15], [-48, 15], [-48 + 15, 15], [-2 - 15, 15]] as const) for (const u of run(7, 9, (wall + 6 + w) / 2)) m.line(0.34, [u, v, 0], [u, v + d, 0]);
	m.line(0.34, [wall + 6, -33, 0], [w, -33, 0]);
	return m.order(fromBack).size(w, 76, h + 6, 34, (wall - w) / 2);
}

/** the form of a building with the middle of its front at 0, 0 */
export function form(id: Id, eye: Spot, along: boolean): Form {
	const m = new Maker(eye);
	if (id === 'homesA') return homes(m, 15, 5);
	if (id === 'homesB') return homes(m, 14, 5);
	if (id === 'homesC') return homes(m, 9, 5);
	if (id === 'metro') return metro(m, along);
	return { data, pool, school, rink, hospital, hotel, market }[id](m);
}

/** a house nobody asks about, on its lot: with a flat roof, or with a ridge along its longer side */
export function house(eye: Spot, u0: number, v0: number, u1: number, v1: number, h: number, ridge: boolean): Form {
	const m = new Maker(eye), rise = Math.min(u1 - u0, v1 - v0) * 0.24;
	if (!ridge) {
		m.body(box(u0, v0, u1, v1), h, 1);
		return m.f;
	}
	m.body(box(u0, v0, u1, v1), h, 1);
	const top = h + rise, wide = u1 - u0 > v1 - v0, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
	// the roof stands on the walls: the far edge is behind it
	m.f.lines.shift();
	m.f.faces.pop();
	const [a, b]: [Spot, Spot] = wide ? [[u0, vm, top], [u1, vm, top]] : [[um, v0, top], [um, v1, top]];
	const [c, d, e, f]: Spot[] = [[u0, v0, h], [u1, v0, h], [u1, v1, h], [u0, v1, h]];
	if (wide) {
		m.line(1, f, e, b, a, f);
		m.line(1, a, c, f);
		m.line(0.6, c, d, b);
		m.f.faces.push({ q: [a, b, f, e], a: 1 });
	} else {
		m.line(1, a, c, f, b, a);
		m.line(1, b, e, d, a);
		m.line(1, f, e);
		m.f.faces.push({ q: [a, b, c, f], a: 1 });
	}
	m.f.solids.push({ poly: wide ? box(u0, vm - 1, u1, vm + 1) : box(um - 1, v0, um + 1, v1), top: top - 0.5 });
	return m.f;
}
