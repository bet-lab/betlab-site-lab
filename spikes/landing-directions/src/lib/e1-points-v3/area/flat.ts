// A day laid out flat beside the clock, from midnight to midnight: three columns of dots to an hour on a fine base
// line, the hours under it, and across it the light of the hour that is running, in step with the one on the clock.
import type { Label } from './scene.js';
import { GLOW } from './build.js';
import { DAY } from './clock.js';
import type { Ink, Stroke } from './ink.js';
import type { RGB, Stipple } from './stipple.js';

const LINE: RGB = [150, 162, 178];
/** columns to an hour */
const PER = 3;
const COLS = DAY * PER;

export type Dot = { i: number; /** the middle of its column, h */ h: number; /** its row, from the base line up */ row: number };

export class Flat {
	x = 0;
	y = 0;
	w = 0;
	h = 0;
	/** how far the dots are apart, px, and how many rows there are */
	step = 0;
	rows = 0;
	dots: Dot[] = [];
	private hand: Stroke | undefined;
	/** `x`, `y`: its upper left corner; `top`: how many rows a column has (all of them unless said otherwise) */
	lay(s: Stipple, ink: Ink, x: number, y: number, w: number, h: number, c: RGB, top: (h: number) => number = () => 1) {
		const step = w / COLS, rows = Math.max(1, Math.floor((h - 2) / step));
		Object.assign(this, { x, y, w, h, step, rows });
		this.dots = [];
		for (let k = 0; k < COLS; k++) {
			const at = (k + 0.5) / PER;
			for (let row = 0; row < Math.round(top(at) * rows); row++) this.dots.push({ i: s.put(x + (k + 0.5) * step, y + h - 3 - (row + 0.5) * step, step * 0.32, c, 0, 0.5, 6), h: at, row });
		}
		ink.rule([[x, y + h], [x + w, y + h]], LINE, 0.42, 1);
		for (const m of [6, 12, 18]) ink.rule([[x + (w * m) / DAY, y + h], [x + (w * m) / DAY, y + h + 4]], LINE, 0.42, 1);
		this.hand = ink.stroke(2, GLOW, 1);
	}
	/** where an hour and a row stand */
	at = (h: number, row: number): [number, number] => [this.x + (this.w * h) / DAY, this.y + this.h - 3 - row * this.step];
	/** the light of the running hour, from the base line up to where the day stands then: `row` */
	run(h: number, row: number, on: boolean): [number, number] {
		const { hand } = this, [x, y] = this.at(h, row);
		if (hand) {
			hand.x[0] = hand.x[1] = hand.tx[0] = hand.tx[1] = x;
			hand.y[0] = hand.ty[0] = this.y + this.h;
			hand.y[1] = hand.ty[1] = y;
			hand.on = hand.ton = on ? 0.5 : 0;
		}
		return [x, y];
	}
	/** the hours under the line; `key`: what the words of this one begin with */
	labels(key: string): Label[] {
		return [6, 12, 18].map((m) => ({ key: `${key}${m}`, x: this.x + (this.w * m) / DAY, y: this.y + this.h + 7, text: `h${m}`, kind: 'mark' as const, at: 'middle' as const, tone: 'quiet' as const }));
	}
}
