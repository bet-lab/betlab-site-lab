// The year of the store laid out over the control, a day at its own place. What the sun gives lies in dots on the
// ground's own heat, a body that swells until October and is empty at the end of March; its upper edge is how warm
// the ground is. Through the body run threads, every one the same heat, from the day it goes in to the day it goes
// out again, laid over one another as sediment is: the first in is the lowest. Under it hang the dots of what is
// brought up to the rooms. And beside it, in the same dots, what a home buys in each month.
import type { Label } from './scene.js';
import { AMBER, GLOW } from './build.js';
import type { Field, Ink, Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { DAYS, held, HOMES, month, year } from './seasons.js';
import { rich, tint, type RGB, type Stipple } from './stipple.js';

const OWN = tint(AMBER, GLOW, 0.1);
/** heat on its way to the rooms: lighter than the sun's, and no other colour */
const HOME = tint(AMBER, GLOW, 0.72);
const WARM = rich([255, 170, 96], 1.15);
const GREY: RGB = [150, 162, 178], BUY: RGB = [190, 208, 232];
const PER = DAYS / 12;

/** the days, one by one: what has been put in up to each, what has gone out, and what lies in the ground, MWh */
type Days = { give: number[]; take: number[]; came: number[]; went: number[]; held: number[]; most: number; warmest: number; coldest: number };
function days(): Days {
	const { give, take, block } = year(), lies = Array.from({ length: DAYS + 1 }, (_, i) => held(i)), came = [lies[0]], went = [0];
	// what does not come up to the rooms is lost to the ground around: it goes out as well
	for (let i = 0; i < DAYS; i++) {
		came.push(came[i] + give[i]);
		went.push(came[i + 1] - lies[i + 1]);
	}
	return { give, take, came, went, held: lies, most: Math.max(...lies), warmest: block.indexOf(Math.max(...block)), coldest: block.indexOf(Math.min(...block)) };
}
const at = (a: number[], d: number) => {
	const t = clamp(d, 0, a.length - 1.001), i = Math.floor(t);
	return mix(a[i], a[i + 1], t - i);
};
/** the first day a number that only grows has come to a value */
const when = (a: number[], q: number) => {
	let lo = 0, hi = a.length - 1;
	while (hi - lo > 1e-3) {
		const m = (lo + hi) / 2;
		if (at(a, m) < q) lo = m;
		else hi = m;
	}
	return hi;
};

type Dot = { i: number; d: number; c: RGB };
type Thread = { line: Stroke; from: number; to: number; a: Float32Array; run: number; lag: number };
type Hole = { x: number; y: number; half: number };

export type Place = {
	x: number;
	w: number;
	/** where the ground ends below, px, how high its body gets, and how high a MWh in a day stands */
	y: number;
	high: number;
	per: number;
	/** how far the dots are from one another, and how far down the light of the day goes */
	pitch: number;
	foot: number;
	small: boolean;
};

export class Strata {
	private readonly of = days();
	private p: Place = { x: 0, w: 1, y: 0, high: 1, per: 1, pitch: 4, foot: 0, small: false };
	private dots: Dot[] = [];
	private threads: Thread[] = [];
	private edge!: Stroke;
	private body!: Field;
	private still!: Field;
	private beam!: Stroke;
	private glow!: Stroke;
	private spots: number[] = [];
	private halo = 0;
	private drops: { i: number; k: number }[] = [];
	private holes: Hole[] = [];
	private day = 0;
	/** how far the light that runs along the threads is on its way to the day, s, and how strongly it has just come to it */
	private t = 0;
	beat = 0;
	/** what stands over the day and keeps its light from going higher */
	private over = 0;
	/** whether it has still some way to go there */
	rising = false;

	readonly px = (d: number) => this.p.x + (this.p.w * d) / DAYS;
	/** the upper edge of the ground's heat, and of what is put on it that day */
	private readonly top = (d: number) => this.p.y - (at(this.of.held, d) / this.of.most) * this.p.high;
	readonly cap = (d: number) => this.top(d) - at(this.of.give, d) * this.p.per - (this.p.small ? 2 : 3);
	readonly low = (d: number) => this.p.y + at(this.of.take, d) * this.p.per + 3;
	/** the most room it takes over its ground line and under it */
	static over = (high: number, per: number) => high + 1.5 * per + 3;
	static under = (per: number) => 5.31 * per + 3;

	private open(x: number, y: number) {
		let a = 1;
		for (const h of this.holes) a = Math.min(a, smooth(Math.max((Math.abs(x - h.x) - h.half) / 18, (Math.abs(y - h.y) - 8) / 8)));
		return a;
	}
	lay(s: Stipple, ink: Ink, p: Place) {
		this.p = p;
		const { of } = this, { small, y, high } = p, next = seeded(12), n = Math.round(p.w / p.pitch), pitch = p.w / n;
		this.holes = [{ x: this.px(of.warmest), y: y - high * 0.47, half: small ? 38 : 50 }];

		// the body: a breath of warmth, lit up to the day, with its threads in it
		this.still = ink.field(121, AMBER, 0.05, 0.02);
		for (let i = 0; i < 121; i++) this.still.to(i, this.px((DAYS * i) / 120), this.top((DAYS * i) / 120), y);
		this.still.ton = 1;
		this.body = ink.field(121, [255, 132, 40], 0.24, 0.05);
		this.body.ton = 1;
		const each = of.most / Math.round(high / (small ? 3.4 : 3.1)), many = Math.floor(of.went[DAYS] / each + of.held[DAYS] / each);
		this.threads = [];
		for (let k = 0; k < many; k++) {
			const q = (k + 0.5) * each, from = q < of.held[0] ? 0 : when(of.came, q), to = q > of.went[DAYS] ? DAYS : when(of.went, q);
			if (to - from < 5) continue;
			const m = clamp(Math.ceil((this.px(to) - this.px(from)) / (small ? 6 : 8)), 6, 90) + 1, line = ink.stroke(m, WARM, small ? 0.8 : 1), a = new Float32Array(m);
			for (let i = 0; i < m; i++) {
				const d = mix(from, to, i / (m - 1)), x = this.px(d), py = y - ((q - at(of.went, d)) / of.most) * high;
				line.to(i, x, py);
				a[i] = this.open(x, py) * (from ? smooth((d - from) / 9) : 1) * (to < DAYS ? smooth((to - d) / 12) : 1);
			}
			line.ton = small ? 0.6 : 0.56;
			this.threads.push({ line, from, to, a, run: s.put(0, 0, small ? 1 : 1.35, GLOW, 0, next(), 60), lag: 34 * next() ** 1.3 });
		}

		// the dots on it and under it, each the same heat
		this.dots = [];
		const col = (d: number, e: number, from: number, up: number, c: RGB) => {
			const tall = e * p.per;
			for (let row = 0; row * pitch < tall; row++) {
				// a row that is not full has a smaller dot; on a phone the last crumbs of spring would lie on a name
				const part = Math.min(1, tall / pitch - row);
				if (part > 0.12 && !(small && up > 0 && d < 40)) this.dots.push({ i: s.put(this.px(d), from + up * (row + 0.6) * pitch, pitch * 0.33 * Math.sqrt(part), c, 0, next(), 9), d, c });
			}
		};
		for (let k = 0; k < n; k++) {
			const d = ((k + 0.5) / n) * DAYS;
			col(d, at(of.give, d), this.top(d) - (small ? 1 : 1.6), -1, OWN);
			col(d, at(of.take, d), y + 2, 1, HOME);
		}
		ink.rule([[p.x, y], [p.x + p.w, y]], GREY, 0.42, 1);
		this.edge = ink.stroke(183, tint(AMBER, GLOW, 0.6), small ? 1.3 : 1.6);
		this.edge.way((u) => [this.px(u * DAYS), this.top(u * DAYS)]);
		this.edge.ton = 0.95;

		// the light of the day
		this.glow = ink.stroke(24, AMBER, small ? 30 : 64);
		this.beam = ink.stroke(24, GLOW, 1);
		this.spots = [0, 1].map(() => s.put(0, 0, small ? 1.7 : 2.2, GLOW, 1, 0.5, 60));
		this.halo = s.put(0, 0, small ? 14 : 20, AMBER, 0.34, 0.5, 60);
		this.drops = Array.from({ length: small ? 4 : 6 }, (_, j) => ({ i: s.put(0, 0, small ? 1.2 : 1.6, GLOW, 0, next(), 60), k: (j + 0.6 * next()) / (small ? 4 : 6) }));
		this.over = 0;
	}

	aim(s: Stipple, v: number) {
		const d = (this.day = (v / 12) * DAYS);
		for (const o of this.dots) {
			const past = smooth((d - o.d) / 3 + 0.5), now = Math.exp(-(((d - o.d) / 3.4) ** 2));
			s.ink(o.i, tint(o.c, GLOW, 0.7 * now), mix(0.2, 0.92, past) + 0.08 * now);
		}
		for (let i = 0; i < this.edge.n; i++) this.edge.a[i] = mix(0.3, 1, smooth((d - (i / (this.edge.n - 1)) * DAYS) / 4 + 0.5));
		const f = this.body;
		for (let i = 0; i < f.n; i++) {
			const e = (d * i) / (f.n - 1);
			f.to(i, this.px(e), this.top(e), this.p.y);
			f.top[i] = f.ttop[i];
			f.low[i] = f.tlow[i];
		}
	}

	/** `flow`: 1 heat goes in, −1 it comes out; `high`: how high up the light of the day may go */
	live(s: Stipple, dt: number, still: boolean, flow: number, high: number, soon: number) {
		const { p, day } = this, x = this.px(day), { small } = p;
		// a light runs from the first of May along every thread that is lit, and is at the day as the pipes beat
		const go = 120, whole = day / go + 34 / go + 0.9;
		this.t = (this.t + dt) % whole;
		const front = this.t * go, since = this.t - day / go;
		this.beat = still ? 0 : since > 0 ? Math.exp(-since * 2.2) : smooth(1 + since / 0.3);
		for (const o of this.threads) {
			const { line, a, from, to, lag } = o, n = line.n - 1, end = Math.min(to, day), run = front - lag;
			for (let i = 0; i <= n; i++) {
				const d = mix(from, to, i / n), past = run - d;
				line.a[i] = a[i] * (d < day ? 1 + (still || past < 0 ? 0 : 0.8 * Math.exp(-past / 26)) : mix(1, 0.24, smooth((d - day) / 5)));
			}
			const on = !still && run > from && run < end;
			if (!on) {
				s.set(o.run, s.x[o.run], s.y[o.run], 0);
				continue;
			}
			const u = ((run - from) / (to - from)) * n, i = Math.min(n - 1, Math.floor(u));
			s.set(o.run, mix(line.x[i], line.x[i + 1], u - i), mix(line.y[i], line.y[i + 1], u - i), Math.min(1, a[i] * 1.2) * smooth((end - run) / 5));
		}
		// on a phone the name of what comes up stands on the first months, and there the light ends on the ground's line
		const top = this.top(day), free = small ? smooth((x - p.x - 122) / 10) : 1, over = Math.min(this.cap(day) - (small ? 9 : 14), high);
		this.over = this.over && !still ? this.over + (over - this.over) * (1 - Math.exp(-soon * 7)) : over;
		this.rising = Math.abs(over - this.over) > 0.3;
		const { beam, glow } = this;
		for (let i = 0; i < beam.n; i++) {
			const u = i / (beam.n - 1), y = mix(this.over, p.foot, u);
			beam.x[i] = beam.tx[i] = glow.x[i] = glow.tx[i] = x;
			beam.y[i] = beam.ty[i] = glow.y[i] = glow.ty[i] = y;
			const under = y > p.y ? free : 1;
			beam.a[i] = smooth(u * 7) * this.open(x, y) * under;
			glow.a[i] = smooth(u * 5) * smooth((1 - u) * 6 + 0.2) * under;
		}
		beam.on = beam.ton = 0.55;
		glow.on = glow.ton = 0.13 + 0.07 * this.beat;
		s.set(this.spots[0], x, top, this.open(x, top));
		s.set(this.spots[1], x, p.y, smooth((p.y - top - 3) / 5));
		s.set(this.halo, x, flow < 0 ? p.y : top, 0.26 + 0.2 * this.beat);
		// what the day itself moves: down into the ground, or down out of it to the rooms
		const strong = still ? 0 : smooth(Math.abs(flow) * 4), a = flow > 0 ? this.cap(day) - (small ? 10 : 18) : p.y, b = flow > 0 ? top : this.low(day) + (small ? 4 : 7);
		for (const o of this.drops) {
			o.k = (o.k + (dt * (small ? 22 : 30)) / Math.max(20, b - a)) % 1;
			s.set(o.i, x, mix(a, b, o.k), strong * smooth(o.k * 5) * smooth((1 - o.k) * 5));
		}
	}
	/** how warm the ground is at its warmest, in the middle of its body, and at its coldest, over what little lies there; they light up as the day comes to them */
	labels(kind: Label['kind']): Label[] {
		const { of, p, day } = this, [h] = this.holes, tone = (d: number) => (day > d - 3 ? ('warm' as const) : ('quiet' as const));
		return [
			{ key: 'warmest', x: h.x, y: h.y - (p.small ? 9 : 10.5), text: 'warmest', kind, at: 'middle', tone: tone(of.warmest) },
			{ key: 'coldest', x: this.px(of.coldest), y: this.cap(of.coldest) - (p.small ? 22 : 26), text: 'coldest', kind, at: 'middle', tone: tone(of.coldest) }
		];
	}
	hit(x: number, y: number): number | undefined {
		const { p } = this;
		if (x < p.x - 6 || x > p.x + p.w + 6 || y > p.foot) return;
		const v = clamp(((x - p.x) / p.w) * 12, 0, 12);
		return y > this.cap((v / 12) * DAYS) - 30 ? Math.round(v * 20) / 20 : undefined;
	}
}

/** What a home buys to be warm, month by month and as the days go on: pale here, and grey what it would be otherwise. */
export class Bought {
	private readonly of = Array.from({ length: 12 }, (_, m) => {
		const { buys, air } = month(m);
		return { buys: (1000 * buys) / HOMES, air: (1000 * air) / HOMES };
	});
	private readonly most = Math.max(...this.of.map((m) => m.air));
	private dots: { i: number; d: number; own: boolean }[] = [];
	private box = { x: 0, w: 0, base: 0, high: 0 };
	/** `whole`: the line they stand on runs through all the year, not only under the months that need heat */
	lay(s: Stipple, ink: Ink, x: number, w: number, base: number, high: number, pitch0: number, whole: boolean) {
		this.box = { x, w, base, high };
		this.dots = [];
		const all = Math.max(8, Math.round(w / 12 / pitch0)), pitch = w / 12 / all, cols = all - (all > 12 ? 2 : 1), up = high / pitch / this.most;
		this.of.forEach(({ buys, air }, m) => {
			const x0 = x + (w * m) / 12 + (all - cols) * 0.5 * pitch;
			for (let row = 0; row < air * up; row++) {
				// a row that is not full has smaller dots
				const pale = clamp(buys * up - row), own = pale > 0.15, r = own ? 0.36 * Math.sqrt(pale) : 0.24 * Math.sqrt(clamp(air * up - row));
				for (let c = 0; c < cols; c++) this.dots.push({ i: s.put(x0 + (c + 0.5) * pitch, base - 2 - (row + 0.5) * pitch, pitch * r, GREY, 0, 0.5, 9), d: (m + (c + 0.5) / cols) * PER, own });
			}
		});
		const first = this.of.findIndex((m) => m.air > 0), last = 11 - [...this.of].reverse().findIndex((m) => m.air > 0);
		ink.rule([[whole ? x : x + (w * first) / 12, base], [whole ? x + w : x + (w * (last + 1)) / 12, base]], GREY, 0.42, 1);
	}
	/** the upper edge of what stands over a day */
	top(d: number) {
		const { air } = this.of[Math.min(11, Math.floor(d / PER))], { base, high } = this.box;
		return air ? base - (air / this.most) * high : Infinity;
	}
	aim(s: Stipple, v: number) {
		const d = (v / 12) * DAYS;
		for (const o of this.dots) {
			const past = smooth((d - o.d) / 3 + 0.5), now = Math.exp(-(((d - o.d) / 3.4) ** 2));
			s.ink(o.i, tint(o.own ? BUY : GREY, [255, 255, 255], 0.5 * now), (o.own ? mix(0.34, 1, past) : mix(0.2, 0.6, past)) + 0.2 * now);
		}
	}
	hit(x: number, y: number): number | undefined {
		const { box } = this, v = ((x - box.x) / box.w) * 12;
		return v >= 0 && v <= 12 && y < box.base + 4 && y > Math.min(box.base - 24, this.top((v / 12) * DAYS) - 6) ? Math.round(v * 20) / 20 : undefined;
	}
}
