// What a future is made of: how cold each of its winters is, where the price of gas goes, how warm the people keep the
// house. All hundred lie in each of the three as a haze of fine lines, over the years, and the one that is being told
// lights up in all three at once.
import { GLOW } from './build.js';
import { many } from './futures-fans.js';
import { lots, YEARS } from './futures.js';
import type { Ink, Stroke } from './ink.js';
import { clamp } from './math.js';
import type { RGB, Stipple } from './stipple.js';

const HAZE: RGB = [132, 158, 196], LINE: RGB = [158, 174, 198];
/** the least and the most each of them shows, by ratios: half is as far down as double is up; against an average winter, today's price and the others' homes */
const SPAN = [[0.68, 1.32], [0.5, 2.9], [0.5, 1.88]] as const;
export type Row = { y: number; h: number };

export class Lots {
	rows: Row[] = [];
	private x = 0;
	private w = 0;
	private lit: Stroke[] = [];
	private spots: number[] = [];
	private of = -1;
	private readonly px = (year: number) => this.x + (year / YEARS) * this.w;
	private readonly py = (row: number, k: number) => {
		const { y, h } = this.rows[row], [lo, hi] = SPAN[row];
		return y + h * (1 - clamp(Math.log(k / lo) / Math.log(hi / lo)));
	};
	/** the year a point of a row's line stands at: a winter in the middle of its year */
	private static readonly when = [(i: number) => i + 0.5, (i: number) => i, (i: number) => i * YEARS];
	private static value = (row: number, of: number, i: number) => (row ? (row === 1 ? lots[of].prices[i] : lots[of].keeps) : lots[of].winters[i]);
	private static readonly points = [YEARS, YEARS + 1, 2];
	lay(s: Stipple, ink: Ink, x: number, w: number, rows: Row[], small: boolean) {
		Object.assign(this, { x, w, rows });
		this.of = -1;
		rows.forEach((_, r) => {
			// the lower the row, the closer they lie and the fainter each is
			many(ink, HAZE, 0.8, [0.1, 0.16, 0.13][r] * (small ? 0.66 : clamp(rows[r].h / 30, 0.36)), (put, lift) => {
				for (let of = 0; of < lots.length; of++) {
					for (let i = 0; i < Lots.points[r]; i++) put(this.px(Lots.when[r](i)), this.py(r, Lots.value(r, of, i)), 1);
					lift();
				}
			});
			// what each is held against: an average winter, today's price, the others' homes
			ink.rule([[x, this.py(r, 1)], [x + w, this.py(r, 1)]], LINE, 0.42, 1);
		});
		this.lit = rows.map((_, r) => {
			const l = ink.stroke(Lots.points[r], GLOW, small ? 1.4 : 1.6);
			l.pace = 30;
			return l;
		});
		this.spots = rows.map(() => s.put(0, 0, small ? 2 : 2.4, GLOW, 0, 0.5, 60));
	}
	/** lights the lines of one of them as far as the year `at`; `on`: how strongly, `spot`: the lights at their heads */
	tell(s: Stipple, of: number, at: number, on: number, spot: number) {
		this.lit.forEach((l, r) => {
			const n = l.n - 1, first = Lots.when[r](0), last = Lots.when[r](n);
			if (of !== this.of)
				for (let i = 0; i <= n; i++) {
					l.x[i] = l.tx[i] = this.px(Lots.when[r](i));
					l.y[i] = l.ty[i] = this.py(r, Lots.value(r, of, i));
				}
			l.upto = l.tupto = clamp((at - first) / (last - first));
			l.on = l.ton = 0.95 * on;
			const u = l.upto * n, i = Math.min(n - 1, Math.floor(u)), f = u - i;
			s.set(this.spots[r], l.x[i] + (l.x[i + 1] - l.x[i]) * f, l.y[i] + (l.y[i + 1] - l.y[i]) * f, on * spot);
		});
		this.of = of;
	}
	/** what one of them brings, in the names of the words that say so */
	static says(of: number): [string, string, string] {
		const { winters, prices, keeps } = lots[of], up = Math.round((100 * (prices[YEARS] - 1)) / 5) * 5;
		return [`cold${winters.filter((k) => k > 1).length}`, `gas${up}`, keeps > 1.15 ? 'keepMore' : keeps < 0.87 ? 'keepLess' : 'keepSame'];
	}
}
