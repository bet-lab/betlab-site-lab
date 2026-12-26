// The ground of the holes, seen from the front: loose dots that lie in beds, the first hole with its pipe, in which warm
// water goes down and comes back up while the ground around it warms, and beside it the others as so many hairpins: amber
// as many as the best guess takes, blue what is drilled besides because nobody can be sure, and dotted those that no longer
// have to be.
import { AMBER, cells, GLOW, RED, SOIL } from './build.js';
import { MOST, warmer } from './holes.js';
import type { Ink, Stroke } from './ink.js';
import { clamp, mix, seeded, smooth } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const LINE: RGB = [158, 174, 198], WARM = tint(RED, AMBER, 0.45);
/** the fewest that are ever drilled: those over that are dotted when they no longer have to be */
const FROM = 29;

export class Ground {
	private warm: { i: number; r: number; a: number; c: RGB; size: number }[] = [];
	private pins: Stroke[] = [];
	private dotted: { n: number; line: Stroke }[] = [];
	private pipe: Stroke[] = [];
	private water: { i: number; u: number }[] = [];
	private own: RGB = AMBER;
	private owe: RGB = AMBER;
	private way: [number, number][] = [];
	private long = 0;
	private t = 0;
	private base = 0;
	private deep = 0;
	private flows = 0;
	lay(s: Stipple, ink: Ink, o: { own: RGB; owe: RGB; x0: number; from: number; to: number; base: number; deep: number; metre: number; wide: number; half: number; xh: (n: number) => number; small: boolean }) {
		const { x0, from, to, base, deep, metre, wide, half, xh, small } = o, next = seeded(41);
		Object.assign(this, { base, deep, own: o.own, owe: o.owe });
		// beds of ground, each with its own grain, that dip a little; they fade out below and at the left
		const bed = (x: number, y: number) => {
			const v = (y - base) / deep + 0.05 * Math.sin(x / 170) + 0.03 * Math.sin(x / 61 + 2);
			return v < 0.2 ? 0.95 : v < 0.46 ? 0.5 : v < 0.62 ? 0.95 : v < 0.86 ? 0.42 : 0.75;
		};
		const fade = (x: number, y: number) => smooth((x - from) / (small ? 16 : 40)) * smooth((to + 10 - x) / 24) * smooth((base + deep + (small ? 14 : 22) - y) / (deep * 0.36));
		cells(from, base + 5, to + 8, base + deep + 20, small ? 7 : 8.5, 23, (x, y, k, q) => {
			if (Math.abs(x - x0) < wide + 6) return;
			s.put(x, y, (small ? 0.55 : 0.7) + 0.35 * q, SOIL, fade(x, y) * bed(x, y) * (0.18 + 0.3 * k), k, 6);
		});
		// around the first hole they lie closer, and show how warm the ground is there
		this.warm = [];
		cells(x0 - wide - 6, base + 4, x0 + wide + 6, base + deep + 16, small ? 3.1 : 3.9, 29, (x, y, k, q) => {
			const under = Math.max(0, y - (base + deep - 2)), r = Math.hypot(x - x0, under * 1.3) / metre;
			if (Math.abs(x - x0) < half + 3 && !under) return;
			const a = smooth((base + deep + 16 - y) / 12) * (0.2 + 0.3 * k);
			const size = (small ? 0.6 : 0.78) + 0.34 * q;
			this.warm.push({ i: s.put(x, y, size, SOIL, a * 0.7, k, 5), r, a, c: tint(WARM, AMBER, 0.6 * q), size });
		});
		// the others: a pipe down and up again in each
		const w = small ? 0 : 3.6;
		const pin = (x: number): [number, number][] => (w ? [[x - w, base], [x - w, base + deep - 5], [x - w * 0.7, base + deep - 1.4], [x, base + deep], [x + w * 0.7, base + deep - 1.4], [x + w, base + deep - 5], [x + w, base]] : [[x, base], [x, base + deep]]);
		this.pins = Array.from({ length: MOST - 1 }, (_, i) => {
			const l = ink.stroke(w ? 7 : 2, LINE, small ? 1.1 : 1.2);
			pin(xh(i + 2)).forEach(([x, y], j) => l.to(j, x, y));
			l.arrive();
			l.on = l.ton = 0;
			return l;
		});
		this.dotted = Array.from({ length: MOST - FROM }, (_, i) => {
			const n = FROM + 1 + i, x = xh(n), step = small ? 6 : 6.5, k = Math.floor(deep / step), sides = w ? [-w, w] : [0], l = ink.stroke(2 * k * sides.length, LINE, 1);
			l.cut = 2;
			sides.forEach((dx, side) => {
				for (let j = 0; j < k; j++) {
					l.to(2 * (side * k + j), x + dx, base + 3 + j * step);
					l.to(2 * (side * k + j) + 1, x + dx, base + 3 + j * step + step * 0.42);
				}
			});
			l.arrive();
			l.on = l.ton = 0;
			return { n, line: l };
		});
		// where one would stand that nobody drills
		for (let n = FROM + 1; n <= MOST; n++) ink.rule([[xh(n), base], [xh(n), base + 4]], LINE, 0.4);

		// the first one, large enough to look into: its wall, the pipe in it, and the water on its way
		const p = half * 0.5, floor = base + deep;
		for (const side of [-1, 1]) {
			const l = ink.rule(Array.from({ length: 9 }, (_, i) => [x0 + side * half, base + ((deep + 3) * i) / 8]), LINE, 0.62, small ? 1 : 1.3);
			l.a.fill(1);
		}
		ink.rule([[x0 - half, floor + 3], [x0 + half, floor + 3]], LINE, 0.62, small ? 1 : 1.3);
		this.way = [[x0 - p, base - 1], ...Array.from({ length: 9 }, (_, i): [number, number] => [x0 - p * Math.cos((Math.PI * i) / 8), floor - 3 - p + p * Math.sin((Math.PI * i) / 8)]), [x0 + p, base - 1]];
		this.long = 2 * (deep - 3 - p) + Math.PI * p;
		this.pipe = [GLOW, AMBER].map((c, i) => {
			const l = ink.stroke(this.way.length, c, i ? (small ? 8 : 15) : small ? 1.5 : 2.2);
			this.way.forEach(([x, y], j) => l.to(j, x, y));
			l.arrive();
			l.on = l.ton = 0;
			return l;
		});
		const drops = small ? 12 : 18;
		this.water = Array.from({ length: drops }, (_, i) => ({ i: s.put(x0, base, small ? 1.1 : 1.7, GLOW, 0, next(), 9), u: (i + 0.3 * next()) / drops }));
	}
	/** `hour`: how long the warm water has gone round; `guess`: how many the best guess takes; `holes`: how many are drilled;
	 *  `first`: how many would have been without the test; `there`: whether they are to be seen yet */
	aim(s: Stipple, { hour, guess, holes, first, there }: { hour: number; guess: number; holes: number; first: number; there: boolean }) {
		for (const { i, r, a, c, size } of this.warm) {
			const k = clamp(warmer(Math.max(r, 0.09), hour) / 4.6);
			s.ink(i, tint(SOIL, c, smooth(k * 5)), a * 0.7 + (1 - a * 0.7) * smooth(k * 1.9));
			s.tr[i] = size * (1 + 0.5 * smooth(k * 2));
		}
		this.holes = there ? holes : 0;
		this.guess = guess;
		this.light(0, 0);
		for (const { n, line } of this.dotted) line.ton = there && n > holes && n <= first ? 0.42 : 0;
		this.flows = hour > 0 ? 1 : 0;
		this.pipe[0].tc = hour ? tint(AMBER, GLOW, 0.3) : LINE;
		this.pipe[0].ton = hour ? 0.85 : 0.5;
		this.pipe[1].ton = hour ? 0.42 : 0;
	}
	private holes = 0;
	private guess = 0;
	/** as many of them as are told of light up; `on`: how strongly */
	light(n: number, on: number) {
		this.pins.forEach((l, i) => {
			const sure = i + 2 <= this.guess;
			l.ton = i + 2 <= this.holes ? (sure ? 0.62 : 0.8) + (sure ? 0.36 : 0.2) * (i + 2 <= n ? on : 0) : 0;
			l.tc = sure ? this.own : this.owe;
		});
	}
	/** the others are drilled one after another: how far, 0…1 */
	drill(u: number) {
		const n = this.pins.length;
		this.pins.forEach((l, i) => (l.upto = l.tupto = smooth(u * 1.6 - (0.6 * i) / n)));
	}
	live(s: Stipple, dt: number) {
		this.t += dt * 0.115;
		const { way, long, deep } = this, leg = deep / long;
		for (const { i, u } of this.water) {
			const at = (u + this.t) % 1, n = way.length - 1;
			// down on one side, round the bend, up on the other
			let x: number, y: number;
			if (at < leg || at > 1 - leg) {
				const k = at < leg ? at / leg : (1 - at) / leg, a = at < leg ? way[0] : way[n], b = at < leg ? way[1] : way[n - 1];
				x = a[0];
				y = mix(a[1], b[1], k);
			} else {
				const k = ((at - leg) / (1 - 2 * leg)) * (n - 2) + 1, j = Math.min(n - 2, Math.floor(k));
				x = mix(way[j][0], way[j + 1][0], k - j);
				y = mix(way[j][1], way[j + 1][1], k - j);
			}
			s.x[i] = s.tx[i] = x;
			s.y[i] = s.ty[i] = y;
			s.ta[i] = 0.95 * this.flows * smooth(((y - this.base) / 10) * 1.2);
		}
	}
}
