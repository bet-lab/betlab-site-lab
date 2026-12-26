// A candle in dots: its wax (candles-wax.ts) as its own flame lights it, or as it stands in the cool light of the room when
// it does not burn; the flame, blue at its root and bright in its middle, which never stands quite still; its light around
// it; and the thread of smoke that goes up as it is put out.
import type { Wax } from './candles-wax.js';
import type { Ink, Stroke } from './ink.js';
import { clamp, mix, smooth } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';

/** the letters the wax is written in */
export const letter = (s: string, i: number) => {
	const c = s.charCodeAt(i);
	return c - 35 - (c > 92 ? 1 : 0);
};
export const LETTERS = 91;
const DOWN = 0.000125;

const BROWN: RGB = [126, 62, 28], HONEY: RGB = [238, 152, 74], CREAM: RGB = [255, 236, 200];
/** what the light of the room is on wax that burns */
const EMBER: RGB = [196, 134, 92];
const DUSK: RGB = [70, 92, 130], MOON: RGB = [142, 166, 202], PALE: RGB = [216, 228, 244];
const ramp = (a: RGB, b: RGB, c: RGB, t: number) => (t < 0.5 ? tint(a, b, 2 * t) : tint(b, c, 2 * t - 1));
const ROOT: RGB = [84, 124, 255], HEART: RGB = [255, 240, 204], EDGE: RGB = [255, 166, 74], SHADE: RGB = [214, 120, 58];
const SMOKE: RGB = [170, 184, 206];

/** half the width of a flame over its height, 1 at its widest */
const girth = (u: number) => Math.sin(Math.PI * u ** 0.55) ** 0.92;

export class Candle {
	private from = 0;
	private n = 0;
	private ox = new Float32Array(0);
	private oy = new Float32Array(0);
	/** of every dot of the wax its colour and strength when it does not burn, and when it does */
	private cool = new Float32Array(0);
	private hot = new Float32Array(0);
	private flame = 0;
	private many = 0;
	private fu = new Float32Array(0);
	private fv = new Float32Array(0);
	private halo = 0;
	private ember = 0;
	private smoke!: Stroke;
	private wick!: Stroke;
	private s!: Stipple;
	/** how high the wax is and how high its flame, px */
	tall = 0;
	fire = 0;
	private wide = 0;
	x = 0;
	foot = 0;
	/** how strongly it burns, as it shows */
	on = 0;
	/** s since it was put out */
	private out = 99;
	private phase = 0;

	/** `m`: px to a metre; `half`: how far the letters of the wax reach to either side, m; `wide`: whether they are two to a
	 *  dot; `own`: a number of its own, 0…1 */
	wax(s: Stipple, wax: Wax, { m, half, wide = false, flip = false, size = 1, stretch = 1, own }: { m: number; half: number; wide?: boolean; flip?: boolean; size?: number; stretch?: number; own: number }) {
		const each = wide ? 4 : 3;
		this.s = s;
		this.n = wax.dots.length / each;
		this.from = s.n;
		this.ox = new Float32Array(this.n);
		this.oy = new Float32Array(this.n);
		this.cool = new Float32Array(4 * this.n);
		this.hot = new Float32Array(4 * this.n);
		this.tall = wax.tall * m * stretch;
		this.phase = own * 40;
		let y = wax.first;
		for (let j = 0; j < this.n; j++) {
			const q = j * each;
			y -= letter(wax.dots, q);
			const across = wide ? letter(wax.dots, q + 1) * LETTERS + letter(wax.dots, q + 2) : letter(wax.dots, q + 1), t = letter(wax.dots, q + each - 1), lit = Math.floor(t / 9) / 9, dim = (t % 9) / 8;
			this.ox[j] = ((across / (wide ? LETTERS * LETTERS - 1 : LETTERS - 1)) * 2 - 1) * half * m * (flip ? -1 : 1);
			this.oy[j] = y * DOWN * m * stretch;
			const c = ramp(DUSK, MOON, PALE, dim), a = 0.13 + 0.62 * dim, w = ramp(BROWN, HONEY, CREAM, lit), b = 0.24 + 0.76 * lit, k = 0.42 * a, d = tint(c, EMBER, 0.72);
			this.cool.set([...c, a], 4 * j);
			// what the flame lights, and a little of the light of the room in which its runs of wax still show
			this.hot.set([(w[0] * b + d[0] * k) / (b + k), (w[1] * b + d[1] * k) / (b + k), (w[2] * b + d[2] * k) / (b + k), Math.min(1, b + k)], 4 * j);
			s.put(0, 0, size * (0.56 + 0.4 * Math.max(lit, 0.6 * dim)), HONEY, 0, 0.5, 60);
		}
	}
	/** its flame and what goes with it: after the wax of all of them, so that it lies over it. `high`: px */
	light(ink: Ink, high: number, many: number, big: boolean) {
		const { s } = this;
		this.fire = high;
		this.wide = high * 0.185;
		this.halo = s.put(0, 0, high * (big ? 2.5 : 2.2), [255, 158, 72], 0, 0.5, 60);
		s.put(0, 0, Math.max(12.5, high * 0.62), [255, 190, 104], 0, 0.5, 60);
		this.ember = s.put(0, 0, big ? 1.8 : 1.1, [255, 96, 52], 0, 0.5, 60);
		this.flame = s.n;
		this.many = many;
		this.fu = new Float32Array(many);
		this.fv = new Float32Array(many);
		for (let i = 0, k = 0; i < many; k++) {
			const u = 0.02 + 0.97 * ((k * 0.7548777 + 0.3) % 1), v = 2 * ((k * 0.5698403 + 0.7) % 1) - 1;
			if (Math.abs(v) > girth(u)) continue;
			this.fu[i] = u;
			this.fv[i] = v;
			const e = clamp(Math.abs(v) / Math.max(0.05, girth(u))), root = 1 - smooth((u - 0.05) / 0.17), dark = (1 - smooth((Math.abs(v) - 0.1) / 0.5)) * (1 - smooth(Math.abs(u - 0.17) / 0.13));
			let c = tint(HEART, EDGE, clamp(0.95 * e ** 2.2 + 0.75 * smooth((u - 0.62) / 0.4)));
			c = tint(tint(c, SHADE, 0.8 * dark), ROOT, 0.92 * root);
			s.put(0, 0, (big ? 1.5 : high < 20 ? 0.85 : 1) * (1.02 - 0.3 * e), c, 0, clamp((1 - 0.62 * e ** 3) * (1 - 0.5 * smooth((u - 0.6) / 0.4)) * (1 - 0.5 * dark) * (1 - 0.35 * root)), 60);
			i++;
		}
		this.wick = ink.stroke(2, [150, 140, 134], big ? 1.7 : 1);
		this.smoke = ink.stroke(26, SMOKE, big ? 1.4 : 1);
	}
	/** it has just gone out: its wick still glows, or smokes */
	get smokes() {
		return this.out < 2.4;
	}
	/** Where it stands and how strongly it burns (`on`), `t` s on; `soon`: how many s what becomes of one that has gone out
	 *  goes on; `up`: how much brighter it is than the others, 0…1; `moved`: whether any of that has changed but the time. */
	draw(x: number, foot: number, on: number, t: number, soon: number, up: number, moved: boolean, there = 1) {
		const { s, from, n, ox, oy, cool, hot, tall, fire, wide, phase } = this;
		if (on < 0.35 && this.on >= 0.35) this.out = 0;
		else if (on > 0.5) this.out = 99;
		this.out += soon;
		Object.assign(this, { x, foot, on });
		if (moved)
			for (let j = 0, i = from; j < n; j++, i++) {
				const q = 4 * j;
				s.x[i] = s.tx[i] = x + ox[j];
				s.y[i] = s.ty[i] = foot - oy[j];
				s.cr[i] = s.tcr[i] = mix(cool[q], hot[q], on);
				s.cg[i] = s.tcg[i] = mix(cool[q + 1], hot[q + 1], on);
				s.cb[i] = s.tcb[i] = mix(cool[q + 2], hot[q + 2], on);
				s.a[i] = s.ta[i] = there * mix(cool[q + 3], hot[q + 3], on);
			}
		// it leans and stretches, each in a time of its own
		const p = t + phase, lean = 0.55 * Math.sin(1.7 * p) + 0.3 * Math.sin(3.9 * p + 1) + 0.15 * Math.sin(9.1 * p), long = 1 + 0.045 * Math.sin(2.3 * p + 2) + 0.03 * Math.sin(7.3 * p), top = foot - tall + 0.09 * fire;
		const h = fire * long * (0.25 + 0.75 * on) * (1 + 0.2 * up), w = wide * (0.5 + 0.5 * on) * (1 + 0.1 * up), a = there * smooth(on * 1.4);
		for (let j = 0, i = this.flame; j < this.many; j++, i++) {
			const u = this.fu[j];
			s.set(i, x + this.fv[j] * w + lean * fire * 0.055 * u * u, top - u * h, a * s.k[i]);
		}
		s.set(this.halo, x, top - 0.42 * h, a * (0.2 + 0.12 * up + 0.012 * Math.sin(5 * p)));
		s.set(this.halo + 1, x + lean * 0.4, top - 0.46 * h, a * (0.5 + 0.25 * up));
		s.set(this.ember, x, foot - tall - 0.12 * fire, there * clamp(1 - this.out / 1.6) * (on < 0.35 ? 1 : 0));
		const { wick, smoke } = this;
		for (const e of [0, 1]) {
			wick.x[e] = wick.tx[e] = x;
			wick.y[e] = wick.ty[e] = foot - tall + 1.5 - e * 0.2 * fire;
		}
		wick.on = wick.ton = there * 0.55 * (1 - on);
		const gone = this.out / 2.4;
		smoke.on = smoke.ton = gone < 1 ? 0.5 * there * smooth(gone * 8) * (1 - smooth(gone)) : 0;
		if (gone < 1)
			for (let i = 0; i < smoke.n; i++) {
				const u = i / (smoke.n - 1), g = fire * (0.6 + 2.4 * smooth(gone * 1.6)) * u;
				smoke.x[i] = smoke.tx[i] = x + fire * 0.16 * u * Math.sin(5 * u - 4 * p) + fire * 0.12 * u * u * Math.sin(1.3 * p);
				smoke.y[i] = smoke.ty[i] = foot - tall - 0.14 * fire - g;
				smoke.a[i] = (1 - u) ** 1.2;
			}
	}
}
