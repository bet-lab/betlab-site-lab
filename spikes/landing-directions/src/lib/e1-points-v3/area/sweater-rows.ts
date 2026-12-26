// Over the control: at which temperatures she is cold, at ease and warm, a row of strokes for each thing she can wear and
// do. The amber ones stand further to the left from row to row, and by how much is said between them.
import { AMBER, GLOW, RED } from './build.js';
import type { Ink, Stroke } from './ink.js';
import { mix } from './math.js';
import type { Label } from './scene.js';
import { tint, type RGB, type Stipple } from './stipple.js';
import { DRESS, FACTS, feels, FROM, TILL, type Feel } from './sweater.js';

const BLUE: RGB = [92, 150, 238], LINE: RGB = [190, 200, 216];
const OF: Record<Feel, RGB> = { cold: BLUE, fine: AMBER, hot: RED };
const FEELS: Feel[] = ['cold', 'fine', 'hot'];

export class Rows {
	private rows: { y: number; by: { line: Stroke; is: boolean }[] }[] = [];
	private steps: Stroke[][] = [];
	private rule!: Stroke;
	private marks: number[] = [];
	private x = 0;
	private w = 1;
	private half = 8;
	private small = false;
	px(t: number) {
		return this.x + ((t - FROM) / (TILL - FROM)) * this.w;
	}
	/** `ys`: the middle of each row, px; `foot`: how far down the line goes that shows where the room is */
	lay(s: Stipple, ink: Ink, x: number, w: number, ys: number[], foot: number, small: boolean) {
		Object.assign(this, { x, w, small, half: small ? 6.5 : 8 });
		const { half } = this, n = small ? 56 : 140;
		// which strokes are of which kind: they stand between the tenths of a degree at which one becomes the other
		this.rows = ys.map((y, r) => {
			const all = Array.from({ length: n }, (_, i) => FROM + ((i + 0.5) / n) * (TILL - FROM));
			return {
				y,
				by: FEELS.map((f) => {
					const mine = all.filter((t) => feels(DRESS[r], t) === f), l = ink.stroke(Math.max(2, 2 * mine.length), OF[f], small ? 1.5 : 2);
					l.cut = 2;
					mine.forEach((t, i) => {
						l.to(2 * i, this.px(t), y - half);
						l.to(2 * i + 1, this.px(t), y + half);
					});
					return { line: l, is: mine.length > 0 };
				})
			};
		});
		this.rule = ink.stroke(6, GLOW, 1);
		this.rule.cut = 2;
		this.foot = foot;
		this.marks = ys.map((y) => s.put(x, y, small ? 3.2 : 4.2, GLOW, 1, 0.5, 9));
		// from the middle of one row's amber to that of the next
		this.steps = [0, 1].map((r) => {
			const a = this.px(FACTS[DRESS[r]].ease), b = this.px(FACTS[DRESS[r + 1]].ease), y0 = ys[r] + half + 3, y1 = ys[r + 1] - half - 3, y = (y0 + y1) / 2, words = small ? 22 : 27, m = (a + b) / 2;
			return [
				[[a, y0], [a, y], [m + words, y]],
				[[m - words, y], [b, y], [b, y1]]
			].map((pts) => ink.rule(pts as [number, number][], LINE, 0.5, 1));
		});
	}
	private foot = 0;
	aim(s: Stipple, v: number, pick: number) {
		const x = this.px(v);
		this.rows.forEach(({ y, by }, r) => {
			const on = r === pick;
			by.forEach(({ line, is }, f) => (line.ton = is ? (on ? (f === 1 ? 1 : 0.8) : f === 1 ? 0.62 : 0.34) : 0));
			const i = this.marks[r], feel = feels(DRESS[r], v);
			s.tx[i] = x;
			s.ty[i] = y;
			s.ink(i, tint(OF[feel], GLOW, on ? 0.85 : 0.35), on ? 1 : 0.85);
			s.tr[i] = on ? (this.small ? 3.8 : 5) : this.small ? 2.6 : 3.2;
		});
		// it goes behind the words between the rows
		const { rule, rows, half, small } = this, gaps = [0, 1].map((r) => [mix(rows[r].y, rows[r + 1].y, 0.5), Math.abs(x - this.mid(r)) < (small ? 20 : 25) ? (small ? 9 : 10) : 0]);
		[rows[0].y - half - 5, gaps[0][0] - gaps[0][1], gaps[0][0] + gaps[0][1], gaps[1][0] - gaps[1][1], gaps[1][0] + gaps[1][1], this.foot].forEach((y, i) => rule.to(i, x, y));
		this.rule.ton = 0.5;
		this.steps.forEach((s, r) => s.forEach((l) => (l.ton = r === Math.max(0, pick - 1) && pick > 0 ? 0.75 : 0.38)));
	}
	/** px: the middle between the easy degrees of one row and of the next */
	private mid(r: number) {
		return (this.px(FACTS[DRESS[r]].ease) + this.px(FACTS[DRESS[r + 1]].ease)) / 2;
	}
	labels(pick: number): Label[] {
		return [0, 1].map((r) => {
			const y = mix(this.rows[r].y, this.rows[r + 1].y, 0.5) - (this.small ? 8 : 9), on = r === pick - 1;
			return { key: `step${r}`, x: this.mid(r), y, text: `step${r}`, kind: 'mark', at: 'middle', tone: on ? 'warm' : undefined } as const;
		});
	}
}
