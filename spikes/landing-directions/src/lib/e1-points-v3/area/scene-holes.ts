// How much has to be drilled to heat a hospital from the ground? The sky and the ground from the front, and in the sky a
// chain of three that a hundred threads run through, one for each ground that is still possible. First the test: out of
// the first hole rises the warmth of the water that goes round in it, white dots as far as it has been measured, and from
// the last of them the threads, the ways it could go on. Then what the test is made for: every thread crosses a scale at
// how well its ground carries heat, the hotter its water the poorer. And then what hangs on it: every thread bends down
// to where the length ends that its ground takes, and leaves a dot there. The dots heap up where the threads lie close,
// and that heap, with the curve over it, is the probability density of the length: low and wide before the test, high and
// narrow after it.
//
// Two of the threads stand out, and each ends in a length that is measured off under the holes. The white one is the best
// guess. It comes down behind the top of the heap, and close to half of the hundred, in blue, need more than that. The
// amber one has 95 of them before it, or 99, as the reader wants it: so many holes are drilled. What lies between the two,
// blue as well, is drilled only because nobody can be sure, and that is what the test makes smaller.
import { AMBER, GLOW } from './build.js';
import { many } from './futures-fans.js';
import { Gain } from './gain.js';
import { Bells } from './holes-bells.js';
import { DEEP, GOOD, GROUNDS, GUESSED, HOURS, hours, METRE, MOST, OURS, POOR, read, takes, water } from './holes.js';
import { Ground } from './holes-ground.js';
import type { Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { rich, tint, type RGB } from './stipple.js';

const LINE: RGB = [158, 174, 198];
/** what the best guess is enough for, what it is not, and what is not even taken care of by what is drilled */
const OWN = tint(AMBER, GLOW, 0.14), OWE: RGB = [98, 146, 212], LOST = tint(LINE, OWE, 0.3);
const OWN_THREAD = rich(OWN, 1.45), OWE_THREAD = rich(OWE, 1.3);
/** the two that stand out */
const GUESS = GLOW, SAFE = tint(AMBER, GLOW, 0.3);
/** the points of a thread: through the three days, over to the scale, round in a bow, and straight down on the heap; of the
 *  two, on to the ground, to the end of the last hole and to the line under it */
const UP = 28, OVER = 11, BOW = 19, FALL = 5, POINTS = UP + OVER + BOW + FALL, ON = 3;
/** the one it crosses the scale with */
const CROSS = UP + OVER - 1;
/** the hours its first points stand at: close together where it rises steeply */
const WHEN = Array.from({ length: UP }, (_, i) => HOURS * (i / (UP - 1)) ** 2);
/** the points of the curve over the heap: the grounds they stand for, the best first */
const BRIM = 260, GROUND = Array.from({ length: BRIM }, (_, i) => mix(GOOD, POOR, i / (BRIM - 1)));
/** °C at the ground line and at the upper end of the scale */
const LOW = 14, HIGH = 35;
/** how long the threads take to come out of the hole the first time, and the holes to be drilled after that (s) */
const FIRST = 3.6, DRILLS = 1.1;
/** how far they are on their way when they have come over the scale */
const OVERS = 0.7;
/** how long the light takes along one of the two, how long it stays at the end, how long until it runs along the other (s) */
const RUNS = 2, STAYS = 3.4, NEXT = 3.9;
/** the best and the poorest of the hundred */
const BEST = 0, POOREST = GROUNDS - 1;

export class Holes extends Scene {
	readonly range = { min: 0, max: HOURS, step: 1, start: 0, rest: HOURS, time: 11, stops: [[0, 9], [24, 4], [HOURS, 0]] as [number, number][], marks: [0, 24, 48, 72], middle: true };
	/** of how many of the hundred what is drilled has to be enough for */
	override readonly picks = ['sure95', 'sure99'];
	private readonly gains = [new Gain('extra', OWE, { tone: 'cold' }), new Gain('spared', AMBER, { tone: 'warm' })];
	private readonly bells = new Bells();
	private readonly ground = new Ground();
	private small = false;
	private wide = false;
	/** how far the foot of a mark stands under that of a large number, px */
	private foot = 0;
	/** how many words there is room for over either length (all of them, fewer, the fewest), and whether for what the field calls it too */
	private said: 'W' | 'P' | 'Q' = 'W';
	private named = false;
	/** the first hole, the second, the end of the three days, the scale; the width of a hole; the ground line, how deep the
	 *  holes are, and the scale's upper and lower end; the room a dot of the heap has, and how many stand side by side over a hole;
	 *  where the two lengths are measured off, and where the title over the heap begins */
	private box = { x0: 0, x2: 0, x72: 0, xk: 0, xr: 0, d: 0, end: 0, base: 0, deep: 0, top: 0, low: 0, wide: 0, high: 0, across: 3, first: 0, second: 0 };
	private threads: Stroke[] = [];
	private shade!: Stroke;
	private known: Stroke[] = [];
	private scale!: Stroke;
	private ticks: { y: number; line: Stroke; a: number }[] = [];
	/** the curve over the heap */
	private brim!: Stroke;
	/** the best guess, and what is safe: the thread, and the length it ends in; what the second has over the first; the beginning of either */
	private two: { way: Stroke; long: Stroke; cross: number }[] = [];
	private over!: Stroke;
	private starts: Stroke[] = [];
	/** as far as would have been drilled without the test */
	private rest!: Stroke;
	private now!: Stroke;
	/** the end of the three days */
	private close!: Stroke;
	private beads: { i: number; h: number }[] = [];
	private halo = 0;
	private dotsOf: number[] = [];
	private readonly fell = new Uint8Array(GROUNDS);
	private readonly stand = new Float32Array(GROUNDS * 2);
	/** how far the threads have come the first time, 0…1, and after that the holes */
	private front = 0;
	private drilled = 0;
	/** the light that runs along one of the two */
	private lit!: { haze: Stroke; head: number; halo: number };
	private turn = 0;
	private age = 0;
	private calm = 0;
	private readonly px = (hour: number) => mix(this.box.x0, this.box.x72, hour / HOURS);
	private readonly py = (deg: number) => mix(this.box.base, this.box.top, (deg - LOW) / (HIGH - LOW));
	private readonly pk = (k: number) => mix(this.box.top, this.box.low, (k - POOR) / (GOOD - POOR));
	/** where a hole stands, and where a length ends */
	private readonly xh = (n: number) => (n < 2 ? this.box.x0 : this.box.x2 + (n - 2) * this.box.d);
	private readonly xl = (holes: number) => this.box.x2 + (holes - 1.5) * this.box.d;
	/** how high the curve stands over the length that a ground takes: as high as the dots do there, taken together */
	private readonly high = (v: number, k: number) => (hours[v].close(k) / this.box.across) * this.box.high;
	/** how many are drilled, and how many would have been without the test */
	private get drill() {
		return hours[this.v].drill[this.pick];
	}
	private get before() {
		return hours[0].drill[this.pick];
	}

	/** a dot for each of an hour's hundred where the length ends that it takes */
	private heap(v: number, out: Float32Array) {
		const { base, high, across } = this.box, has = new Uint8Array((MOST + 1) * across);
		hours[v].need.forEach((n, j) => {
			const c = Math.ceil(n * across - 1e-6) - 1;
			out[2 * j] = this.xl((c + 0.5) / across);
			out[2 * j + 1] = base - (has[c]++ + 0.62) * high;
		});
	}
	/** the points of the thread of a ground that carries `k`, with the water measured for `v` hours, to a place at lx, ly on the heap */
	private course(k: number, v: number, lx: number, ly: number, put: (i: number, x: number, y: number) => void) {
		const { x0, x72, xk, base } = this.box, from = water(OURS, v) - water(k, v), warm = (h: number) => (h <= v ? water(OURS, h) : from + water(k, h));
		put(0, x0, base);
		let y = 0;
		for (let i = 1; i < UP; i++) put(i, this.px(WHEN[i]), (y = this.py(warm(WHEN[i]))));
		// it goes on as it came, and swings over to its place on the scale
		const to = this.pk(k), g = xk - x72, rise = ((this.py(warm(HOURS - 4)) - y) / (this.px(4) - x0)) * (g / 2);
		for (let i = 1; i <= OVER; i++) {
			const u = i / OVER, w = 1 - u, a = 3 * w * w * u, b = 3 * w * u * u, c = u * u * u;
			put(UP - 1 + i, x72 + g * (a / 2 + b / 2 + c), w * w * w * y + a * (y - rise) + (b + c) * to);
		}
		// from there it bends down over the place where its length ends, clear of the top of the heap, and falls on it
		const over = Math.min(ly, base - (hours[v].most / this.box.across) * this.box.high - 12), l = lx - xk, h = over - to;
		for (let i = 1; i <= BOW; i++) {
			const u = i / BOW, w = 1 - u, a = 3 * w * w * u, b = 3 * w * u * u, c = u * u * u;
			put(CROSS + i, xk + l * (0.58 * a + b + c), to + h * (0.36 * b + c));
		}
		for (let i = 1; i <= FALL; i++) put(CROSS + BOW + i, lx, mix(over, ly, i / FALL));
	}

	lay(w: number, pad: number, small: boolean, tall: number) {
		const s = this.dots, { ink } = this, inner = w - 2 * pad, end = pad + inner, wide = !small && inner >= 1080, next = seeded(17);
		s.clear();
		ink.clear();
		this.flock.clear();
		this.small = small;
		this.wide = wide;
		this.foot = Math.round((small ? 24 : clamp(w * 0.026, 22, 38)) * 0.85 - 11);
		this.was = '';

		// the words and what is gained at the left, the picture beside them, the control under both
		const mini = small ? 38 : wide ? clamp(tall * 0.075, 50, 60) : 52, band = mini + (small ? 116 : 78), side = wide ? 250 : 214;
		const deep = small ? 62 : wide ? clamp(tall * 0.115, 72, 116) : 84, one = small ? 34 : 29, two = one + (small ? 36 : 46), under = two + (small ? 64 : 18);
		const col = wide ? clamp(inner * 0.285, 330, 460) : 0;
		let base = small ? 372 : 404;
		this.heading = null;
		if (wide) {
			const at = { w: col, size: Math.round(clamp(Math.min(inner * 0.036, tall * 0.07), 38, 58)) }, need = this.measure(at) - 6;
			this.heading = { x: pad, y: -6, ...at };
			base = Math.max(tall - band - under - deep, need + 18 + 142 + 130 - deep - under);
			const low = base + deep + under - 130;
			this.gains[0].lay(ink, pad, Math.max(need + 18, low - 142), Math.min(col, 300), false);
			this.gains[1].lay(ink, pad, low, Math.min(col, 300), false);
		}
		const x0 = small ? pad + 40 : wide ? pad + col + 88 : pad + 104, x2 = x0 + (small ? 20 : 52), d = (end - (small ? 3 : 8) - x2) / (MOST - 2), top = small ? 82 : 94, across = small ? 2 : 3;
		const xk = mix(x0, end, 0.455), floor = base + deep;
		this.box = { x0, x2, d, end, base, deep, top, low: mix(top, base, 0.66), x72: mix(x0, end, 0.335), xk, xr: xk + (wide ? 156 : w > 880 ? 148 : 124), wide: d / across, high: 0, across, first: floor + one, second: floor + two };
		const { box, px, py, pk, xh, xl } = this, { x72 } = box;
		// at the end of the test the heap is as high as the threads leave room for
		box.high = ((base - pk(OURS)) * (small ? 0.74 : 0.76) * across) / hours[HOURS].most;
		// (what there is to choose stands in one row, and in a narrow window begins a little before its title)
		const choice = Math.min(box.xr, end - 238);
		this.row = small ? { x: pad, y: floor + two + 8, w: inner } : { x: choice, y: 42, w: end - choice };
		// (what stands over the two lengths ends before their numbers)
		this.said = small ? (w < 352 ? 'Q' : 'P') : xl(25) - x0 < 424 ? 'P' : 'W';
		this.named = !small && xl(27) - x0 > 510;

		// the ground, and what has been drilled into it
		const from = x0 - (small ? 40 : 60), half = small ? 5.5 : 10;
		const line = ink.rule(Array.from({ length: 31 }, (_, i) => [mix(from, end + (small ? 0 : 4), i / 30), base]), LINE, 0.62);
		for (let i = 0; i < 31; i++) line.a[i] = smooth((i / 30) * 14);
		this.ground.lay(s, ink, { own: tint(OWN, LINE, 0.25), owe: tint(OWE, GLOW, 0.16), x0, from, to: end, base, deep, metre: small ? 20 : 46, wide: small ? 14 : 42, half, xh, small });
		// how deep they are
		const dx = x0 - half - (small ? 11 : 30);
		if (!small) for (const [a, b] of [[[dx, base + 5], [dx, floor]], [[dx - 3, base + 5], [dx + 3, base + 5]], [[dx - 3, floor], [dx + 3, floor]]] as const) ink.rule([a, b], LINE, 0.5);

		// the warmth of the water over the ground: its degrees, and its hours along the ground
		for (const deg of [20, 25, 30]) {
			const l = ink.rule(Array.from({ length: 13 }, (_, i) => [mix(x0 - 4, x72, i / 12), py(deg)]), LINE, 0.2, 1);
			for (let i = 0; i < 13; i++) l.a[i] = 1 - 0.75 * smooth(i / 12);
		}
		for (let h = 0; h <= HOURS; h += 12) ink.rule([[px(h), base], [px(h), base - (h % 24 ? 4 : 8)]], LINE, h % 24 ? 0.35 : 0.7);
		this.close = ink.rule(Array.from({ length: 60 }, (_, i) => [x72, mix(base, top + 4, i / 59)]), LINE, 0.26);
		// the scale of how well the ground carries heat, a tick at every half
		this.scale = ink.rule(Array.from({ length: 80 }, (_, i) => [xk, mix(top, box.low, i / 79)]), LINE, 0.5);
		this.ticks = [POOR, 1.5, 2, 2.5, 3, GOOD].map((k) => {
			const a = k === POOR || k === GOOD ? 0.75 : 0.5, y = pk(k), line = ink.rule([[xk - 4, y], [xk + 4, y]], LINE, a);
			return { y, line, a };
		});

		// what was possible before the first drop
		this.shade = many(ink, LINE, small ? 0.7 : 0.8, 0, (put, lift) =>
			hours[0].k.forEach((k, j) => {
				this.course(k, 0, xl(hours[0].need[j]), base - this.high(0, k) - 2, (i, x, y) => put(x, y, i < UP ? 1 : 0.8));
				lift();
			})
		);
		this.shade.pace = 3;

		// the hundred
		this.threads = Array.from({ length: GROUNDS }, () => {
			const l = ink.stroke(POINTS, OWN_THREAD, small ? 0.8 : 1);
			l.pace = 5;
			// before the first time they are all still in the hole
			if (this.front < 1) l.upto = l.tupto = 0;
			return l;
		});
		// how far the test has come, and what has been measured by then
		this.now = ink.stroke(40, GLOW, 1.2);
		this.now.pace = 14;
		// the part of the scale that is still possible
		this.known = [ink.stroke(9, GLOW, small ? 9 : 13), ink.stroke(2, GLOW, small ? 2.2 : 2.8)];
		for (const l of this.known) l.pace = 5;

		// the curve over the heap
		this.brim = ink.stroke(BRIM + 2, tint(AMBER, GLOW, 0.55), small ? 1.3 : 1.7);
		this.brim.to(0, xl(takes(GOOD)), base);
		this.brim.to(BRIM + 1, xl(takes(POOR)), base);
		this.brim.pace = 5;

		// the two that stand out, and the lengths they end in
		this.starts = [box.first, box.second].map((y) => ink.rule([[x0, y - 4], [x0, y + 4]], LINE, 0));
		this.over = ink.stroke(2, OWE, small ? 2 : 2.4);
		this.over.pace = 5;
		this.rest = ink.stroke(2, LINE, 1);
		this.rest.pace = 5;
		this.two = [GUESS, SAFE].map((c, i) => {
			const long = ink.stroke(2, c, i ? (small ? 1.6 : 2) : 1.2), way = ink.stroke(POINTS + ON, c, small ? 1.4 : 1.8);
			long.pace = way.pace = 5;
			return { long, way, cross: s.put(xk, top, small ? 2.6 : 3.6, c, 0, 0.5, 5) };
		});

		this.dotsOf = Array.from({ length: GROUNDS }, () => {
			const i = s.put(x0, base, Math.min(box.wide, box.high) * (small ? 0.44 : 0.42), OWN, 0, next(), 7);
			this.flock.add(i, 5 + 4 * next());
			return i;
		});
		this.flock.lift = 0.1;
		this.flock.most = small ? 14 : 26;
		this.halo = s.put(x0, base, small ? 14 : 20, GLOW, 0, 0.5, 14);
		const every = small ? 4 : 2;
		this.beads = Array.from({ length: HOURS / every }, (_, n) => (n + 1) * every).map((h) => ({ h, i: s.put(px(h), py(read(h)), small ? 1.2 : 2, [255, 252, 246], 0, 0.5, 12) }));
		this.lit = {
			haze: ink.stroke(POINTS + ON, GUESS, small ? 9 : 13),
			head: s.put(0, 0, small ? 2.3 : 3.1, GLOW, 0, 0.5, 60),
			halo: s.put(0, 0, small ? 14 : 21, AMBER, 0, 0.5, 60)
		};

		// the control, with the whole test over it
		let y = floor + under;
		if (small) {
			const inset = 24;
			this.rail = { x: pad + inset, w: inner - 2 * inset };
			this.bells.lay(ink, { x: this.rail.x, y: y + 44, w: this.rail.w, h: mini, gap: 2, own: OWN, owe: OWE, line: LINE });
			this.knob = { x: pad, y, w: inner, h: band, inset };
		} else {
			const long = inner - side - 24;
			this.rail = { x: pad + side, w: long };
			this.bells.lay(ink, { x: this.rail.x, y, w: long, h: mini, gap: 2.6, own: OWN, owe: OWE, line: LINE });
			this.knob = { x: pad, y, w: side + long, h: band, side };
		}
		this.height = y + band;
		if (!wide) {
			y = this.height + (small ? 26 : 30);
			this.gains.forEach((g, i) => g.lay(ink, pad + (i * (inner + 20)) / 2, y, (inner - 20) / 2, true, small ? 'mark' : 'name'));
			this.height = y + Gain.tall(true) + (inner < 330 ? 18 : 0);
		}
	}

	aim(v: number) {
		const s = this.dots, { box, small, py, pk, px, xl, pick } = this, hour = hours[v], { best, guess, k, need } = hour, { x0, xk, base, first, second } = box;
		if (v !== this.v) this.calm = 0;
		this.v = v;
		const { drill, before } = this, past = (v / HOURS) ** 0.5 * (UP - 1);
		this.heap(v, this.stand);
		k.forEach((carry, j) => {
			const l = this.threads[j], n = need[j];
			this.course(carry, v, xl(n), base - this.high(v, carry) - 2, (i, x, y) => {
				l.to(i, x, y);
				// where the water has been measured already they only lie under the dots, and over the heap they give way to it
				l.a[i] = i < UP ? mix(1, 0.1, smooth(past - i + 0.5)) : mix(1, 0.22, smooth((i - POINTS + 13) / 12));
			});
			l.tc = n > guess ? OWE_THREAD : OWN_THREAD;
			l.ton = n > drill ? 0.34 : n > guess ? 0.62 : 0.5;
		});
		GROUND.forEach((carry, i) => this.brim.to(i + 1, xl(takes(carry)), base - this.high(v, carry)));
		this.shade.ton = v > 2 ? 0.1 : 0;
		for (let j = 0; j < GROUNDS; j++) if (this.fell[j]) this.land(j);

		for (const { i, h } of this.beads) s.ta[i] = h <= v ? 1 : 0;
		const x = px(v), y = v ? py(read(v)) : base;
		// behind the words it meets
		const behind = this.words();
		this.now.way((u, i) => {
			const at = mix(base, y, u);
			this.now.a[i] = behind.some((b) => x > b.x && x < b.x + b.w && at > b.y - 5 && at < b.y + b.h) ? 0 : 1;
			return [x, at];
		});
		this.now.ton = v ? 0.45 : 0;
		const { close } = this;
		for (let i = 0; i < close.n; i++) close.a[i] = behind.some((b) => box.x72 > b.x && box.x72 < b.x + b.w && close.y[i] > b.y - 4 && close.y[i] < b.y + b.h) ? 0 : 1 - 0.7 * smooth(i / (close.n - 1));
		s.tx[this.halo] = x;
		s.ty[this.halo] = y;
		s.ta[this.halo] = v ? 0.5 : 0;

		const [haze, bar] = this.known, from = pk(k[POOREST]), to = pk(k[BEST]);
		bar.to(0, xk, from);
		bar.to(1, xk, to);
		haze.way((u, i) => ((haze.a[i] = smooth(Math.min(u, 1 - u) * 5)), [xk, mix(from - 8, to + 8, u)]));

		// the best guess and what is safe: over the scale, down behind the heap, through the ground and along under the holes
		this.two.forEach(({ way, long, cross }, i) => {
			const n = i ? drill : guess, carry = i ? k[pick ? 98 : 94] : best, at = xl(n), foot = i ? second : first;
			this.course(carry, v, xl(takes(carry)), base - this.high(v, carry), (j, x, y) => {
				way.to(j, x, y);
				way.a[j] = j < UP ? mix(1, 0.22, smooth(past - j + 0.5)) : 1;
			});
			// a length that ends within a hole takes the whole of it
			way.to(POINTS, xl(takes(carry)), base);
			way.to(POINTS + 1, at, base);
			way.to(POINTS + 2, at, foot + 4);
			long.to(0, x0, foot);
			long.to(1, i ? xl(guess) : at, foot);
			s.ty[cross] = pk(carry);
		});
		this.over.to(0, xl(guess), second);
		this.over.to(1, xl(drill), second);
		this.rest.to(0, xl(drill), first);
		this.rest.to(1, xl(before), first);
		this.show();
		this.ground.aim(s, { hour: v, guess, holes: drill, first: before, there: this.drilled > 0 });
		this.bells.aim(v);
		this.gains[0].aim((drill - guess) / (before - hours[0].guess));
		this.gains[1].aim((before - drill) / before);
	}
	/** where it is told what a thread is: under them, as far as the scale; on a phone in the corner over them */
	private one() {
		const { small, box } = this;
		return small ? { x: box.end, y: 44, w: box.end - box.x0 < 250 ? 100 : 132 } : { x: box.xk - 34, y: box.base - 92, w: Math.min(250, box.xk - 48 - box.x0) };
	}
	/** how warm the water is by now: under the threads, on the side of the hour where there is room, and clear of what has been
	 *  measured, which lies lower the farther back it is */
	private warm() {
		const { small, box, v } = this, late = v > (small ? 51 : 48), at = late ? ('end' as const) : ('start' as const), w = small ? 46 : 112, off = small ? 5 : 9, hour = HOURS / (box.x72 - box.x0);
		const x = this.px(late ? v : Math.max(v, 7)) + (late ? -off : off);
		if (small) return { at, w, x, y: this.py(25) + 7 };
		if (late) return { at, w, x, y: Math.min(this.py(read(Math.max(2, v - (w + off) * hour))) + 8, box.base - 142) };
		// (in a low window the lowest of the threads comes close to the words under them: it stands between the two)
		const k = hours[v].k[BEST], from = Math.max(v, 7) + off * hour, lowest = this.py(water(OURS, v) - water(k, v) + water(k, from)), one = this.one();
		return { at, w, x, y: Math.min(Math.max(Math.min(this.py(read(v)) + 18, box.base - 142), lowest + 6), x + w > one.x - one.w ? one.y - 25 : box.base - 64) };
	}
	/** the words that stand under the threads: those, the hours, and the number of the water */
	private words() {
		const { small } = this, { x, y, w } = this.one(), n = this.warm(), marks = this.marks().map(({ x, y, at }) => ({ x: at === 'end' ? x - 18 : x - 3, y, w: at === 'end' ? 20 : 54, h: small ? 20 : 22 }));
		return [...(small ? [] : [{ x: x - w, y, w, h: w < 230 ? 60 : 42 }]), ...marks, ...(this.v && n.at === 'start' ? [{ x: n.x - 3, y: n.y, w: n.w, h: small ? 20 : 24 }] : [])];
	}
	/** where the hours are written: beside their ticks; on a phone, where they are close, before them, and only the last with its unit */
	private marks() {
		const { small, box } = this;
		return [24, 48, 72].map((h) => {
			const at = small && h < HOURS ? ('end' as const) : ('start' as const);
			return { h, at, x: this.px(h) + (at === 'end' ? -3 : small ? 4 : 6), y: box.base - (small ? 21 : 25) };
		});
	}
	/** what waits until the threads have come over the scale the first time, and what until they are down */
	private show() {
		const s = this.dots, [haze, bar] = this.known, over = this.front >= OVERS, there = this.drilled > 0;
		bar.ton = over ? 0.9 : 0;
		haze.ton = over ? 0.18 : 0;
		this.brim.ton = this.front >= 1 ? 0.95 : 0;
		this.two.forEach(({ way, long, cross }, i) => {
			way.ton = there ? (i ? 0.95 : 0.9) : 0;
			long.ton = there ? (i ? 0.95 : 0.7) : 0;
			s.ta[cross] = there ? 1 : 0;
		});
		this.over.ton = there ? 1 : 0;
		for (const l of this.starts) l.ton = there ? 0.8 : 0;
		this.rest.ton = there && this.drill < this.before ? 0.3 : 0;
	}
	/** a dot goes to where it stands */
	private land(j: number) {
		const s = this.dots, i = this.dotsOf[j], n = hours[this.v].need[j];
		this.fell[j] = 1;
		s.tx[i] = this.stand[2 * j];
		s.ty[i] = this.stand[2 * j + 1];
		s.ink(i, n > this.drill ? LOST : n > hours[this.v].guess ? tint(OWE, GLOW, 0.12) : OWN, n > this.drill ? 0.6 : 0.95);
	}
	/** all of them out of the hole for the first time, over the scale and down to the ground; then the holes are drilled */
	private advance(dt: number): boolean {
		const s = this.dots;
		if (this.fresh) return false;
		if (this.front >= 1) {
			if (this.drilled >= 1) return false;
			const none = !this.drilled;
			this.drilled = Math.min(1, this.drilled + dt / DRILLS);
			if (none) {
				this.show();
				this.ground.aim(s, { hour: this.v, guess: hours[this.v].guess, holes: this.drill, first: this.before, there: true });
				this.was = '';
			}
			this.ground.drill(this.drilled);
			return true;
		}
		const before = this.front < OVERS;
		this.front = Math.min(1, this.front + dt / FIRST);
		if ((before && this.front >= OVERS) || this.front >= 1) {
			this.show();
			this.was = '';
		}
		for (let j = 0; j < GROUNDS; j++) {
			// not all at once: they come out as a sheaf that is a little ragged at its head
			const l = this.threads[j], lag = 0.12 * ((j * 0.618034) % 1), u = clamp(this.front * 1.12 - lag);
			l.upto = l.tupto = u;
			if (this.fell[j] || u < 1) continue;
			const i = this.dotsOf[j];
			s.x[i] = l.x[POINTS - 1];
			s.y[i] = l.y[POINTS - 1];
			this.land(j);
		}
		return true;
	}
	go(dt: number): boolean {
		const far = super.go(dt);
		return this.advance(dt) || far;
	}
	arrive() {
		super.arrive();
		if (this.front < 1) this.advance(FIRST * 2);
		if (this.drilled < 1 && !this.fresh) {
			this.advance(0.001);
			this.advance(DRILLS * 2);
			// (nobody could be told of before)
			super.arrive();
			this.tell(0, true);
		}
		super.arrive();
	}

	/** a light runs along the best guess, from the hole over the scale to the end of its length, and then along the other */
	private tell(dt: number, still: boolean) {
		const s = this.dots, { lit, turn } = this, ready = this.drilled >= 1;
		this.calm += dt;
		this.age = ready ? this.age + dt : 0;
		// while the hand is at the control the one that is lit stays, and the other waits
		if (this.age > STAYS && this.calm < STAYS / 4) this.age = STAYS;
		if (this.age > NEXT) {
			this.age = 0;
			this.turn = 1 - turn;
		}
		const { age } = this, on = ready && !still ? smooth(age / 0.12) * (1 - smooth((age - STAYS) / (NEXT - STAYS))) : 0, u = clamp(age / RUNS), { way } = this.two[this.turn], { haze } = lit, c = this.turn ? SAFE : GUESS;
		haze.x.set(way.x);
		haze.y.set(way.y);
		haze.tx.set(way.x);
		haze.ty.set(way.y);
		haze.c = haze.tc = c;
		haze.upto = haze.tupto = u;
		haze.on = haze.ton = 0.26 * on;
		const at = u * (POINTS + ON - 1), i = Math.min(POINTS + ON - 2, Math.floor(at)), f = at - i, x = mix(way.x[i], way.x[i + 1], f), y = mix(way.y[i], way.y[i + 1], f), runs = on * (1 - smooth((age - RUNS) * 3));
		s.set(lit.head, x, y, runs);
		s.ink(lit.halo, c, 0);
		s.set(lit.halo, x, y, 0.55 * runs);
		this.ground.light(this.turn ? this.drill : hours[this.v].guess, on * smooth((age - RUNS * 0.8) * 3));
	}
	live(dt: number, still: boolean, soon = dt) {
		this.ground.live(this.dots, still ? 0 : dt);
		this.tell(dt, still || soon > dt);
	}
	hit(x: number, y: number) {
		return this.bells.hit(x, y);
	}
	labels(): Label[] {
		const { small, box, v, py } = this, { x0, xk, xr, base, deep, end, top, low } = box, out: Label[] = [], half = small ? 5.5 : 10, name = small ? 'mark' : 'name';
		// the three parts of the chain: the water, what it tells of the ground, and what hangs on that. On a phone the first
		// is named by its number and the last by the holes
		const beside = small ? 104 : 126;
		if (!small) {
			const x = this.wide ? x0 : this.knob!.x, w = xk - beside - x;
			out.push({ key: 'testT', x, y: 0, w, text: 'testT', kind: 'name' }, { key: 'testW', x, y: 22, w, text: 'testW', kind: 'mark' });
			out.push({ key: 'longT', x: xr, y: 0, w: end - xr, text: 'longT', kind: 'name' }, { key: 'longW', x: xr, y: 22, w: end - xr, text: 'longW', kind: 'mark' });
		}
		out.push({ key: 'carryT', x: xk, y: 0, text: 'carryT', kind: 'name', at: 'middle' }, { key: 'carryW', x: xk, y: small ? 19 : 22, text: 'carryW', kind: 'mark', at: 'middle' });
		// the two ends of the scale
		out.push({ key: 'poorly', x: xk, y: top - (small ? 40 : 45), text: 'poorly', kind: 'mark', at: 'middle', tone: 'quiet' }, { key: 'well', x: xk, y: low + (small ? 21 : 26), text: 'well', kind: 'mark', at: 'middle', tone: 'quiet' });

		for (const deg of [20, 25, 30]) out.push({ key: `t${deg}`, x: x0 - (small ? 8 : 12), y: py(deg) - 9, text: 'deg', says: `${deg} °C`, kind: 'mark', at: 'end', tone: 'quiet' });
		for (const { h, x, y, at } of this.marks()) out.push({ key: `h${h}`, x, y, text: `h${h}`, ...(at === 'end' ? { says: `${h}` } : {}), kind: 'mark', at, tone: 'quiet' });
		// (on a phone it has its name over the degrees)
		const { x: nx, y: ny, at: side } = this.warm();
		if (v) out.push({ key: 'now', x: nx, y: ny, at: side, text: 'now', ...(small ? { says: `${read(v).toFixed(1)} °C` } : {}), kind: name });
		if (small) out.push({ key: 'warmth', x: this.knob!.x, y: py(30) - 33, text: 'warmth', kind: 'mark' });
		// what one of them is, and what it means where many of them come down
		const { x, y, w } = this.one();
		out.push({ key: 'one', x, y, ...(small ? { w } : {}), text: small ? 'oneP' : 'one', kind: name, at: 'end', tone: 'warm' });
		if (!small) out.push({ key: 'oneW', x, y: y + 22, w, text: 'oneW', kind: 'mark', at: 'end' });
		out.push({ key: 'test', ...(small ? { x: x0 - 9, y: base - 38, w: 34 } : { x: x0 - half - 38, y: base + deep / 2 - 19 }), at: 'end', text: 'test', kind: 'mark' });
		if (!small) out.push({ key: 'deep', x: x0 - half - 38, y: base + deep / 2, text: 'deep', kind: 'mark', at: 'end' });
		// (on a phone over the first of the bells, which are low)
		out.push({ key: 'odds', x: this.knob!.x, y: small ? this.knob!.y + 31 : this.bells.foot, text: small ? 'oddsP' : 'odds', kind: 'mark', tone: 'quiet' });
		return [...out, ...this.bells.labels(v, this.pick), ...this.gains.flatMap((g) => g.labels())];
	}
	private was = '';
	private told: Label[] = [];
	along(): Label[] {
		const { small, box, v, threads, xl, pick } = this, { x0, xk, first, second } = box, there = this.drilled > 0, over = this.front >= OVERS;
		// the ends of what is still possible, which go with the threads
		const from = Math.round(threads[POOREST].y[CROSS]), to = Math.round(threads[BEST].y[CROSS]), now = `${v} ${pick} ${there} ${over} ${from} ${to}`;
		if (now === this.was) return this.told;
		this.was = now;
		this.told = [];
		const { k, guess } = hours[v], { drill, before } = this;
		// the scale opens where they stand
		const behind = (at: number) => over && ((at > from - (small ? 22 : 25) && at < from - 2) || (at > to + 2 && at < to + (small ? 22 : 27)));
		for (let i = 0; i < this.scale.n; i++) this.scale.a[i] = behind(this.scale.y[i]) ? 0 : 1;
		for (const { y, line, a } of this.ticks) line.on = line.ton = behind(y) ? 0 : a;
		if (over) {
			this.told.push({ key: 'least', x: xk, y: from - (small ? 23 : 26), text: 'k', says: k[POOREST].toFixed(1), kind: 'name', at: 'middle' });
			this.told.push({ key: 'most', x: xk, y: to + (small ? 4 : 5), text: 'k', says: k[BEST].toFixed(1), kind: 'name', at: 'middle' });
		}
		if (there) {
			// either length: what it is, over its beginning, and how many holes that are, over its end
			const x = small ? this.knob!.x : x0 + 56, end = small ? 4 : 8, high = first - (small ? 23 : 25), big = second - (small ? 33 : 43);
			this.told.push({ key: 'guessW', x, y: high + (small ? 1 : 2), text: `guess${this.said}`, ...(this.named && v >= GUESSED ? { term: 'guessN' } : {}), kind: 'mark' }, { key: 'guess', x: xl(guess) - end, y: high, text: 'guess', kind: 'name', at: 'end' });
			this.told.push({ key: 'drillW', x, y: big + this.foot, text: `drill${this.said}`, ...(this.named ? { term: 'drillN' } : {}), kind: 'mark', tone: 'warm' }, { key: 'drill', x: xl(drill) - end, y: big, text: 'drill', kind: 'big', at: 'end', tone: 'warm' });
			// what the second has over the first, and what is no longer drilled
			// (where there is no room between the two, behind them)
			const over = xl(drill) - xl(guess), close = over < (drill - guess > 9 ? 27 : 21);
			this.told.push({ key: 'more', x: close ? xl(drill) + 4 : xl(guess) + over / 2, y: high + (small ? 1 : 2), text: 'n', says: `+${drill - guess}`, kind: 'mark', at: close ? 'start' : 'middle', tone: 'cold' });
			// (where they would run out of the window, and on a phone, what is saved has to say it)
			const less = Math.max((xl(drill) + xl(before)) / 2, xl(drill) + (close ? 54 : 30));
			if (!small && drill < before && less + 24 < box.end + this.knob!.x - 10) this.told.push({ key: 'fewer', x: less, y: high + 2, text: 'fewer', kind: 'mark', at: 'middle' });
		}
		return this.told;
	}
	numbers(): Numbers {
		const { v, pick, drill, before } = this, { best, guess, half, enough } = hours[v], fewer = before - drill;
		return {
			v, best, guess, half, drill, enough: enough[pick], extra: drill - guess, first: before, fewer, least: Math.ceil(hours[0].need[BEST]), most: Math.ceil(hours[0].need[POOREST]), rule: pick ? 99 : 95,
			all: drill * DEEP, metres: fewer * DEEP, guessed: v >= GUESSED ? 1 : 0,
			spared: Math.round((fewer * DEEP * METRE) / 100) * 100, water: v ? read(v) : 15
		};
	}
}
