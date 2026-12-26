// A neighbourhood on a winter morning that is still dark, a little lifted from its map, from one edge of the window
// to the other. Four of its buildings throw heat away, and it rises from them in red; seven others make heat with
// electricity. The reader joins them one by one to a ring of pipes under the streets: from every building that has
// heat to spare fine threads run round the ring to one that needs it, and its windows fill with their light from
// below. The page's words stand over the dark part of the town; in its lower corner stands where the heat of the
// rooms comes from; and under it, over every place of the control, the electricity that heating takes and the heat
// that is thrown away. One light goes from building to building: what it does for the others lights up on the map and
// in its column at once.
import { AMBER, GLOW, RED } from './build.js';
import { members, Round, state, weave, type Id, type Plan, type State, type Way } from './district.js';
import { form, house, Sight, View, type Form, type Pt, type Spot } from './footprint.js';
import { Gain } from './gain.js';
import type { Field, Stroke } from './ink.js';
import { clamp, seeded, smooth } from './math.js';
import { arcs, Pen, pillow, quads, spline, type Box } from './quarter-pen.js';
import { ACROSS, SIDES, UPRIGHT, type Side } from './quarter-plan.js';
import { hundred, Share } from './quarter-share.js';
import { Steps } from './quarter-steps.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { rich, tint, type RGB } from './stipple.js';

const BUY: RGB = [206, 222, 246];
const AIR: RGB = [104, 126, 158];
const OWN = tint(AMBER, GLOW, 0.12);
const LOST = tint(RED, [255, 150, 100], 0.2);
const WALL: RGB = [150, 170, 200];
const TREE: RGB = [112, 142, 126];
/** kW a thread stands for, and a spark over a building that throws its heat away */
const EACH = 48, SPARK = 4;
/** how far threads that lie side by side are apart, in steps of the map */
const GAP = 3.1;
/** how long the light stays with a building, and how long it waits when something has changed, s */
const TURN = 2.6, WAIT = 0.9;
/** how strongly a thread shows, and one that the light is not with */
const SHOWS = 0.85, ASIDE = 0.5;

type Thread = { way: Way; line: Stroke; glow: Stroke; /** how far along each of its points is, 0…1 */ along: number[]; long: number; beads: number[][]; tip: number; at: number; /** how much of it has run */ g: number };
/** heat that rises: from where, how high, how it sways, and how much of it there is and will be */
type Wisp = { line: Stroke; glow: Stroke; x: number; y: number; high: number; k: number; on: number };
type Plume = { of: number; wisps: Wisp[]; sparks: { i: number; x: number; y: number; at: number; k: number }[]; show: number; to: number };
const BENDS = 24;
/** a spark in a thread, and what it draws after it: how many dots, and how far apart, px */
const TAIL = 8, AFTER = 2.4;
/** a name on the map, where it stands and to which side, and whether what the building gives or needs stands with it */
type Name = { id: Id; x: number; y: number; at: 'start' | 'middle' | 'end'; more: boolean };

export class Quarter extends Scene {
	readonly range = { min: 0, max: members.length - 1, step: 1, start: 0, rest: members.length - 1, time: 12, even: true, stops: [[0, 3.4], [4, 2.8], [members.length - 1, 0]] as [number, number][], marks: members.map((_, i) => i), middle: true };
	private readonly had = new Map<number, State>();
	private readonly gains = [new Gain('power', BUY, { tone: 'pale' }), new Gain('waste', RED, { tone: 'red' })];
	private readonly steps = new Steps();
	private readonly share = new Share(this.dots, this.flock);
	private small = false;
	private plan: Plan = ACROSS;
	private sides: (id: Id) => Side = (id) => SIDES[id];
	private view = new View(0, 0, 1, 0, 1);
	private forms: Form[] = [];
	private names: Name[] = [];
	/** where the numbers stand that belong to the columns, and how wide that place is */
	private beside: { x: number; w: number; up: number; low: number } | null = null;
	private clear: Box[] = [];
	private show = { left: 0, right: 0, top: 0, low: 0, side: 0, over: 0, under: 0 };
	/** where the town stays dark for words: how far out of each it comes up again */
	private dark: (Box & { soft: number })[] = [];
	/** the corner of the map that is the words' */
	private corner: { x0: number; y0: number } | null = null;
	private lit: number[][] = [];
	/** by building: the parts of its heat that show, from neighbours and from electricity, and what they go to */
	private now: { shared: number; part: number; toShared: number; toPart: number }[] = [];
	private walls: Stroke[] = [];
	private warm: Field[][] = [];
	private threads: Thread[] = [];
	/** the strands that go all the way round, and for each of their places from how many buildings on it is lit, how far round it is (px), whether it is in sight, and how much of it shows */
	private ring: { line: Stroke; from: number[]; at: number[]; see: number[]; on: number[]; a: number }[] = [];
	private plumes: Plume[] = [];
	private t = 0;
	/** how far the light of a new building has come, 0…1; how long nothing has changed since; the building the light is with, and how strongly */
	private run = 1;
	private quiet = 0;
	private with = -1;
	private glow = 0;
	private of(n: number): State {
		let s = this.had.get(n);
		if (!s) this.had.set(n, (s = state(n)));
		return s;
	}
	/** the control's place says how many are joined: the first is joined with the second */
	private joined(v: number) {
		return v ? v + 1 : 0;
	}
	/** how much of the map shows at a place: it fades out towards the window's edges, and where words stand */
	private readonly seen = (x: number, y: number) => {
		const { show: s } = this;
		let a = smooth((x - s.left) / s.side) * smooth((s.right - x) / s.side) * smooth((y - s.top) / s.over) * smooth((s.low - y) / s.under);
		for (const d of this.dark) a *= smooth(Math.max(d.x0 - x, x - d.x1, d.y0 - y, y - d.y1) / d.soft);
		return a;
	};

	/** how much of the buildings that take part shows: their yards give way to words as well */
	private readonly open = (x: number, y: number) => {
		const { corner: c } = this;
		return c ? smooth(Math.max(c.x0 - x, c.y0 - y) / 26) : 1;
	};

	lay(w: number, pad: number, small: boolean, tall: number) {
		const s = this.dots, { ink } = this, inner = w - 2 * pad, wide = !small && inner >= 1080, across = inner > 620, next = seeded(7);
		s.clear();
		ink.clear();
		this.flock.clear();
		this.small = small;
		const plan = (this.plan = across ? ACROSS : UPRIGHT);
		this.sides = across ? (id) => SIDES[id] : (id) => (plan.seats[id].out === (plan.seats[id].by === 'n') ? 'over' : 'under');
		this.above = wide ? 36 : 0;

		// from the foot up: the marks of the control, its line, a name to every place of it, and the columns
		const line = small ? 17 : 18, whole = wide ? Math.max(tall, 590) : 0, high = wide ? clamp(whole * 0.172, 104, 200) : small ? 126 : 116, foot = 36 + 12 + 7 + line, head = small ? 46 : 0;
		// the map: as large as the width allows it, and the height
		const from = wide ? clamp(inner * 0.272, 300, 480) : 0, most = wide ? whole - foot - 5 - high - 12 + 22 : Infinity;
		let k = (inner - from) / plan.wide, ends = this.reach(k, line);
		while (ends[1] - ends[0] > most) ends = this.reach((k *= 0.995), line);
		const top = wide ? -22 : small ? 6 : 8, y0 = top - ends[0], low = y0 + ends[1];
		const view = (this.view = new View(pad + inner - (plan.wide + plan.from) * k, y0, k, plan.turn, 0.88));
		const stand = wide ? whole - foot - 5 - high : low + (small ? 8 : 32) + head;
		this.forms = members.map(([id]) => form(id, view.eye, plan.rails.along));
		this.names = members.map(([id], i) => this.name(id, i, line, k));
		this.clear = this.names.map(({ id, x, y, at, more }) => {
			const long = (members.find((m) => m[0] === id)![1] < 0 ? 132 : 90) * (small ? 0.94 : 1), own = more ? long : { data: 80, rink: 68, metro: 76 }[id as string] ?? 48, x0 = at === 'start' ? x : at === 'end' ? x - own : x - own / 2;
			return { x0: x0 - 3, y0: y - 2, x1: x0 + own + 3, y1: y + (more ? 2 * line + 4 : line) + 2 };
		});
		this.show = { left: wide ? -90 : -10, right: w + (wide ? 90 : 10), top: wide ? -46 : -4, low: wide ? stand - 20 : low + (small ? 10 : 0), side: wide ? 150 : pad + 24, over: wide ? 76 : 60, under: 52 };
		this.dark = [];

		// the page's words over the dark part of the town
		this.heading = null;
		if (wide) {
			const at = { x: pad, y: -6, w: view.at(-24, 60)[0] - pad - 26, size: Math.round(clamp(inner * 0.0365, 38, 62)), column: true }, room = Math.min(view.at(-40, 250)[1], stand - 70);
			while (at.size > 34 && this.measure(at) > room) at.size -= 2;
			this.heading = at;
			this.dark.push({ x0: -200, y0: -200, x1: pad + at.w - 10, y1: at.y + this.measure(at) - 8, soft: 96 });
		}
		// where the heat of the rooms comes from: in the lower corner of the map, or under it all
		const names = small ? 92 : 86, corner = across && k > 0.8, shareW = small ? inner : clamp(inner * 0.176, 222, 290);
		this.corner = null;
		if (corner) {
			const x = pad + inner - shareW, y = low - Share.tall(false) - 4;
			this.dark.push({ x0: x - 6, y0: y - 2, x1: w + 200, y1: low + 200, soft: 60 });
			this.corner = { x0: x - 4, y0: y - 4 };
			// a name that would run into it keeps to its side
			this.names.forEach((n, i) => {
				const c = this.clear[i], over = c.x1 + 9 - x;
				if (n.at !== 'middle' || over <= 0 || c.x0 > x || c.y1 < y || c.y0 > low) return;
				n.x -= over;
				c.x0 -= over;
				c.x1 -= over;
				// and where it would run into the one before it, it ends there
				if (this.clear.some((d, j) => j !== i && d.x0 < c.x1 && d.x1 > c.x0 && d.y0 < c.y1 && d.y1 > c.y0)) Object.assign(n, { x: x - 9, at: 'end' });
			});
			this.share.lay(x, y, shareW, names, false);
		}

		const sight = new Sight(view);
		members.forEach(([id], i) => {
			const { u, v } = plan.seats[id];
			for (const p of this.forms[i].solids) sight.add({ top: p.top, poly: p.poly.map(([a, b]) => [a + u, b + v]) });
		});
		this.city(sight, (id) => this.sides(id) === 'over', next);
		this.lines(sight, next);
		this.build(sight, next);

		// the columns, one over each place of the control
		const many = members.length - 1, side = small ? 0 : wide ? 250 : 216, step = (inner - side) / (many + (small ? 0.86 : 0.82)), half = Steps.wide(step) / 2, x = pad + side + half;
		const all = Array.from({ length: many + 1 }, (_, v) => this.of(this.joined(v)));
		this.steps.lay(s, ink, x, step, high, stand + high, all);
		this.rail = { x, w: many * step };
		const rail = stand + high + 5 + line + 7 + 12;
		if (small) {
			this.knob = { x: pad, y: stand - head, w: inner, h: rail + 36 - stand + head, inset: half };
			let y = rail + 36 + 26;
			this.gains.forEach((g, i) => g.lay(ink, pad + (i * (inner + 20)) / 2, y, (inner - 20) / 2, true));
			y += Gain.tall(true) + 26;
			this.share.lay(pad, y, inner, names, true);
			this.beside = null;
			this.height = y + Share.tall(true);
		} else {
			this.knob = { x: pad, y: rail - 42, w: inner - half, h: 78, side: side + half };
			this.beside = { x: pad, w: side - 14, up: this.steps.axis - 57, low: this.steps.axis + 6 };
			this.height = rail + 36;
			if (!corner) {
				this.share.lay(pad, this.height + 24, inner, names, false);
				this.height += 24 + Share.tall(false);
			}
			// the line of the columns goes on under their numbers
			ink.rule([[pad, this.steps.axis], [x - half - 14, this.steps.axis]], WALL, 0.24);
		}
	}
	/** how far up and down the map goes from its first corner where a step is `k` px, with its names */
	private reach(k: number, line: number): [number, number] {
		const { plan } = this, view = new View(0, 0, k, plan.turn, 0.88);
		this.view = view;
		this.forms = members.map(([id]) => form(id, view.eye, plan.rails.along));
		let top = Infinity, low = -Infinity;
		members.forEach(([id], i) => {
			const { u, v } = plan.seats[id], g = this.forms[i], n = this.name(id, i, line, k), tall = n.more ? 2 * line + 3 : line;
			top = Math.min(top, n.y, view.at(u + g.half, v - g.back, g.tall)[1]);
			low = Math.max(low, n.y + tall, view.at(u - g.half, v)[1] + 2);
		});
		return [top, low];
	}
	/** where the name of a building stands, and whether there is room for what it gives or needs */
	private name(id: Id, i: number, line: number, k: number): Name {
		const { plan, view } = this, { u, v } = plan.seats[id], g = this.forms[i], side = this.sides(id), full = this.above > 0 && k > 0.9, tells = members[i][1] < 0, more = plan === ACROSS ? full || tells : tells && id !== 'metro' && k > ({ market: 0.66, data: 0.57 }[id as string] ?? 0), tall = more ? 2 * line + 3 : line;
		if (side === 'over') {
			const [x, y] = view.at(u, v - g.back, g.tall);
			return { id, x, y: y - tall - 4, at: 'middle', more };
		}
		if (side === 'under') {
			const [x, y] = view.at(u + (id === 'market' ? g.at * (plan === ACROSS && k > 0.9 ? 0.3 : 1) : 0), v);
			// at the edge of the page they end where the building does
			if (plan === ACROSS && id === 'metro') return { id, x: view.x + (plan.wide + plan.from) * k, y: y + 5, at: 'end', more };
			return { id, x, y: y + 5, at: 'middle', more };
		}
		const [x, y] = side === 'left' ? view.at(u - g.half, v - g.back * 0.45, g.tall) : id === 'hotel' ? view.at(u + 29, v - 30, 66) : view.at(u + g.half, v - g.back * (id === 'school' ? 0.3 : 0.5), 0);
		return { id, x: x + (side === 'left' ? -13 : 13), y: y - tall / 2, at: side === 'left' ? 'end' : 'start', more };
	}

	/** the streets and houses round about, a green (narrower on a small map, where the words of the rink come close to it), a river, the tracks */
	private city(sight: Sight, over: (id: Id) => boolean, next: () => number) {
		const { plan, view, small, ink } = this, { ring, rails } = plan, s = this.dots, greens = plan.greens.map(([u0, ...to]): Lot => [view.k < 0.98 ? to[1] - 68 : u0, ...to]), pen = new Pen(this.seen, this.clear), light = new Pen(this.seen, this.clear);
		const kept: Form[] = [], lots: Lot[] = [];
		type Lot = [u0: number, v0: number, u1: number, v1: number];
		const apart = (a: Lot, b: Lot, by: number) => a[2] + by < b[0] || b[2] + by < a[0] || a[3] + by < b[1] || b[3] + by < a[1];
		const taken: Lot[] = [
			...members.map(([id], i): Lot => {
				const { u, v } = plan.seats[id], g = this.forms[i];
				return [u - g.half, v - g.back, u + g.half, v + (over(id) ? 14 : 22)];
			}),
			...greens,
			// nothing stands on the way from the street to a door
			...members.map(([id], i): Lot => {
				const { u, v, by, out } = plan.seats[id], g = this.forms[i], front = (by === 'n') === out, mid = u + g.at, d = g.door + 4;
				return by === 'e' ? [plan.ring.u1, v - g.back / 2 - 24, u - g.half, v - g.back / 2 + 40] : front ? [mid - d, v, mid + d, v + 26] : [mid - d - 14, v - g.back - 30, mid + d + 14, v - g.back];
			})
		];
		const { half } = ring, streets: Lot[] = [[ring.u0, ring.v0, ring.u1, ring.v0], [ring.u0, ring.v1, ring.u1, ring.v1], [ring.u0, ring.v0, ring.u0, ring.v1], [ring.u1, ring.v0, ring.u1, ring.v1]];
		const wet = (u: number, v: number) => {
			let d = Infinity;
			for (let i = 1; i < plan.river.length; i++) {
				const [a, b] = [plan.river[i - 1], plan.river[i]], du = b[0] - a[0], dv = b[1] - a[1], q = clamp(((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv));
				d = Math.min(d, Math.hypot(u - a[0] - q * du, v - a[1] - q * dv));
			}
			return d;
		};
		const free = (l: Lot, h: number) => {
			const [u0, v0, u1, v1] = l, c = [view.at(u0, v1), view.at(u1, v1), view.at(u1, v0, h), view.at(u0, v0, h)], x = c.map((p) => p[0]), y = c.map((p) => p[1]);
			const b = { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) };
			if (this.seen((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2) < 0.03) return false;
			if (this.clear.some((r) => r.x0 < b.x1 && r.x1 > b.x0 && r.y0 < b.y1 && r.y1 > b.y0)) return false;
			if (taken.some((t) => !apart(l, t, 7)) || streets.some((t) => !apart(l, t, half))) return false;
			if (Math.abs((rails.along ? (u0 + u1) / 2 - rails.at : (v0 + v1) / 2 - rails.at)) < 17 + (rails.along ? u1 - u0 : v1 - v0) / 2) return false;
			return wet((u0 + u1) / 2, (v0 + v1) / 2) > 26 + Math.max(u1 - u0, v1 - v0) / 2;
		};
		const build = (l: Lot) => {
			const [u0, v0, u1, v1] = l, dw = u1 - u0, dh = v1 - v0;
			// before a street with the pipe they are low
			const near = streets.some((t) => t[3] < v0 && v0 - t[3] < 60 && u1 > t[0] && u0 < t[2]);
			const h = near ? 7 + 4 * next() : next() < 0.09 ? 30 + 26 * next() : 9 + 15 * next() ** 1.5;
			if (!free(l, h)) return;
			const ridge = h < 22 && Math.min(dw, dh) < 34 && next() < 0.55, g = house(view.eye, ...l, h, ridge);
			for (const p of g.solids) sight.add(p);
			kept.push(g);
			lots.push(l);
		};
		const cut = (u0: number, v0: number, u1: number, v1: number) => {
			const dw = u1 - u0, dh = v1 - v0, long = Math.max(dw, dh);
			if (long > 46 || (long > 34 && next() < 0.7)) {
				const k = 0.36 + 0.28 * next(), g = next() < 0.3 ? 5 : 2;
				if (dw > dh) (cut(u0, v0, u0 + dw * k - g, v1), cut(u0 + dw * k + g, v0, u1, v1));
				else (cut(u0, v0, u1, v0 + dh * k - g), cut(u0, v0 + dh * k + g, u1, v1));
				return;
			}
			if (Math.min(dw, dh) < 9 || next() < 0.06) return;
			const [a, b, c, d] = [next() * 3, next() * 5, next() * 3, next() * 5];
			build([u0 + a, v0 + b, u1 - c, v1 - d]);
		};
		for (let i = 1; i < plan.us.length; i++) for (let j = 1; j < plan.vs.length; j++) cut(plan.us[i - 1] + 9, plan.vs[j - 1] + 9, plan.us[i] - 9, plan.vs[j] - 9);

		// and where a lot was too near to something, a smaller house
		const [ua, ub, va, vb] = [plan.us[0], plan.us[plan.us.length - 1], plan.vs[0], plan.vs[plan.vs.length - 1]];
		for (let i = 0; i < 2600; i++) {
			const u = ua + next() * (ub - ua), v = va + next() * (vb - va), dw = 15 + 16 * next(), dh = 13 + 13 * next(), l: Lot = [u, v, u + dw, v + dh];
			if (plan.us.some((x) => Math.abs(x - u - dw / 2) < 9 + dw / 2) || plan.vs.some((y) => Math.abs(y - v - dh / 2) < 9 + dh / 2) || lots.some((o) => !apart(l, o, 4))) continue;
			build(l);
		}
		// the kerbs of the ring
		const kerb = new Round(ring);
		for (const o of [-half, half]) pen.add(sight.pieces(Array.from({ length: 421 }, (_, k): Spot => [...kerb.at((k / 420) * kerb.long, o), 0])), 0.2);
		for (const g of kept) {
			const a = 0.26 + 0.14 * next();
			for (const l of g.lines) pen.add(sight.pieces(l.pts), a * l.a);
			// a window here and there
			for (const { q, a: k } of g.faces)
				if (k < 1 && next() < 0.4) {
					const [p, r] = [q[2], q[3]], n = 1 + Math.floor(next() * 3);
					for (let j = 0; j < n; j++) {
						const m = 0.15 + 0.7 * next(), at: Spot = [p[0] + (r[0] - p[0]) * m, p[1] + (r[1] - p[1]) * m + 0.3, q[0][2] * (0.35 + 0.4 * next())];
						if (sight.hides(...at)) continue;
						const [x, y] = view.at(...at);
						s.put(x, y, small ? 0.7 : 0.9, BUY, (0.25 + 0.4 * next()) * this.seen(x, y), next(), 4);
					}
				}
		}
		// the tracks
		const [from, to] = rails.along ? [plan.vs[0], plan.vs[plan.vs.length - 1]] : [rails.from ?? plan.us[0], plan.us[plan.us.length - 1]];
		for (const d of [-13.5, -8.5, 8.5, 13.5]) pen.add(sight.pieces([rails.along ? [rails.at + d, from, 0] : [from, rails.at + d, 0], rails.along ? [rails.at + d, to, 0] : [to, rails.at + d, 0]]), 0.4);
		// the river: its banks, and glints that lie along it
		if (plan.river.length) {
			const bank = (d: number) => spline(plan.river, 14).map(([u, v], i, l): Spot => {
				const [a, b] = [l[Math.max(0, i - 1)], l[Math.min(l.length - 1, i + 1)]], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
				return [u - ((b[1] - a[1]) / n) * d, v + ((b[0] - a[0]) / n) * d, 0];
			});
			for (const d of [-26, 26]) pen.add(sight.pieces(bank(d)), 0.42);
			for (let i = 0; i < 90; i++) {
				const l = bank((next() - 0.5) * 44), j = Math.floor(next() * (l.length - 2)), m = next() * 0.4, k = m + 0.25 + 0.35 * next(), on = (x: number): Spot => [l[j][0] + (l[j + 1][0] - l[j][0]) * x, l[j][1] + (l[j + 1][1] - l[j][1]) * x, 0];
				light.add(sight.pieces([on(m), on(k)]), 0.12 + 0.26 * next());
			}
			for (let i = 0; i < 110; i++) {
				const l = bank((next() - 0.5) * 46), j = Math.floor(next() * (l.length - 2)), m = next(), [x, y] = view.at(l[j][0] + (l[j + 1][0] - l[j][0]) * m, l[j][1] + (l[j + 1][1] - l[j][1]) * m);
				s.put(x, y, 0.8 + 0.5 * next(), [120, 156, 204], (0.12 + 0.4 * next() ** 2) * this.seen(x, y), next(), 4);
			}
		}
		// trees: in the greens, along the river, and one here and there
		const tree = (u: number, v: number, big: number) => {
			for (let j = 0; j < 10; j++) {
				const r = big * Math.sqrt(next()), a = next() * 6.283, z = big * (0.7 + 1.5 * next() * (1 - (r / big) ** 2));
				if (sight.hides(u + r * Math.cos(a), v + r * Math.sin(a), z)) continue;
				const [x, y] = view.at(u + r * Math.cos(a), v + r * Math.sin(a), z);
				if (this.clear.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1)) continue;
				s.put(x, y, (small ? 0.65 : 0.85) * (0.8 + 0.6 * next()), TREE, (0.3 + 0.4 * next()) * this.seen(x, y), next(), 4);
			}
		};
		for (const [u0, v0, u1, v1] of greens) {
			const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
			pen.add(sight.pieces([...pillow(u0, v0, u1, v1)].map(([u, v]) => [u, v, 0])), 0.34);
			light.add(sight.pieces([...pillow(um - 14, vm - 10, um + 14, vm + 10)].map(([u, v]) => [u, v, 0])), 0.4);
			// two rows along its edge, and some round the pond
			for (const d of [9, 21]) {
				const [a, b] = [u1 - u0 - 2 * d, v1 - v0 - 2 * d], n = Math.round((2 * (a + b)) / 12.5);
				for (let i = 0; i < n; i++) {
					const s = ((i + 0.5 * (d > 9 ? 1 : 0)) / n) * 2 * (a + b), [u, v] = s < a ? [u0 + d + s, v0 + d] : s < a + b ? [u1 - d, v0 + d + s - a] : s < 2 * a + b ? [u1 - d - (s - a - b), v1 - d] : [u0 + d, v1 - d - (s - 2 * a - b)];
					if (d === 9 || next() < 0.55) tree(u + 2 * next(), v + 2 * next(), 3.6 + 1.4 * next());
				}
			}
		}
		pen.draw(ink, WALL, small ? 0.8 : 0.9);
		light.draw(ink, WALL, small ? 0.8 : 0.9);
	}

	/** lays the pipe under the streets, and every thread of heat there can be in it */
	private lines(sight: Sight, next: () => number) {
		const { plan, view, small, ink, forms } = this, { ring } = plan, way = new Round(ring), seat = (i: number) => plan.seats[members[i][0]];
		// where the pipe comes in: the middle of the side that looks to the ring
		const doors = members.map((_, i) => {
			const { u, v, by } = seat(i), g = forms[i];
			return way.before(by, u + g.at, v - g.back / 2);
		});
		const net = weave(plan, way, doors, forms.map((g) => g.door), EACH, GAP);
		const wall = (i: number, s: number): Pt => {
			const { u, v, by, out } = seat(i), g = forms[i], [a, b] = way.at(s, 0);
			return by === 'e' ? [u - g.half, b] : [a, (by === 'n') === out ? v - g.deep : v - g.back];
		};
		// a way over the ground as it is seen: its places close together where it turns or goes out of sight, else far apart
		const trace = (all: Pt[], apart = 40) => {
			// no two of them so near that the line would turn on the spot
			const fine = all.filter((p, i) => !i || i === all.length - 1 || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 0.6);
			const xy: Pt[] = [], on: number[] = [], of: number[] = [];
			let was = -1, from = 0, px = 0;
			for (let i = 1; i < fine.length; i++) {
				const [a, b] = [fine[i - 1], fine[i]], n = Math.max(1, Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) * view.k) / 2.5));
				for (let j = i > 1 ? 1 : 0; j <= n; j++) {
					const u = a[0] + ((b[0] - a[0]) * j) / n, v = a[1] + ((b[1] - a[1]) * j) / n, see = sight.hides(u, v, 0) ? 0 : 1, p = view.at(u, v), q = xy[xy.length - 1];
					const bend = q ? Math.abs(Math.atan2(p[1] - q[1], p[0] - q[0]) - from) : 9;
					if (see !== was || (i === fine.length - 1 && j === n) || (bend > 0.05 && bend < 6.2) || Math.hypot(p[0] - q[0], p[1] - q[1]) > apart) {
						if (q) from = Math.atan2(p[1] - q[1], p[0] - q[0]);
						xy.push(p);
						on.push(see);
						of.push((i - 1 + j / n) / (fine.length - 1));
					}
					was = see;
				}
			}
			const along = [0];
			for (let i = 1; i < xy.length; i++) along.push((px += Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1])));
			return { xy, on, of, along: along.map((l) => l / px), px };
		};
		const every = (n: number, of: (k: number) => Pt): Pt[] => Array.from({ length: n + 1 }, (_, k) => of(k / n));
		// the ring's own strands, and a glow in the street under them all; two alone need no ring
		this.ring = [...net.own, null].map((w) => {
			const round = every(Math.ceil(way.long / (w ? 5 : 10)), (k) => way.at(k * way.long * 0.99999, net.lane(w ?? net.own[1], k * way.long * 0.99999)));
			const { xy, on: see, of } = w ? trace(round, 9) : { xy: round.map(([u, v]) => view.at(u, v)), on: round.map(([u, v]) => (sight.hides(u, v, 0) ? 0 : 1)), of: round.map((_, i) => i / (round.length - 1)) }, from = of.map((k) => Math.max(3, net.from(k * way.long)));
			const line = w ? ink.stroke(xy.length, tint(AMBER, GLOW, 0.06), small ? 0.9 : 1.1) : ink.stroke(xy.length, rich(AMBER), small ? 24 : 44);
			xy.forEach((p, i) => line.to(i, ...p));
			line.a.fill(0);
			line.ton = 1;
			line.arrive();
			return { line, from, at: of.map((k) => k * way.long * view.k), see, on: see.map(() => 0), a: w ? 0.72 : 0.09 };
		});
		this.threads = net.ways.map((w) => {
			const long = net.length(w), dir = w.clock ? 1 : -1, r = Math.min(12, long * 0.48), a = way.at(w.first, net.lane(w, w.first)), b = way.at(w.last, net.lane(w, w.last));
			const inner = every(Math.ceil(long / 4), (k) => {
				const s = w.first + dir * (r + (long - 2 * r) * k);
				return way.at(s, net.lane(w, s));
			});
			const { xy, on, along, px } = trace([...arcs([[...wall(w.from, w.first), 0], [...a, r], [...inner[0], 0]]).slice(0, -1), ...inner, ...arcs([[...inner[inner.length - 1], 0], [...b, r], [...wall(w.to, w.last), 0]]).slice(1)]);
			const line = ink.stroke(xy.length, tint(AMBER, GLOW, 0.06), small ? 0.9 : 1.1), glow = ink.stroke(xy.length, rich(AMBER), small ? 9 : 17);
			for (const l of [line, glow]) {
				xy.forEach((p, i) => l.to(i, ...p));
				on.forEach((o, i) => (l.a[i] = o * (1 - 0.3 * along[i])));
				l.arrive();
				l.upto = l.tupto = 0;
				l.pace = 5;
			}
			return { way: w, line, glow, along, long: px, beads: Array.from({ length: Math.max(1, Math.round(px / 190)) }, () => Array.from({ length: TAIL }, (_, k) => this.dots.put(0, 0, (small ? 0.95 : 1.25) * (1 - (0.4 * k) / TAIL), tint(GLOW, OWN, Math.min(1, k / 3)), 0, 0, 60))), tip: this.dots.put(0, 0, small ? 1.8 : 2.4, GLOW, 0, 0, 60), at: next(), g: 0 };
		});
	}

	/** the buildings that take part, their heat, and what rises from them */
	private build(sight: Sight, next: () => number) {
		const { plan, view, small, ink } = this, s = this.dots;
		this.lit = [];
		this.walls = [];
		this.warm = [];
		this.plumes = [];
		this.now = members.map(([, q]) => ({ shared: 0, part: q > 0 ? 0 : 1, toShared: 0, toPart: 1 }));
		members.forEach(([id, q], i) => {
			const g = this.forms[i], { u, v } = plan.seats[id], put = ([a, b, z]: Spot): Spot => [a + u, b + v, z], pen = new Pen(this.open, []);
			for (const l of g.lines) pen.add(sight.pieces(l.pts.map(put), 1.5), l.a);
			this.walls.push(pen.draw(ink, WALL, small ? 0.95 : 1.15));
			// a little light on its roofs and walls, and warm light from below once it is joined
			const faces = (roof: boolean) => g.faces.filter((x) => (x.a === 1) === roof && !x.q.some((p) => sight.hides(...put(p)))).map((x) => x.q.map((p) => view.at(...put(p))) as [Pt, Pt, Pt, Pt]);
			quads(ink, [...faces(true), ...faces(false)], WALL, 0.05, 0.05);
			const warm = [quads(ink, faces(true), OWN, 0.03, 0.05), quads(ink, faces(false), OWN, 0.03, 0.2)];
			for (const f of warm) f.on = f.ton = 0;
			this.warm.push(warm);
			const at = g.dots.map(put).filter((p) => !sight.hides(...p)).map((p) => view.at(...p));
			this.lit.push(at.map(([x, y]) => s.put(x, y, 1.62 * view.k * g.dot, WALL, 0.3, next(), 3 + 3 * next())));
			if (q > 0) return;
			// as many wisps of heat as there will be threads
			const mine = this.threads.filter((t) => t.way.from === i), high = small ? 58 : 88, order = at.map((p) => [next(), p] as const).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
			const spread = [...order.slice(0, mine.length * 3)].sort((a, b) => a[0] - b[0]);
			this.plumes.push({
				of: i,
				show: 1,
				to: 1,
				wisps: [...mine, ...mine].map((_, j) => {
					const [x, y] = spread[Math.floor(1.5 * j)], line = ink.stroke(BENDS, LOST, small ? 0.9 : 1.1), glow = ink.stroke(BENDS, rich(RED), small ? 12 : 20);
					return { line, glow, x, y, high: high * (0.75 + 0.5 * next()), k: next(), on: 1 };
				}),
				sparks: Array.from({ length: Math.round(-q / SPARK) }, (_, j) => {
					const [x, y] = order[j % order.length];
					return { i: s.put(x, y, (small ? 0.7 : 0.95) * (0.8 + 0.8 * next()), LOST, 0, next(), 60), x, y, at: next(), k: next() };
				})
			});
		});
	}

	aim(v: number) {
		this.v = v;
		const n = this.joined(v), now = this.of(n), none = this.of(0);
		members.forEach((_, i) => {
			const on = i < n;
			Object.assign(this.now[i], { toShared: now.shared[i], toPart: now.part[i] });
			this.walls[i].tc = on ? tint(AMBER, WALL, 0.45) : WALL;
			this.walls[i].ton = on ? 0.85 : 0.72;
		});
		for (const { way, line, glow } of this.threads) {
			const on = way.from < n && way.to < n;
			line.ton = on ? SHOWS : 0;
			glow.ton = on ? 0.05 : 0;
		}
		for (const p of this.plumes) p.to = now.part[p.of];
		// where the last threads leave the ring its own strands end, softly, before they would stand alone
		for (const { from, at, on } of this.ring) {
			on.fill(1);
			for (const way of [1, -1]) {
				let far = Infinity, was = 0;
				for (let j = 0; j < 2 * from.length; j++) {
					const i = way > 0 ? j % from.length : from.length - 1 - (j % from.length);
					far = n < from[i] ? 0 : far + (j % from.length ? Math.abs(at[i] - was) : 0);
					on[i] = Math.min(on[i], smooth(far / (this.small ? 26 : 44)));
					was = at[i];
				}
			}
		}
		this.quiet = 0;
		this.with = -1;
		this.glow = 0;
		this.run = 0;
		this.steps.aim(v, 0);
		this.share.aim(hundred(this.from(now)));
		if (this.small) {
			this.gains[0].aim(now.power / none.power);
			this.gains[1].aim(now.waste / none.waste);
		}
	}
	/** where the heat of the rooms comes from: from neighbours, from electricity, from the air, kW */
	private from({ shared, part }: State): number[] {
		const sum = (of: (i: number) => number) => members.reduce((a, [, q], i) => a + (q > 0 ? q * of(i) : 0), 0), near = sum((i) => shared[i]), made = sum((i) => part[i]);
		return [near, made, Math.max(0, sum(() => 1) - near - made)];
	}
	/** the windows of a building, or the places of its heat, as much of it as shows */
	private fill(i: number) {
		const s = this.dots, { shared, part } = this.now[i], list = this.lit[i], gives = members[i][1] < 0;
		list.forEach((d, j) => {
			const o = (j + 0.5) / list.length;
			if (gives) s.ink(d, o < 1 - part ? OWN : LOST, 0.92);
			else if (o < shared) s.ink(d, OWN, 0.95);
			else if (o > 1 - part) s.ink(d, BUY, 0.95);
			else s.ink(d, AIR, 0.72);
		});
	}

	go(dt: number): boolean {
		let far = super.go(dt), run = 1;
		for (const t of this.threads) {
			const on = t.line.ton > 0;
			if (on ? t.g < 1 : t.g > 0) {
				// light runs along a new pipe once; one that is given up goes out as a whole
				if (on) t.g = Math.min(1, t.g + dt / (0.45 + t.long / 2400));
				else if (t.line.on < 0.02) t.g = 0;
				far = true;
			}
			if (on) run = Math.min(run, t.g);
			this.grow(t);
		}
		this.close(1 - Math.exp(-dt * 2));
		// a building lights up when the light has come to it
		this.now.forEach((is, i) => {
			const ds = is.toShared - is.shared, dp = is.toPart - is.part;
			if (Math.abs(ds) + Math.abs(dp) < 0.002) return;
			far = true;
			if (ds > 0 && this.threads.some((t) => t.way.to === i && t.line.ton > 0 && t.g < 0.72)) return;
			const k = 1 - Math.exp(-dt * 4.5);
			is.shared += ds * k;
			is.part += dp * k;
			this.fill(i);
		});
		if (run > this.run || this.run < 1) {
			this.run = Math.max(this.run, run);
			this.steps.aim(this.v, smooth(this.run));
		}
		for (const p of this.plumes) {
			const d = p.to - p.show;
			p.show += d * (1 - Math.exp(-dt * 2.4));
			if (Math.abs(d) > 0.004) far = true;
		}
		return far;
	}
	arrive() {
		super.arrive();
		for (const t of this.threads) {
			t.g = t.line.ton > 0 ? 1 : 0;
			this.grow(t);
		}
		for (const p of this.plumes) p.show = p.to;
		this.now.forEach((is, i) => {
			[is.shared, is.part] = [is.toShared, is.toPart];
			this.fill(i);
			for (const f of this.warm[i]) f.on = f.ton = i < this.joined(this.v) ? 1 : 0;
		});
		this.run = 1;
		this.steps.aim(this.v, 1);
		this.dots.arrive();
		this.close(1);
		this.live(0, true);
	}
	/** the ring lights up where a thread has come, by a part of what is still to go */
	private close(k: number) {
		const dim = 1 - 0.35 * this.glow;
		for (const { line, on, see, a } of this.ring) for (let i = 0; i < line.n; i++) line.a[i] += (a * dim * see[i] * on[i] - line.a[i]) * k;
	}
	/** nothing rises through a name */
	private off(x: number, y: number) {
		let a = 1;
		for (const b of this.clear) a *= smooth(Math.max(b.x0 - x, x - b.x1, b.y0 - y, y - b.y1) / 10 + 0.1);
		return a;
	}
	/** how much of a thread is drawn, by its points */
	private grow(t: Thread) {
		const u = smooth(t.g), { along } = t, n = along.length - 1;
		let i = 1;
		while (i < n && along[i] < u) i++;
		t.line.upto = t.line.tupto = t.glow.upto = t.glow.tupto = (i - 1 + clamp((u - along[i - 1]) / (along[i] - along[i - 1] || 1))) / n;
	}
	/** a dot at a part of the way along a thread */
	private ride(d: number, t: Thread, u: number, a: number) {
		const { along, line } = t, n = along.length - 1;
		let i = 1, j = n;
		while (i < j) {
			const m = (i + j) >> 1;
			if (along[m] < u) i = m + 1;
			else j = m;
		}
		const f = clamp((u - along[i - 1]) / (along[i] - along[i - 1] || 1)), see = line.a[i - 1] && line.a[i] ? 1 : 0;
		this.dots.set(d, line.x[i - 1] + (line.x[i] - line.x[i - 1]) * f, line.y[i - 1] + (line.y[i] - line.y[i - 1]) * f, a * see);
	}
	/** Hands the light from one building to the next, in the order in which they were joined, the newest first: its
	 *  threads, those it warms or is warmed by, and its part in the columns show all at once. */
	private pass(dt: number, still: boolean) {
		const { v } = this, was = this.with;
		if (still || !v || this.run < 1) {
			this.with = -1;
			this.glow = 0;
		} else {
			this.quiet += dt;
			const at = (this.quiet - WAIT) / TURN, p = at - Math.floor(at);
			this.with = at < 0 ? -1 : ((v - 1 + Math.floor(at)) % v) + 1;
			this.glow = at < 0 ? 0 : smooth(p / 0.16) * smooth((1 - p) / 0.16);
		}
		const { glow } = this, on = this.with;
		if (was < 0 && on < 0) return;
		const n = this.joined(v), near = members.map((_, i) => i === on);
		for (const { way, line } of this.threads) {
			if (way.from >= n || way.to >= n) continue;
			const mine = way.from === on || way.to === on;
			if (mine) near[way.from] = near[way.to] = true;
			line.ton = mine ? SHOWS + (1 - SHOWS) * glow : SHOWS - (SHOWS - ASIDE) * glow;
		}
		members.forEach((_, i) => {
			if (i < n) this.walls[i].ton = near[i] ? 0.85 + 0.15 * glow : 0.85 - 0.25 * glow;
			for (const f of this.warm[i]) if (i < n) f.ton = 1 + (near[i] ? 1.5 * glow : 0);
		});
		if (this.run >= 1) this.steps.aim(v, 1, on, glow);
	}
	live(dt: number, still: boolean) {
		const s = this.dots, { small } = this;
		this.t += dt;
		this.pass(dt, still);
		const n = this.joined(this.v);
		this.now.forEach((is, i) => {
			if (this.with < 0) for (const f of this.warm[i]) f.ton = i < n && (is.shared > 0.02 || is.part < 0.98) ? 1 : 0;
		});
		for (const t of this.threads) {
			const run = smooth(t.g), on = clamp(t.line.on * 1.5), mine = t.way.from === this.with || t.way.to === this.with ? this.glow : 0, calm = mine ? 1 : 1 - 0.6 * this.glow;
			t.at = (t.at + (dt * (small ? 26 : 40) * (1 + 3.4 * mine)) / t.long) % 1;
			t.beads.forEach((dots, j) => {
				const u = (t.at + j / t.beads.length) % 1, a = still || u > run ? 0 : on * calm * smooth(u * 10) * smooth((1 - u) * 14);
				dots.forEach((d, k) => this.ride(d, t, Math.max(0, u - (k * AFTER * (1 + mine)) / t.long), a * (1 - k / TAIL) ** 1.4));
			});
			this.ride(t.tip, t, run, t.g > 0 && t.g < 1 && !still ? on : 0);
		}
		const high = small ? 46 : 72;
		for (const p of this.plumes) {
			const m = p.show * p.wisps.length;
			p.wisps.forEach(({ line, glow, x, y, high, k }, j) => {
				const on = clamp(m - j), up = high * (0.35 + 0.65 * on);
				for (let i = 0; i < BENDS; i++) {
					const u = i / (BENDS - 1), way = Math.sin(u * 5.2 - this.t * (0.7 + 0.3 * k) + k * 40) * (1 + 7 * u) * (small ? 0.65 : 1), px = x + way + up * 0.24 * u * u, py = y - up * u;
					line.x[i] = line.tx[i] = glow.x[i] = glow.tx[i] = px;
					line.y[i] = line.ty[i] = glow.y[i] = glow.ty[i] = py;
					line.a[i] = glow.a[i] = this.off(px, py) * smooth(u * 9) * (1 - u) ** 1.15 * (0.72 + 0.28 * Math.sin(u * 9 - this.t * 1.7 + k * 20));
				}
				line.on = line.ton = 0.85 * on;
				glow.on = glow.ton = 0.1 * on;
			});
			const n = p.show * p.sparks.length;
			p.sparks.forEach((d, j) => {
				const u = (d.at + this.t * (0.1 + 0.07 * d.k)) % 1;
				const x = d.x + u * u * high * 0.3 + Math.sin(u * 5 - this.t * 0.6 + d.k * 40) * (1 + 6 * u), y = d.y - u * high * (0.6 + 0.8 * d.k);
				s.set(d.i, x, y, this.off(x, y) * clamp(n - j) * smooth(u * 7) * (1 - u) ** 1.2 * 0.95);
			});
		}
	}
	hit(x: number, y: number): number | undefined {
		const c = this.steps.hit(x, y, this.steps.low + (this.small ? 24 : 28));
		if (c !== undefined) return c;
		// a building on the map asks to be joined
		const i = members.findIndex(([id], i) => {
			const { u, v } = this.plan.seats[id], g = this.forms[i], [x0] = this.view.at(u - g.half, v), [x1, y0] = this.view.at(u + g.half, v - g.back, g.tall), [, y1] = this.view.at(u, v);
			return x > x0 && x < x1 && y > y0 && y < y1;
		});
		return i < 0 ? undefined : Math.max(1, i);
	}
	labels(): Label[] {
		const { small, beside, steps, v } = this, out: Label[] = [];
		if (beside) {
			const { x, w, up, low } = beside;
			for (const [key, y, tone] of [['power', up, 'pale'], ['waste', low, 'red']] as const) {
				out.push({ key: `${key}T`, x, y, text: `${key}T`, kind: 'name' }, { key, x, y: y + 21, text: key, kind: 'mid', tone: key === 'waste' && v === members.length - 1 ? undefined : tone });
				if (v) out.push({ key: `${key}W`, x: x + w, y: y + 29, text: `${key}W`, kind: 'mark', tone: key === 'waste' ? 'warm' : 'quiet', at: 'end' });
			}
		}
		// every place of the control has the name of the building that comes in there; where they stand too close, the one that is set
		const all = steps.step > 82;
		members.forEach(([id], c) => {
			const edge = small && (c < 1 ? 'start' : c > members.length - 2 ? 'end' : false);
			if (all || c === v) out.push({ key: `s${id}`, x: steps.x(c) + (edge ? (c ? steps.half : -steps.half) : 0), y: steps.low + 5, text: id, kind: 'mark', at: edge || 'middle', tone: c === v ? 'warm' : c < v ? undefined : 'quiet' });
		});
		return [...out, ...this.share.labels(), ...(small ? this.gains.flatMap((g) => g.labels()) : [])];
	}
	private told: Label[] = [];
	private was = '';
	/** the names on the map: the one the light is with stands out */
	along(): Label[] {
		const { names, v, glow } = this, on = glow > 0.5 ? this.with : -1, n = this.joined(v), key = `${v} ${on} ${names[0]?.x} ${names[0]?.y}`;
		if (key !== this.was) {
			this.was = key;
			const { small } = this, line = small ? 17 : 21;
			this.told = names.flatMap(({ id, x, y, at, more }, i): Label[] => {
				const gives = members[i][1] < 0;
				return [
					{ key: `n${id}`, x, y: y - (small ? 0 : 2), text: id, kind: small ? 'mark' : 'name', at, tone: i === on ? 'warm' : undefined },
					...(more ? [{ key: `q${id}`, x, y: y + line - 1, text: `${id}Q`, kind: 'mark' as const, at, tone: gives && i >= n ? ('red' as const) : gives ? ('warm' as const) : ('quiet' as const) }] : [])
				];
			});
		}
		return this.told;
	}
	numbers(): Numbers {
		const now = this.of(this.joined(this.v)), none = this.of(0), ten = (x: number) => Math.round(x / 10) * 10, power = ten(now.power), was = ten(none.power), [near, made, air] = hundred(this.from(now));
		const out: Numbers = { v: this.v, n: this.joined(this.v), all: members.length, power, was, waste: ten(now.waste), shared: ten(none.waste) - ten(now.waste), less: Math.round(100 * (1 - power / was)), near, made, air };
		// what each needs or has, and what it gives of that
		members.forEach(([id, q], i) => {
			out[id] = Math.abs(q);
			if (q < 0) out[`${id}G`] = ten(-q * (1 - now.part[i]));
		});
		return out;
	}
}
