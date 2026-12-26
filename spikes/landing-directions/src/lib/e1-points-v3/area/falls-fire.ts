// What the gas and the electricity become before they are any use to a room: the row of flames of a boiler, in threads
// of light, and the coiled wire of a heater, which glows.
import { AMBER, GLOW } from './build.js';
import type { Ink, Stroke } from './ink.js';
import { seeded, smooth } from './math.js';
import { rich, tint, type RGB } from './stipple.js';

const LINE: RGB = [158, 174, 198];
const TIP = rich([240, 150, 74], 1.15);

const hearth = (ink: Ink, x: number, y: number, w: number, high: number, a: number) => {
	const l = ink.rule(Array.from({ length: 13 }, (_, i) => [x + (i / 12) * w, y]), AMBER, a, high);
	for (let i = 0; i < 13; i++) l.a[i] = smooth(i / 1.6) * smooth((12 - i) / 1.6);
};

/** the wire: its loops in front are brighter than those behind */
export function coil(ink: Ink, x: number, y: number, w: number, size: number) {
	hearth(ink, x - 4, y, w + 8, 6 * size, 0.36);
	const turns = Math.round(w / (1.35 * size)), n = turns * 14 + 1, wire = ink.rule(Array.from({ length: n }, (_, i) => { const u = i / 14, a = u * 2 * Math.PI; return [x + 0.6 * size + (u / turns) * (w - 1.2 * size) + 0.62 * size * Math.sin(a), y - size * Math.cos(a)] as const; }), tint(AMBER, GLOW, 0.4), 1, Math.max(1.2, 0.2 * size));
	for (let i = 0; i < n; i++) wire.a[i] = 0.62 - 0.38 * Math.sin((i / 14) * 2 * Math.PI);
}

/** a tongue of flame is a veil of so many threads of light, of so many points */
const VEIL = 9, UP = 9;

export class Flames {
	private all: { line: Stroke; x: number; side: number; k: number }[] = [];
	private y = 0;
	private high = 0;
	/** a row of `n` of them over a width, their foot at `y` */
	lay(ink: Ink, x: number, y: number, w: number, n: number, high: number) {
		const next = seeded(41);
		Object.assign(this, { y, high });
		hearth(ink, x - 4, y - 0.4 * high, w + 8, 1.9 * high, 0.34);
		ink.rule([[x, y + 3], [x + w, y + 3]], LINE, 0.7, 1.4);
		this.all = [];
		for (let j = 0; j < n; j++) {
			const at = x + ((j + 0.5) / n) * w, k = next();
			for (let q = 0; q < VEIL; q++) {
				const side = (2 * q) / (VEIL - 1) - 1, line = ink.stroke(UP, tint(GLOW, TIP, 0.25 + 0.6 * side * side), high > 24 ? 1.5 : 1.1);
				for (let i = 0; i < UP; i++) line.a[i] = smooth((i + 0.6) / 1.4) * (1 - i / (UP - 1)) ** 0.7;
				line.on = line.ton = 0.8;
				this.all.push({ line, x: at, side, k });
			}
		}
	}
	live(t: number) {
		const { high, y } = this;
		for (const { line, x, side, k } of this.all) {
			const tall = high * (1 + 0.12 * Math.sin(t * 8.7 + k * 40) + 0.09 * Math.sin(t * 5.1 + k * 90)) * (1 - 0.3 * side * side);
			// widest low down, it comes to a point that sways
			line.way((u) => [x + side * 0.27 * high * Math.min(1, 0.55 + 2.4 * u) * (1 - u) ** 1.6 + 0.12 * high * Math.sin(t * 6 + k * 60 - 2.4 * u) * u * u, y - tall * u]);
			line.x.set(line.tx);
			line.y.set(line.ty);
		}
	}
}
