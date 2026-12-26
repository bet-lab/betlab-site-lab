// The whole test over its control: at every half day the lengths that are still possible then, as they lie in the large
// picture and on the same measure all along, wide and low where little is known, narrow and high at the end. Amber as far
// as the best guess is enough, blue beyond it. The hour that is set shines, and a touch on another asks for it.
import { carries, GOOD, HOURS, hours, POOR, takes } from './holes.js';
import { many } from './futures-fans.js';
import type { Ink, Stroke } from './ink.js';
import type { Label } from './scene.js';
import { clamp, mix, smooth } from './math.js';
import { tint, type RGB } from './stipple.js';

const EVERY = 12, POINTS = 90;
/** how strongly the hours that are not set show */
const DIM = 0.34;
/** the middle of all lengths, in holes, and how many there are to either side */
const SHORT = takes(GOOD), LONG = takes(POOR), AMID = (SHORT + LONG) / 2;

export class Bells {
	private x = 0;
	private w = 0;
	private y = 0;
	private h = 0;
	private bells: { hour: number; parts: { line: Stroke; full: number }[] }[] = [];
	private readonly px = (hour: number) => this.x + (hour / HOURS) * this.w;
	/** `gap`: how far apart its hairlines stand, px */
	lay(ink: Ink, { x, y, w, h, gap, own, owe, line }: { x: number; y: number; w: number; h: number; gap: number; own: RGB; owe: RGB; line: RGB }) {
		Object.assign(this, { x, y, w, h });
		const unit = Math.min((w * EVERY) / HOURS - gap * 2, 156) / (LONG - SHORT), foot = y + h, top = hours[HOURS].most;
		this.bells = Array.from({ length: HOURS / EVERY + 1 }, (_, i) => {
			const hour = i * EVERY, { close, guess } = hours[hour], at = (n: number) => this.px(hour) + (n - AMID) * unit, high = (n: number) => (close(carries(n)) / top) * h;
			const hairs = (c: RGB, from: number, to: number) =>
				many(ink, c, gap * 0.5, 0, (put, lift) => {
					for (let px = Math.ceil(at(from) / gap) * gap; px <= at(to); px += gap) {
						const up = high(AMID + (px - this.px(hour)) / unit);
						if (up < 0.8) continue;
						put(px, foot, 0.5);
						put(px, foot - up, 1);
						lift();
					}
				});
			const brim = ink.rule(
				Array.from({ length: POINTS }, (_, j) => {
					const n = takes(mix(GOOD, POOR, j / (POINTS - 1)));
					return [at(n), foot - high(n)] as const;
				}),
				tint(line, own, 0.25), 0, 1.1
			);
			// where there is nothing left of it there is no line either
			for (let j = 0; j < POINTS; j++) brim.a[j] = smooth((foot - brim.y[j]) / 1.6);
			return { hour, parts: [{ line: hairs(own, SHORT, guess), full: 0.85 }, { line: hairs(owe, guess, LONG), full: 0.85 }, { line: brim, full: 0.9 }] };
		});
		for (const { parts } of this.bells) for (const { line } of parts) line.pace = 7;
	}
	aim(v: number) {
		for (const { hour, parts } of this.bells) for (const { line, full } of parts) line.ton = full * mix(DIM, 1, smooth(1 - Math.abs(hour - v) / EVERY));
	}
	hit(x: number, y: number): number | undefined {
		if (y < this.y - 8 || y > this.y + this.h + 26 || x < this.x - 30 || x > this.x + this.w + 30) return undefined;
		return EVERY * Math.round((HOURS / EVERY) * clamp((x - this.x) / this.w));
	}
	/** where the numbers under it stand */
	get foot() {
		return this.y + this.h + 5;
	}
	/** how many are drilled if the test ends there, by the rule `rule` */
	labels(v: number, rule: number): Label[] {
		return this.bells.map(({ hour }) => ({ key: `n${hour}`, x: this.px(hour), y: this.foot, text: 'n', says: `${hours[hour].drill[rule]}`, kind: 'mark', at: 'middle', tone: hour === v ? 'warm' : 'quiet' }));
	}
}
