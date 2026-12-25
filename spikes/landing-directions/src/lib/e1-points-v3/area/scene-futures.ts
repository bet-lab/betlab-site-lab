// How thick does the insulation have to be to pay for itself? One picture over the whole window. At the left the old
// wall cut open, its dots warm or cold as the wall is there, with as much on it as the reader sets and the heat that
// still gets out. What that costs goes down from the line of break-even, and from there a hundred threads set out, the
// courses the next twenty years could take: they climb by what each winter saves and turn from blue to amber where the
// money is back. Under them, on the ground the wall stands on, a dot for each over the year that is. The page's words
// stand in the sky the fan leaves free; beside its end stands what is gained, and under that what a future is made of:
// its winters, the price of gas, the warmth of the home. One future at a time lights up in all of it, runs from today
// to the twentieth year, and drops its dot where it breaks even. Over the control stand the fans of the other
// thicknesses, each with how many of its hundred pay back.
import { AMBER, GLOW, RED } from './build.js';
import { Fans } from './futures-fans.js';
import { Lots } from './futures-lots.js';
import { CASES, costs, futures, passes, saves, THICKEST, warmth, worth, YEARS, type Futures as Told } from './futures.js';
import { Gain } from './gain.js';
import type { Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { rich, tint, type RGB } from './stipple.js';

const LINE: RGB = [158, 174, 198];
const OWN = tint(AMBER, GLOW, 0.14);
const OWE: RGB = [98, 146, 212];
const OWN_THREAD = rich(OWN, 1.45), OWE_THREAD = rich(OWE, 1.5);
const OWN_LIT = tint(OWN, GLOW, 0.62), OWE_LIT = tint(OWE, GLOW, 0.66);
/** the points of a thread on either side of its turn */
const POINTS = 26;
/** ten thousand won at the upper and at the lower edge of the threads */
const HIGH = 3170, LOW = -2440, EVEN = HIGH / (HIGH - LOW);
/** mm of brick, and of a course of it with its joint; the thickness that does best, and how far from the best is as good */
const BRICK = 200, COURSE = 67, BEST = 80, NEAR = 5;
/** how many years a second they go the first time, all together */
const FIRST = 7.6;
/** the one that is told: how many years a second it goes, how long its dot takes to come down, how long it stays lit
 *  and how long until the next (s); and who they are, by their place among the hundred: the middle one first, then
 *  quick ones, late ones and some that never get there */
const SPEED = 10.5, FALL = 0.55, STAYS = 2.7, NEXT = 3.05;
const RANKS = [50, 8, 92, 12, 72, 2, 96, 30, 84, 25, 66];
/** the colour of the wall from the winter outside to the warmth of the room */
const HEAT = Array.from({ length: 33 }, (_, i) => tint([86, 134, 204], tint(AMBER, GLOW, 0.1), smooth(i / 32)));
/** how high the words of a gain stand over the middle of its number */
const NUMBER = 46;

export class Futures extends Scene {
	readonly range = { min: 0, max: THICKEST, step: 10, start: 0, rest: BEST, time: 6.6, stops: [[0, 3], [30, 4], [BEST, 3.2], [THICKEST, 2.8], [BEST, 0]] as [number, number][], marks: [0, 100, 200, 300], middle: true };
	private readonly had = new Map<number, Told>();
	private readonly gains = [new Gain('pays', AMBER, { tone: 'warm' }), new Gain('net', AMBER, { tone: 'warm' })];
	private readonly fans = new Fans();
	private readonly lots = new Lots();
	private small = false;
	/** whether there are columns beside the fan */
	private wide = false;
	/** where the page's width ends */
	private right = 0;
	private box = { x0: 0, x1: 0, top: 0, tall: 0, base: 0, pitch: 0, across: 1, aside: 1, gap: 0, col: 0 };
	private wall = { x: 0, k: 1, top: 0, reach: 0 };
	private threads: { owe: Stroke; own: Stroke }[] = [];
	private cost!: Stroke;
	private link!: Stroke;
	private face: Stroke[] = [];
	private pins: Stroke[] = [];
	/** the dots of the wall: how far through the brick, or how many mm into what is put on it, and how strongly each shows */
	private brick: { i: number; at: number }[] = [];
	private wool: { i: number; mm: number; a: number }[] = [];
	private wisps: { line: Stroke; y: number; k: number }[] = [];
	/** the dot of every course, whether it has come down, where it stands then, and how many stand over each year */
	private piled: number[] = [];
	private readonly fell = new Uint8Array(CASES);
	private readonly stand = new Float32Array(CASES * 2);
	private readonly over = new Uint8Array(YEARS + 1);
	/** how many years on they are, the first time they go out all together, and the light that goes with them */
	private front = 0;
	private sweep!: Stroke;
	/** what the middle one has in the end, and the way from there to the number */
	private mid = 0;
	private lead!: Stroke;
	/** the one that is told: its thread and the glow of it, its way down, and its lights: on the thread and where it falls */
	private lit!: { owe: Stroke; own: Stroke; haze: Stroke[]; fall: Stroke; head: number; halo: number; seat: number; ring: number };
	private who: number[] = [];
	private turn = 0;
	private age = 0;
	private calm = 0;
	private t = 0;
	private of(mm: number): Told {
		let f = this.had.get(mm);
		if (!f) this.had.set(mm, (f = futures(mm)));
		return f;
	}
	private readonly px = (year: number) => this.box.x0 + (year / YEARS) * (this.box.x1 - this.box.x0);
	private readonly py = (won: number) => this.box.top + ((HIGH - won) / (HIGH - LOW)) * this.box.tall;
	/** the highest or the lowest of the courses in a year */
	private edge(mm: number, year: number, high: boolean) {
		return this.of(mm).paths.reduce((a, p) => (high ? Math.max(a, worth(p, year)) : Math.min(a, worth(p, year))), high ? -Infinity : Infinity);
	}
	/** the thicknesses that do about as well as the best */
	private level: [number, number] = [0, 0];
	private least = 0;

	/** how far those that never get there stand apart */
	private get close() {
		return Math.min(8, this.box.pitch);
	}
	/** a dot for every course over the year it has its money back; those that never do stand beside the last year */
	private pile(mm: number) {
		const { x1, base, pitch, across, aside, gap } = this.box, { back, paths } = this.of(mm), n = this.over.fill(0), year = this.px(1) - this.px(0);
		const order = Array.from(back.keys()).sort((a, b) => Math.min(back[a], 99) - Math.min(back[b], 99) || paths[b][YEARS] - paths[a][YEARS]);
		for (const i of order) {
			const bin = Math.min(YEARS, Math.floor(back[i])), k = n[bin]++, by = bin < YEARS ? across : aside, apart = bin < YEARS ? pitch : this.close;
			this.stand[2 * i] = (bin < YEARS ? this.px(bin) + (year - (across - 1) * pitch) / 2 : x1 + gap) + (k % by) * apart;
			this.stand[2 * i + 1] = base - (Math.floor(k / by) + 0.5) * apart;
		}
	}

	lay(w: number, pad: number, small: boolean, tall: number) {
		const s = this.dots, { ink } = this, inner = w - 2 * pad, end = pad + inner, wide = !small && inner >= 1080, next = seeded(17);
		s.clear();
		ink.clear();
		this.flock.clear();
		// the words that go with the dots are placed anew
		this.was = -2;
		this.small = small;
		this.wide = wide;
		this.right = end;
		if (!this.least) {
			const all = Array.from({ length: THICKEST / 10 + 1 }, (_, i) => this.of(i * 10).pays), good = all.map((p) => p >= Math.max(...all) - NEAR);
			this.level = [good.indexOf(true) * 10, good.lastIndexOf(true) * 10];
			this.least = Math.min(...all.filter((_, i) => good[i]));
			const { paths } = this.of(BEST), order = Array.from(paths.keys()).sort((a, b) => paths[b][YEARS] - paths[a][YEARS]);
			this.who = RANKS.map((r) => order[r]);
		}

		// the wall, the years beside it, and at their end the numbers where there is a column for them
		const col = wide ? clamp(inner * 0.18, 226, 336) : 0, thick = small ? 66 : wide ? clamp(inner * 0.13, 146, 226) : clamp(inner * 0.17, 112, 156);
		const x0 = pad + thick + (small ? 20 : wide ? clamp(inner * 0.088, 108, 150) : 48), x1 = end - (small ? 58 : wide ? col + 94 : 80), year = (x1 - x0) / YEARS, across = small || wide ? 2 : 3;
		// over the control the fans of the other thicknesses, and under them how many pay back
		const mini = small ? 34 : wide ? clamp(tall * 0.076, 52, 74) : 48, band = mini + (small ? 116 : 78), side = wide ? 250 : 214;
		// the room under the threads for the dots, and under the ground for the years
		const piles = small ? 64 : wide ? 58 : 66, years = small ? 56 : 32, top = small ? 30 : wide ? 0 : 38;
		let deep = small ? 262 : clamp(tall * 0.42, 280, 380);
		this.heading = null;
		if (wide) {
			// the words in the sky over the first years, which the threads leave free
			const at = { w: Math.min(x0 + year * 10.4 - pad, 680), size: Math.round(clamp(Math.min(inner * 0.034, tall * 0.07), 36, 60)) }, need = this.measure(at) - 6;
			this.heading = { x: pad, y: -6, ...at };
			deep = Math.max(tall - band - 14 - years - piles, (need + 34) / EVEN);
		}
		const base = top + deep + piles;
		this.box = { x0, x1, top, tall: deep, base, pitch: clamp(year / (across + 0.95), small ? 3.6 : 5, wide ? 10.5 : 8.2), across, aside: small ? 3 : wide ? 6 : 5, gap: small ? 11 : 17, col };
		const { box, px, py } = this, floor = base + 3;

		// what a future is made of: beside the numbers' foot, or under the years it goes through
		let y = base + years;
		if (wide) {
			const x = end - col, low = Math.max(140, py(this.of(BEST).mid) - NUMBER);
			this.gains[0].lay(ink, x, 0, col, false);
			this.gains[1].lay(ink, x, low, col, false);
			const from = low + 107 + 24, name = 22, gap = 10, free = Math.min(230, floor - 5 - from - 28 - 3 * name - 2 * gap), rows = [0.34, 0.46, 0.2].map((k) => ({ y: 0, h: k * free }));
			for (let r = 2, y = floor - 5; r >= 0; y = rows[r--].y - name - gap) rows[r].y = y - rows[r].h;
			this.lots.lay(s, ink, x, col, rows, false);
			ink.rule([[x, floor], [end, floor]], LINE, 0.55);
			for (const at of [0, 1]) ink.rule([[x + col * at, floor], [x + col * at, floor + 7]], LINE, 0.6);
			y += 14;
		} else {
			const h = small ? 20 : 30, gap = small ? 9 : 13;
			this.lots.lay(s, ink, x0, x1 - x0, [0, 1, 2].map((r) => ({ y: y + 6 + r * (h + gap), h })), small);
			y += 6 + 3 * (h + gap) + (small ? 14 : 16);
		}
		if (small) {
			const inset = 24;
			this.rail = { x: pad + inset, w: inner - 2 * inset };
			this.fans.lay(ink, { x: this.rail.x, y: y + 44, w: this.rail.w, wide: 46, h: mini, n: 6, high: HIGH, low: LOW, owe: OWE_THREAD, own: OWN_THREAD });
			this.knob = { x: pad, y, w: inner, h: band, inset };
		} else {
			const n = wide ? 16 : 11, fits = 0.76, line = (inner - side) / (1 + fits / 2 / (n - 1)), one = (line / (n - 1)) * fits;
			this.rail = { x: pad + side, w: line };
			this.fans.lay(ink, { x: this.rail.x, y, w: line, wide: one, h: mini, n, high: HIGH, low: LOW, owe: OWE_THREAD, own: OWN_THREAD });
			this.knob = { x: pad, y, w: side + line, h: band, side };
		}
		this.height = y + band;
		if (!wide) {
			y = this.height + (small ? 26 : 30);
			this.gains.forEach((g, i) => g.lay(ink, pad + (i * (inner + 20)) / 2, y, (inner - 20) / 2, true, small ? 'mark' : 'name'));
			this.height = y + Gain.tall(true) + (inner < 330 ? 18 : 0);
		}

		// the ground the wall and the dots stand on, and the years along it
		const ground = ink.rule(Array.from({ length: 31 }, (_, i) => [((x1 + box.gap + box.aside * this.close + 4) * i) / 30, floor]), LINE, 0.55);
		for (let i = 0; i < 31; i++) ground.a[i] = smooth((i / 30) * 9);
		for (let y = 0; y <= YEARS; y++) ink.rule([[px(y), floor], [px(y), floor + (y % 5 ? 3 : 7)]], LINE, y % 5 ? 0.3 : 0.6);

		// the wall: bricks of dots with their joints left dark, in every other course one that lies across
		const k = thick / (BRICK + THICKEST), x = pad, out = x + BRICK * k, up = wide ? py(0) - 4 : top - (small ? 6 : 12), fade = (y: number) => smooth((y - up) / (small ? 44 : 74));
		this.wall = { x: out, k, top: up, reach: x0 - out - (small ? 2 : 6) };
		const cell = small ? 2.5 : 3.1, joint = small ? 1.3 : 2, high = COURSE * k, mid = (x + out) / 2;
		this.brick = [];
		const lay = (a: number, b: number, y0: number, y1: number) => {
			// strewn evenly, by steps of a ratio that never comes round
			const side = Math.max(b - a, y1 - y0), own = 0.42 + 0.5 * next(), u0 = next(), v0 = next();
			for (let i = 0; i < (side / cell) ** 2; i++) {
				const q = a + ((u0 + i * 0.7548777) % 1) * side + cell * 0.5 * (next() - 0.5), y = y0 + ((v0 + i * 0.5698403) % 1) * side + cell * 0.5 * (next() - 0.5);
				if (y > up && y > y0 && y < y1 && q > a && q < b) this.brick.push({ i: s.put(q, y, (small ? 0.6 : 0.74) + 0.3 * next(), LINE, fade(y) * own * (0.75 + 0.5 * next()), next(), 6), at: (q - x) / (out - x) });
			}
		};
		const seam = (pts: [number, number][]) => {
			const l = ink.rule(pts, LINE, 0.34);
			for (let i = 0; i < l.n; i++) l.a[i] = fade(l.ty[i]);
		};
		for (let r = 0, y = floor; y > up; r++, y -= high) {
			const y0 = y - high + joint, y1 = y - joint;
			if (r) seam([[x, y], [out, y]]);
			if (r % 2) lay(x + joint, out - joint, y0, y1);
			else {
				lay(x + joint, mid - joint, y0, y1);
				lay(mid + joint, out - joint, y0, y1);
				seam([[mid, y], [mid, Math.max(up, y - high)]]);
			}
		}
		const plumb = (at: number, a: number, wd = 1) => {
			const l = ink.rule(Array.from({ length: 13 }, (_, i) => [at, up + ((floor - up) * i) / 12]), LINE, a, wd);
			for (let i = 0; i < l.n; i++) l.a[i] = fade(l.ty[i]);
			return l;
		};
		plumb(x, 0.8, small ? 1 : 1.3);
		plumb(out, 0.7, small ? 1 : 1.3);
		// what is put on it: fibres in dots that wave, a coat over it, pins that hold it in the middle of a brick
		this.wool = [];
		const step = small ? 2.7 : 3.4, row = small ? 3.9 : 5;
		for (let j = 0, y = floor - 3; y > up - 6; j++, y -= row)
			for (let q = out + 3 + step * next(); q < out + THICKEST * k - 1; q += step * (0.75 + 0.5 * next())) {
				const yy = y + (small ? 2.2 : 3.4) * Math.sin((q - out) / (small ? 5 : 7.5) + 0.42 * j) + 0.8 * (next() - 0.5);
				if (yy < up || yy > floor - 1.5) continue;
				this.wool.push({ i: s.put(q, yy, (small ? 0.66 : 0.9) + 0.28 * next(), AMBER, 0, next(), 8), mm: (q + 1.2 - out) / k, a: fade(yy) * (0.62 + 0.38 * next()) });
			}
		this.face = [0, small ? 2 : 3.2].map(() => ink.stroke(13, LINE, small ? 1 : 1.3));
		this.pins = Array.from({ length: small ? 4 : 5 }, () => ink.stroke(2, GLOW, 1));
		const many = small ? 24 : 36;
		this.wisps = Array.from({ length: many }, (_, i) => ({ line: ink.stroke(20, RED, small ? 0.95 : 1.2), y: floor - 8 - ((((i * 0.618034 + 0.2) % 1) * many + 0.4 * next()) / many) * (floor - up - (small ? 50 : 76)), k: next() }));

		// the courses of twenty years
		this.threads = Array.from({ length: CASES }, () => ({ owe: ink.stroke(POINTS, OWE_THREAD, small ? 0.8 : 1), own: ink.stroke(POINTS, OWN_THREAD, small ? 0.8 : 1) }));
		for (const { owe, own } of this.threads) owe.pace = own.pace = 4;
		// where the money is back: the line everything turns on
		const glow = ink.rule(Array.from({ length: 21 }, (_, i) => [x0 + ((x1 - x0) * i) / 20, py(0)]), GLOW, 0.16, small ? 9 : 14);
		for (let i = 0; i < 21; i++) glow.a[i] = smooth(i / 5) * smooth((20 - i) / 3);
		ink.rule([[x0 - (small ? 4 : 0), py(0)], [x1 + (small ? 4 : 8), py(0)]], GLOW, 0.95, small ? 1.2 : 1.5);
		this.cost = ink.stroke(2, tint(OWE, GLOW, 0.4), small ? 1.6 : 2);
		this.cost.pace = 4;
		// from the face of the wall to it: what is put on is what is paid
		this.link = ink.stroke(2, tint(OWE, GLOW, 0.4), 1.2);
		this.sweep = ink.stroke(9, GLOW, 1);
		this.sweep.way((u) => [0, mix(wide ? py(0) - 40 : top - 10, floor, u)]);
		for (let i = 0; i < 9; i++) this.sweep.a[i] = smooth((i / 8) * 4);
		this.piled = Array.from({ length: CASES }, () => {
			const i = s.put(0, 0, box.pitch * 0.31, OWN, 0, next(), 7);
			this.flock.add(i, 3 + 3 * next());
			return i;
		});
		this.flock.lift = 0.22;
		this.flock.most = small ? 40 : 70;
		// from the end of the middle one to the number that says what it has
		this.lead = ink.stroke(25, OWN, 1.1);
		this.lead.pace = 4;
		this.mid = s.put(0, 0, small ? 2.4 : 3.2, GLOW, 0, 0.5, 4);

		// the one that is told
		const haze = [ink.stroke(POINTS, OWE, small ? 9 : 13), ink.stroke(POINTS, AMBER, small ? 9 : 13)];
		this.lit = { owe: ink.stroke(POINTS, OWE_LIT, small ? 1.7 : 2.2), own: ink.stroke(POINTS, OWN_LIT, small ? 1.7 : 2.2), haze, fall: ink.stroke(30, GLOW, 1), halo: s.put(0, 0, small ? 15 : 22, AMBER, 0, 0.5, 60), ring: s.put(0, 0, small ? 13 : 17, AMBER, 0, 0.5, 60), head: s.put(0, 0, small ? 2.4 : 3.2, GLOW, 0, 0.5, 60), seat: s.put(0, 0, box.pitch * 0.42, GLOW, 0, 0.5, 60) };
	}

	aim(v: number) {
		const s = this.dots, { box, small, wide, wall, px, py } = this, f = this.of(v), on = v > 0, left = passes(v) / passes(0), first = !this.v;
		if (v !== this.v) this.calm = 0;
		this.v = v;
		// before the work the courses are only faintly there, as they will be with the thickness that does best
		// the less a thickness saves the closer they lie: then each shows less
		const told = on ? f : this.of(BEST), show = 0.36 + 0.24 * clamp(saves(v) / saves(BEST));
		told.paths.forEach((p, i) => {
			const { owe, own } = this.threads[i], turn = Math.min(told.back[i], YEARS);
			owe.way((u, j) => {
				// near their common beginning they lie on each other: there each shows less
				owe.a[j] = 0.07 + 0.93 * clamp((u * turn) / 9);
				return [px(u * turn), py(worth(p, u * turn))];
			});
			own.way((u) => [px(turn + u * (YEARS - turn)), py(worth(p, turn + u * (YEARS - turn)))]);
			owe.tc = on ? OWE_THREAD : LINE;
			own.tc = on ? OWN_THREAD : LINE;
			owe.ton = on ? show : 0.13;
			own.ton = turn < YEARS ? (on ? 0.56 : 0.13) : 0;
		});
		this.cost.to(0, box.x0, py(0));
		this.cost.to(1, box.x0, py(-costs(v)));
		this.cost.ton = on ? 1 : 0;
		if (on) this.pile(v);
		if (on === first) {
			this.front = this.sweep.ton = 0;
			this.fell.fill(0);
			this.turn = this.age = 0;
			for (const { owe, own } of this.threads) owe.upto = own.upto = owe.tupto = own.tupto = on ? 0 : 1;
		}
		this.piled.forEach((i, j) => {
			if (first) s.r[i] = s.tr[i] = box.pitch * 0.18;
			if (!on) s.ta[i] = 0;
			else if (this.fell[j]) this.land(j);
		});

		const edge = wall.x + v * wall.k, floor = box.base + 3, heat = (u: number) => HEAT[Math.round(clamp(u) * 32)];
		this.face.forEach((l, j) => {
			l.way((u) => [edge + 1 + (j ? (small ? 2 : 3.2) : 0), wall.top + (floor - wall.top) * u]);
			for (let i = 0; i < l.n; i++) l.a[i] = smooth((l.ty[i] - wall.top) / (small ? 44 : 74));
			l.ton = on ? (j ? 0.9 : 0.45) : 0;
		});
		this.pins.forEach((l, j) => {
			// in the middle of a course that lies across
			const y = floor - 2 - (4 * j + 1.5) * COURSE * wall.k;
			l.to(0, wall.x - 70 * wall.k, y);
			l.to(1, edge, y);
			l.ton = on && y > wall.top + 40 ? 0.55 : 0;
		});
		for (const { i, at } of this.brick) s.ink(i, heat(warmth(v, at)), s.ta[i]);
		for (const { i, mm, a } of this.wool) s.ink(i, heat(warmth(v, 1, Math.min(mm, v))), mm <= v ? a : 0);
		// as many strands of it as there is heat that still gets out
		this.wisps.forEach((w, j) => (w.line.ton = 0.95 * clamp(left * this.wisps.length - j + 0.3)));
		const at = py(f.mid);
		this.link.to(0, edge + 5, py(0));
		this.link.to(1, box.x0, py(0));
		this.link.ton = on && wide ? 0.75 : 0;
		s.tx[this.mid] = box.x1;
		s.ty[this.mid] = at;
		if (wide) {
			const to = this.gains[1].labels()[1].y + NUMBER - 25;
			this.lead.way((u) => [mix(box.x1 + 8, box.x1 + 82, u), mix(at, to, smooth(u))]);
			this.lead.tc = f.mid < 0 ? OWE_LIT : OWN;
		}

		this.fans.aim(v);
		this.gains[0].aim(f.pays / CASES);
		this.gains[1].light(f.mid < 0 ? OWE : AMBER, f.mid < 0 ? 'cold' : 'warm');
		this.gains[1].aim(Math.abs(f.mid) / 700);
	}
	/** a dot goes to where it stands in the end */
	private land(j: number) {
		const s = this.dots, i = this.piled[j];
		this.fell[j] = 1;
		s.tr[i] = this.box.pitch * 0.31;
		s.tx[i] = this.stand[2 * j];
		s.ty[i] = this.stand[2 * j + 1];
		s.ink(i, this.of(this.v).back[j] < Infinity ? OWN : OWE, 0.95);
	}
	/** all of them on their way for the first time: each goes along its course as far as `front`, and comes down where it turns */
	private advance(dt: number): boolean {
		if (!this.v) return false;
		const s = this.dots, { back } = this.of(this.v), was = this.front, to = (this.front = Math.min(YEARS, was + dt * FIRST));
		if (was < YEARS)
			for (let j = 0; j < CASES; j++) {
				const { owe, own } = this.threads[j], turn = Math.min(back[j], YEARS), i = this.piled[j];
				owe.upto = owe.tupto = clamp(to / turn);
				// one that never turns here is told in full too once they are all through: at another thickness it may turn
				own.upto = own.tupto = to >= YEARS ? 1 : turn < YEARS ? clamp((to - turn) / (YEARS - turn)) : 0;
				if (this.fell[j]) continue;
				if (to >= turn) {
					this.land(j);
					continue;
				}
				this.follow(j, to);
				s.x[i] = s.tx[i] = this.qx;
				s.y[i] = s.ty[i] = this.qy;
				s.tr[i] = this.box.pitch * 0.18;
				s.ink(i, OWE_LIT, 0.75);
			}
		const { sweep } = this, x = this.px(to);
		for (let i = 0; i < sweep.n; i++) sweep.x[i] = sweep.tx[i] = x;
		sweep.on = sweep.ton = 0.5 * smooth(to / 2) * smooth((YEARS - to) / 2);
		return to < YEARS;
	}
	go(dt: number): boolean {
		const far = super.go(dt);
		return this.advance(dt) || far;
	}
	arrive() {
		if (this.v && this.front < YEARS) {
			super.arrive();
			this.advance(YEARS);
		}
		super.arrive();
	}

	/** where a course is `at` years on; `there`: where it is on its way to */
	private qx = 0;
	private qy = 0;
	private follow(of: number, at: number, there = false) {
		const { owe, own } = this.threads[of], turn = Math.min(this.of(this.v).back[of], YEARS), late = at > turn, l = late ? own : owe;
		const u = clamp(late ? (at - turn) / (YEARS - turn) : at / turn) * (POINTS - 1), i = Math.min(POINTS - 2, Math.floor(u)), f = u - i, x = there ? l.tx : l.x, y = there ? l.ty : l.y;
		this.qx = x[i] + (x[i + 1] - x[i]) * f;
		this.qy = y[i] + (y[i + 1] - y[i]) * f;
	}
	/** one of the hundred at a time, in all there is of it: its three lines, its thread, the year it breaks even */
	private tell(dt: number, still: boolean) {
		const s = this.dots, { lit, v } = this, ready = still || !v || this.front >= YEARS;
		// the middle of them is marked once they are all there
		const there = v && (still || this.front >= YEARS);
		s.ta[this.mid] = there ? 1 : 0;
		if (this.wide) this.lead.ton = there ? 0.6 : 0;
		this.calm += dt;
		this.age = ready ? this.age + dt : 0;
		// the next one waits until the reader has let go
		if (this.age > STAYS && this.calm < STAYS / 4) this.age = STAYS;
		if (this.age > NEXT) {
			this.age = 0;
			this.turn = (this.turn + 1) % this.who.length;
		}
		const of = this.who[this.turn], back = this.of(v).back[of], turn = Math.min(back, YEARS), age = still ? STAYS : this.age, at = Math.min(YEARS, age * SPEED);
		const on = ready ? smooth(age / 0.12) * (1 - smooth((age - STAYS) / (NEXT - STAYS))) : 0, runs = still ? 0 : 1 - smooth((age * SPEED - YEARS) / 4);
		this.lots.tell(s, of, at, on, 1);
		const shows = v ? on : 0, { owe, own } = this.threads[of], after = at > turn;
		for (const [l, from, k] of [[lit.owe, owe, clamp(at / turn)], [lit.own, own, turn < YEARS ? clamp((at - turn) / (YEARS - turn)) : 0], [lit.haze[0], owe, clamp(at / turn)], [lit.haze[1], own, turn < YEARS ? clamp((at - turn) / (YEARS - turn)) : 0]] as const) {
			const x = still ? from.tx : from.x, y = still ? from.ty : from.y;
			l.x.set(x);
			l.y.set(y);
			l.tx.set(x);
			l.ty.set(y);
			l.upto = l.tupto = k;
			l.on = l.ton = (l.w > 6 ? 0.3 : 1) * shows;
		}
		this.follow(of, at, still);
		s.set(lit.head, this.qx, this.qy, shows);
		s.ink(lit.halo, after ? AMBER : OWE, 0);
		s.set(lit.halo, this.qx, this.qy, 0.5 * shows * runs);
		// where it breaks even its dot comes down to the year
		const down = clamp((age - turn / SPEED) / FALL), lands = shows * (back < Infinity ? smooth(down * 6) : smooth(down * 2)), x = this.stand[2 * of], y = this.stand[2 * of + 1], { fall } = lit;
		this.follow(of, turn, still);
		const { qx, qy } = this, never = back === Infinity;
		s.set(lit.seat, never ? x : mix(qx, x, smooth(down * 1.4)), never ? y : mix(qy, y, down * down), lands);
		s.ink(lit.ring, never ? OWE : AMBER, 0);
		s.set(lit.ring, x, y, 0.55 * shows * smooth((down - 0.8) * 5));
		// on a phone it goes behind the words it meets
		const { owed } = this, cost = this.py(-costs(v)) + 12, behind = (y: number, words: number) => smooth((Math.abs(y - words) - 11) / 6);
		for (let i = 0; i < fall.n; i++) {
			const u = i / (fall.n - 1);
			fall.x[i] = fall.tx[i] = mix(qx, x, smooth(u * 1.4));
			fall.y[i] = fall.ty[i] = mix(qy, y, u);
			fall.a[i] = never ? 0 : Math.min(smooth((this.named(Math.floor(back)) - 2 - fall.y[i]) / 14), owed && turn > 9 ? behind(fall.y[i], owed + 9) : 1, owed && fall.x[i] < this.box.x0 + 126 ? behind(fall.y[i], cost) : 1);
		}
		fall.upto = fall.tupto = down * down;
		fall.on = fall.ton = never ? 0 : 0.5 * lands;
		this.speaks = on > 0.4 ? of : -1;
		this.sits = shows > 0.4 && down >= 1;
		this.down = this.landed(still);
	}
	/** over the dots of a year and of those beside it: where its number stands */
	private named(bin: number) {
		const { box, over, small } = this, most = Math.max(over[bin], bin ? over[bin - 1] : 0, bin < YEARS - 1 ? over[bin + 1] : 0);
		return box.base - Math.ceil(most / box.across) * box.pitch - (small ? 21 : 27);
	}
	/** how far down a phone's words on the money not yet back are, which it passes behind */
	private owed = 0;
	/** who the words speak of, and whether its dot has come down */
	private speaks = -1;
	private sits = false;
	live(dt: number, still: boolean) {
		const { small, v } = this;
		this.t += still ? 0 : dt;
		const { t } = this, { face, wall } = this, from = (still ? (v ? face[1].tx[6] : wall.x + 1) : face[1].on > 0.02 ? face[1].x[6] : wall.x + 1) + 2, left = passes(clamp((from - 3 - this.wall.x) / this.wall.k, 0, THICKEST)) / passes(0);
		for (const { line: l, y, k } of this.wisps) {
			const long = (small ? 5 : 9) + (this.wall.reach - (small ? 5 : 9)) * (0.16 + 0.84 * left) * (0.62 + 0.38 * k), n = l.n - 1;
			for (let i = 0; i <= n; i++) {
				const u = i / n;
				l.x[i] = l.tx[i] = from + long * u;
				l.y[i] = l.ty[i] = y - long * 0.3 * u * u + (small ? 1.8 : 4) * u * Math.sin(t * (1.1 + 0.7 * k) + k * 30 - u * 5);
				l.a[i] = (1 - u) ** 1.1 * (0.62 + 0.38 * Math.sin(u * 7 - t * 3 * (0.7 + k) + k * 20));
			}
		}
		this.tell(dt, still);
	}
	hit(x: number, y: number) {
		return this.fans.hit(x, y);
	}
	labels(): Label[] {
		const { small, wide, box, wall, v, px, py } = this, out: Label[] = [], x = box.x0 + (small ? 6 : 10), lh = small ? 17 : 19;
		out.push({ key: 'even', x: small ? box.x0 - 3 : x, y: py(0) - (small ? 23 : 28), text: 'even', kind: 'name' });
		for (let y = 0; y <= YEARS; y += small ? 10 : 5) out.push({ key: `y${y}`, x: px(y), y: box.base + 13, text: `y${y}`, kind: 'mark', at: 'middle' });
		const edge = wall.x + v * wall.k;
		out.push({ key: 'leak', x: edge + (small ? 8 : 12), y: wall.top + (small ? 6 : 14), text: 'leak', kind: 'mark', tone: 'red' });
		if (!small || !v) out.push({ key: 'brick', x: this.knob!.x - 1, y: wall.top - (small ? 14 : 24), text: 'brick', kind: 'mark' });
		if (v) {
			out.push({ key: 'wool', x: small ? wall.x : Math.max(wall.x, this.knob!.x + 56), y: wall.top - (small ? 14 : 24), text: 'wool', kind: 'mark', tone: 'warm' });
			// in the corner between the line and what goes down from it, or where that is too narrow under it
			out.push({ key: 'cost', x, y: small ? py(-costs(v)) + 3 : py(0) + 8, text: 'cost', kind: 'mark', tone: 'cold' });
			// beside the threads, over them and under them
			const over = small ? (v < 30 ? 18.5 : 12) : 13.5, low = py(this.edge(v, small ? 11 : 4.6, false)) + (small ? 7 : 9);
			out.push({ key: 'left', x: px(over), y: Math.min(py(0) - (small ? (v < 30 ? 23 : 42) : 28), py(this.edge(v, over, true)) - (small ? 24 : 28)), text: 'left', kind: small ? 'mark' : 'name', at: 'end', tone: 'warm' });
			// before the first of them come down; on a phone it stands where they do, and waits for them
			this.owed = small ? (v < 60 ? Math.max(low, py(-costs(v)) + 20) : low) : 0;
			if (!small) out.push({ key: 'owed', x: px(7.7), y: low, text: 'owed', kind: 'name', at: 'end', tone: 'cold' });
			if (small) out.push({ key: 'each', x: this.knob!.x, y: box.base + 34, text: 'each', kind: 'mark', tone: 'warm' });
			else out.push({ key: 'when', x, y: box.base - 2 * lh - 5, text: 'when', kind: 'mark', tone: 'warm' }, { key: 'one', x, y: box.base - lh - 5, text: 'one', kind: 'mark' });
		} else out.push({ key: 'ahead', x: px(small ? 6 : 8.5), y: py(this.edge(BEST, small ? 6 : 8.5, false)) + (small ? 7 : 9), text: 'ahead', kind: small ? 'mark' : 'name' });
		// what a future is made of
		this.lots.rows.forEach(({ y, h }, i) => out.push({ key: `lot${i}`, x: wide ? this.right - box.col : this.knob!.x, y: wide ? y - 21 : y + h / 2 - (small ? 9 : 19), text: `lot${i}`, kind: 'mark' }));
		if (wide) {
			const x = this.right - box.col, [{ y }] = this.lots.rows;
			out.push({ key: 'made', x, y: y - 51, text: 'made', kind: 'name' });
			out.push({ key: 'z0', x, y: box.base + 13, text: 'y0', kind: 'mark' }, { key: 'z20', x: x + box.col, y: box.base + 13, text: 'y20', kind: 'mark', at: 'end' });
		}
		const [lo, hi] = this.level;
		if (!small) out.push({ key: 'odds', x: this.knob!.x, y: this.fans.foot, text: 'odds', kind: 'mark', tone: 'quiet' });
		return [...out, ...this.fans.labels((mm) => mm >= lo && mm <= hi), ...this.gains.flatMap((g) => g.labels())];
	}
	private told: Label[] = [];
	private was = -2;
	/** the words over those that never get there: once the dots that fall through that place are down */
	private get aside() {
		const { small, box, knob, v } = this, n = CASES - this.of(v).pays;
		return { key: 'never', x: small ? knob!.x + knob!.w : box.x1 + box.gap - box.pitch * 0.3, y: box.base - Math.ceil(n / box.aside) * this.close - (small ? 40 : 44), text: 'never', w: small ? 58 : 66, kind: 'mark', at: small ? 'end' : 'start', tone: 'cold' } as const;
	}
	/** whether they have come down since they set out */
	private down = false;
	private landed(still: boolean) {
		if (!this.v || (this.front < YEARS && !still)) return false;
		if (this.down || still) return true;
		const { back } = this.of(this.v), under = this.aside.y + (this.small ? 34 : 38);
		return this.piled.every((i, j) => back[j] < Infinity || this.dots.y[i] > under);
	}
	along(): Label[] {
		// what the one that is lit brings, and the year it breaks even once its dot is down
		const { speaks: of, v, sits, small, wide } = this, now = (of + 1) * 1000 + v + (sits ? 0.5 : 0) + (this.down ? 0.25 : 0);
		if (now === this.was) return this.told;
		this.was = now;
		this.told = this.down ? [this.aside] : [];
		if (this.down && small) this.told.push({ key: 'owed', x: this.px(18.5), y: this.owed, text: 'owed', kind: 'mark', at: 'end', tone: 'cold' });
		if (of < 0) return this.told;
		if (!small)
			Lots.says(of).forEach((text, r) => {
				const { y, h } = this.lots.rows[r];
				this.told.push(wide ? { key: `say${r}`, x: this.right, y: y - 23, text, kind: 'name', at: 'end' } : { key: `say${r}`, x: this.knob!.x, y: y + h / 2 - 1, text, kind: 'name' });
			});
		const back = this.of(v).back[of];
		if (sits && back < Infinity) {
			this.told.push({ key: 'back', x: Math.min(this.stand[2 * of], this.box.x1 - 16), y: this.named(Math.floor(back)), text: `back${Math.floor(back) + 1}`, kind: small ? 'mark' : 'name', at: 'middle' });
		}
		return this.told;
	}
	numbers(): Numbers {
		const { v } = this, f = this.of(v), [lo, hi] = this.level, out: Numbers = {
			v,
			best: BEST,
			most: this.of(BEST).pays,
			lo,
			hi,
			least: this.least,
			leak: Math.round((100 * passes(v)) / passes(0)),
			pays: f.pays,
			net: Math.floor(f.mid / 10) * 10,
			cost: Math.round(costs(v) / 10) * 10,
			/** what the work costs and what it saves against the thickness that does best, % */
			dear: Math.round((100 * costs(v)) / costs(BEST)),
			spares: Math.round((100 * saves(v)) / saves(BEST))
		};
		for (let mm = 0; mm <= THICKEST; mm += 10) out[`p${mm}`] = this.of(mm).pays;
		return out;
	}
}
