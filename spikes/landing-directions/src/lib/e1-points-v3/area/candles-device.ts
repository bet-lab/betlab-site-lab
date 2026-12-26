// What the candles are used in, small beside the large one: a gas boiler with its blue flame, an electric heater with its
// glowing bars, the unit of a heat pump whose fan turns. Their dots are in candles-things.ts; one gives way to the other.
import { DEVICES } from './candles-things.js';
import { LETTERS, letter } from './candles-wick.js';
import type { Ink, Stroke } from './ink.js';
import { mix, smooth } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const DUSK: RGB = [84, 108, 148], PALE: RGB = [208, 222, 242], BAR: RGB = [255, 146, 66], CORE: RGB = [255, 206, 140], GAS: RGB = [104, 152, 255];
/** half of how wide each of them is, m */
const HALF = [0.215, 0.33, 0.43];
/** the mouth of the heat pump: how far it lies to the side, how high and how wide, m */
const MOUTH = [-0.135, 0.355, 0.215];
const BLADES = 3, EACH = 30, TONGUES = 5;

export class Device {
	private from: number[] = [];
	private glow = new Map<number, number>();
	private fan = 0;
	private gas = 0;
	private rings: Stroke[] = [];
	private on = [0, 0, 0];
	private place = { x: 0, foot: 0, m: [1, 1, 1] };
	private s!: Stipple;

	/** its left edge at `x`, its feet on `foot`; `m`: px to a metre for each of them, so that they stand about as high as each other */
	lay(s: Stipple, ink: Ink, x: number, foot: number, m: readonly number[], size: number) {
		Object.assign(this, { s, place: { x, foot, m }, on: [0, 0, 0] });
		this.glow.clear();
		this.from = DEVICES.map(({ half, first, dots }, k) => {
			const from = s.n, f = m[k];
			let y = first;
			for (let i = 0; i < dots.length; i += 3) {
				y -= letter(dots, i);
				const t = letter(dots, i + 2), hot = Math.floor(t / 9) / 9, cool = (t % 9) / 8, a = Math.max(0.16 + 0.8 * cool, hot);
				this.glow.set(s.put(x + (HALF[k] + ((letter(dots, i + 1) / (LETTERS - 1)) * 2 - 1) * half) * f, foot - y * 0.001 * f, size * (0.66 + 0.36 * Math.max(cool, hot)), hot > 0.12 ? tint(BAR, CORE, hot ** 3) : tint(DUSK, PALE, cool), 0, 0.5, 60), a);
			}
			return from;
		});
		this.from.push(s.n);
		this.fan = s.n;
		for (let i = 0; i < BLADES * EACH; i++) s.put(0, 0, size * 0.8, tint(DUSK, PALE, 0.75), 0, 0.5, 60);
		this.gas = s.n;
		for (let i = 0; i < 3 * TONGUES; i++) s.put(0, 0, size * 0.95, i % 3 === 2 ? tint(GAS, PALE, 0.5) : GAS, 0, 0.5, 60);
		const f = m[2], [mx, my, mr] = MOUTH, cx = x + (HALF[2] + mx) * f, cy = foot - my * f;
		this.rings = [1.04, 0.72, 0.42].map((r) => ink.rule(Array.from({ length: 33 }, (_, i) => [cx + r * mr * f * Math.cos((i / 16) * Math.PI), cy + r * mr * f * Math.sin((i / 16) * Math.PI)]), PALE, 0, 1));
	}
	/** `k`: which of them it is; true while one still gives way to the other */
	draw(k: number, t: number, dt: number, still: boolean): boolean {
		const { s, on, from, glow, place: { x, foot, m } } = this;
		const was = [...on];
		let going = false;
		on.forEach((a, j) => {
			const to = j === k ? 1 : 0;
			if (a === to) return;
			const b = still || Math.abs(to - a) < 0.01 ? to : mix(a, to, 1 - Math.exp(-dt * (to ? 6 : 12)));
			on[j] = b;
			going ||= b !== to;
			for (let i = from[j]; i < from[j + 1]; i++) s.a[i] = s.ta[i] = b * glow.get(i)!;
		});
		const [gas, , pump] = on;
		for (const r of this.rings) r.on = r.ton = 0.34 * pump;
		if (pump > 0 || was[2] > 0)
			for (let i = 0; i < BLADES * EACH; i++) {
				// a blade is narrow at its root, and leans back as it goes out
				const f = m[2], b = i % BLADES, j = Math.floor(i / BLADES), u = (0.5 + j) / EACH, r = MOUTH[2] * Math.sqrt(0.05 + 0.86 * u), v = ((j * 0.618034) % 1) - 0.5, q = 4.4 * t + (b * 2 * Math.PI) / BLADES - 2.4 * r + v * 1.05;
				s.set(this.fan + i, x + (HALF[2] + MOUTH[0] + r * Math.cos(q)) * f, foot - (MOUTH[1] - r * Math.sin(q)) * f, 0.95 * pump);
			}
		if (gas > 0 || was[0] > 0)
			for (let i = 0; i < 3 * TONGUES; i++) {
				const f = m[0], j = Math.floor(i / 3), e = i % 3;
				s.set(this.gas + i, x + (HALF[0] + 0.024 * (j - (TONGUES - 1) / 2)) * f, foot - (0.424 + 0.022 * e * (1 + 0.16 * Math.sin(11 * t + 2.1 * j))) * f, gas * smooth(1.2 - 0.3 * e));
			}
		return going;
	}
}
