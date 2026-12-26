// A street on a summer's day, seen by somebody who stands in it, from one edge of the window to the other, and the two
// rows of trees that are planted in it today. The reader sets how old they are.
import { RED } from './build.js';
import { Gain } from './gain.js';
import { clamp, smooth } from './math.js';
import { type Label, type Numbers, Scene } from './scene.js';
import { Ages } from './shade-ages.js';
import { Bright } from './shade-bright.js';
import { Day, ROW } from './shade-day.js';
import { cast, Folk } from './shade-folk.js';
import { Ground } from './shade-ground.js';
import { Hours } from './shade-hours.js';
import { Rows } from './shade-rows.js';
import { Street } from './shade-street.js';
import { Eye } from './shade-view.js';
import { above, DANGER, DAWN, DUSK, feels, ground, LAST, meet, STRAIN } from './shade.js';
import type { RGB } from './stipple.js';

/** the hour the street stands at while its trees grow */
const THREE = 15;
/** the light of the numbers once they are no danger any more: that of the line of the day where it is under the bound */
const MILD: RGB = [190, 208, 232];
/** s: how long the trees have to have stood before the day goes on, and how long an hour of it takes */
const WAITS = 3.2, HOUR = 0.95;

export class Shade extends Scene {
	readonly range = { min: 0, max: LAST, step: 0.25, press: 5, start: 0, rest: LAST, time: 9, stops: [[0, 3], [10, 2.6], [20, 2.8], [LAST, 0]] as [number, number][], marks: [0, 10, 20, 30], middle: true };
	private readonly gains = [new Gain('feels', RED, { tone: 'red' }), new Gain('ground', RED, { tone: 'red' })];
	private readonly day = new Day();
	override readonly plate = cast();
	private readonly rows = new Rows();
	private readonly street = new Street();
	private readonly bright = new Bright();
	private readonly field = new Ground();
	private readonly folk = new Folk();
	private readonly hours = new Hours();
	private readonly ages = new Ages();
	private old = -1;
	/** how long the trees have stood as they are, s, and the light they were drawn in last */
	private stood = 0;
	private drawn = -1;
	/** s: how long the leaves have been moving */
	private breeze = 0;
	private hour = THREE;
	/** where the name of the row of what it feels like stands */
	private name = { x: 0, y: 0 };
	private show = { left: 0, right: 0, side: 1, top: 0, over: 1, low: 0, under: 1 };
	private dark: { x0: number; y0: number; x1: number; y1: number; soft: number }[] = [];
	private readonly seen = (x: number, y: number) => {
		const { show: s } = this;
		let a = smooth((x - s.left) / s.side) * smooth((s.right - x) / s.side) * smooth((y - s.top) / s.over) * smooth((s.low - y) / s.under);
		for (const d of this.dark) a *= smooth(Math.max(d.x0 - x, x - d.x1, d.y0 - y, y - d.y1) / d.soft);
		return a;
	};

	lay(w: number, pad: number, small: boolean, tall: number) {
		const { ink, dots: s } = this, inner = w - 2 * pad, wide = !small && inner >= 1080;
		s.clear();
		ink.clear();
		this.flock.clear();
		this.dark = [];
		this.heading = null;
		this.old = -1;
		this.above = wide ? 36 : 0;
		if (wide) this.heading = { x: pad, y: -8, w: clamp(inner * 0.262, 300, 440), size: Math.round(clamp(inner * 0.037, 34, 60)), column: true };
		// in a window that is higher than it is wide there would be nothing but sky over the trees; in a low one the words at
		// the left need more than there is
		const h = Math.max(Math.min(tall - 1, 0.8 * w), 600, this.heading ? this.measure(this.heading) + 282 : 0), high = wide ? h - 266 : small ? 300 : 380, top = wide ? -36 : 0;
		if (this.heading) {
			const at = this.heading;
			this.dark.push({ x0: -300, y0: -300, x1: pad + at.w - 30, y1: at.y + this.measure(at) - 10, soft: 130 }, { x0: -300, y0: 0, x1: pad + 190, y1: 2000, soft: 170 });
		}
		this.show = { left: -60, right: w + 60, side: wide ? 130 : 70, top: wide ? top - 30 : 0, over: wide ? 60 : 70, low: high + 4, under: 54 };
		// seen by somebody of a grown person's height who stands at the kerb: all heads are at the height of the far end
		// in a narrow window from the pavement itself, or the two would be over its edge
		const px = wide ? pad + inner * 0.62 : w * (small ? 0.4 : 0.5), side = small ? 2.9 : 1.4, up = 1.55, foot = small ? 14 : 28, first = 10.5;
		// the ground takes a third of it, but in a window that is high for its width no more than lets the two stand in it whole
		const deep = Math.min((high - top) * 0.335, foot + up * Folk.most(w - px, side)), eye = new Eye(px, high - deep, wide ? inner * 0.44 : w * (small ? 0.74 : 0.54), up, side);
		this.day.first = first;
		// the two walk as near as the picture lets them stand on the ground
		const view = this.seen, near = (eye.f * eye.high) / (deep - foot), size = (eye.f / near / 122) ** 0.85;
		this.folk.lay(this.plate, eye, near, size, w, top, high, [ROW, first], small);
		Object.assign(this.plate, { least: 0.44, most: 0.84, edge: [-2, -1, high - 14, high + 10] });
		this.field.lay(s, ink, eye, view, w, high, wide ? 8.8 : 6.5, small ? 40 : 76, 5, this.folk, top, small);
		this.street.lay(ink, eye, view, w, 4, this.folk, top, small);
		this.bright.lay(s, eye, view, this.street.houses, this.street.bodies, this.folk, w, top, small ? 4.4 : 5.2);
		this.rows.lay(s, ink, eye, view, this.folk, w, top, first, 13, small ? 20000 : 40000, small);
		const row = (x: number, foot: number, long: number, m: number) => this.ages.lay(s, ink, this.rows.frame, x, foot, long, m);
		if (wide) {
			const side = 250, right = clamp(inner * 0.163, 200, 300), y = h - 272, from = pad + side + 20;
			this.gains[0].lay(ink, pad, y - 4, side - 40, false);
			this.gains[1].lay(ink, pad + inner - right, y - 4, right, false);
			this.hours.lay(s, ink, from, y, pad + inner - right - 44 - from, 107, false);
			// the last tree stands within the margin, over the end of the line
			const m = 4.3, long = inner - side - 24;
			row(pad + side, h - 76, long, m);
			this.height = h;
			this.rail = { x: pad + side, w: long };
			// its name beside the trees, that of what they bring beside the row of it
			this.knob = { x: pad, y: h - 134, w: side + long, h: 134, side };
			this.name = { x: pad, y: h - 72 };
		} else {
			const inset = 24, m = small ? 3.5 : 4.2, y = high + 12, tall = 44 + 14.7 * m + 92, foot = y + tall - 92, low = y + tall + 34;
			this.rail = { x: pad + inset, w: inner - 2 * inset };
			this.knob = { x: pad, y, w: inner, h: tall, inset };
			row(pad + inset, foot, inner - 2 * inset, m);
			this.name = { x: pad, y: foot + 5 };
			this.ages.under = 22;
			this.gains.forEach((g, i) => g.lay(ink, pad + (i * (inner + 20)) / 2, low, (inner - 20) / 2, true, small ? 'mark' : 'name'));
			const top = low + Gain.tall(true) + (small ? 62 : 30);
			this.hours.lay(s, ink, pad, top, inner, small ? 112 : 120, small);
			this.height = top + (small ? 112 : 120) + 34;
		}
	}
	aim(v: number) {
		if (v !== this.v) this.stood = 0;
		this.v = v;
		// both from 0 °C on
		this.gains[0].aim(feels(v, THREE) / feels(null, THREE));
		this.gains[1].aim(ground(v, THREE) / ground(null, THREE));
		const mild = Math.round(feels(v, THREE)) < DANGER;
		for (const g of this.gains) g.light(mild ? MILD : RED, mild ? 'pale' : 'red');
		this.ages.aim(v);
		this.hours.aim(v);
	}
	/** While the trees grow it stays three in the afternoon. Once they have stood for a while the day goes on from there,
	 *  over and over: from evening to morning it can jump, since in neither is there any sun in the street. */
	live(dt: number, still: boolean, soon = dt) {
		if (still) this.stood = 0;
		else {
			this.stood += dt;
			this.breeze += dt;
		}
		if (this.stood > WAITS) {
			this.hour += (dt / HOUR) * smooth((this.stood - WAITS) / 1.5);
			if (this.hour >= DUSK) this.hour = DAWN;
		} else if (still || this.stood >= 1.5 || Math.abs(THREE - this.hour) < 0.01) this.hour = THREE;
		else this.hour += (THREE - this.hour) * (1 - Math.exp(-soon * 6));
	}
	/** the trees at an age, and the light at the hour */
	private set(y: number, k: number) {
		if (y !== this.old) {
			this.old = y;
			this.folk.grow(y);
			this.rows.grow(y);
			this.street.grow(this.rows.rounds, this.rows.thick);
			this.bright.grow(this.rows.rounds, this.rows.thick);
			this.hours.grow(y);
			this.drawn = -1;
		}
		if (this.hour !== this.drawn) {
			this.day.set(this.hour, y);
			this.street.light(this.day);
			this.bright.light(this.day);
			this.rows.light(this.day);
			this.hours.run(this.hour);
			this.drawn = this.hour;
		}
		this.field.light(this.day, k, this.breeze, this.rows.thick);
		this.folk.light(this.day, k);
	}
	go(dt: number): boolean {
		const d = this.v - this.old, there = Math.abs(d) < 0.01;
		this.set(there ? this.v : this.old + d * (1 - Math.exp(-dt * 3.6)), 1 - Math.exp(-dt * 12));
		return super.go(dt) || !there || (this.stood <= WAITS && this.hour !== THREE);
	}
	arrive() {
		this.set(this.v, 1);
		super.arrive();
	}
	labels(): Label[] {
		return [...this.gains.flatMap((g) => g.labels()), { key: 'row', ...this.name, text: 'row', kind: 'mark' }, ...this.ages.labels(), ...this.hours.labels()];
	}
	along(): Label[] {
		return [...this.folk.labels(), ...this.hours.along()];
	}
	hit(x: number, y: number): number | undefined {
		return this.ages.hit(x, y);
	}
	numbers(): Numbers {
		const { v } = this, now = Math.round(feels(v, THREE)), was = Math.round(feels(null, THREE));
		return { v: Math.round(v), meet: meet(v) ? 1 : 0, feels: now, was, less: was - now, ground: Math.round(ground(v, THREE)), groundWas: Math.round(ground(null, THREE)), danger: DANGER, strain: STRAIN, hot: +above(DANGER, v).toFixed(1), hotWas: +above(DANGER, null).toFixed(1) };
	}
}
