// A day as a round clock, noon on top. Outward stands the electricity that comes into the home in every hour: pale
// what is bought, lit what the roof gives, a petal around noon. Inside, a thread runs from every hour the battery
// is filled to the hour it is used. In the hours the home lives on its battery nothing stands outside but a breath
// of what it uses. Around the clock stands what makes the day so: what electricity costs by the hour, how full the
// battery is, what the day costs in the end. And under it all the skies tomorrow can have, each with its own small
// clock: the reader goes along them, and the threads swing from the cheap night to the noon. One light goes around
// the ring, and the same hour lights up in all of it.
import { AMBER, GLOW, RED } from './build.js';
import { CHEAP, DAY, DEAR, HOLDS, KEEPS, LOAD, planned, price, sun, through, timed, type Plan } from './clock.js';
import { Crowd, type Place } from './crowd.js';
import { Flat } from './flat.js';
import { Gain } from './gain.js';
import type { Field, Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { on, ways, type Way } from './round.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { KWH, Skies } from './skies.js';
import { rich, tint, type RGB } from './stipple.js';

/** how finely the electricity is drawn: how many dots stand side by side in an hour, how much each is (kWh), the
 *  columns in the order a row fills up from its middle, and how many rows a kWh makes */
type Grain = { across: number; unit: number; fill: number[]; rows: number };
const grain = (across: number, unit: number): Grain => ({ across, unit, rows: 1 / unit / across, fill: Array.from({ length: across }, (_, i) => i).sort((a, b) => Math.abs(a - across / 2 + 0.4) - Math.abs(b - across / 2 + 0.4)) });
const FINE = grain(8, 0.0225), COARSE = grain(6, 0.04);
const BUY: RGB = [176, 198, 228], GREY: RGB = [150, 162, 178];
const OWN = tint(AMBER, GLOW, 0.16);
/** a thread, by the electricity it carries */
const WARM = rich([255, 170, 96], 1.2), COOL = rich([164, 196, 238], 1.2);
const THREADS = 72, FEWER = 34, SHOWS = 0.7;
/** how fast the day goes around, h/s, and how far behind it the last of its lights come, h */
const GOES = 1.7, LAG = 2.2;
/** the room over the sun for the word noon, and under the night for midnight and for what a thread is, px */
const OVER = 30, UNDER = 50;
/** how strongly the days at the sides show next to the clock */
const ASIDE = 0.74;
/** the most that comes in during an hour of the night, kWh */
const NIGHT = 1.66;

export class Clock extends Scene {
	readonly range = { min: 0, max: 100, step: 5, start: 0, rest: 100, time: 8, stops: [[0, 3.5], [70, 3], [100, 0]] as [number, number][], marks: [0, 30, 70, 100], middle: true };
	private readonly had = new Map<number, [Plan, Plan]>();
	private readonly gains = [new Gain('bill', BUY, { tone: 'pale' }), new Gain('lost', AMBER, { tone: 'warm' })];
	private readonly crowd = new Crowd(this.dots, this.flock);
	private readonly skies = new Skies();
	private readonly tariff = new Flat();
	private readonly store = new Flat();
	private small = false;
	private g = FINE;
	private box = { x: 0, y: 0, r: 0, pitch: 0 };
	private rim: number[] = [];
	private sky: { i: number; h: number; row: number; c: number }[] = [];
	private used: { i: number; key: number }[] = [];
	private petal!: Field;
	private aura!: Field;
	/** the light on the hour that is running, how far out it goes in every hour, and how far it is */
	private beam!: Stroke;
	private reach: number[] = [];
	private out = 0;
	/** the battery's level over the day, and that of the one that is filled every night */
	private crest!: Stroke;
	private nightly!: Stroke;
	private threads: Stroke[] = [];
	/** where the threads are to go, and where they are */
	private ways: Way[] = [];
	private is: (Way & { side: number })[] = [];
	private runs: { i: number; lag: number }[] = [];
	private now = 12;
	private spots: [spot: number, halo: number][] = [];
	private both(v: number): [Plan, Plan] {
		let p = this.had.get(v);
		if (!p) this.had.set(v, (p = [planned(through(v / 100)), timed(through(v / 100))]));
		return p;
	}
	private readonly on = (h: number, r: number) => on(this.box, h, r);
	/** the middle of the dot in a row and a column of an hour */
	private readonly dot = (h: number, row: number, c: number): [number, number] => {
		const { r, pitch } = this.box, { across } = this.g;
		return this.on(h + 0.5 + ((c - (across - 1) / 2) * 0.86) / across, r + (row + 0.8) * pitch);
	};
	/** gives `n` dots of an hour their places over `feet`, the rows that are taken in each column, and no higher than `tops` */
	private stack(n: number, feet: number[], tops: number[] | undefined, each: (row: number, c: number) => void) {
		for (let row = 0; n > 0 && row < 60; row++)
			for (const c of this.g.fill)
				if (n > 0 && row === feet[c] && (!tops || row < tops[c])) {
					each(row, c);
					feet[c]++;
					n--;
				}
	}
	/** how many rows the sun reaches in each column of an hour */
	private tops(h: number, clear: number) {
		const { across, rows } = this.g;
		return Array.from({ length: across }, (_, c) => Math.round(clear * sun(h + (c + 0.5) / across) * rows));
	}

	/** what comes into the home, hour by hour: the roof's first, then what is bought; and over it, what comes out of the battery */
	private places(p: Plan, clear: number): { come: Map<number, Place>; out: Map<number, RGB>; reach: number[] } {
		const { across, unit } = this.g, come = new Map<number, Place>(), out = new Map<number, RGB>(), sunny = Array<number>(DAY).fill(0), reach: number[] = [];
		for (const k of p.kept) if (k.own) sunny[k.to] += k.power;
		for (let h = 0; h < DAY; h++) {
			const feet = Array<number>(across).fill(0), put = (c: RGB) => (row: number, col: number) => {
				const [x, y] = this.dot(h, row, col);
				come.set(h * 10000 + row * 10 + col, { x, y, c });
			};
			this.stack(Math.round((p.direct[h] + p.own[h]) / unit), feet, this.tops(h, clear), put(OWN));
			this.stack(Math.round((p.buy[h] + p.fill[h]) / unit), feet, undefined, put(BUY));
			for (const [e, c] of [[sunny[h], AMBER], [p.back[h] - sunny[h], BUY]] as const) this.stack(Math.round(e / unit), feet, undefined, (row, col) => out.set(h * 10000 + row * 10 + col, c));
			reach.push(Math.max(...feet, clear * sun(h + 0.5) * this.g.rows));
		}
		return { come, out, reach };
	}

	lay(w: number, pad: number, small: boolean, tall: number) {
		const s = this.dots, { ink } = this, next = seeded(6), inner = w - 2 * pad;
		s.clear();
		ink.clear();
		this.flock.clear();
		this.small = small;
		this.above = 36;
		const g = (this.g = small ? COARSE : FINE);
		// three columns where there is room for them: words and prices, the clock, what comes of it; two on a tablet, one on a phone
		const three = !small && inner >= 1080, left = three ? clamp(inner * 0.262, 300, 410) : 0, right = small ? 0 : clamp(inner * 0.218, 226, 340);
		// the row of skies, and the control under it
		const coin = small ? 15 : clamp(inner * 0.0172, 15, 27), high0 = Skies.high(coin), low = Skies.deep(coin);
		// beside them stand the control's name and what is chosen, two lines over the name of what each saves
		const sit = small ? 44 + high0 : high0 + Math.max(0, 80 - high0 - low), band = sit + low + (small ? 52 : 52);
		const gap = small ? 26 : 16, room = three ? Math.max(480, tall - band - gap) : 0, whole = 2 + (3 + NIGHT) * KWH, wide = 2.7;
		const r = three ? clamp(Math.min((room - OVER - UNDER) / whole, (inner - left - right - 150) / wide), 120, 240) : small ? (inner - 94) / wide : clamp((inner - right - 140) / wide, 110, 190);
		const high = OVER + whole * r + UNDER, deep = Math.max(room, high);
		this.box = { x: three ? pad + left + (inner - left - right) / 2 : pad + (inner - right - (right ? 36 : 0)) / 2, y: (deep - high) / 2 + OVER + (1 + 3 * KWH) * r, r, pitch: (KWH * r) / g.rows };
		const { box } = this, { pitch } = box;

		// what stands at the sides: over one another the numbers, and at the foot the day laid out flat
		const plot = small ? 104 : clamp(deep * 0.25, 96, 176), end = pad + inner, foot = deep - 24;
		// the numbers stand as far from one another as from what is under them
		const step = Math.max(Gain.tall(false) - 6, (foot - plot - 46 - 2) / 2);
		if (!small) this.gains.forEach((gain, i) => gain.lay(ink, end - right, 2 + i * step, right, false));
		if (three) this.store.lay(s, ink, end - right, foot - plot, right, plot, GREY);
		this.heading = null;
		let prices: [number, number, number] | null = null;
		if (three) {
			// the words over the prices, as large as they fit there
			let size = Math.round(clamp(inner * 0.035, 36, 58));
			while (size > 32 && this.measure({ w: left, size, column: true }) > foot - plot - 58) size -= 2;
			this.heading = { x: pad, y: -6, w: left, size, column: true };
			prices = [pad, foot - plot, left * 0.92];
		}
		const at = deep + gap;
		if (small) {
			const inset = coin * 1.36;
			this.rail = { x: pad + inset, w: inner - 2 * inset };
			this.skies.lay(ink, (v) => this.both(v)[0], this.rail.x, at + sit, this.rail.w, coin, 6, 9);
			this.knob = { x: pad, y: at, w: inner, h: band, inset };
			let y = at + band + 26;
			this.gains.forEach((gain, i) => gain.lay(ink, pad + (i * (inner + 20)) / 2, y, (inner - 20) / 2, true));
			y += Gain.tall(true) + 74;
			this.store.lay(s, ink, pad, y, inner, plot, GREY);
			y += plot + 80;
			prices = [pad, y, inner];
			this.height = y + plot + 26;
		} else {
			const side = three ? 250 : 176, edge = coin * 1.35, line = inner - side - edge - coin;
			this.skies.lay(ink, (v) => this.both(v)[0], pad + side + coin, at + sit, line, coin, 11, 12);
			this.knob = { x: pad, y: at, w: inner - edge, h: band, side: side + coin };
			this.rail = { x: pad + side + coin, w: line };
			this.height = at + band;
			if (!three) this.store.lay(s, ink, end - right, foot - plot, right, plot, GREY);
		}
		if (prices) this.tariff.lay(s, ink, prices[0], prices[1], prices[2], plot, GREY, (h) => price(Math.floor(h)) / 330);
		else Object.assign(this.tariff, { dots: [], x: 0, w: 0 });

		// the face: a breath of light, a fine ring, the hours, the dear evening and the cheap night
		const face = ink.field(97, [70, 104, 150], 0, 0.1);
		for (let i = 0; i < 97; i++) {
			const [x, y] = this.on(i / 4, r * 1.02);
			face.to(i, x, y, box.y, box.x);
		}
		face.ton = 1;
		const ring = (from: number, to: number, at: number, c: RGB, a: number, wide: number) => {
			const n = Math.ceil((to - from) * 5) + 1;
			return ink.rule(Array.from({ length: n }, (_, i) => this.on(from + ((to - from) * i) / (n - 1), at)), c, a, wide);
		};
		const rim = r * 0.952;
		ring(0, 24, r - 1, GREY, 0.4, 1);
		ring(DEAR[0], DEAR[1], rim, RED, 0.9, small ? 2 : 3);
		ring(CHEAP[0], CHEAP[1] + 24, rim, BUY, 0.55, small ? 2 : 3);
		for (let h = 0; h < 24; h++) if (h < CHEAP[0] && h > CHEAP[1] && !(h >= DEAR[0] && h <= DEAR[1])) s.put(...this.on(h, rim), small ? 0.8 : 1.1, [170, 182, 198], h % 6 ? 0.45 : 1);

		// the sun around noon: a petal in a haze, its edge in dots, and in it a place for every bit of electricity
		this.aura = ink.field(61, [255, 150, 60], 0, 0.14);
		this.petal = ink.field(61, [255, 140, 44], 0.07, 0.12);
		this.petal.ton = this.aura.ton = 1;
		this.petal.pace = this.aura.pace = 7;
		const m = small ? 60 : 110;
		this.rim = Array.from({ length: m + 1 }, (_, i) => s.put(0, 0, small ? 0.8 : 0.95, tint(AMBER, GLOW, 0.3), 0.8, i / m, 7));
		this.sky = [];
		for (let h = 7; h < 18; h++) this.tops(h, 1).forEach((top, c) => {
			for (let row = 0; row < top; row++) this.sky.push({ i: s.put(...this.dot(h, row, c), pitch * 0.16, AMBER, 0, 0.5, 6), h, row, c });
		});
		// what the home uses in the hours it lives on the battery
		this.used = LOAD.flatMap((e, h) => Array.from({ length: (Math.ceil(e * g.rows) + 2) * g.across }, (_, k) => {
			const row = Math.floor(k / g.across), c = k % g.across;
			return { i: s.put(...this.dot(h, row, c), pitch * 0.17, BUY, 0, 0.5, 5), key: h * 10000 + row * 10 + c };
		}));
		this.beam = ink.stroke(2, GLOW, (2 * Math.PI * r) / 24);
		this.beam.a[1] = 0;

		// the threads, and what runs along them
		this.threads = Array.from({ length: small ? FEWER : THREADS }, () => {
			const t = ink.stroke(61, BUY, small ? 0.9 : 1.05);
			t.pace = 7;
			return t;
		});
		this.is = this.threads.map(() => ({ from: 0, span: 1, own: false, side: 0 }));
		this.runs = this.threads.map(() => ({ i: s.put(0, 0, small ? 1.2 : 1.6, GLOW, 0, next(), 60), lag: LAG * next() ** 1.4 }));

		// the level over the day: what is in the battery fills the columns, and a line over it; another for the one on a timer
		this.nightly = ink.stroke(DAY * 4 + 1, [150, 168, 196], 1.3);
		this.nightly.ton = 0.8;
		this.crest = ink.stroke(DAY * 4 + 1, GLOW, 1.2);
		this.crest.ton = 0.8;
		this.nightly.pace = this.crest.pace = 6;
		// the light on the ring, and one in each of the flat days
		this.spots = Array.from({ length: prices ? 3 : 2 }, (_, i) => [s.put(0, 0, small ? 1.8 : i ? 1.9 : 2.4, GLOW, 0, 0.5, 60), s.put(0, 0, small ? 14 : i ? 13 : 20, AMBER, 0, 0.5, 60)]);

		// the dots that fly: as many as the most a day ever takes
		let most = 0;
		for (let v = 0; v <= 100; v += 5) most = Math.max(most, this.places(this.both(v)[0], through(v / 100)).come.size);
		this.crowd.gather(most, pitch * (small ? 0.33 : 0.31), 0.96, next, [2.8, 5.4]);
		this.flock.lift = 0.14;
	}
	/** what is in a battery at an hour, or the sun's part of it: `end` as it is at the end of every hour */
	private at(end: number[], h: number) {
		const t = ((h % DAY) + DAY) % DAY, i = Math.floor(t);
		return mix(end[(i + DAY - 1) % DAY], end[i], t - i);
	}

	aim(v: number) {
		this.v = v;
		const s = this.dots, { r } = this.box, clear = through(v / 100), [p, q] = this.both(v), { come, out, reach } = this.places(p, clear);
		this.reach = reach;
		this.crowd.send(come);
		this.skies.aim(v);
		const high = (h: number, over = 0) => r * (1 + KWH * clear * sun(h)) + 0.3 * this.box.pitch + over;
		for (const i of this.rim) {
			[s.tx[i], s.ty[i]] = this.on(7.4 + 10 * s.k[i], high(7.4 + 10 * s.k[i]));
			s.ta[i] = 0.8 * smooth((clear - 0.2) / 0.25);
		}
		for (let i = 0; i < this.petal.n; i++) {
			const h = 7.4 + (10 * i) / (this.petal.n - 1), [x, y] = this.on(h, high(h)), [xl, yl] = this.on(h, r), [xo, yo] = this.on(h, high(h, r * 0.36 * clear * Math.sin((Math.PI * (h - 7.4)) / 10)));
			this.petal.to(i, x, y, yl, xl);
			this.aura.to(i, xo, yo, y, x);
		}
		const tops = Array.from({ length: DAY }, (_, h) => this.tops(h, clear));
		for (const d of this.sky) s.ta[d.i] = d.row < tops[d.h][d.c] && !come.has(d.h * 10000 + d.row * 10 + d.c) ? 0.5 : 0;
		// what comes out of the battery, in the colour of what went in
		for (const d of this.used) {
			const c = out.get(d.key);
			s.ink(d.i, c ?? BUY, c ? 0.55 : 0);
		}
		this.ways = ways(p, this.threads.length);

		// the prices: an hour shines when the home buys in it
		for (const d of this.tariff.dots) {
			const h = Math.floor(d.h), cost = price(h), e = p.buy[h] + p.fill[h];
			s.ink(d.i, cost > 200 ? RED : cost < 150 ? BUY : GREY, ASIDE * mix(0.42, 1.08, smooth(e / 0.9)));
		}
		// the level: the night's electricity at the bottom, the sun over it
		const { store } = this, each = HOLDS / store.rows, old = Math.min(...p.sunny);
		for (const d of store.dots) {
			// what of the sun is never used, a trace, does not count as its part
			const e = (d.row + 0.5) * each, has = this.at(p.level, d.h), sunny = this.at(p.sunny, d.h) - old;
			s.ink(d.i, e > has ? GREY : e > has - sunny ? AMBER : BUY, e > has ? 0.12 : ASIDE);
		}
		for (const [line, end] of [[this.crest, p.level], [this.nightly, q.level]] as const) line.way((u) => store.at(DAY * u, this.at(end, DAY * u) / each + (line === this.nightly ? 0.35 : 0)));
		this.gains[0].aim(p.cost / q.cost);
		const { lost, lostWas } = this.numbers();
		this.gains[1].light(AMBER, lost || lostWas ? 'warm' : 'quiet');
		this.gains[1].aim(lost && p.spilt / q.spilt);
	}
	/** draws a thread between its two hours */
	private draw(t: Stroke, is: Way & { side: number }, k: number) {
		const { from, span } = is, { box, small } = this, r = box.r * 0.918, wide = (small ? 30 : 38) / r, tall = (small ? 13 : 16) / r;
		const a = ((from - 18) * Math.PI) / 12, b = a + (span * Math.PI) / 12, ax = Math.cos(a), ay = Math.sin(a), bx = Math.cos(b), by = Math.sin(b);
		// a straight way across a round face, drawn in as the lines of a hyperbolic plane are: a short one keeps to
		// the ring, one across half the day goes by the middle, and none crosses another
		const long = Math.max(1e-6, Math.hypot(bx - ax, by - ay)), dx = (bx - ax) / long, dy = (by - ay) / long, off = ay * dx - ax * dy;
		// there the threads part around the battery's name, as water does around a stone: the closer one comes, the more it gives way
		const near = off / (1 + Math.sqrt(Math.max(0, 1 - off * off)));
		// one that swings past the name goes over to its other side at a glide
		is.side += ((near < 0 ? -1 : 1) - is.side) * k;
		const give = is.side * Math.hypot(wide * dy, tall * dx) * Math.max(0, 1 - Math.abs(near) / 0.7), over = Math.max(0.34, 2 * Math.hypot(wide * dx, tall * dy));
		for (let i = 0; i < t.n; i++) {
			// its points lie closer together towards its ends, where it bends the most
			const v = i / (t.n - 1), u = mix(v, (1 - Math.cos(Math.PI * v)) / 2, 0.7), x = mix(ax, bx, u), y = mix(ay, by, u), z = 1 / (1 + Math.sqrt(Math.max(0, 1 - x * x - y * y)));
			const side = give * Math.exp(-((((x * dx + y * dy) * z) / over) ** 2));
			t.x[i] = t.tx[i] = box.x + r * (x * z - dy * side);
			t.y[i] = t.ty[i] = box.y + r * (y * z + dx * side);
		}
	}
	/** the threads swing with their ends on the ring; one that is to carry something else goes out and comes up there */
	go(dt: number): boolean {
		const k = 1 - Math.exp(-dt * 5);
		let far = false;
		for (let i = 0; i < this.threads.length; i++) {
			const t = this.threads[i], is = this.is[i], to = this.ways[i], df = to.from - is.from, ds = to.span - is.span;
			const other = is.own !== to.own || Math.abs(df) + Math.abs(ds) > 5;
			t.ton = other && t.on > 0.05 ? 0 : SHOWS;
			if (other && t.on <= 0.05) this.put(i);
			else if (!other && (Math.abs(df) + Math.abs(ds) > 1e-3 || Math.abs(is.side) < 0.995)) {
				is.from += df * k;
				is.span += ds * k;
				this.draw(t, is, k);
			}
			far ||= other || Math.abs(df) + Math.abs(ds) > 0.01 || Math.abs(is.side) < 0.99;
		}
		return super.go(dt) || far;
	}
	/** a thread at its place at once */
	private put(i: number) {
		const t = this.threads[i], to = this.ways[i];
		Object.assign(this.is[i], to);
		t.c = t.tc = to.own ? WARM : COOL;
		this.draw(t, this.is[i], 1);
	}
	arrive() {
		this.threads.forEach((t, i) => {
			this.put(i);
			t.ton = SHOWS;
		});
		super.arrive();
	}
	live(dt: number, still: boolean, soon = dt) {
		const s = this.dots, { r, pitch } = this.box, [p] = this.both(this.v);
		this.now = (this.now + dt * GOES) % DAY;
		const { now } = this;
		for (let k = 0; k < this.threads.length; k++) {
			const t = this.threads[k], { from, span } = this.is[k], run = this.runs[k], n = t.n - 1, { x: px, y: py } = t;
			const gone = (((now - run.lag - from) % DAY) + DAY) % DAY;
			for (let i = 0; i <= n; i++) {
				// where the light has just been the thread still shines
				const past = gone - (i / n) * span;
				t.a[i] = still || past < 0 ? 1 : 1 + 0.9 * Math.exp(-past * 0.9);
			}
			const at = (gone / span) * n, i = Math.min(n - 1, Math.floor(at)), f = at - i;
			if (still || at > n) s.set(run.i, px[n], py[n], 0);
			else s.set(run.i, px[i] + (px[i + 1] - px[i]) * f, py[i] + (py[i + 1] - py[i]) * f, Math.min(1, t.on * 2));
		}
		// the hour that is running: on the ring, out over what comes in, and in the flat days
		const has = this.at(p.level, now), hour = Math.floor(now);
		this.out += (this.reach[hour] * pitch + r * 0.05 - this.out) * (1 - Math.exp(-soon * 6));
		const { beam, store, tariff } = this;
		for (const [i, far] of [[0, 0], [1, this.out]]) [beam.x[i], beam.y[i]] = [beam.tx[i], beam.ty[i]] = this.on(now, r + far);
		beam.on = beam.ton = still ? 0 : 0.42;
		const on = [this.on(now, r - 1), store.run(now, (has / HOLDS) * store.rows, !still), ...(this.spots.length > 2 ? [tariff.run(now, Math.round((price(hour) / 330) * tariff.rows) - 0.5, !still)] : [])];
		this.spots.forEach(([spot, halo], i) => {
			s.set(spot, ...on[i], still ? 0 : 1);
			s.set(halo, ...on[i], still ? 0 : 0.34);
		});
	}
	hit(x: number, y: number) {
		return this.skies.hit(x, y);
	}
	labels(): Label[] {
		const { box, small, store, tariff } = this, { x, y, r, pitch } = box, kind = small ? 'mark' : 'name', out: Label[] = [], half = small ? 9 : 10, clear = through(this.v / 100);
		// the four hours of the clock: noon just over the sun, six and six at one height
		out.push({ key: 'h12', x, y: y - r * (1 + clear * 3 * KWH) - (small ? 24 : 28), text: 'h12', kind: 'mark', at: 'middle' });
		out.push({ key: 'h18', x: small ? this.knob!.x + this.knob!.w : x + r * 1.46, y: y - half, text: 'h18', kind: 'mark', at: small ? 'end' : 'start' });
		out.push({ key: 'h24', x, y: y + r + Math.max(...[22, 23, 0, 1].map((h) => this.reach[h])) * pitch + (small ? 5 : 7), text: 'h24', kind: 'mark', at: 'middle' });
		// what a thread is stands under all of it
		out.push({ key: 'thread', x, y: y + r * (1 + NIGHT * KWH) + (small ? 28 : 34), text: 'thread', kind: 'mark', at: 'middle', tone: 'quiet', w: small ? this.knob!.w : store.x - tariff.x - tariff.w });
		out.push({ key: 'h6', x: small ? this.knob!.x : x - r * 1.46, y: y - half, text: 'h6', kind: 'mark', at: small ? 'start' : 'end' });
		const put = (key: string, h: number, far: number, tone: Label['tone'], low = 0, of: Label['kind'] = kind) => {
			const [px, py] = this.on(h, r * (1 + far)), east = px > x;
			// the longer words under a name keep off what stands beside the clock
			out.push({ key, x: px, y: py - half + low, text: key, kind: of, tone, at: east ? 'start' : 'end', w: low ? (east ? store.x - 18 - px : this.heading ? px - tariff.x - tariff.w - 18 : px - 4) : undefined });
		};
		put('dear', small ? 21.1 : 20.5, small ? 0.38 : 0.42, 'red');
		if (!small) put('eve', 20.5, 0.42, undefined, 22, 'mark');
		// where there is no room beside the clock, the night's words stand further down
		const early = small ? 3.4 : this.heading ? 4 : 2.7;
		put('cheap', early, 0.39, 'pale');
		if (!small) put('night', early, 0.39, undefined, 22, 'mark');
		put('sun', 14.6, 0.08 + clear * sun(14.6) * KWH, 'warm');
		out.push({ key: 'store', x, y: y - half, text: 'store', kind, at: 'middle' });
		// the flat days: their names over them, the prices over their steps
		const name = (flat: Flat, key: string) => {
			out.push({ key: `${key}T`, x: flat.x, y: flat.y - (small ? 40 : 46), text: `${key}T`, kind });
			out.push(...flat.labels(key));
		};
		name(store, 'full');
		const [nx, ny] = store.at(16.6, store.rows);
		out.push({ key: 'nightly', x: nx, y: ny - 21, text: 'nightly', kind: 'mark', at: 'end' });
		if (tariff.dots.length) {
			name(tariff, 'price');
			out.push({ key: 'buys', x: tariff.x, y: tariff.y - (small ? 21 : 23), text: 'buys', kind: 'mark', tone: 'quiet' });
			for (const [h, key, tone] of [[0, 'p100', 'pale'], [7, 'p180', undefined], [17, 'p300', 'red']] as const) {
				const [px, py] = tariff.at(h, Math.round((price(h) / 330) * tariff.rows));
				out.push({ key, x: px, y: py - 20, text: key, kind: 'mark', tone });
			}
		}
		const [sky] = this.skies.labels();
		if (!small) out.push({ key: 'saved', x: this.knob!.x, y: sky.y, text: 'saved', kind: 'mark', tone: 'quiet' });
		return [...out, ...this.skies.labels(), ...this.gains.flatMap((g) => g.labels())];
	}
	numbers(): Numbers {
		const [p, q] = this.both(this.v), bill = tens(p.cost), was = tens(q.cost), eve = p.kept.filter((k) => k.to >= DEAR[0] && k.to < DEAR[1]), all = eve.reduce((a, k) => a + k.power, 0);
		// how much of the battery the night fills, and how much of the evening runs on the sun
		const filled = (p.fill.reduce((a, b) => a + b, 0) * KEEPS) / HOLDS, eased = Math.round((100 * eve.reduce((a, k) => a + (k.own ? k.power : 0), 0)) / all);
		const out: Numbers = { v: this.v, bill, was, less: Math.round(100 * (1 - bill / was)), full: +(filled > 0.98), filled, eased, lost: Math.round(p.spilt), lostWas: Math.round(q.spilt) };
		for (let v = 0; v <= 100; v += 10) {
			const [a, b] = this.both(v);
			out[`s${v}`] = Math.round(100 * (1 - tens(a.cost) / tens(b.cost)));
		}
		return out;
	}
}
const tens = (c: number) => Math.round(c / 10) * 10;
