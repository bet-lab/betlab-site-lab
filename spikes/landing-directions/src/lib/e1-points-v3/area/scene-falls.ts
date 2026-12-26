// The same warm room three times, warmed by a gas boiler, by an electric heater and by a heat pump. What goes in hangs
// over each from one height, a thread for each part of usefulness; down goes the grade of the heat, from the gas and the
// electricity by the flame, the wire and the water to the room, and under it lies the air out of doors, which is of no
// use. Where a part is used up its thread ends in a red dot: for the higher grades have nothing else to do on their way
// down, as many are left at a height as it is high, and the ends lie on one curve. The heat pump lets its few down to
// lift heat out of the air instead. Seven of each reach the room. The reader sets how warm the water is; over the
// control stands what the heat pump then takes. One thread at a time is told from its beginning to its end.
import { AMBER, cells, GLOW, RED } from './build.js';
import { coil, Flames } from './falls-fire.js';
import { each } from './falls-folk.js';
import { Minis } from './falls-minis.js';
import { Unit } from './falls-unit.js';
import { falls, GRADE, grade, type Fall, type Three } from './falls.js';
import type { Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { rich, tint, type RGB } from './stipple.js';

const LINE: RGB = [158, 174, 198], AIR: RGB = [98, 158, 226];
const SILK: RGB = rich([214, 222, 236], 1.25), WARM = tint(AMBER, GLOW, 0.1), SPARK = tint(RED, GLOW, 0.12);
/** the most threads each of the three can have, and how many of them reach the room */
const MOST = [107, 100, 46], REACH = 7;
/** °C: the water at its coolest and at its hottest, that of old radiators and that of a warm floor */
const LEAST = 30, HOT = 70, OLD = 60, WARMED = 35;
/** the points of a thread and of its red end */
const POINTS = 26, ENDS = 7;
/** How the grades are spread over the height: under 1 the low ones, which lie close together, are given more of it. */
const SPREAD = 0.62;
const BOILER = 0, HEATER = 1, PUMP = 2;
/** the first time they come down: when each of the three begins (s), and how long the longest takes */
const BEGINS = [0.15, 0.6, 1.05], COMES = 1.7;
/** the one that is told: how long it takes to its end, how long it stays lit and how long until the next (s); and which
 *  they are: of which of the three, where on its way it ends, and how far from the last that does */
const DOWN = 1.15, STAYS = 2.8, NEXT = 3.15;
const TOLD: readonly (readonly [fall: number, stage: number, share: number])[] = [[0, 1, 0.55], [2, 0, 0.6], [1, 1, 0.45], [0, 3, 0.4], [0, 0, 0.5], [2, 2, 0.6], [1, 0, 0.4], [0, 2, 0.5]];

type Thread = { line: Stroke; tail: Stroke; dot: number; halo: number; x: number; k: number; off: number; there: boolean; on: boolean };
type One = { x: number; threads: Thread[]; cap: Stroke };

export class Falls extends Scene {
	readonly range = { min: LEAST, max: HOT, step: 1, press: 5, start: OLD + 1, rest: WARMED, time: 3.6, stops: [[OLD, 8.5], [WARMED, 0]] as [number, number][], marks: [30, 40, 50, 60, 70], middle: true };
	private small = false;
	private wide = false;
	/** whether there is room for the names of the places beside their numbers */
	private roomy = false;
	/** whether there is room for how hot the flame is */
	private named = true;
	/** px: how large the numbers over them are set */
	private big = 38;
	private t = 0;
	/** px: the edges of the page; the height they hang from and that where the grades begin, the room's, its floor's */
	private box = { left: 0, right: 0, top: 0, from: 0, room: 0, floor: 0, pitch: 1 };
	private three: One[] = [];
	private water: Stroke[] = [];
	private readonly unit = new Unit();
	private readonly flames = new Flames();
	private readonly minis = new Minis();
	private now: Three = falls(WARMED);
	/** They come down for the first time as the control first moves, by itself or not: until then only what is around them
	 *  is there; and how long since they began to. */
	private waits = true;
	private since = 0;
	private lit!: { line: Stroke; haze: Stroke; head: number; ring: number };
	/** how far down the thread begins that says what they all are */
	private key = 0;
	private turn = 0;
	private age = 0;
	private calm = 0;
	/** how high up a grade is */
	private readonly gy = (q: number) => this.box.room - (this.box.room - this.box.from) * clamp((q - GRADE.room) / (100 - GRADE.room)) ** SPREAD;
	/** of one of the three, what is left after each place, and the grades of those places */
	private of(f: number): readonly [Fall, readonly number[]] {
		const { now, v } = this, { full, flame, wire, room } = GRADE, w = grade(v);
		return f === BOILER ? [now.boiler, [full, flame, w, room]] : f === HEATER ? [now.heater, [full, wire, room]] : [now.pump, [full, w, room]];
	}

	lay(w: number, pad: number, small: boolean, tall: number) {
		const s = this.dots, { ink } = this, inner = w - 2 * pad, end = pad + inner, wide = !small && inner >= 1080, next = seeded(23);
		s.clear();
		ink.clear();
		this.flock.clear();
		// the words at the left, and what stands there beside the first of the three
		const col = wide ? clamp(inner * 0.298, 330, 480) : 0, left = pad + (wide ? col + 40 : small ? 0 : 98), F = end - left;
		// after the last of the three there is room for the words of what the heat pump uses up, however many threads it has
		const gaps = small ? [18, 24, 10] : [0.066 * F, 0.07 * F, Math.max(0.135 * F, wide && F > 860 ? 128 : 86)];
		const mini = small ? 34 : wide ? clamp(tall * 0.08, 52, 72) : 54, band = mini + (small ? 116 : 78), side = wide ? 250 : 214;
		const pitch = (F - gaps[0] - gaps[1] - gaps[2]) / (MOST[0] + MOST[1] + MOST[2]), top = small ? 96 : 104;
		// what is new is not down yet, and its words are placed anew
		Object.assign(this, { small, wide, roomy: wide && pitch > 2.5, was: '', since: 0, big: clamp(w * 0.026, 22, 38) });
		const under = small ? 54 : 40, people = small ? 98 : wide ? clamp(tall * 0.155, 100, 130) : 108;
		this.heading = wide ? { x: pad, y: -6, w: col, size: Math.round(clamp(Math.min(col / 8.7, tall * 0.07), 34, 60)) } : null;
		// on a wide window it fills what there is, but never so that it could not be read, or the words at its left had no room
		const words = wide ? this.measure(this.heading!) + 26 : 0, floor = wide ? Math.max(tall - band - 12 - under, top + 26 + 220 + people, words + 40 + people) : top + 26 + (small ? 344 : 310) + people;
		const x0 = left, x1 = x0 + MOST[0] * pitch + gaps[0], x2 = x1 + MOST[1] * pitch + gaps[1], w0 = wide ? pad : 0;
		// on the narrowest phones how hot the flame is stands only in the sentence: beside the threads it would run into them
		this.named = !small || x1 - 54 - x0 - falls(HOT).boiler[1] * pitch > 1.5;
		this.box = { left: pad, right: end, top, from: top + 26, room: floor - people, floor, pitch };
		const { gy } = this;

		// the floor of the three rooms, the level of their warmth over the heads, and the air out of doors under it
		ink.rule([[w0, floor], [wide ? end : w, floor]], LINE, 0.55);
		ink.rule([[small ? 0 : x0 - (wide ? 104 : 98), floor - people], [small ? w : end, floor - people]], LINE, 0.2);
		cells(w0, floor + 4, wide ? end : w, floor + under, small ? 6 : 7, 5, (x, y, k, q) => s.put(x, y, 0.7 + 0.5 * k, AIR, (0.1 + 0.34 * q) * smooth((y - floor) / 8) * (1 - 0.85 * smooth((y - floor) / under)), q, 5));
		// what comes in: gas for the one, electricity for the two others
		ink.rule([[x0, 22], [x0 + MOST[0] * pitch, 22]], LINE, 0.45);
		ink.rule([[x1, 22], [end, 22]], LINE, 0.45);

		this.flames.lay(ink, x0, gy(GRADE.flame) + (small ? 6 : 9), 64 * pitch, small ? 9 : 11, small ? 21 : 38 * clamp(pitch / 2.4, 0.8, 1.2));
		coil(ink, x1, gy(GRADE.wire), 65 * pitch, small ? 4.4 : 8 * clamp(pitch / 2.4, 0.8, 1.2));
		const by = small ? 36 : 74;
		this.three = [x0, x1, x2].map((x, f) => {
			const cap = ink.stroke(2, GLOW, small ? 1.5 : 2);
			const threads = Array.from({ length: MOST[f] }, (_, i): Thread => {
				const warm = i < REACH, k = next(), line = ink.stroke(POINTS, warm ? WARM : SILK, small ? (warm ? 0.9 : 0.6) : warm ? 1.5 : 1), tail = ink.stroke(ENDS, RED, small ? 0.8 : 1.2);
				for (let j = 0; j < ENDS; j++) tail.a[j] = (j / (ENDS - 1)) ** 2;
				return { line, tail, x: x + (i + 0.5) * pitch, k, off: (small ? 8 : 11) * (((i * 0.618034) % 1) - 0.5), there: false, on: false, dot: s.put(0, 0, small ? (warm ? 1.2 : 1.05) : warm ? 2.2 : 1.8, warm ? GLOW : SPARK, 0, k, 5), halo: s.put(0, 0, 12.5, warm ? AMBER : RED, 0, k, 5) };
			});
			// the one who lives there, in the light of the warmth
			const px = x + by, m = (people - 14) / 1.75;
			s.put(px - 10, floor - 0.42 * people, small ? 54 : 74, AMBER, 0.2, 0.5, 3);
			each(f, (mx, my, tone) => s.put(px + mx * m, floor - 1 - my * m, (small ? 0.42 : 0.62) + (small ? 0.36 : 0.5) * tone, tint([150, 164, 188], tint(GLOW, AMBER, 0.35), clamp(tone * 1.1 - 0.05)), 0.3 + 0.65 * tone, tone, 5));
			return { x, threads, cap };
		});
		this.water = [0, 1].map(() => ink.stroke(2, WARM, 1.6));
		if (small) this.unit.lay(s, ink, x2 + MOST[PUMP] * pitch + 1, MOST[PUMP] * pitch + 7, true, 62, floor + 20, 4.4);
		else this.unit.lay(s, ink, x2 - 10, 16 + MOST[PUMP] * pitch, false, clamp(pitch * 44, 92, 124), floor + 24, 5.6);

		if (wide) {
			// what a thread is, and what its end
			const from = Math.max(words, floor - people - 130), to = floor - 64;
			this.key = from;
			const line = (x: number, y: number, c: RGB, w: number) => ink.rule(Array.from({ length: 15 }, (_, i) => [x, mix(from, y, i / 14)]), c, 0.95, w);
			const l = line(pad + 4, to, SILK, 1.3), r = line(pad + 4, to, RED, 1.5), o = line(pad + 16, floor, WARM, 1.7);
			for (let i = 0; i < 15; i++) {
				l.a[i] = o.a[i] = smooth(i / 5);
				r.a[i] = clamp((i - 8) / 6) ** 2;
			}
			s.put(pad + 4, to, 2.3, SPARK, 1);
			s.put(pad + 4, to, 13, RED, 0.34);
			s.put(pad + 16, floor - 1, 2.4, GLOW, 1);
			s.put(pad + 16, floor - 1, 13, AMBER, 0.34);
		}
		this.lit = { line: ink.stroke(POINTS, GLOW, small ? 1.4 : 2), haze: ink.stroke(POINTS, AMBER, small ? 9 : 13), head: s.put(0, 0, small ? 1.9 : 2.6, GLOW, 0, 0.5, 60), ring: s.put(0, 0, 20, RED, 0, 0.5, 60) };

		const y = floor + under + (wide ? 12 : small ? 56 : 44), n = (HOT - LEAST) / 5, fits = small ? 0.8 : 0.62;
		if (small) {
			const inset = 24;
			this.rail = { x: pad + inset, w: inner - 2 * inset };
			this.minis.lay(ink, this.rail.x, y + 44, this.rail.w, mini, ((this.rail.w / n) * fits) / 46, LEAST, HOT, 5);
			this.knob = { x: pad, y, w: inner, h: band, inset };
		} else {
			const line = (inner - side) / (1 + fits / 2 / n);
			this.rail = { x: pad + side, w: line };
			this.minis.lay(ink, this.rail.x, y, line, mini, Math.min(1.75, ((line / n) * fits) / 46), LEAST, HOT, 5);
			this.knob = { x: pad, y, w: side + line, h: band, side };
		}
		this.height = y + band;
	}

	aim(v: number) {
		if (v !== this.v) this.calm = 0;
		if (v !== this.range.start) this.waits = false;
		this.v = v;
		this.now = falls(v);
		const { box, gy } = this, { top, floor, pitch } = box, s = this.dots, wy = gy(grade(v));
		this.three.forEach(({ threads, cap, x }, f) => {
			const [n, q] = this.of(f);
			cap.to(0, x - 1, top);
			cap.to(1, x + n[0] * pitch + 1, top);
			cap.ton = 0.9;
			threads.forEach((t, i) => {
				const was = t.on;
				t.on = i < n[0];
				if (!t.on) {
					t.line.ton = t.tail.ton = s.ta[t.dot] = s.ta[t.halo] = 0;
					return;
				}
				let y = floor;
				if (i >= REACH) {
					const at = n.findLastIndex((m) => i < m), of = (i - n[at + 1] + 0.5) / (n[at] - n[at + 1]);
					// the heat pump lets all of its threads down to itself
					y = f === PUMP && !at ? wy - (this.small ? 9 : 14) - (this.unit.high - (this.small ? 18 : 30)) * of : gy(mix(q[at + 1], q[at], of)) + t.off * smooth(of * 4);
				}
				t.line.way((u) => [t.x, mix(top, y, u)]);
				t.line.ton = i < REACH ? 0.95 : 0.66;
				t.tail.way((u) => [t.x, Math.max(top, y - (this.small ? 34 : 46) * (1 - u))]);
				s.tx[t.dot] = s.tx[t.halo] = t.x;
				s.ty[t.dot] = s.ty[t.halo] = y - (i < REACH ? 1 : 0);
				if (!was && t.there) t.line.upto = 0;
				if (t.there) this.land(t, i);
			});
		});
		[this.three[0], this.three[PUMP]].forEach(({ x }, j) => {
			this.water[j].to(0, x - 4, wy);
			this.water[j].to(1, x + this.of(BOILER)[0][2] * pitch + (this.small ? 6 : 14), wy);
			this.water[j].ton = 1;
		});
		this.unit.aim(s, wy);
		this.minis.aim(v);
	}
	/** its end is there to be seen */
	private land(t: Thread, i: number) {
		const s = this.dots, warm = i < REACH;
		t.there = true;
		t.line.tupto = 1;
		t.tail.ton = warm ? 0 : 0.85;
		s.ta[t.dot] = 1;
		s.ta[t.halo] = warm ? 0.22 : 0.1;
	}
	/** the first time: from the height they hang from they come down, the long ones for longer, each a little after its own time */
	private fall(dt: number): boolean {
		const last = BEGINS[2] + COMES + 0.7;
		if (this.since >= last || this.waits) return false;
		this.since = Math.min(last, this.since + dt);
		const { top, floor } = this.box, s = this.dots;
		this.three.forEach(({ threads }, f) =>
			threads.forEach((t, i) => {
				if (t.there) return;
				const u = clamp((this.since - BEGINS[f] - 0.45 * t.k) / COMES), head = top + (floor - top) * u * (0.35 + 0.65 * u), y = t.line.ty[POINTS - 1];
				if (head < y - 0.5) {
					t.line.upto = t.line.tupto = clamp((head - top) / (y - top));
					return;
				}
				if (!t.on) t.there = true;
				else {
					this.land(t, i);
					// it lands with a spark
					s.a[t.halo] = 0.8;
				}
			})
		);
		return this.since < last;
	}
	go(dt: number): boolean {
		const far = super.go(dt);
		return this.fall(dt) || far;
	}
	arrive() {
		super.arrive();
		if (this.fall(99)) super.arrive();
		super.arrive();
	}
	/** one at a time: its light goes down it, and where it ends that is said */
	private speaks = '';
	private tell(dt: number, still: boolean, whole: boolean) {
		const s = this.dots, { lit } = this, ready = still || this.since >= BEGINS[2] + COMES + 0.7;
		this.calm += dt;
		this.age = ready ? this.age + dt : 0;
		if (this.age > STAYS && this.calm < 0.7) this.age = STAYS;
		if (this.age > NEXT) {
			this.age = 0;
			this.turn = (this.turn + 1) % TOLD.length;
		}
		const [f, at, share] = TOLD[this.turn], [n] = this.of(f), i = Math.floor(mix(n[at + 1] ?? 0, n[at], share)), t = this.three[f].threads[i], warm = i < REACH;
		const age = whole ? STAYS : this.age, on = ready ? smooth(age / 0.15) * (1 - smooth((age - STAYS) / (NEXT - STAYS))) : 0, u = clamp(age / DOWN) ** 1.35, y = mix(this.box.top, whole ? t.line.ty[POINTS - 1] : t.line.y[POINTS - 1], u);
		for (const l of [lit.line, lit.haze]) {
			for (let j = 0; j < POINTS; j++) {
				l.x[j] = l.tx[j] = t.x;
				l.y[j] = l.ty[j] = mix(this.box.top, y, j / (POINTS - 1));
				l.a[j] = 0.25 + 0.75 * (j / (POINTS - 1)) ** 2;
			}
			l.on = l.ton = (l.w > 6 ? 0.34 : 1) * on;
		}
		s.set(lit.head, t.x, y, on);
		const hit = clamp((age - DOWN) / 0.7);
		s.ink(lit.ring, warm ? AMBER : RED, 0);
		s.r[lit.ring] = s.tr[lit.ring] = 14 + 16 * smooth(hit);
		s.set(lit.ring, t.x, y, on * (hit > 0 ? 0.95 - 0.4 * hit : 0.4));
		this.speaks = on > 0.4 && age > DOWN ? (at === n.length - 1 ? `reach${f}` : `used${f}${at}T`) : '';
	}
	live(dt: number, still: boolean, soon = dt) {
		this.t += still ? 0 : dt;
		const { t, box, dots: s } = this;
		for (const { threads } of this.three)
			for (const { line: l, k } of threads) {
				if (l.on < 0.01 && l.ton < 0.01) continue;
				// light runs down it
				for (let j = 0; j < POINTS; j++) {
					const u = (l.y[j] - box.top) * 0.0052 - t * 0.42 + k * 7, f = u - Math.floor(u), g = f * f;
					l.a[j] = 0.38 + 0.25 * k + 0.72 * g * g * f;
				}
			}
		this.flames.live(t);
		this.unit.live(s, t, this.now.fetched, still);
		// in a picture that has been stopped the one it tells of is there as a whole
		this.tell(dt, still, still || soon > dt);
	}
	hit(x: number, y: number) {
		return this.minis.hit(x, y);
	}
	/** how far across the threads of one reach at a height */
	private reach(f: number, y: number) {
		const { room, from, pitch } = this.box, [n, q] = this.of(f), g = GRADE.room + (100 - GRADE.room) * clamp((room - y) / (room - from)) ** (1 / SPREAD), at = Math.max(0, q.findLastIndex((v) => v >= g));
		return this.three[f].x + pitch * mix(n[at + 1] ?? REACH, n[at], (g - (q[at + 1] ?? 0)) / (q[at] - (q[at + 1] ?? 0)));
	}
	/** the words that stand there from the beginning */
	labels(): Label[] {
		const { floor, room, pitch, left, right } = this.box, { now, v, gy, wide, roomy, small, unit, three } = this, out: Label[] = [], x = three.map((o) => o.x), wy = gy(grade(v)), fy = gy(GRADE.flame), hy = gy(GRADE.wire);
		out.push({ key: 'gas', x: x[0], y: -4, text: 'gas', kind: 'name' }, { key: 'power', x: x[1], y: -4, text: 'power', kind: 'name' });
		x.forEach((at, f) => {
			out.push({ key: `by${f}`, x: at, y: 30, text: `by${f}`, kind: 'mark' }, { key: `in${f}`, x: at - 1, y: small ? 55 : 53, text: `in${f}`, kind: 'big', tone: f === PUMP ? 'warm' : undefined });
			if (!small) out.push({ key: `what${f}`, x: at + `${this.of(f)[0][0]}`.length * 0.57 * this.big + 14, y: 54, text: f === PUMP ? 'less' : 'goes', kind: 'mark', w: 128, tone: f === PUMP ? 'warm' : undefined });
		});
		// how hot it is where: on a narrow window the picture says of what
		const line = small ? 3 : -11, beside = small ? 6 : 14;
		if (this.named) out.push({ key: 'flame', x: Math.min(this.reach(BOILER, fy + line + 2) + beside, small ? x[HEATER] - 54 : Infinity), y: fy + line, text: roomy ? 'flame' : 'hotF', kind: 'mark', tone: 'warm' });
		out.push({ key: 'coil', x: this.reach(HEATER, hy + line + 2) + beside, y: hy + line, text: roomy ? 'coil' : 'hotW', kind: 'mark', tone: 'warm' });
		out.push({ key: 'level0', x: x[BOILER] + now.boiler[2] * pitch + (small ? 14 : 22), y: wy - 10, text: 'level', kind: 'mark', tone: 'warm' });
		if (!small) out.push({ key: 'level2', x: x[PUMP] - 18, y: wy - 10, text: 'level', kind: 'mark', at: 'end', tone: 'warm' });
		out.push(small ? { key: 'level', x: x[0] + 54, y: room + 5, text: x[HEATER] - x[0] < 130 ? 'warm' : 'room', kind: 'mark' } : { key: 'level', x: x[0] - (wide ? 104 : 98), y: room - 22, text: 'room', kind: 'mark' });
		out.push({ key: 'out', x: left, y: floor + 11, text: 'out', kind: 'mark', tone: 'cold' }, { key: 'fetched', x: small ? right : unit.fan[0] - 4, y: floor + (small ? 31 : 11), text: 'fetched', kind: 'mark', at: 'end', tone: 'cold' });
		if (wide) out.push({ key: 'one', x: left + 32, y: this.key + 2, text: 'one', kind: 'mark' }, { key: 'ends', x: left + 32, y: floor - 73, text: 'ends', kind: 'mark', tone: 'red' }, { key: 'lands', x: left + 32, y: floor - 27, text: 'lands', kind: 'mark', tone: 'warm' });
		else {
			const y = floor + (small ? 58 : 46);
			out.push({ key: 'one', x: left, y, text: 'one', kind: 'mark' }, { key: 'ends', x: small ? left : (left + right) / 2, y: small ? y + 20 : y, text: 'ends', kind: 'mark', tone: 'red' }, { key: 'lands', x: right, y: small ? y + 20 : y, text: 'lands', kind: 'mark', at: 'end', tone: 'warm' });
		}
		if (!small) out.push({ key: 'takes', x: left, y: this.minis.foot, text: 'takes', kind: 'mark', tone: 'quiet' });
		return [...out, ...this.minis.labels()];
	}
	/** how many end at a place, each beside its red dots and with the name of the place, and how many get to the room */
	private counts(f: number, at: number): Label[] {
		const { floor, pitch } = this.box, { v, gy, roomy, small, unit, three } = this, x = three[f].x, [n] = this.of(f), wy = gy(grade(v)), key = `used${f}${at}`, many = n[at] - (n[at + 1] ?? 0);
		if (at === n.length - 1) {
			const seven = { key: `seven${f}`, text: 'seven', kind: 'mid', tone: 'warm' } as const, reach = { key: `reach${f}`, text: 'reach', kind: 'mark' } as const;
			if (!small) return [{ ...seven, x: x - 10, y: floor - 62, at: 'end' }, { ...reach, x: x - 10, y: floor - 30, at: 'end' }];
			return [{ ...seven, x: x + 54, y: floor - 68 }, ...(f === BOILER ? [{ ...reach, x: x + 54, y: floor - 43, w: 64 }] : [])];
		}
		const count = (x: number, y: number, big: boolean): Label[] => {
			const N: Label = { key: `${key}N`, x, y, text: `${key}N`, kind: big ? 'mid' : 'mark', tone: 'red' }, T: Label = { key: `${key}T`, x, y, text: `${key}T`, kind: 'mark' };
			// the name of the place under its number where there is no room beside it, and where it is a small one none
			if (!roomy && big) return [N, { ...T, y: y + 25, w: Math.min(small ? 70 : 100, (three[f + 1]?.x ?? Infinity) - x - (small ? 0 : 4)) }];
			return roomy || (!small && at === 2) ? [N, { ...T, x: x + (big ? (many < 20 ? 33 : 40) : many < 10 ? 16 : 23), y: big ? y + 7 : y }] : [N];
		};
		const beside = small ? 8 : 14, hot = gy(f === BOILER ? GRADE.flame : GRADE.wire), last = at === n.length - 2, up = small ? 19 : 32;
		if (f === PUMP) {
			if (at) return [];
			// (in the corner of the machine, under the ends of its threads, which come down closer to it the narrower the phone)
			return small ? [{ key: `${key}N`, x: x + MOST[PUMP] * pitch - 1.5, y: wy - 20, text: `${key}N`, kind: 'mark', at: 'end', tone: 'red' }] : count(x + n[0] * pitch + 14, wy - unit.high - (roomy ? 38 : 52), true);
		}
		// (its words end well before the next of the three)
		if (!at) return count(this.reach(f, hot - up) + beside - (roomy ? 3 : 0), hot - up, false);
		if (f === BOILER && last) return count(x + n[2] * pitch + (small ? 14 : 22), wy + 12, false);
		// where most of them end, half way between the two; on a phone over the heat pump
		const mid = mix(gy(GRADE.flame), wy, 0.4), y = small ? (f === HEATER ? Math.min(mix(hot, wy, 0.4), hot + 34) : mid) : roomy ? mid : Math.min(mid, wy - 82);
		return count(this.reach(f, y) + beside + 2, y, true);
	}
	private told: Label[] = [];
	private was = '';
	/** a count is there once all it counts have come down; that of the one that is told lights up */
	along(): Label[] {
		const there: [number, number][] = [];
		this.three.forEach(({ threads }, f) => {
			const [n] = this.of(f);
			for (let at = 0; at < n.length; at++) if (threads[n[at + 1] ?? 0].there && threads[n[at] - 1].there) there.push([f, at]);
		});
		const now = `${this.speaks} ${this.v} ${there.length}`;
		if (now === this.was) return this.told;
		this.was = now;
		return (this.told = there.flatMap(([f, at]) => this.counts(f, at)).map((l) => (l.key === this.speaks ? { ...l, tone: l.text === 'reach' ? 'warm' : 'red' } : l)));
	}
	numbers(): Numbers {
		const { v } = this, f = falls(v), out: Numbers = { v, boiler: f.boiler[0], heater: f.heater[0], pump: f.pump[0], fetched: f.fetched, less: Math.round(100 * (1 - f.pump[0] / f.boiler[0])) };
		[f.boiler, f.heater, f.pump].forEach((n, i) => n.forEach((m, j) => (out[`u${i}${j}`] = m - (n[j + 1] ?? 0))));
		for (let t = LEAST; t <= HOT; t += 5) out[`p${t}`] = falls(t).pump[0];
		return out;
	}
}
