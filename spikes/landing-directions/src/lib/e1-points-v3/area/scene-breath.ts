// A classroom on a winter morning, as the last row sees it: twenty-five at their desks, one at the board, all of them
// dots of a photograph, and the air they have breathed out as red dots that fill the room. The morning runs by itself,
// from nine to twelve, and in the breaks most of them go out. The reader sets how the room is aired: the windows stay
// shut, open wide in the breaks or stand ajar, or a ventilation unit brings fresh air in and lets the used air warm it. Beside the
// room hangs one breath, a pair of lungs with a thousand ends, as many of them red as somebody has breathed out before;
// over the control lies the same morning for each way of airing. One light runs along it, and room, lungs, clock and
// light always show the same minute.
import { AMBER, RED } from './build.js';
import { Air, BOTH, BREAKS, FANNED, ONE } from './breath-air.js';
import { Lungs } from './breath-lungs.js';
import { Breaths } from './breath-mouths.js';
import { GOOD, LIMIT, Mornings, MORNINGS } from './breath-mornings.js';
import { CLASS_PHOTO } from './breath-class.js';
import { CASE, device } from './breath-unit.js';
import { H, PANES, Room } from './breath-room.js';
import { AIRINGS, FROM, lesson, litres, TILL } from './breath.js';
import { Eye, Pen } from './breath-view.js';
import { Gain } from './gain.js';
import type { Stroke } from './ink.js';
import { clamp, mix, smooth } from './math.js';
import type { Box } from './quarter-pen.js';
import { Plate } from './plate.js';
import { type Label, type Numbers, Scene } from './scene.js';
import type { RGB } from './stipple.js';

const LAST = AIRINGS.length - 1, HOT = Math.max(...MORNINGS.map((m) => m.heat));
/** s: how long a lesson and a break take in the picture, and how long it rests before the morning begins again */
const LESSON = 2.4, BREAK = 1.6, REST = 0.8, ALL = 3 * (LESSON + BREAK) + REST;
/** the hour at a time of the picture */
const hourAt = (t: number) => {
	const i = Math.min(2, Math.floor(t / (LESSON + BREAK))), s = t - i * (LESSON + BREAK);
	return t >= ALL - REST ? TILL : FROM + i + (s < LESSON ? ((s / LESSON) * 5) / 6 : 5 / 6 + (s - LESSON) / BREAK / 6);
};
/** where it stands still: at the end of the third lesson, and where the windows are opened in the breaks, in one of these */
const stillAt = (v: number) => (v === BREAKS ? 10.92 : 11.81);
const STEEL: RGB = [178, 192, 216];
/** Where the photograph was taken from, m, and how far that eye is turned to the windows, rad; and how far the photograph
 *  reaches to either side of what it looks at and over it, for every metre that is away. */
const STOOD = { x: 5.95, y: -1.9, z: 1.8, turn: (22 * Math.PI) / 180 }, SIDE = 0.85, OVER = 0.4, UNDER = 0.52;
/** what a small window shows of it */
const PART: readonly [number, number] = [-0.56, 0.72];

export class Breath extends Scene {
	readonly range = { min: 0, max: LAST, step: 1, start: 0, rest: LAST, time: 2.4, even: true, stops: [[0, 11.2], [1, 5.6], [3, 3.8], [LAST, 0]] as [number, number][], marks: [] as number[] };
	private readonly gains = [new Gain('again', RED, { tone: 'red' }), new Gain('heat', AMBER, { tone: 'warm' })];
	override readonly plate = new Plate(CLASS_PHOTO);
	private readonly room = new Room();
	private readonly air = new Air();
	private readonly breaths = new Breaths();
	private readonly lungs = new Lungs();
	private readonly mornings = new Mornings();
	private small = false;
	private wide = false;
	private unit!: Stroke;
	/** where the names of the ways of airing stand, under the control */
	private names = { x: 0, gap: 0, y: 0 };
	private spots: Record<string, { x: number; y: number; w?: number }> = {};
	/** where words stand in the picture, px: the air keeps away from them */
	private clear: Box[] = [];
	private clock = 0;
	/** litres to a dot */
	private each = 5;
	/** how far the morning is in the picture, s: it begins with everybody going out; the way the room is aired as it shows, eased */
	private t = ALL - REST;
	private out = 0;
	private airs = [0, 0, 0, 0, 0];
	private tilt = [0, 0, 0, 0];
	private turn = [0, 0, 0, 0];
	private high = 0;
	private warm = 0;
	/** whether any of this still has some way to go */
	private going = false;
	/** the light on the small graph */
	private light: { x: number; hour: number } | null = null;

	lay(w: number, pad: number, small: boolean, tall: number) {
		const { ink, dots: s } = this, inner = w - 2 * pad, wide = !small && inner >= 1080, end = pad + inner;
		s.clear();
		ink.clear();
		this.flock.clear();
		Object.assign(this, { small, wide, each: small ? 10 : 5 });
		this.above = wide ? 36 : small ? 0 : 10;
		this.heading = null;
		this.spots = {};
		// nothing is cut off at the picture's upper edge
		this.clear = [{ x0: -99, x1: w + 99, y0: -999, y1: 2 - this.above }];
		const many = MORNINGS.length - 1;
		if (wide) {
			const side = 306, gap = (inner - side) / (many + 0.84), one = 0.84 * gap, two = gap < 176 ? 18 : 0, left = pad + Math.max(inner * 0.28, 366);
			// in a window that is high for its width the picture ends not far under what the photograph shows
			const most = ((OVER + UNDER) * (w - left + 8)) / (2 * SIDE) - this.above + 90 + 114 + 25 + 79 + two;
			const h = Math.max(Math.min(tall - 1, most), 600), ground = h - 79 - two, graph = clamp(h * 0.114, 78, 114), low = ground - graph - 25;
			const size = Math.round(clamp(inner * 0.036, 34, 60)), at = { x: pad, y: -8, w: left - pad - 8, size, column: true };
			while (at.size > 32 && this.measure(at) > low - 190) at.size -= 2;
			this.heading = at;
			// one breath under the words, and what part of it is not fresh
			const top = at.y + this.measure(at) + 17, high = low - top, lw = Math.min(left - pad - 204, (high - 24) / Lungs.tall(1));
			this.lungs.lay(s, ink, left - 18 - lw / 2, low - Lungs.tall(lw), lw, false);
			this.spots.lungs = { x: left - 18 - lw / 2, y: low - Lungs.tall(lw) - 24 };
			this.gains[0].lay(ink, pad, low - 128, 162, false);
			const right = clamp(inner * 0.2, 262, 320);
			this.gains[1].lay(ink, end - right, -20, right, false);
			this.clear = [{ x0: end - right - 12, x1: w, y0: -60, y1: 98 }, ...this.clear];
			this.seen(left - 8, w, -this.above, low, left);
			this.mornings.lay(s, ink, pad + side + one / 2, gap, one, ground, graph, pad, false);
			this.rail = { x: pad + side + one / 2, w: many * gap };
			// (where the names under it take two lines, its line stands higher by one of them)
			this.knob = { x: pad, y: ground - graph - 15, w: inner - one / 2, h: h - two - ground + graph + 15, side: side + one / 2 };
			// it stands on the line it names
			this.spots.limit = { x: pad, y: this.mornings.limit - 20 };
			this.names = { x: this.rail.x, gap, y: ground + 60 };
			this.height = h;
		} else {
			const top = small ? 6 : 0.02 * inner, low = top + w * (small ? 0.63 : 0.49);
			this.seen(0, w, top, low, pad);
			const from = low + (small ? 48 : 26), graph = small ? 60 : 66, gap = inner / (many + (small ? 0.86 : 0.82)), one = gap * (small ? 0.86 : 0.82), ground = from + 44 + 20 + graph, foot = ground + 44 + 36;
			this.mornings.lay(s, ink, pad + one / 2, gap, one, ground, graph, pad, small);
			this.knob = { x: pad, y: from, w: inner, h: foot - from, inset: one / 2 };
			this.rail = { x: pad + one / 2, w: many * gap };
			this.names = { x: this.rail.x, gap, y: foot - (small ? 18 : 19) };
			this.spots.limit = { x: end, y: this.mornings.limit - (small ? 34 : 38) };
			if (small) {
				const y = foot + 20, lw = Math.min(inner * 0.66, 270);
				this.gains.forEach((g, i) => g.lay(ink, pad + (i * (inner + 20)) / 2, y, (inner - 20) / 2, true));
				this.lungs.lay(s, ink, pad + inner / 2, y + Gain.tall(true) + 54, lw, true);
				this.spots.lungs = { x: pad, y: y + Gain.tall(true) + 24 };
				this.height = y + Gain.tall(true) + 54 + Lungs.tall(lw) + 6;
			} else {
				const y = foot + 50, lw = 170, third = (inner - lw - 2 * 40) / 2;
				this.lungs.lay(s, ink, pad + lw / 2, y + 24, lw, false);
				this.spots.lungs = { x: pad, y };
				this.gains.forEach((g, i) => g.lay(ink, pad + lw + 40 + i * (third + 40), y + 46, third, false));
				this.height = y + 24 + Lungs.tall(lw) + 6;
			}
		}
	}
	/** how much of the picture comes out of the dark at a place, and stays clear of the words in it */
	private readonly shown = (x: number, y: number) => {
		let a = this.plate.shown(x, y);
		for (const { x0, x1, y0, y1 } of this.clear) a *= clamp(Math.max(x0 - x, x - x1, y0 - y, y - y1) / 22);
		return a;
	};
	/** sets the room out between two sides, a top and a foot; `from`: where its words may begin */
	private seen(x0: number, x1: number, y0: number, y1: number, from: number) {
		const { ink, dots: s, plate, small, wide } = this, [l, r] = small ? PART : [-SIDE, SIDE], over = wide ? OVER : 0.28;
		// as large as the photograph reaches from side to side, but never so large that its front rows lie under the foot
		const f = Math.min((x1 - x0) / (r - l), (y1 - y0) / (over + UNDER)), eye = new Eye(STOOD.x, STOOD.y, STOOD.z, STOOD.turn, f, x1 - r * f, y0 + over * f), left = eye.px + l * f, size = (f / 616) ** 0.6;
		plate.lie(eye.px - SIDE * f, eye.py - OVER * f, 2 * SIDE * f);
		Object.assign(plate, { least: (small ? 0.5 : 0.44) * size, most: (small ? 0.8 : 0.84) * size, edge: [wide ? left : left - 2, wide ? left + 90 : left - 1, y1 - (wide ? 0.16 : 0.13) * f, y1 + (wide ? -18 : 8)] });
		// what a red dot stands for is said right under the picture, or where it has gone into the dark at its foot
		this.spots.key = { x: wide ? from + 14 : from, y: small ? y1 + 7 : y1 - (wide ? 19 : -2) };
		const unit = device(eye);
		this.room.lay(ink, eye, plate, 2 * SIDE * f, { x: left - 4, y: y0 - 8, w: x1 - left + 8, h: y1 - y0 + 24, res: small ? 2 : 1.5 }, unit, small, this.shown);
		// how cold it is out there is said in the first window
		const [cx, cy] = eye.at([0, PANES[0][1], 2.14]), ox = Math.max(cx - (wide ? 53 : 48), 46), oy = cy - 9;
		this.spots.cold = { x: ox, y: oy };
		this.air.lay(s, ink, this.room, litres(MORNINGS[0].most) / this.each, small, small ? { x0: -99, x1: -99, y0: 0, y1: 0 } : { x0: ox - 42, x1: ox + 42, y0: oy + 2, y1: oy + 17 });
		// the unit under the ceiling: nothing stands before it, and what of it lies behind something of its own is not seen
		const pen = new Pen(small ? 0.2 : 0.1, 1.6);
		for (const q of unit.lines) this.room.sight.draw(q.pts, q.a, { on: pen }, { slack: 0.07, step: 1 });
		this.unit = pen.draw(ink, STEEL, small ? 0.7 : 1, 0);
		this.unit.pace = 4;
		this.breaths.lay(s, this.room, small);
		// its name stands clear of the rods it hangs on
		const { x: [ux, vx], y: [uy], z: [, uz] } = CASE;
		this.spots.unit = { x: Math.max(eye.at([ux, uy, uz])[0], from), y: Math.max(eye.at([vx, uy, H])[1] - (small ? 25 : 31), 4 - this.above) };
	}

	aim(v: number) {
		this.v = v;
		const fine = MORNINGS[v].mean <= LIMIT;
		this.gains[0].light(fine ? GOOD : RED, fine ? 'pale' : 'red');
		this.gains[0].aim(MORNINGS[v].mean / MORNINGS[0].mean);
		this.gains[1].aim(MORNINGS[v].heat / HOT);
		this.mornings.aim(v);
		this.unit.ton = v === FANNED ? 0.62 : 0;
	}
	live(dt: number, still: boolean, soon = dt) {
		const { v, room } = this;
		if (!still) {
			this.t = (this.t + dt) % ALL;
			this.clock += dt;
		}
		const { t } = this, hour = still ? stillAt(v) : hourAt(t), last = !still && t >= ALL - REST, away = !lesson(hour) || hour >= TILL - 1e-6;
		this.going = false;
		// one of them on its way: what has been set is reached in a picture that has been stopped, too
		const goes = (is: number, to: number, pace: number) => {
			if (still || Math.abs(to - is) < 0.002) return to;
			this.going = true;
			return is + (to - is) * (1 - Math.exp(-soon * pace));
		};
		this.out = goes(this.out, away ? 1 : 0, 3.6);
		for (let i = 0; i < this.airs.length; i++) this.airs[i] = goes(this.airs[i], i === v && (v > BREAKS || (v === BREAKS && away)) ? 1 : 0, 4);
		const lean = 0.115;
		for (let i = 0; i < 4; i++) {
			this.tilt[i] = goes(this.tilt[i], v === BOTH || (v === ONE && i === 1) ? lean : 0, 6);
			this.turn[i] = goes(this.turn[i], v === BREAKS && away ? 1.25 : 0, 6);
		}
		this.high = goes(this.high, v === BOTH ? 0.42 : 0, 6);
		this.warm = goes(this.warm, MORNINGS[v].heat / HOT, 4);
		room.open(this.tilt, this.turn, this.high);
		room.there(this.out, this.airs[FANNED], this.clock, still);
		this.breaths.live(this.clock, this.out, still);
		// the board fills in the course of a lesson, and is clean again when the next one begins
		room.written(still ? 1 : away ? 1 : clamp((((hour - FROM) % 1) * 60) / 40));
		room.heat(this.warm);
		room.time(hour);
		const { share } = MORNINGS[v], m = clamp((hour - FROM) * 60, 0, share.length - 1), i = Math.min(share.length - 2, Math.floor(m)), now = mix(share[i], share[i + 1], m - i);
		// before the morning begins again the room empties
		if (this.air.live(dt, last ? 0 : litres(now) / this.each, v, this.out, this.airs, still, soon)) this.going = true;
		this.lungs.live(dt, now, still);
		const x = this.mornings.run(hour, still ? 1 : smooth(t * 5) * smooth((ALL - t) / 0.4));
		this.light = { x, hour };
	}
	go(dt: number): boolean {
		return super.go(dt) || this.going;
	}
	hit(x: number, y: number) {
		return this.mornings.hit(x, y);
	}
	labels(): Label[] {
		const { spots: p, names, small, wide, v } = this, out: Label[] = [];
		out.push({ key: 'limit', ...p.limit, text: 'limit', kind: 'mark', at: wide ? 'start' : 'end', tone: 'pale' });
		out.push({ key: 'key', ...p.key, text: 'key', kind: 'mark' });
		if (!small) out.push({ key: 'cold', ...p.cold, text: 'cold', kind: 'mark', at: 'middle', tone: 'cold' });
		AIRINGS.forEach((_, i) => out.push({ key: `n${i}`, x: names.x + i * names.gap, y: names.y, w: names.gap - 8, text: `${small ? 's' : 'n'}${i}`, kind: 'mark', at: 'middle', tone: i === v ? 'pale' : 'quiet' }));
		if (v === FANNED) out.push({ key: 'unit', ...p.unit, text: 'unit', kind: 'mark', tone: 'warm' });
		return [...out, ...this.mornings.labels(), ...this.gains.flatMap((g) => g.labels())];
	}
	along(): Label[] {
		const { light, mornings, small, wide, spots: { lungs } } = this, half = small ? 43 : 47, from = this.rail.x - mornings.w / 2, end = this.rail.x + this.rail.w + mornings.w / 2;
		if (!light) return [];
		return [
			{ key: 'hour', x: clamp(light.x, from + half, end - half), y: mornings.top - (small ? 18 : 20), text: 'hour', kind: 'mark', at: 'middle' },
			{ key: 'lungs', ...lungs, text: 'lungs', kind: small ? 'name' : 'mark', at: wide ? 'middle' : 'start' }
		];
	}
	numbers(): Numbers {
		const m = MORNINGS[this.v], one = (s: number) => Math.round(1 / s), at = () => this.light;
		return {
			v: this.v,
			each: this.each,
			again: one(m.mean),
			heat: +m.heat.toFixed(1),
			...Object.fromEntries(MORNINGS.map((x, i) => [`w${i}`, one(x.mean)])),
			// it goes with the light: whoever reads it gets the minute the picture stands at
			get hour() {
				return at()?.hour ?? FROM;
			}
		};
	}
}
