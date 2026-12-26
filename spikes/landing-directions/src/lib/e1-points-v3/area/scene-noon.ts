// A clear winter's day as one sheet over the whole window, from eight in the morning to eight the next: the day on
// the left, the night on the right, and the page's words in the night's sky. Over the line of the hours stands the
// electricity: the hill the panels give, and the heat pump's in columns, lit where the sun carries it and pale where
// it is bought. Under it hang the ways of the heat, from the hour it is made to the hour it is used, one inside the
// other like the strings of a harp. Under them the same hours in degrees: the water of the tank swells by day and
// sinks by night, the rooms stay as they are, and outside it freezes. What the rooms lose hangs from them in threads,
// lit where the sun has made that heat, by day or through the tank, and pale where it is made with what is bought. The
// day goes over all of it from left to right as one light. The further the forecast is read, the more of the night's
// columns fly into the hill, the further into the night the strings reach, and the higher the tank's water rises.
import { AMBER, COLD, GLOW, ICE } from './build.js';
import { Crowd, type Place } from './crowd.js';
import { Gain } from './gain.js';
import type { Field, Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { cop, DAY, EMPTY, FAR, load, outside, plan, sun, sunOf, water, type Plan } from './noon.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { rich, tint, type RGB } from './stipple.js';

/** the hour the picture starts at */
const FROM = 8;
const BUY: RGB = [190, 208, 232], GREY: RGB = [150, 162, 178];
/** a way of the heat, and one that nothing goes yet */
const WARM = rich([255, 170, 96], 1.2);
/** electricity from the roof */
const OWN = tint(AMBER, GLOW, 0.16);
/** how fast the day goes over the picture, h/s, and how far behind it the last of its lights come, h */
const GOES = 1.9, LAG = 1;
/** the forecast from which on the whole night is seen to: where the ways of all its heat are taken from */
const WHOLE = 20;
/** the light of the hour at night */
const NIGHT: RGB = [120, 146, 186];
/** the rooms, °C */
const ROOM = 21;
/** how strongly the dots of the electricity show away from the light of the hour */
const CALM = 0.9;
/** how much of a way is left under the names of the hours */
const VEIL = 0.14;
/** the room between the lowest of the ways and the warmest the tank gets, with the name of the ways in it, px */
const NAME = 30;

type Slot = Place & { own: boolean };
/** a place words stand in, where no line goes */
type Hole = { x0: number; x1: number; y0: number; y1: number; soft?: number };

export class Noon extends Scene {
	readonly range = { min: 0, max: FAR, step: 1, start: 0, rest: WHOLE, time: 8, stops: [[0, 3.5], [5, 2.6], [12, 3], [WHOLE, 0]] as [number, number][], marks: [0, 6, 12, 18, 24] };
	private readonly plans = new Map<number, Plan>();
	private readonly gain = new Gain('buy', BUY, { tone: 'pale' });
	private small = false;
	/** whether the numbers are large */
	private big = false;
	/** the part of the night's sky the page's words take, and where it ends; 0 where they stand over the picture */
	private sky = { x: 0, w: 0, y: 0 };
	private box = { x: 0, w: 0, top: 0, base: 0, low: 0, hour: 0, pitch: 0, across: 0, rows: 0, deep: 0 };
	/** the degrees: px to one of them, how far down 0 °C is, and where they end */
	private deg = { k: 0, zero: 0, low: 0 };
	/** the words on the tank, under the left of the harp */
	private tank = { x: 0, y: 0, w: 0 };
	private readonly crowd = new Crowd(this.dots, this.flock);
	/** the dots of the crowd, from the first to the last */
	private flies: [number, number] = [0, 0];
	private hill: { i: number; key: number; a: number }[] = [];
	private ghosts: { i: number; key: number; a: number }[] = [];
	private arcs: Stroke[] = [];
	private runs: { i: number; lag: number }[] = [];
	private each = 0.5;
	/** the hour the day is at in the picture */
	private now = 0;
	private beam!: Stroke;
	private glow!: Stroke;
	private hand: number[] = [];
	private halo = 0;
	/** how full the tank gets */
	private gauge!: Stroke;
	/** the hour the tank is warmest at, of the plan as it is */
	private best = 17;
	private wet!: Stroke;
	private fill!: Field;
	private warmth: Stroke[] = [];
	/** how strongly each of those shows along its way */
	private warm: number[][] = [];
	/** the threads of what the rooms lose: their hour, where in it they stand (0…1), and how strongly they show */
	private lost: { s: Stroke; h: number; q: number; a: number[] }[] = [];
	private holes: Hole[] = [];
	private named: number[] = [];
	/** the name of the ways hangs under the outermost of them that carries something: where its middle and its top are to
	 *  be, and where they are */
	private tag: { x: number; y: number } | null = null;
	private hung: { x: number; y: number } | null = null;
	private plan(v: number): Plan {
		let p = this.plans.get(v);
		if (!p) this.plans.set(v, (p = plan(v)));
		return p;
	}
	private readonly px = (h: number) => this.box.x + (h - FROM) * this.box.hour;
	private readonly dy = (t: number) => this.deg.zero - t * this.deg.k;

	/** the places the day's electricity takes, in the order of the hours; a place's number tells the same one again */
	private slots(use: number[], bought: number[]): Map<number, Slot> {
		const { box } = this, { across: n, pitch, base, rows } = box, out = new Map<number, Slot>();
		for (let j = 0; j < DAY; j++) {
			const h = (FROM + j) % DAY, x0 = this.px(FROM + j) + (box.hour - (n - 1) * pitch) / 2;
			const tops = Array.from({ length: n }, (_, c) => Math.round(sun(h + (c + 0.5) / n) * rows));
			const put = (c: number, row: number, own: boolean) => out.set(j * 10000 + row * 20 + c, { x: x0 + c * pitch, y: base - (row + 0.5) * pitch, own, c: own ? OWN : BUY });
			const own = sunOf(h) < 0.1 ? 0 : Math.min(use[h], sunOf(h));
			let left = Math.round(own * rows * n), row = 0;
			// a row that is not full begins at the side of the higher neighbour
			const up = use[(h + 1) % DAY] > use[h], order = Array.from({ length: n }, (_, c) => (up ? n - 1 - c : c));
			for (; left > 0 && row < 90; row++) for (const c of order) if (left > 0 && row < tops[c]) (put(c, row, true), left--);
			// what is bought stands on what the sun gives
			const full = tops.map((t) => Math.min(t, own ? 199 : 0));
			let more = Math.round(bought[h] * rows * n);
			for (let r = 0; more > 0 && r < 90; r++) for (const c of order) if (more > 0 && r >= full[c]) (put(c, r, false), more--);
		}
		return out;
	}
	/** how far down the harp the outermost way still leaves `w` px free beside it, on the left or on the right */
	private free(w: number, right: boolean, deep: number): number {
		const e = this.ends(this.plan(WHOLE)), [a, b] = e.at(e.all - this.each / 2), l = this.px(a), r = (this.px(b) - l) / 2, off = right ? this.box.x + this.box.w - this.px(b) : l - this.box.x;
		const cos = clamp(1 - Math.max(0, w - off) / r);
		return deep * Math.sqrt(1 - cos * cos) ** BOWL;
	}

	lay(w: number, pad: number, small: boolean, tall: number) {
		const s = this.dots, { ink } = this, inner = w - 2 * pad, sky = !small && inner >= 690, big = w > 1080;
		s.clear();
		ink.clear();
		this.flock.clear();
		this.small = small;
		this.big = big;
		const hour = inner / DAY, across = Math.max(3, Math.round(hour / (small ? 3.7 : 6.4) - 0.9)), pitch = hour / (across + 0.9);
		// how high the whole of it may be: what the window leaves it, and where the print under it takes many lines the
		// picture and its control alone
		const all = inner >= 1100 ? Math.max(tall, 580) : clamp(tall + 58, 560, 740), low0 = small ? 98 : 60;
		this.box = { x: pad, w: inner, top: 4, base: 0, low: 0, hour, pitch, across, rows: 0, deep: 0 };
		const { box } = this;
		let hill = small ? clamp(inner * 0.46, 140, 200) : all * 0.435;
		if (sky) {
			// the page's words in the sky of the night, over its columns and their name
			const x = this.px(18), at = { w: Math.min(pad + inner - x, 780), size: clamp(w * 0.0306, 29, 54) }, need = this.measure(at);
			this.heading = { x, y: 0, ...at };
			this.sky = { x: x - 8, w: at.w + 16, y: need + 5 };
			hill = Math.max(hill, (need + 28) / 0.69, (need + 34) / 0.8);
		} else {
			const at = { w: Math.min(inner, 640), size: clamp(w * 0.068, 23, 27) };
			this.heading = { x: pad, y: 0, ...at };
			this.sky.y = 0;
			box.top = this.measure(at) + 22;
		}
		box.base = box.top + hill;
		box.low = box.base + 5;
		box.rows = hill / 3 / pitch;
		this.named = small ? [12, 18, 24, 30] : [8, 12, 16, 20, 24, 28, 32];

		// the harp, the words in its lower corners, and the degrees, whose tank lies between those words
		const full = this.plan(WHOLE), warmest = Math.max(...Array.from({ length: DAY }, (_, h) => water(full, h))), tallW = big ? 107 : 79, wideW = big ? 170 : small ? Math.min(160, (inner - 16) / 2) : 136;
		const k = small ? 1.5 : clamp(all * 0.0025, 1.45, 2.3), right = pad + inner - wideW;
		// from the words of the corners down to the tank's own ground: what is left in it over the words' width, and some air
		const edge = (water(full, FROM + DAY - wideW / hour) - EMPTY) * k + 16;
		let words: number;
		if (small) {
			box.deep = clamp(inner * 0.44, 120, 190);
			this.knob = { x: pad, y: box.low + box.deep + 26, w: inner };
			words = this.knob.y + low0 + 20;
			this.deg = { k, zero: words + tallW + 16 + warmest * k, low: 0 };
		} else {
			// the harp takes what the words in its corners, the degrees and the control leave
			const ground = (deep: number) => {
				const under = Math.max(this.free(wideW + 16, true, deep), this.free(wideW - 10, false, deep)) + 7;
				return box.low + Math.max(deep + NAME + (warmest - EMPTY) * k, under + tallW + edge);
			};
			let less = 100, more = 420;
			for (let i = 0; i < 20; i++) {
				const deep = (less + more) / 2;
				if (ground(deep) + (EMPTY + 6) * k + 14 + low0 > all) more = deep;
				else less = deep;
			}
			box.deep = less;
			this.deg = { k, zero: ground(less) + EMPTY * k, low: 0 };
			words = this.dy(EMPTY) - edge - tallW;
		}
		// fewer strings where there is little room for them
		this.each = small || box.deep < 150 ? 0.8 : 0.5;
		this.deg.low = this.dy(-6) + 2;
		this.tank = { x: pad, y: words, w: wideW };
		if (!small) this.knob = { x: pad, y: this.deg.low + 12, w: inner, h: low0, side: clamp(inner * 0.175, 212, 250) };
		this.height = small ? this.deg.low + 4 : this.knob!.y + low0;
		this.rail = small ? { x: pad, w: inner } : { x: pad + this.knob!.side!, w: inner - this.knob!.side! };

		// the sun over the day: a soft hill, its edge in dots, and in it a place for every bit of electricity
		const { base } = box, n = 121, glow = ink.field(n, [255, 140, 44], 0.07, 0.12), high = (h: number) => base - sun(h) * box.rows * pitch;
		for (let i = 0; i < n; i++) {
			const h = Math.max(FROM, 7.4 + (10 * i) / (n - 1));
			glow.to(i, this.px(h), high(h), base);
		}
		glow.ton = 1;
		// its edge: dots as far from one another where it is steep as where it is flat
		let run = 0;
		for (let h = FROM, x = this.px(h), y = high(h); h < 17.4; h += 0.01) {
			const nx = this.px(h), ny = high(h);
			run += Math.hypot(nx - x, ny - y);
			[x, y] = [nx, ny];
			if (run < (small ? 3.6 : 5)) continue;
			run = 0;
			s.put(x, y, small ? 0.8 : 1, tint(AMBER, GLOW, 0.3), 0.8, h / 24);
		}
		const dot = pitch * 0.34, every = this.slots(Array.from({ length: DAY }, (_, h) => sunOf(h)), Array(DAY).fill(0));
		this.hill = [...every].map(([key, p]) => ({ i: s.put(p.x, p.y, dot * 0.46, AMBER, 0.4, 0.5, 7), key, a: 0.4 }));
		const first = this.plan(0);
		this.ghosts = [...this.slots(first.use, first.bought)].filter(([, p]) => !p.own).map(([key, p]) => ({ i: s.put(p.x, p.y, dot * 0.46, BUY, 0, 0.5, 5), key, a: 0 }));
		ink.rule([[pad, box.low], [pad + inner, box.low]], GREY, 0.35);

		// the ways of the heat, and what runs along them
		const next = seeded(8), heat = full.kept.reduce((a, k) => a + k.heat, 0);
		this.arcs = Array.from({ length: Math.floor(heat / this.each) }, () => {
			const a = ink.stroke(61, GREY, small ? 0.9 : clamp(w / 1300, 1.05, 1.5));
			a.pace = 3.6;
			return a;
		});
		this.runs = this.arcs.map(() => ({ i: s.put(0, 0, small ? 1.2 : 1.6, GLOW, 0, next(), 60), lag: LAG * next() ** 1.4 }));

		// the degrees. From the rooms down to the air outside hang threads, the longer the colder it is; those over the
		// tank's empty water are as long as there is heat in it
		const gap = small ? 4.6 : hour / Math.round(hour / 8), many = Math.round(inner / gap), zero = this.dy(EMPTY), room = this.dy(ROOM), soft = small ? 22 : 44;
		this.holes = [
			{ x0: pad - 20, x1: pad + (small ? 78 : 96), y0: room, y1: this.dy(-8), soft },
			{ x0: pad + inner - (small ? 98 : 118), x1: pad + inner + 20, y0: room, y1: this.dy(-8), soft }
		];
		const cold = ink.field(97, COLD, 0, 0.13);
		for (let i = 0; i < 97; i++) cold.to(i, this.px(FROM + i / 4), room, this.dy(outside(FROM + i / 4)));
		cold.ton = 1;
		this.lost = Array.from({ length: many }, (_, j) => {
			const h = FROM + ((j + 0.5) * DAY) / many, x = this.px(h), to = this.dy(outside(h)), m = 9;
			const t = ink.rule(Array.from({ length: m }, (_, i) => [x, mix(room, to, i / (m - 1))] as const), WARM, small ? 0.7 : 0.8, small ? 0.7 : 0.85);
			return { s: t, h: Math.floor(h) % DAY, q: h % 1, a: Array.from({ length: m }, (_, i) => (1 - 0.85 * (i / (m - 1)) ** 0.8) * this.open(x, mix(room, to, i / (m - 1)))) };
		});
		this.fill = ink.field(97, [255, 140, 44], 0.2, 0.05);
		this.fill.ton = 1;
		this.fill.pace = 4;
		this.warmth = Array.from({ length: many }, () => {
			const t = ink.stroke(7, WARM, small ? 0.7 : 0.8);
			t.pace = 4;
			return t;
		});
		this.warm = this.warmth.map(() => Array<number>(7).fill(0));
		ink.rule([[pad, zero], [pad + inner, zero]], AMBER, 0.2);
		this.wet = ink.stroke(97, tint(AMBER, GLOW, 0.2), small ? 1.3 : 1.6);
		this.wet.pace = 4;
		this.wet.ton = 0.95;
		ink.rule([[pad, room], [pad + inner, room]], [226, 228, 230], 0.7, small ? 1.1 : 1.3);
		ink.rule(Array.from({ length: 97 }, (_, i) => [this.px(FROM + i / 4), this.dy(outside(FROM + i / 4))] as const), ICE, 0.8, small ? 1.1 : 1.3);

		// the light of the hour: a glow, a hair of light in its middle, and a spot where it meets each of the lines
		this.glow = ink.stroke(48, AMBER, small ? 34 : 76);
		this.beam = ink.stroke(48, GLOW, 1);
		this.hand = Array.from({ length: 5 }, () => s.put(0, base, small ? 1.7 : 2.3, GLOW, 0, 0.5, 60));
		this.halo = s.put(0, base, small ? 14 : 20, AMBER, 0, 0.5, 60);
		this.now = 0;

		this.gain.lay(ink, right, words, wideW, !big, small ? 'mark' : 'name');
		const line = words + (big ? 77 : 53);
		ink.rule([[pad, line], [pad + wideW, line]], GREY, 0.32);
		this.gauge = ink.stroke(2, tint(AMBER, GLOW, 0.1), 2.4);
		this.gauge.pace = 6;

		// the dots that fly: as many as the most the day ever takes
		let most = 0;
		for (let v = 0; v <= FAR; v++) most = Math.max(most, this.slots(this.plan(v).use, this.plan(v).bought).size);
		const one = s.n;
		this.crowd.gather(most, dot, CALM, next, [3.2, 5.8]);
		this.flies = [one, s.n];
		this.flock.lift = 0.22;
		this.flock.most = small ? 56 : sky ? 30 : 88;
	}
	go(dt: number): boolean {
		const far = super.go(dt), s = this.dots, { x, w, y } = this.sky;
		// the dots that fly pass under the page's words
		if (y) for (let i = this.flies[0]; i < this.flies[1]; i++) if (s.a[i] > 0.01 && s.x[i] > x && s.x[i] < x + w) s.dy[i] = Math.max(s.dy[i], y + 20 * s.k[i] - s.y[i]);
		return far;
	}
	/** how much of a line shows at a place: nothing where words stand */
	private open(x: number, y: number): number {
		let a = 1;
		for (const o of this.holes) a = Math.min(a, smooth(Math.max((o.x0 - x) / (o.soft ?? 7), (x - o.x1) / (o.soft ?? 7), (o.y0 - y) / 7, (y - o.y1) / 7)));
		return a;
	}

	aim(v: number) {
		this.v = v;
		const s = this.dots, p = this.plan(v), places = this.slots(p.use, p.bought);
		this.crowd.send(places);
		// with nothing kept, the sun that is left over stands out
		for (const g of this.hill) s.ta[g.i] = g.a = v ? 0.44 : 0.66;
		for (const g of this.ghosts) s.ta[g.i] = g.a = places.has(g.key) ? 0 : 0.46;
		this.ways(p);
		this.gain.aim(this.numbers().buy && p.total / this.plan(0).total);
		const zero = this.dy(EMPTY), any = v ? 1 : 0;
		this.best = v ? p.level.indexOf(p.held) + 1 : 17;
		for (let i = 0; i < 97; i++) {
			const h = FROM + i / 4, y = this.dy(water(p, h));
			this.wet.to(i, this.px(h), y);
			this.fill.to(i, this.px(h), y, zero);
		}
		this.warmth.forEach((t, j) => {
			const h = FROM + ((j + 0.5) * DAY) / this.warmth.length, x = this.px(h);
			const y = this.dy(water(p, h));
			for (let i = 0; i < 7; i++) {
				t.to(i, x, mix(y, zero, i / 6));
				this.warm[j][i] = (1 - 0.13 * i) * this.open(x, mix(y, zero, i / 6));
			}
			t.ton = 0.4 * any;
		});
		// what the rooms lose, in the light of what made it: the part of the hour's heat that is bought comes last in it
		for (const t of this.lost) t.s.tc = t.q < 1 - (p.bought[t.h] * cop(t.h)) / load(t.h) ? WARM : BUY;
		const { gauge, tank } = this, line = tank.y + (this.big ? 77 : 53), full = (water(p, this.best) - EMPTY) / 30;
		gauge.to(0, tank.x, line);
		gauge.to(1, tank.x + tank.w * full, line);
		gauge.ton = v ? 1 : 0;
	}
	/** where the ways of a plan begin and end, by the heat that lies inside them (kWh): what was made last is used
	 *  first, so that no way crosses another */
	private ends(p: Plan): { all: number; at: (x: number) => [from: number, to: number] } {
		const list = p.kept.filter((k) => k.heat > 0.02).map((k) => ({ ...k, to: k.to < FROM ? k.to + DAY : k.to, from: k.to < FROM ? k.from + DAY : k.from })).sort((a, b) => a.to - b.to || b.from - a.from);
		const made = new Map<number, [number, number]>(), used = new Map<number, [number, number]>();
		let all = 0;
		for (const f of list) {
			for (const [m, h] of [[made, f.from], [used, f.to]] as const) {
				const r = m.get(h);
				if (r) r[1] = all + f.heat;
				else m.set(h, [all, all + f.heat]);
			}
			all += f.heat;
		}
		const within = (m: Map<number, [number, number]>, x: number): [number, number] => {
			for (const [h, [a, b]] of m) if (x < b) return [h, clamp((x - a) / (b - a))];
			return [17, 0];
		};
		return {
			all,
			at: (x) => {
				const [f, fk] = within(made, x), [t, tk] = within(used, x);
				return [f + 0.94 - 0.88 * fk, t + 0.06 + 0.88 * tk];
			}
		};
	}
	/** hangs the ways: every one carries the same heat. Those the forecast does not reach yet are there as a breath */
	private ways(p: Plan) {
		const { box, each } = this, is = this.ends(p), will = this.ends(this.plan(WHOLE)), lit = Math.min(this.arcs.length, Math.round(is.all / each));
		// what is still to come leaves from before what is there
		const edge = lit ? is.at((lit - 0.5) * (is.all / lit))[0] : 0, was = will.at((lit + 0.5) * each)[0], far = will.at((this.arcs.length - 0.5) * each)[0];
		this.arcs.forEach((arc, k) => {
			let [a, b] = k < lit ? is.at((k + 0.5) * (is.all / lit)) : will.at((k + 0.5) * each);
			if (k >= lit && lit) a = far + ((a - far) * Math.max(0, Math.min(edge, was) - far)) / Math.max(0.1, was - far);
			a = this.px(a);
			b = this.px(b);
			const r = (b - a) / 2, d = box.deep * ((k + 1) / this.arcs.length) ** 0.72;
			arc.way((u) => [a + r - r * Math.cos(Math.PI * u), box.low + d * Math.max(0, Math.sin(Math.PI * u)) ** BOWL]);
			arc.tc = k < lit ? WARM : GREY;
			arc.ton = k < lit ? 0.8 : lit ? 0.05 : 0.1;
		});
		const low = this.arcs[lit - 1];
		// under the first ones, which hardly hang, stand the hours
		this.tag = low ? { x: low.tx[30], y: Math.max(low.ty[30] + (this.small ? 4 : 6), box.base + (this.small ? 29 : 32)) } : null;
	}
	/** how high the electricity of an hour reaches: the hill by day, by night what the heating takes without a forecast */
	private crest(h: number): number {
		const { base, rows, pitch } = this.box, use = this.plan(0).use, t = h - 0.5, j = Math.floor(t);
		return base - Math.max(sun(h % DAY), mix(use[j % DAY], use[(j + 1) % DAY], t - j)) * rows * pitch;
	}
	live(dt: number, still: boolean, soon = dt) {
		const s = this.dots, { box, small, named } = this, half = (small ? 17 : 19) + 3, foot = box.base + (small ? 26 : 30);
		this.now = (this.now + dt * GOES) % (DAY + LAG + 1.5);
		const { tag, hung } = this, ease = still || !hung ? 1 : 1 - Math.exp(-soon * 6);
		this.hung = tag && { x: mix(hung?.x ?? tag.x, tag.x, ease), y: mix(hung?.y ?? tag.y, tag.y, ease) };
		// its place is kept free of the light of the hour and of the ways that nothing goes
		this.holes.length = 2;
		if (this.hung) this.holes[2] = { x0: this.hung.x - (small ? 70 : 88), x1: this.hung.x + (small ? 70 : 88), y0: this.hung.y, y1: this.hung.y + (small ? 17 : 21) };
		const front = FROM + this.now, on = still ? 0 : smooth(this.now * 2) * smooth((DAY - this.now) * 2), here = this.px(front);
		for (let k = 0; k < this.arcs.length; k++) {
			const arc = this.arcs[k], run = this.runs[k], x = still ? arc.tx : arc.x, y = still ? arc.ty : arc.y, at = this.px(front - run.lag), own = arc.c[0] > arc.c[2] ? 1 : 0;
			for (let i = 0; i < arc.n; i++) {
				// under the names of the hours there is no more than a trace of it
				let a = y[i] < foot + 14 ? mix(VEIL, 1, smooth((y[i] - foot + 2) / 16)) : 1;
				if (!own) a *= this.open(x[i], y[i]);
				// where the light has just been the way still shines
				const past = (at - x[i]) / box.hour;
				arc.a[i] = a * (still || past < 0 || !own ? 1 : 1 + 0.95 * Math.exp(-past * 0.9));
			}
			const n = arc.n - 1, lit = !still && own && at > x[0] && at < x[n];
			if (!lit) {
				s.set(run.i, at, box.low, 0);
				continue;
			}
			let i = 0;
			while (i < n - 1 && x[i + 1] < at) i++;
			const f = (at - x[i]) / Math.max(0.01, x[i + 1] - x[i]);
			s.set(run.i, at, y[i] + (y[i + 1] - y[i]) * f, Math.min(1, arc.on * 2) * mix(0.4, 1, Math.min(1, arc.a[i])));
		}

		// the dots of the hour come up as the light goes over them
		const reach = box.hour * 1.6, near = (x: number) => {
			const d = (here - x) / reach;
			return on && d > -0.4 && d < 1 ? on * (d < 0 ? smooth(1 + d / 0.4) : smooth(1 - d)) : 0;
		};
		for (let i = this.flies[0]; i < this.flies[1]; i++) if (s.ta[i] > 0) s.ta[i] = CALM + (1 - CALM) * near(s.x[i]);
		for (const g of this.hill) s.ta[g.i] = g.a + 0.34 * near(s.x[g.i]);
		for (const g of this.ghosts) if (g.a) s.ta[g.i] = g.a + 0.4 * near(s.x[g.i]);
		for (const t of this.lost) {
			const up = 1 + 0.9 * near(t.s.x[0]);
			for (let i = 0; i < t.a.length; i++) t.s.a[i] = t.a[i] * up;
		}
		this.warmth.forEach((t, j) => {
			const up = 1 + 1.2 * near(t.x[0]);
			for (let i = 0; i < 7; i++) t.a[i] = this.warm[j][i] * up;
		});

		// with nothing in the tank its line is only the ground the water rises from
		const { wet } = this, zero = this.dy(EMPTY);
		for (let i = 0; i < wet.n; i++) wet.a[i] = mix(0.22, 1, smooth((zero - wet.y[i]) / 7));

		// its way down: from what the hour has on the line of the hours, through the harp, to the degrees
		const h = Math.min(FROM + DAY, front), x = Math.min(here, box.x + box.w), top = this.crest(h), foot1 = this.dy(outside(h)), { beam, glow, deg } = this, { tank } = this, ends = tank.y + (this.big ? 107 : 79);
		const words = small ? 0 : Math.max(smooth((tank.x + Math.max(tank.w, 184) + 10 - x) / 12), smooth((x - (box.x + box.w - tank.w - 10)) / 12));
		// on a phone the control stands between the harp and the degrees
		const break0 = small ? box.low + box.deep + 4 : 0, break1 = small ? zero - 27 * deg.k : 0;
		for (let i = 0; i < beam.n; i++) {
			const u = i / (beam.n - 1), y = mix(top, foot1, u);
			let a = smooth(u * 9) * this.open(x, y);
			if (y > box.base + 3 && y < foot) for (const c of named) a = Math.min(a, smooth((Math.abs(x - this.px(c) - (c === FROM ? 19 : c === 32 ? -19 : 0)) - half + 3) / 6));
			if (words && y > tank.y - 6 && y < ends + 4) a *= 1 - words;
			const past = small ? Math.max(smooth((break0 - y) / 26), smooth((y - break1) / 26)) : 1;
			a *= past;
			beam.x[i] = beam.tx[i] = glow.x[i] = glow.tx[i] = x;
			beam.y[i] = beam.ty[i] = glow.y[i] = glow.ty[i] = y;
			beam.a[i] = a;
			glow.a[i] = smooth(u * 5) * smooth((1 - u) * 5) * (small ? past * this.open(x, y) : 1);
		}
		beam.on = beam.ton = 0.42 * on;
		// warm while the sun is up, and pale as the moon after it
		glow.c = glow.tc = tint(AMBER, NIGHT, smooth((h - 16.6) / 1.6) * (1 - smooth((h - 31) / 1)));
		glow.on = glow.ton = 0.15 * on;
		const j = clamp((x - box.x) / (box.w / 96), 0, 95.99), jl = Math.floor(j), at = mix(wet.y[jl], wet.y[jl + 1], j - jl);
		const spots = [top, box.low, at, this.dy(ROOM), this.dy(outside(h))];
		this.hand.forEach((i, k) => s.set(i, x, spots[k], on));
		s.ink(this.halo, glow.c, 0);
		s.set(this.halo, x, box.low, 0.34 * on);
	}
	labels(): Label[] {
		const { box, small, tank } = this, out: Label[] = [], kind = small ? 'mark' : 'name', { reach, buy } = this.numbers();
		for (const h of this.named) out.push({ key: `c${h}`, x: this.px(h), y: box.base + (small ? 10 : 11), text: `c${h}`, kind: 'mark', at: h === FROM ? 'start' : h === 32 ? 'end' : 'middle' });
		const west = this.px(14.1) + (small ? 9 : 16), down = box.base - sun(14.1) * box.rows * box.pitch, wide = this.sky.y ? this.px(18) - west - 20 : 200;
		// in a narrow sky the second line of it breaks once more
		const rise = small ? 32 : wide < 165 ? 54 : 37;
		out.push({ key: 'sun', x: west, y: down - rise, text: 'sun', kind, tone: 'warm' });
		out.push({ key: 'lit', x: west, y: down - rise + (small ? 17 : 22), text: 'lit', kind: 'mark', tone: 'quiet', w: wide });
		// each name over its own part of the night: what need not be bought, and what still is
		const none = this.plan(0).use, over = (h: number, by: number) => box.base - (Math.max(none[Math.floor(h - by) % DAY], none[Math.floor(h + by) % DAY]) + 0.5 / box.rows) * box.rows * box.pitch - (small ? 25 : 27), by = small ? 3 : 1.6;
		if (reach > 22.5) out.push({ key: 'none', x: this.px(buy ? 20.6 : 22), y: over(buy ? 20.6 : 22, by), text: 'none', kind, at: 'middle', tone: 'quiet' });
		if (buy) out.push({ key: 'grid', x: box.x + box.w, y: over(29.4, 1), text: 'grid', kind, at: 'end', tone: 'pale' });
		out.push({ key: 'tankT', x: tank.x, y: tank.y, text: 'tankT', kind });
		out.push({ key: 'tank', x: tank.x, y: tank.y + (this.big ? 25 : 19), text: 'tank', kind: 'big', tone: this.v ? 'warm' : 'quiet' });
		out.push({ key: 'tankW', x: tank.x, y: tank.y + (this.big ? 89 : 61), text: this.v ? 'tankW' : 'idle', kind: 'mark', tone: this.v ? undefined : 'quiet' });
		out.push({ key: 'room', x: box.x, y: this.dy(ROOM) + (small ? 3 : 4), text: 'room', kind });
		out.push({ key: 'air', x: box.x + box.w, y: this.dy(-4) - (small ? 21 : 25), text: 'air', kind, at: 'end', tone: 'cold' });
		return [...out, ...this.gain.labels()];
	}
	private told: Label[] = [];
	private was = '';
	along(): Label[] {
		const { hung, small } = this, key = hung ? `${hung.x.toFixed(1)} ${hung.y.toFixed(1)}` : '';
		if (key !== this.was) {
			this.was = key;
			this.told = hung ? [{ key: 'kept', x: hung.x, y: hung.y, text: 'kept', kind: small ? 'mark' : 'name', at: 'middle', tone: 'warm' }] : [];
		}
		return this.told;
	}
	numbers(): Numbers {
		const p = this.plan(this.v), none = this.plan(0);
		// up to what hour the tank carries the house: the first from the evening on that is bought in good part
		let reach = 17;
		while (reach < FROM + DAY && p.bought[reach % DAY] < 0.3 * none.bought[reach % DAY] + 1e-6) reach++;
		return { v: this.v, buy: Math.round(p.total), was: Math.round(none.total), reach, warm: Math.round(water(p, this.best)), best: this.best };
	}
}
/** how the ways hang: at 1 half an ellipse, above it fuller in the middle and with more room in the corners under them */
const BOWL = 1.35;
