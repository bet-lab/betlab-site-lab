// What goes into the heat pump at other temperatures of the water, side by side over the control: each its fall as a
// thumbnail, the threads that end in it and the seven that go on. A touch on one asks for that water.
import { AMBER, GLOW, RED } from './build.js';
import { falls, grade } from './falls.js';
import type { Ink, Stroke } from './ink.js';
import { clamp, mix } from './math.js';
import type { Label } from './scene.js';
import { rich, tint, type RGB } from './stipple.js';

const SILK: RGB = rich([214, 222, 236], 1.3);
const DIM = 0.42;

type Mini = { v: number; x: number; parts: { line: Stroke; full: number }[] };

export class Minis {
	private all: Mini[] = [];
	private y = 0;
	private h = 0;
	private gap = 1;
	private step = 5;
	private v = 0;
	/** one for every `step` °C from `min` to `max` along a line, their threads `pitch` apart, `h` high from `y` down */
	lay(ink: Ink, x: number, y: number, w: number, h: number, pitch: number, min: number, max: number, step: number) {
		const n = Math.round((max - min) / step);
		Object.assign(this, { y, h, step, gap: w / n });
		this.all = Array.from({ length: n + 1 }, (_, i) => {
			const v = min + i * step, { pump: [all, , seven] } = falls(v), mid = x + (i / n) * w, left = mid - (all * pitch) / 2, foot = y + h * (0.86 - 0.02 * grade(v)), parts: Mini['parts'] = [];
			const rows = (from: number, to: number, c: RGB, wd: number, full: number, at: (j: number) => [number, number]) => {
				const line = ink.stroke(2 * (to - from), c, wd);
				line.cut = 2;
				for (let j = from; j < to; j++) at(j).forEach((q, e) => line.to(2 * (j - from) + e, left + (j + 0.5) * pitch, q));
				line.arrive();
				line.pace = 7;
				parts.push({ line, full });
			};
			const end = (j: number) => foot - ((j - seven) / (all - seven)) * 0.34 * h;
			rows(seven, all, SILK, 0.8, 0.8, (j) => [y, end(j)]);
			rows(seven, all, RED, 1.3, 1, (j) => [end(j) - 0.09 * h, end(j)]);
			rows(0, seven, tint(AMBER, GLOW, 0.1), 1, 1, () => [y, y + h]);
			return { v, x: mid, parts };
		});
	}
	private near = (v: number) => clamp(1 - Math.abs(v - this.v) / this.step);
	aim(v: number) {
		this.v = v;
		for (const m of this.all) for (const { line, full } of m.parts) line.ton = full * mix(DIM, 1, this.near(m.v));
	}
	hit(x: number, y: number): number | undefined {
		return this.all.find((m) => Math.abs(x - m.x) < this.gap / 2 && y > this.y - 8 && y < this.y + this.h + 24)?.v;
	}
	get foot() {
		return this.y + this.h + 5;
	}
	/** how much goes in at each: the words `p<°C>` */
	labels(): Label[] {
		return this.all.map(({ v, x }) => ({ key: `p${v}`, x, y: this.foot, text: `p${v}`, kind: 'mark' as const, at: 'middle' as const, tone: this.near(v) > 0.5 ? ('warm' as const) : ('quiet' as const) }));
	}
}
