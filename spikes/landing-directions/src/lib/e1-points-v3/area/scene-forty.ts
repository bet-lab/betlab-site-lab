// What temperature suits the most people? Forty people of an office, in a group picture taken from the front: the floor
// is the scale of the temperature, and each stands where the room would suit them. The control lies under their feet on
// the same scale. Who is within two degrees of it is comfortable, who stands further to the warm side is cold, who
// stands further to the cool side is hot; they show it, and are counted. At first only the two who have complained are
// known; each of the others is spread over all the places that could be theirs, as many dots at each as it is likely,
// and what comes together at a place makes up shapes without a face, as many as there are likely to be. With every
// answer the dots move to where they now more likely belong, until forty people stand there. One of them at a time
// steps out, with what that one has answered, by the temperature it was then.
import { AMBER, GLOW, RED } from './build.js';
import { ACROSS, CELL, figures, FIGURES, UP, type Figure } from './forty-folk.js';
import { AIR, complained, feels, HIGH, KINDS, known, LEAST, LOW, NOW, PEOPLE, power, REACH, TIMES, vote, type Feels, type Known } from './forty-votes.js';
import { Gain } from './gain.js';
import type { Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { tint, type RGB } from './stipple.js';

const LINE: RGB = [158, 174, 198];
/** somebody of whom nothing is known, and the light of those who are cold, fine and warm: in their shades and in their lights */
const PALE: readonly [RGB, RGB] = [[132, 148, 172], [210, 220, 234]];
const TONES: Record<Feels, readonly [RGB, RGB]> = {
	[-1]: [[58, 122, 226], [142, 198, 255]],
	0: [[226, 134, 48], [255, 200, 122]],
	1: [[232, 66, 42], [255, 140, 104]]
};
const SIGN: Record<Feels, RGB> = { [-1]: [126, 182, 246], 0: [240, 184, 119], 1: [255, 124, 94] };
const KEY: Record<Feels, string> = { [-1]: 'cold', 0: 'fine', 1: 'warm' };
const TONE: Record<Feels, Label['tone']> = { [-1]: 'cold', 0: 'warm', 1: 'red' };
/** how often everybody has been asked, by what the reader picks */
const ASKED = [0, 1, TIMES];
/** the air that suits the most of them */
const REST = 25;
/** how many answers come in within a second */
const COMES = 7.5;
/** those who step out one after another, all of them from the front row, and how long each stays, s */
const TOLD = [10, 5, 11, 24, 7, 3, 30, 0, 16, 12];
const STAYS = 3.1, NEXT = 3.5;

/** the ranks they stand in, from the front: two to a row */
const RANKS = 14;

type One = { who: number; figure: Figure; turn: 1 | -1; /** px to a metre of them: not all drawn from one photograph are as tall */ m: number; /** where they stand in the end */ like: number; row: number; dx: number; /** the first of their dots */ from: number;
	/** by temperature how much of them stands there, and up to there; where most of it does; how clear that is; how they feel, and how clear that is */
	seat: number; /** the place they have for now */ at: number; share: Float32Array; upto: Float32Array; main: number; /** whether they stand there themselves */ self: boolean; clear: number; feel: Feels; color: number };

export class Forty extends Scene {
	readonly range = {
		min: LOW, max: HIGH, step: 1, press: 1, start: NOW, rest: REST, time: 4, marks: [],
		stops: [[NOW, 5, 0], [NOW, 4.6, 1], [NOW, 7, 2], [27, 2.4, 2], [REST, 0, 2]] as [number, number, number][]
	};
	override readonly picks = ['before', 'once', 'days'];
	private readonly gains = [new Gain('odds', AMBER, { tone: 'warm' }), new Gain('power', [168, 196, 232], { tone: 'pale' })];
	private small = false;
	private wide = false;
	/** where 20 °C is and how far a degree goes, the floor, px to a metre, how much higher a row stands, where the answers lie */
	private box = { x: 0, pitch: 1, floor: 0, m: 1, rise: 0, lane: 0, col: 0 };
	private people: One[] = [];
	private each = 0;
	/** by rank how much of what stands at a place is still to be seen past those before it */
	private sheet = { x: 0, w: 0, h: 0, cell: 1 };
	private sheets = new Float32Array(0);
	/** by dot the rank it stands in, the first for who has stepped out */
	private rank = new Uint8Array(0);
	/** by dot the temperature it is at, -1 for those of somebody who stands there themselves; and which place in which of the shapes it has there */
	private home = new Int8Array(0);
	private slot = new Int32Array(0);
	private used = new Uint8Array(0);
	private folk: Figure[] = [];
	/** who has stepped out, by their place among the people */
	private out = -1;
	/** how high it goes over each temperature, px */
	private readonly tops = new Float32Array(KINDS);
	private asked = 0;
	private part = 0;
	private band!: Stroke;
	private maybe!: Stroke;
	private stem!: Stroke;
	private reach!: Stroke;
	private taps: number[] = [];
	private turn = 0;
	private age = 0;
	private ahead = 0;
	private calm = 0;
	private readonly px = (t: number) => this.box.x + (t - LOW) * this.box.pitch;
	private get aims() {
		return ASKED[this.pick];
	}

	lay(w: number, pad: number, small: boolean, tall: number) {
		const s = this.dots, { ink } = this, inner = w - 2 * pad, end = pad + inner, wide = !small && inner >= 1080, next = seeded(40);
		s.clear();
		ink.clear();
		this.flock.clear();
		Object.assign(this, { small, wide, end, was: '', out: -1 });
		const col = wide ? clamp(inner * 0.18, 226, 336) : 0, side = small ? 0 : wide ? clamp(inner * 0.148, 184, 250) : 170, inset = 39;
		const x = pad + (small ? inset : side), pitch = small ? (inner - 2 * inset) / 9 : (end - (wide ? 24 : 14) - x) / 10;
		const band = small ? 168 : wide ? 152 : 174;
		this.heading = null;
		let floor = 0, m = small ? 47 : pitch * (wide ? 1.06 : 1.16);
		if (wide) {
			const at = { w: Math.min(3.45 * pitch + side, 680), size: Math.round(clamp(Math.min(inner * 0.034, tall * 0.07), 36, 60)) }, need = this.measure(at) - 6;
			this.heading = { x: pad, y: -6, ...at };
			this.row = { x: pad, y: need + 3, w: at.w };
			floor = Math.max(tall - band, need + 340);
			// those at the left stand under the words, up to three in depth, with a count over them
			m = Math.min(m, (floor - need - 103) / 2.47);
		} else {
			this.row = { x: pad, y: 0, w: inner };
			floor = 44 + 74 + 1.75 * m + 4 * m * (small ? 0.44 : 0.36);
		}
		const rise = m * (small ? 0.44 : 0.36);
		this.box = { x, pitch, floor, m, rise, lane: floor + (small ? 20 : 30), col };
		this.rail = { x, w: 9 * pitch };
		this.knob = small ? { x: pad, y: floor + 68, w: inner, h: band - 68, inset } : { x: pad, y: floor + 12, w: side + 9 * pitch, h: band - 12, side };
		this.height = floor + band;
		if (wide) this.gains.forEach((g, i) => g.lay(ink, end - col, i * 140, col, false));
		else {
			const y = this.height + (small ? 26 : 30);
			this.gains.forEach((g, i) => g.lay(ink, pad + (i * (inner + 20)) / 2, y, (inner - 20) / 2, true, small ? 'mark' : 'name'));
			this.height = y + Gain.tall(true) + (inner < 330 ? 18 : 0);
		}
		// how many it may be at the most, over how many it is at the least
		{
			const at = wide ? { x: end - col, y: 77, w: col } : { x: pad, y: this.height - Gain.tall(true) - (inner < 330 ? 18 : 0) + 53, w: (inner - 20) / 2 };
			this.maybe = ink.stroke(2, AMBER, 2.4);
			this.maybe.pace = 6;
			this.span = at;
		}

		// the floor, which is the scale: lit as far as the air suits somebody
		const ground = ink.rule(Array.from({ length: 41 }, (_, i) => [mix(pad - 6, end + 6, i / 40), floor + 2]), LINE, 0.5);
		for (let i = 0; i <= 40; i++) ground.a[i] = smooth(i / 4) * smooth((40 - i) / 4);
		for (let t = LEAST; t < LEAST + KINDS; t++) ink.rule([[this.px(t), floor + 2], [this.px(t), floor + 8]], LINE, 0.5);
		this.band = ink.stroke(2, tint(AMBER, GLOW, 0.3), small ? 2 : 2.6);
		this.stem = ink.stroke(2, SIGN[0], 1.4);
		this.reach = ink.stroke(2, SIGN[0], 1.4);
		for (const l of [this.stem, this.reach]) l.pace = 9;

		this.seat(next);
		// what the one who has stepped out has answered, at the temperature it was then
		const n = new Map<number, number>(), many = (t: number) => AIR.filter((a) => a === t).length, gap = small ? 6.6 : 11.5;
		this.taps = AIR.map((t) => {
			const k = n.get(t) ?? 0;
			n.set(t, k + 1);
			return s.put(this.px(t) + (k - (many(t) - 1) / 2) * gap, this.box.lane, small ? 1.2 : 1.6, LINE, 0.3, next(), 11);
		});
	}
	private span = { x: 0, y: 0, w: 0 };

	/** a place over a temperature, two of them side by side in a row: the row, and how far to the side it is, px; `alone`: the last, with nobody beside */
	private readonly place = (seat: number, alone = false) => {
		const row = Math.floor(seat / 2), { pitch } = this.box;
		return { row, dx: (alone ? 0.02 : (seat % 2) - 0.5) * pitch * (this.small ? 0.5 : 0.49) + (row % 2 ? 0.07 : -0.03) * pitch * (alone ? 2 : 1) };
	};

	/** Where the forty stand once they are known: over their temperature in rows, the shorter ones before the taller, and
	 *  nobody near another who is drawn from the same photograph. */
	private seat(next: () => number) {
		const { box, small, wide, dots: s, place } = this, folk = (this.folk = figures(small ? 0 : wide ? 100 : 50)), last = known(TIMES);
		const at = new Map<number, number>(), seats = Array.from({ length: PEOPLE }, (_, who) => ({ who, like: last.like[who] })).map((p) => {
			const k = at.get(p.like) ?? 0;
			at.set(p.like, k + 1);
			return { ...p, k };
		});
		const used = new Array<number>(FIGURES).fill(0), put: { f: number; x: number; y: number }[] = [];
		this.people = seats
			.sort((a, b) => a.like - b.like || a.k - b.k)
			.map(({ who, like, k }) => {
				const n = at.get(like)!, { row, dx } = place(k, k === n - 1 && n % 2 === 1);
				let best = 0, least = Infinity;
				for (let f = 0; f < FIGURES; f++) {
					const near = put.reduce((a, q) => (q.f === f ? a + 1 / (0.2 + Math.hypot(q.x - like, 0.5 * (q.y - row))) : a), 0), cost = near + 0.9 * used[f] + 0.05 * folk[f].high * row * -4 + 0.2 * next();
					if (cost < least) [least, best] = [cost, f];
				}
				const turn = (used[best] % 2 ? -1 : 1) as 1 | -1;
				used[best]++;
				put.push({ f: best, x: like, y: row });
				return { who, figure: folk[best], turn, m: box.m * (1 + 0.03 * (next() * 2 - 1)), like, row, dx, from: 0, share: new Float32Array(KINDS), upto: new Float32Array(KINDS), main: 0, seat: k, at: k, self: false, clear: 0, feel: 0, color: 0 };
			});
		// the ones behind are drawn first
		const order = [...this.people].sort((a, b) => b.seat - a.seat || a.like - b.like);
		this.each = folk[0].as[0].x.length;
		for (const p of order) {
			p.from = s.n;
			for (let j = 0; j < this.each; j++) s.put(this.px(p.like) + p.dx, box.floor, 1, PALE[0], 0, next(), 3.4 + 2.2 * next());
		}
		const cell = CELL * box.m, x0 = this.px(LEAST) - 0.6 * box.m, w = Math.ceil((this.px(LEAST + KINDS - 1) + 0.6 * box.m - x0) / cell), h = Math.ceil((4 * box.rise + 1.95 * box.m) / cell);
		this.sheet = { x: x0, w, h, cell };
		this.sheets = new Float32Array(w * h * (RANKS + 1));
		this.rank = new Uint8Array(s.n);
		this.home = new Int8Array(s.n);
		this.slot = new Int32Array(s.n).fill(-1);
		this.used = new Uint8Array(KINDS * PEOPLE * this.each);
	}

	/** Everybody to where they stand by what is known, and as they feel in the air as it is set. Somebody may belong to
	 *  several temperatures: as large a part of their dots goes to each as it is likely. What parts of people come together
	 *  at a temperature make up as many shapes as there are likely to be, whole ones from the front on: somebody, not yet
	 *  anyone, without a face. Once it is clear where one belongs they stand there themselves. */
	private stand() {
		const s = this.dots, { box, small, v, asked, tops, folk, px, sheets, sheet } = this, { of } = known(asked), sure = smooth((asked - 3) / 14), out = asked > 1 ? this.people[this.out] : undefined, n = this.each;
		const r0 = small ? 0.62 : this.wide ? 0.0088 * box.m : 0.0092 * box.m, odds = [0, 0, 0], size = sheet.w * sheet.h;
		const mine = Array.from({ length: KINDS }, () => [] as One[]), parts = new Float32Array(KINDS);
		for (const p of this.people) {
			const { share, upto } = p, said = complained(p.who);
			// what is hardly likely any more goes sooner than it would, so that in the end nobody stands in two places
			let all = 0, sum = 0, top = 0;
			for (let c = 0; c < KINDS; c++) top = Math.max(top, of[p.who * KINDS + c]);
			odds.fill(0);
			for (let c = 0; c < KINDS; c++) {
				const q = of[p.who * KINDS + c];
				all += share[c] = (q / top) ** (said && asked < 2 ? 4 : 1 + 90 * sure * sure);
				odds[feels(LEAST + c, v) + 1] += q;
			}
			p.main = 0;
			for (let c = 0; c < KINDS; c++) {
				share[c] /= all;
				if (share[c] < (asked === TIMES ? 0.5 : 0.012)) share[c] = 0;
				if (share[c] > share[p.main]) p.main = c;
			}
			for (let c = 0; c < KINDS; c++) upto[c] = sum += share[c];
			for (let c = 0; c < KINDS; c++) upto[c] /= sum;
			// how clear it is where they belong, how they feel most likely, and how clear that is
			const most = Math.max(...odds), heard = asked || said;
			p.clear = said && asked < 2 ? 0.9 : smooth((top - 0.3) / 0.45);
			p.feel = heard ? ((odds.indexOf(most) - 1) as Feels) : 0;
			p.color = heard ? mix(smooth((most - 0.5) / 0.32), 1, sure * 0.8) : 0;
			p.self = share[p.main] > 0.55;
			if (p.self) mine[p.main].push(p);
			for (let c = 0; c < KINDS; c++) if (!p.self || c !== p.main) parts[c] += upto[c] - (c ? upto[c - 1] : 0);
		}
		// Whoever stands there themselves has their own place, unless there is nobody yet to stand before them: then one nearer the front
		const taken = mine.map((all, c) => {
			const many = all.length + Math.ceil(parts[c] - 0.12), got = new Set(all.filter((p) => p.like === LEAST + c && p.seat < many).map((p) => p.seat));
			for (const p of all) {
				p.at = p.like === LEAST + c && p.seat < many ? p.seat : Array.from({ length: PEOPLE }, (_, k) => k).find((k) => !got.has(k))!;
				got.add(p.at);
			}
			return got;
		});
		// which temperature every dot is at, unless it is part of somebody who stands there themselves
		const { rank: rankOf, home, slot, used } = this, count = new Uint32Array(KINDS), rooms = new Uint16Array(KINDS * PEOPLE), hosts = new Uint16Array(KINDS * PEOPLE);
		for (const p of this.people)
			for (let j = 0, i = p.from; j < n; j++, i++) {
				const u = (j * 0.618034 + p.who * 0.37) % 1;
				let c = 0;
				while (c < KINDS - 1 && u >= p.upto[c]) c++;
				home[i] = p.self && c === p.main ? -1 : c;
				if (home[i] >= 0) count[c]++;
			}
		// these make up shapes, whole ones from the front on, in the places that nobody has for themselves
		type Body = { rank: number; f: Figure; as: Feels; turn: number; m: number; x: number; up: number; c: number; full: number };
		const bodies: Body[] = [], seats = taken.map((_, c) => {
			const all: number[] = [];
			for (let seat = 0, left = count[c]; left > 0; seat++) {
				if (taken[c].has(seat)) continue;
				const { row, dx } = this.place(seat), at = c * PEOPLE + seat;
				left -= rooms[at] = Math.min(n, left);
				hosts[at] = bodies.length;
				all.push(at);
				// without a word from anybody they all stand the same way
				bodies.push({ rank: Math.min(RANKS - 1, seat), f: folk[(5 * c + 3 * seat + (seat % 2) * 4) % FIGURES], as: asked ? feels(LEAST + c, v) : 0, turn: (c + seat) % 2 ? 1 : -1, m: box.m, x: px(LEAST + c) + dx, up: row * box.rise, c, full: rooms[at] / n });
			}
			return all;
		});
		// a dot that is where it was before stays as it is, and only those that have moved on look for a place
		used.fill(0);
		if (this.still) slot.fill(-1);
		for (let i = 0; i < home.length; i++) {
			const q = slot[i], at = Math.floor(q / n);
			if (home[i] >= 0 && q >= 0 && Math.floor(at / PEOPLE) === home[i] && q % n < rooms[at]) used[q] = 1;
			else slot[i] = -1;
		}
		const next = seats.map((all) => ({ all, k: 0, r: 0 }));
		for (let i = 0; i < home.length; i++) {
			if (home[i] < 0 || slot[i] >= 0) continue;
			const go = next[home[i]];
			while (go.r >= rooms[go.all[go.k]] || used[go.all[go.k] * n + go.r]) if (go.r >= rooms[go.all[go.k]]) [go.k, go.r] = [go.k + 1, 0]; else go.r++;
			slot[i] = go.all[go.k] * n + go.r++;
		}
		const tones = Array.from({ length: KINDS }, (_, c) => TONES[feels(LEAST + c, v)]), step = ((Math.floor(n * 0.618034) >> 1) << 1) + 1;
		let first = -1;
		for (const p of this.people) {
			const { clear, color } = p, lit = p === out, main = bodies.length;
			if (p.self) {
				const { row, dx } = p.at === p.seat ? p : this.place(p.at);
				if (lit) first = main;
				bodies.push({ rank: Math.min(RANKS - 1, p.at), f: p.figure, as: p.feel, turn: p.turn, m: p.m, x: px(LEAST + p.main) + dx, up: row * box.rise, c: p.main, full: 1 });
			}
			const light = tones.map((t) => [tint(tint(PALE[0], t[0], color), GLOW, lit ? 0.35 : 0), tint(tint(PALE[1], t[1], color), GLOW, lit ? 0.45 : 0)] as const);
			for (let j = 0, i = p.from; j < n; j++, i++) {
				const own = home[i] < 0, at = own ? main : hosts[Math.floor(slot[i] / n)], d = own ? j : ((slot[i] % n) * step) % n, plain = own ? 1 - clear : 1;
				const { f, as, turn, m, x, up, rank } = bodies[at], g = f.as[as], [a, b] = light[own ? p.main : home[i]], t = mix(g.tone[d], 0.5, 0.75 * plain), back = 1 - 0.035 * rank;
				s.tx[i] = x + turn * g.x[d] * m;
				s.ty[i] = box.floor - up - g.y[d] * m;
				s.tr[i] = r0 * (0.74 + 0.46 * t) * (1 + 0.12 * plain) * (lit ? 1.12 : 1);
				s.tcr[i] = mix(a[0], b[0], t);
				s.tcg[i] = mix(a[1], b[1], t);
				s.tcb[i] = mix(a[2], b[2], t);
				s.ta[i] = (0.3 + 0.7 * t) * back * mix(0.96, 0.62, plain) * (lit ? mix(1.25, 2, plain) : 1);
				rankOf[i] = at === first ? 0 : rank + 1;
			}
		}
		// what stands before each rank hides what is behind it; whoever has stepped out stands before them all
		tops.fill(0);
		for (const b of bodies) if (b.full > 0.12) tops[b.c] = Math.max(tops[b.c], b.up + b.f.high * box.m);
		sheets.fill(1, 0, size);
		for (let r = 0; r <= RANKS; r++) {
			const of = r * size;
			if (r) sheets.copyWithin(of, of - size, of);
			for (const [i, b] of bodies.entries()) {
				if ((i === first ? 0 : b.rank + 1) !== r - 1) continue;
				const hide = 1 - b.full, x0 = Math.round((b.x - sheet.x) / sheet.cell - ACROSS / 2), y0 = Math.round(b.up / sheet.cell), g = b.f.as[b.as].mask;
				for (let y = 0; y < UP && y0 + y < sheet.h; y++)
					for (let x = 0, to = of + (y0 + y) * sheet.w + x0; x < ACROSS; x++, to++) if (x0 + x >= 0 && x0 + x < sheet.w && g[y * ACROSS + (b.turn > 0 ? x : ACROSS - 1 - x)]) sheets[to] *= hide;
			}
		}
		for (const p of this.people)
			for (let j = 0, i = p.from; j < n; j++, i++) {
				const x = Math.floor((s.tx[i] - sheet.x) / sheet.cell), y = Math.floor((box.floor - s.ty[i]) / sheet.cell);
				if (x >= 0 && x < sheet.w && y >= 0 && y < sheet.h) s.ta[i] *= sheets[rankOf[i] * size + y * sheet.w + x];
			}
		this.was = '';
	}

	aim(v: number) {
		if (v !== this.v) this.calm = 0;
		this.v = v;
		const { box } = this, k = known(this.aims), a = v - LOW, x0 = this.px(v - REACH - 0.5), x1 = this.px(v + REACH + 0.5);
		this.stand();
		this.band.to(0, Math.max(x0, this.px(LEAST - 0.5)), box.floor + 2);
		this.band.to(1, Math.min(x1, this.end + 6), box.floor + 2);
		this.band.ton = 1;
		const { lo, hi } = this.pick === 2 ? { lo: k.stand[a][1], hi: k.stand[a][1] } : k.spans[a][1], { span } = this;
		this.gains[0].aim(lo / PEOPLE);
		this.maybe.to(0, span.x + (span.w * lo) / PEOPLE, span.y);
		this.maybe.to(1, span.x + (span.w * hi) / PEOPLE, span.y);
		this.maybe.ton = hi > lo ? 0.38 : 0;
		this.gains[1].aim(power(v) / power(LOW));
	}
	/** the next of them steps out */
	private call() {
		this.out = this.people.findIndex((p) => p.who === TOLD[this.turn]);
		this.stand();
	}
	go(dt: number): boolean {
		return super.go(dt) || this.asked !== this.aims;
	}
	live(dt: number, still: boolean, soon = dt) {
		// in a picture that has been stopped what there is to say of somebody is there at once
		const s = this.dots, { box } = this, to = this.aims, there = still || soon > dt;
		// what will be known after each asking is worked out ahead, one a frame
		if (this.ahead < TIMES) known(++this.ahead);
		this.calm += dt;
		if (this.asked !== to) {
			this.part = still || to < this.asked ? to : Math.min(to, this.part + soon * COMES);
			const now = Math.floor(this.part + 1e-6);
			if (to === TIMES) this.age = Math.min(this.age, 0.2);
			if (now !== this.asked) {
				this.asked = now;
				this.stand();
			}
		}
		// nobody steps out before it is known who they are
		if (this.asked < 2) {
			this.age = 0;
			this.out = -1;
			this.says = 0;
			for (const l of [this.reach, this.stem]) l.ton = 0;
			for (const i of this.taps) s.ta[i] = 0;
			return;
		}
		this.age += dt;
		// the next one waits until the reader has let go
		if (this.age > STAYS && this.calm < 0.8) this.age = STAYS;
		if (this.out < 0) this.call();
		else if (this.age > NEXT) {
			this.age = 0;
			this.coming = false;
			this.turn = (this.turn + 1) % TOLD.length;
			this.call();
		}
		const { who, like } = this.people[this.out], { asked, age } = this, done = asked === TIMES, r = this.small ? 2.1 : 3.3;
		// their answers, one after another
		this.taps.forEach((i, h) => {
			const given = h < asked && (there || !done || this.coming || age > 0.3 + 0.045 * h), f = vote(h, who);
			s.tr[i] = given ? r : this.small ? 1.1 : 1.5;
			s.ink(i, given ? SIGN[f] : LINE, given ? 0.95 : 0.34);
		});
		this.coming = asked < TIMES || (this.coming && age > 0);
		const placed = done && (there || this.coming || age > 1.25), y = box.floor + (this.small ? 9 : 12), x = this.px(like), half = (REACH + 0.34) * box.pitch;
		this.reach.to(0, Math.max(x - half, this.px(LOW) - 0.5 * box.pitch), y);
		this.reach.to(1, Math.min(x + half, this.px(LEAST + KINDS - 1) + 0.2 * box.pitch), y);
		this.stem.to(0, x, box.floor + 2);
		this.stem.to(1, x, y);
		this.reach.ton = this.stem.ton = placed ? 0.9 : 0;
		this.says = placed ? 2 : 1;
	}
	/** while their answers come in for the first time they are there as they come */
	private coming = true;
	/** how much can be said of the one who has stepped out: nothing, what they answered once, where they belong */
	private says = 0;
	arrive() {
		if (this.asked !== this.aims) {
			this.part = this.asked = this.aims;
			this.stand();
		}
		super.arrive();
	}
	/** px: the width each of the two lines under the floor may take, where the window is neither wide nor a phone's */
	private get half() {
		return (this.end - this.box.x + 20) / 2 - 9;
	}
	labels(): Label[] {
		const { small, wide, box, knob, v } = this, out: Label[] = [];
		for (let t = LOW; t <= HIGH; t++) {
			if (!small) out.push({ key: `n${t}`, x: this.px(t), y: knob!.y + knob!.h! - 79, text: `n${t}`, kind: 'mark', at: 'middle', tone: known(this.aims).good.includes(t) ? 'warm' : t === v ? undefined : 'quiet' });
			out.push({ key: `t${t}`, x: this.px(t), y: knob!.y + knob!.h! - 20, text: `${small ? 's' : 't'}${t}`, kind: 'mark', at: 'middle', tone: 'quiet' });
		}
		if (!small) out.push({ key: 'count', x: knob!.x, y: knob!.y + knob!.h! - 79, text: 'count', kind: 'mark', tone: 'quiet' });
		out.push({ key: 'where', x: small ? knob!.x : box.x - 20, y: box.floor + (small ? 50 : wide ? 16 : 45), text: 'where', kind: 'mark', w: wide ? 200 : small ? undefined : this.half });
		return [...out, ...this.gains.flatMap((g) => g.labels())];
	}
	private was = '';
	private told: Label[] = [];
	along(): Label[] {
		const { asked, v, small, wide, box, tops } = this, one = this.people[this.out], now = `${asked} ${v} ${this.pick} ${this.out} ${this.says}`;
		if (now === this.was) return this.told;
		this.was = now;
		this.told = [];
		const k = known(asked), a = v - LOW, x0 = this.px(v - REACH - 0.5), x1 = this.px(v + REACH + 0.5);
		const over = (from: number, to: number) => {
			let most = 0;
			for (let c = 0; c < KINDS; c++) if (this.px(LEAST + c) + 0.3 * box.pitch > from && this.px(LEAST + c) - 0.3 * box.pitch < to) most = Math.max(most, tops[c]);
			return box.floor - most - (small ? 46 : 58);
		};
		const say = (f: Feels | 2, count: Pick<Label, 'text' | 'says'>, at: Label['at'], x: number) => {
			const reach = at === 'middle' && small ? 78 : small ? 60 : 110;
			// at the end of the floor it stays within the page
			if (at === 'start' && x + reach > this.end + (small ? 14 : 50)) [at, x] = ['end', this.end + (small ? 12 : 2)];
			const high = at === 'start' ? over(x, x + reach) : at === 'end' ? over(x - reach, x) : over(x - reach / 2, x + reach / 2), y = wide && x + 60 > this.end - box.col ? Math.max(high, 278) : high, tone = f === 2 ? undefined : TONE[f], key = f === 2 ? 'grey' : KEY[f];
			this.told.push({ key: `${key}N`, x, y, ...count, kind: 'mid', at, tone }, { key, x, y: y + (small ? 23 : 31), text: key, kind: small ? 'mark' : 'name', at, tone });
		};
		if (!asked) {
			// two have said something, and the others nothing
			const two = this.people.filter((p) => p.self), said = two[0].feel, their = this.px(LEAST + two[0].main);
			say(said, { text: '', says: `${two.length}` }, wide ? 'end' : 'middle', their - (wide ? 0.62 * box.pitch : 0));
			say(2, { text: '', says: `${PEOPLE - two.length}` }, 'middle', small ? Math.max(this.px(NOW) + 8, their + 86) : this.px(NOW));
		} else {
			// beside the comfortable ones, over the nearest of those who are not
			const some = Array.from(tops.keys()).filter((c) => tops[c] > 0).map((c) => LEAST + c), warm = Math.max(LEAST, ...some.filter((t) => t < v - REACH)), cold = Math.min(LEAST + KINDS - 1, ...some.filter((t) => t > v + REACH));
			([[-1, 'start', Math.max(x1 + 8, this.px(cold) - 0.42 * box.pitch)], [0, 'middle', clamp(this.px(v), this.px(LOW) + 20, this.px(HIGH - 1))], [1, 'end', Math.min(x0 - 8, this.px(warm) + 0.42 * box.pitch)]] as const).forEach(([f, at, x]) => {
				const { lo, hi } = asked === TIMES ? { lo: k.stand[a][f + 1], hi: k.stand[a][f + 1] } : k.spans[a][f + 1];
				if (hi) say(f, lo === hi ? { text: '', says: `${lo}` } : { text: `to${lo}-${hi}` }, at, x);
			});
		}
		// what there is to say of them, beside the answers or under them
		const at = wide ? { x: this.px(28) + 30, y: box.floor + 16, w: 210 } : small ? { x: this.knob!.x, y: box.floor + 32 } : { x: this.end, y: box.floor + 45, w: this.half, at: 'end' as const };
		if (this.aims < 2) this.told.push({ key: 'guess', ...at, text: `guess${this.pick}`, kind: 'mark' });
		else if (one && wide) {
			this.told.push({ key: 'bright', ...at, text: 'bright', kind: 'mark' });
			if (this.says > 1) this.told.push({ key: 'suits', ...at, y: at.y + 18, text: `like${one.like}`, kind: 'mark', tone: 'warm' });
		} else if (one) this.told.push({ key: 'bright', ...at, text: this.says > 1 ? `one${one.like}` : 'bright', kind: 'mark', tone: this.says > 1 ? 'warm' : undefined });
		return this.told;
	}
	/** a touch on somebody asks for the air that suits them, and one on a number for the air it stands at */
	hit(x: number, y: number) {
		const { box, tops, small, wide } = this, t = Math.round((x - box.x) / box.pitch) + LOW, over = box.floor - y;
		if (t < LEAST || t >= LEAST + KINDS) return undefined;
		if (over > tops[t - LEAST] || (over < 0 && (small || over < (wide ? -90 : -114) || t < LOW || t > HIGH))) return undefined;
		return clamp(t, LOW, HIGH);
	}
	numbers(): Numbers {
		const { v, pick } = this, k = known(ASKED[pick]), out: Numbers = { v, pick, now: NOW, power: Math.round(100 * (power(v) - 1)), best: REST, most: known(TIMES).stand[REST - LOW][1] };
		const many = (t: number, f: number) => (pick === 2 ? { lo: k.stand[t - LOW][f], hi: k.stand[t - LOW][f] } : k.spans[t - LOW][f]);
		for (let t = LOW; t <= HIGH; t++) [out[`fine${t}`], out[`most${t}`]] = [many(t, 1).lo, many(t, 1).hi];
		(['cold', 'fine', 'warm'] as const).forEach((key, f) => ([out[`${key}Lo`], out[`${key}Hi`]] = [many(v, f).lo, many(v, f).hi]));
		return out;
	}
}
