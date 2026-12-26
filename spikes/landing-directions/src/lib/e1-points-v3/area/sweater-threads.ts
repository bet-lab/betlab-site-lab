// The warmth that leaves her, as threads: one for every watt. Each sets out where she ends against the air, goes up as warm
// air does and comes to a place of its own on a comb, ten by ten, so that they can be counted. As many as her body makes are
// amber; what leaves her over and above that is blue and comes from bare skin. What cannot leave is red: it breaks off a
// little over her, and only its end hangs from the comb.
import { AMBER, GLOW, RED } from './build.js';
import type { Ink, Stroke } from './ink.js';
import { mix, seeded, smooth } from './math.js';
import { rich, tint, type RGB } from './stipple.js';
import type { Folk, Outline } from './sweater-folk.js';

export const MOST = 245;
const BLUE: RGB = [92, 150, 238], LINE: RGB = [158, 174, 198];
const WARM = rich(tint(AMBER, GLOW, 0.12), 1.3), CHILL = rich(tint(BLUE, GLOW, 0.1), 1.25), HOT = tint(RED, GLOW, 0.1);
const WARM_LIT = tint(AMBER, GLOW, 0.3), CHILL_LIT = tint(BLUE, GLOW, 0.3);
/** m/s: how fast the air over somebody rises; px: how long the light is that goes up with it */
const RISES = 0.25, LIGHT = 26;

type Thread = {
	line: Stroke;
	/** px: where it would come from at the floor, how high it sets out, how far beside its own way it does so, and over how
	 *  much of its height it comes to it; and what each of these is on its way to be */
	at: Float32Array;
	to: Float32Array;
	/** 0…1: how far it has got since it set out, and how much of it has gone after it was cut */
	head: number;
	tail: number;
	wait: number;
	is: boolean;
	/** how blue it is, and how much it is lit */
	cold: number;
	lit: number;
	/** by which of the four ways its watt leaves; none for one that does not */
	way: number;
	/** whether it does not get there, how long until that shows, s, and how much it does */
	breaks: boolean;
	delay: number;
	torn: number;
	k: number;
};
const FOOT = 0, SETS = 1, OFF = 2, OVER = 3;

export class Threads {
	private threads: Thread[] = [];
	private kept!: Stroke[];
	private pitch = 3.3;
	private gap = 2.6;
	private x0 = 0;
	row = 0;
	private m = 1;
	private left = 0;
	private floor = 0;
	private small = false;
	private n = 36;
	private outline: Outline | null = null;
	/** what she covered before she moved, where that was, and how far she has got since, 0…1 */
	private before: Outline | null = null;
	private beforeAt = 0;
	private over = 1;
	private out = 0;
	/** how many of them there are, those that break off counted */
	private all = 0;
	private t = 0;
	/** px: how far to the right they come at a height */
	edge = (_y: number) => 0;

	/** px: where the place of a watt is on the comb */
	at(j: number) {
		return this.x0 + (j + 0.5) * this.pitch + Math.floor(j / 10) * this.gap;
	}
	/** px: where so many watts end */
	end(watts: number) {
		return watts ? (this.at(watts - 1) + this.at(watts)) / 2 : this.x0;
	}
	/** a comb from `x0` to `x1` at the height `row`; `floor` and `m`: where she stands and px to a metre */
	lay(ink: Ink, x0: number, x1: number, row: number, floor: number, m: number, small: boolean) {
		const next = seeded(41);
		this.pitch = (x1 - x0) / (MOST + 24 * 0.8);
		this.gap = 0.8 * this.pitch;
		Object.assign(this, { x0, row, floor, m, small, n: small ? 28 : 38 });
		// the comb itself, faintly: a tooth for every watt there could be
		const teeth = ink.stroke(2 * MOST, LINE, small ? 0.7 : 1);
		teeth.cut = 2;
		for (let j = 0; j < MOST; j++) {
			teeth.to(2 * j, this.at(j), row - (small ? 5 : 8));
			teeth.to(2 * j + 1, this.at(j), row);
			teeth.a[2 * j] = teeth.a[2 * j + 1] = j % 10 ? 0.62 : 1;
		}
		teeth.ton = 0.34;
		teeth.arrive();
		this.kept = Array.from({ length: 80 }, () => ink.stroke(8, CHILL, small ? 0.8 : 1.1));
		this.threads = Array.from({ length: MOST }, () => ({ line: ink.stroke(this.n, WARM, small ? 0.9 : 1.15), at: new Float32Array(4), to: new Float32Array(4), head: 0, tail: 0, wait: 0, is: false, cold: 0, lit: 0, way: -1, breaks: false, delay: 0, torn: 0, k: next() }));
		for (const { line } of this.threads) line.pace = 60;
		this.out = this.all = 0;
	}
	/** how much of the way from her to its place on the comb a thread has gone at the height `y`, px: all of them spread
	 *  alike, so that none crosses another */
	private spread(y: number) {
		return smooth((this.floor - this.lift - y) / (this.floor - this.lift - this.row - (this.small ? 24 : 52)));
	}
	/** px: how far over the floor they begin to spread */
	private lift = 0;
	private tlift = 0;
	/** `left`: px of the middle of her chair; `out`: W that leave, `made`: W she makes; `ways`: W by each of the four ways;
	 *  `kept`: W that would leave without the sweater; `dons`: the sweater is going on */
	aim(o: Outline, left: number, out: number, made: number, ways: number[], kept: number, dons: boolean, first: boolean) {
		const { threads, m, floor, row } = this, was = this.all, wasOut = this.out, all = Math.max(out, made);
		if (o !== this.outline || left !== this.left) {
			// what she covers goes over to her new place as her dots do
			this.before = this.outline;
			this.beforeAt = this.left;
			this.over = first || !this.before ? 1 : 0;
		}
		this.outline = o;
		this.left = left;
		const lift = (this.tlift = (made > 100 ? 0.42 : 0.2) * m), now = this.lift;
		this.lift = lift;
		// where each of them would come from at the floor: side by side under her, as they stand on the comb
		const x0 = this.at(0), wide = this.at(made - 1) - x0, foot = (j: number) => left + m * (o.from + ((this.at(Math.min(j, MOST - 1)) - x0) / wide) * (o.till - o.from));
		const passes = (j: number, y: number) => foot(j) + (this.at(j) - foot(j)) * this.spread(y);
		this.edge = (y) => passes(all - 1, y);
		// her breath goes with those that rise right before her face
		const my = floor - o.mouth.y * m, mx = left + o.mouth.x * m, breath = Math.min(ways[3], out);
		let face = 0;
		while (face < Math.min(out, made) - 1 && passes(face + 1, my - 0.1 * m) < mx - 0.035 * m) face++;
		// (two of every three, until they are as many as its watts)
		const breathes = (j: number) => j <= face && (face - j) % 3 < 2 && 2 * Math.floor((face - j) / 3) + ((face - j) % 3) < breath;
		// each way has its share of every part of them
		const sum = ways[0] + ways[1] + ways[2], due = [0, 0, 0];
		const beside: number[][] = [[], []];
		threads.forEach((h, j) => {
			const is = j < all, blue = j >= made, breaks = j >= out && !blue, { to } = h;
			if (is) {
				to[FOOT] = foot(j);
				let x: number, y: number, over = 0;
				if (blue || breathes(j)) {
					// from bare skin, or from her mouth, and out to its own way
					const p = blue ? o.skin[Math.floor(((j - made + 0.5) / (out - made)) * o.skin.length)] : o.mouth;
					x = left + p.x * m;
					y = floor - p.y * m + (blue ? 0 : 0.2 * (j - face));
					over = blue ? 0.46 * m : 0.2 * m;
				} else {
					// from where its way leaves her: over her lap, her arms, her shoulders, her hair
					// (what goes up from under the seat does so behind her)
					let r = 0.03, at = -1, gap = 0, deep = 0;
					for (; r < 1.62 && gap < (at < 0.44 ? 0.4 : 0.055); r += 0.006) {
						if (o.is((passes(j, floor - r * m) - left) / m, r)) {
							gap = 0;
							if ((deep += 0.006) > 0.05) at = r;
						} else if (at >= 0) gap += 0.006;
						else deep = 0;
					}
					// and what leaves her by the side when she stands sets out all along it
					if (at >= (made > 100 ? 1.26 : 0)) x = passes(j, (y = floor - at * m));
					else {
						beside[j > made / 2 ? 1 : 0].push(j);
						x = y = 0;
					}
				}
				to[SETS] = y;
				to[OFF] = x - passes(j, y);
				to[OVER] = over || 0.2 * m;
				if (breaks) h.way = -1;
				else if (!blue && breathes(j)) h.way = 3;
				else {
					for (let w = 0; w < 3; w++) due[w] += ways[w] / sum;
					h.way = due.indexOf(Math.max(...due));
					due[h.way]--;
				}
				if (!h.is) {
					h.head = h.tail = 0;
					h.wait = first ? 0 : (j - was) * Math.min(0.045, 1.5 / Math.max(1, all - was));
					h.at.set(to);
					h.cold = blue ? 1 : 0;
					h.delay = 0;
					h.torn = breaks ? 1 : 0;
				} else if (breaks !== h.breaks) h.delay = Math.min(0.03, 1 / Math.max(1, Math.abs(wasOut - out))) * Math.max(0, breaks ? wasOut - 1 - j : j - wasOut);
			} else if (h.is) h.wait = dons ? 0.35 + 1.15 * ((j - all) / Math.max(1, was - all)) : (was - 1 - j) * Math.min(0.03, 1 / Math.max(1, was - all));
			h.is = is;
			h.breaks = breaks;
		});
		// those that pass beside her come from her shins and from her back, the outer ones from lower down
		beside.forEach((js, back) => js.forEach((j, i) => {
			const { to, at } = threads[j], u = (i + 0.5) / js.length, r = made > 100 ? (back ? mix(1.27, 0.42, u) : mix(0.4, 1.2, u)) : back ? mix(0.92, 0.6, u) : mix(0.14, 0.42, u);
			to[SETS] = floor - r * m;
			to[OFF] = left + (o.side(r, back ? 1 : -1) + (back ? -0.012 : 0.012)) * m - passes(j, to[SETS]);
			to[OVER] = (made > 100 ? 0.62 : 0.36) * m;
			if (threads[j].head <= 0) at.set(to);
		}));
		this.lift = first ? lift : now;
		this.out = out;
		this.all = all;
		this.made = made;
		// what the sweater keeps in, as the ends of threads that no longer come: also of those that would, and now break off
		this.ends = kept;
		this.kept.forEach((l, i) => {
			const j = out + i, x = this.at(Math.min(j, MOST - 1)), long = this.small ? 26 : 58;
			l.way((u) => [x, row - (this.small ? 5 : 8) + long * u]);
			for (let z = 0; z < l.n; z++) l.a[z] = (1 - z / (l.n - 1)) ** 1.3;
			l.ton = j < kept ? 0.5 : 0;
		});
	}
	private made = 0;
	/** up to which of them the sweater keeps in what hangs from the comb */
	private ends = 0;
	/** whether nothing has set out yet: they begin to when the picture is first seen */
	hold() {
		for (const h of this.threads) {
			h.head = 0;
			h.wait = 0.2 + 0.018 * this.threads.indexOf(h);
		}
	}
	/** `lit`: which way is told of, and how much */
	live(dt: number, still: boolean, soon: number, folk: Folk, lit: number, told: number): boolean {
		const { threads, row, n, m, floor, small, outline: o, left } = this, k = still ? 1 : 1 - Math.exp(-soon * 4.2), kl = still ? 1 : 1 - Math.exp(-soon * 7);
		this.t += still ? 0 : dt;
		// px: how far what cannot leave gets, and how much of its end hangs from the comb
		const { t } = this, tooth = small ? 5 : 8, gets = 0.19 * m, hangs = small ? 26 : 58;
		let more = this.over < 1;
		this.lift += (this.tlift - this.lift) * k;
		this.over = still ? 1 : Math.min(1, this.over + soon / 0.55);
		const over = smooth(this.over * 1.3 - 0.3), was = over < 1 ? this.before : null, wasAt = this.beforeAt;
		threads.forEach((h, j) => {
			const { line: l } = h;
			if (still) {
				h.head = h.is ? 1 : 0;
				h.tail = h.is ? 0 : 1;
				h.wait = h.delay = 0;
				h.torn = h.breaks ? 1 : 0;
			} else if ((h.wait -= soon) <= 0) {
				if (h.is) {
					if (h.head < 1 || h.tail > 0) more = true;
					h.head = Math.min(1, h.head + soon / 1.25);
					h.tail = Math.max(0, h.tail - soon / 0.5);
				} else {
					if (h.tail < 1) more = true;
					h.tail = Math.min(1, h.tail + soon / 0.85);
				}
			} else more = true;
			if (h.head <= 0 || h.tail >= 1) {
				l.on = l.ton = 0;
				return;
			}
			const { at, to } = h;
			if (Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]) + Math.abs(to[2] - at[2]) > 0.3) more = true;
			for (let i = 0; i < 4; i++) at[i] += (to[i] - at[i]) * k;
			const tears = (h.breaks ? 1 : 0) - h.torn;
			if (h.is && tears) {
				if ((h.delay -= soon) <= 0) h.torn = Math.abs(tears) < 0.004 ? h.torn + tears : h.torn + tears * kl;
				more = true;
			}
			// (one that has been cut keeps its colour)
			if (h.is) h.cold += ((j >= this.made ? 1 : 0) - h.cold) * kl;
			h.lit += ((lit === h.way && h.is ? 1 : -1) * told - h.lit) * kl;
			const x1 = this.at(j), y0 = at[SETS], x0 = at[FOOT], high = y0 - row + tooth, blue = h.cold > 0.5, goes = folk.goes((floor - y0) / m) * m;
			// a light goes up along it now and then, at the pace of the air
			const way = high + 190 + 120 * h.k, light = ((t * RISES * m * (0.85 + 0.3 * h.k) + h.k * 977) % way) - 20, base = 0.78 + 0.22 * h.lit * (h.lit > 0 ? 1 : 1.2);
			for (let i = 0; i < n; i++) {
				const u = i / (n - 1), y = y0 - high * u, e = this.spread(y), far = Math.max(0, 1 - (y0 - y) / at[OVER]), x = x0 + (x1 - x0) * e + at[OFF] * far * far + goes * (1 - u) + (still ? 0 : (small ? 0.9 : 1.7) * Math.sin(Math.PI * Math.min(1, u * 1.2)) * Math.sin(t * 0.8 - u * 5 + j * 0.13));
				l.x[i] = l.tx[i] = x;
				l.y[i] = l.ty[i] = y;
				const d = (high * u - light) / LIGHT;
				let a = base * (0.3 + 0.7 * u) + (still ? 0 : 0.42 * Math.exp(-d * d));
				if (h.torn > 0) {
					// what is in it goes up a little and is held, over and over; where the sweater keeps it in its end is one of those
					const up = high * u, down = high - up, goes = still ? 0 : 0.5 * Math.exp(-(((up - gets * ((t * 0.55 + 7 * h.k) % 1.5)) / 13) ** 2));
					a = mix(a, (1 - smooth(up / gets)) * (0.72 + goes) + (down < hangs && j >= this.ends ? 0.9 * (1 - down / hangs) ** 1.3 : 0), h.torn);
				}
				let hid = o!.hides((x - left) / m, (floor - y) / m) ? over : 0;
				if (was?.hides((x - wasAt) / m, (floor - y) / m)) hid = Math.max(hid, 1 - over);
				if (hid) a *= 1 - hid * (blue ? (u < 0.1 ? 0.15 : 0.6) : 1);
				if (h.head < 1) a *= smooth((h.head * 1.2 - u) / 0.2);
				if (h.tail > 0) a *= smooth((u - h.tail * 1.25 + 0.25) / 0.25);
				l.a[i] = i === n - 1 && h.head >= 1 ? 1 : Math.min(1, a);
			}
			const own = tint(tint(WARM, CHILL, h.cold), tint(WARM_LIT, CHILL_LIT, h.cold), Math.max(0, h.lit));
			l.c = l.tc = h.torn > 0 ? tint(own, HOT, h.torn) : own;
			l.on = l.ton = 1;
		});
		return more;
	}
	/** they are all where they go */
	arrive(folk: Folk) {
		this.live(0, true, 0, folk, -1, 0);
	}
}
