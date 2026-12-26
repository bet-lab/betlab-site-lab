// The one who lives in the room: cold, with her arms held close, until it is warm. Her dots (candles-who.ts) go from the one
// gesture to the other, each to the nearest of its kind.
import { LETTERS, letter } from './candles-wick.js';
import { WHO } from './candles-who.js';
import { clamp, mix, smooth } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const COOL: RGB = [128, 176, 240], WARM: RGB = [246, 206, 150], LIGHT: RGB = [250, 246, 238];
const pair = (s: string, i: number) => letter(s, 2 * i) * LETTERS + letter(s, 2 * i + 1);

export class Folk {
	private from = 0;
	private n = 0;
	private readonly at = new Float32Array(6 * WHO.down.length);
	constructor() {
		for (let i = 0, y = WHO.first; i < WHO.down.length; i++) {
			const t = letter(WHO.tone, i);
			y -= letter(WHO.down, i);
			this.at.set([pair(WHO.across, i) / 8280 - 0.5, y / 1000, pair(WHO.x, i) / 8280 - 0.5, (pair(WHO.y, i) / 8280) * 1.9, Math.floor(t / 9) / 9, (t % 9) / 8], 6 * i);
		}
	}
	/** her feet at `x`, `foot`; `m`: px to a metre */
	lay(s: Stipple, x: number, foot: number, m: number, size: number) {
		const { at } = this;
		this.from = s.n;
		this.put = [x, foot, m];
		this.size = size;
		this.n = WHO.down.length;
		for (let i = 0; i < this.n; i++) s.put(x + at[6 * i] * m, foot - at[6 * i + 1] * m, size, COOL, 0, (i * 0.618034) % 1, 4 + 3 * ((i * 0.618034) % 1));
	}
	private put = [0, 0, 1];
	private size = 1;
	/** `t`: °C in the room */
	aim(s: Stipple, t: number) {
		const { at, from, n, put: [x, foot, m] } = this, ease = t > 17.5, warm = smooth((t - 3) / 16);
		for (let j = 0, i = from; j < n; j++, i++) {
			const q = 6 * j, tone = at[q + (ease ? 5 : 4)];
			s.tx[i] = x + at[q + (ease ? 2 : 0)] * m;
			s.ty[i] = foot - at[q + (ease ? 3 : 1)] * m;
			s.tr[i] = this.size * mix(0.62, 1.12, tone);
			s.ink(i, tint(tint(COOL, WARM, warm), LIGHT, 0.35 * tone), clamp(mix(0.2, 0.96, tone)));
		}
	}
}
