// What every new neighbour changes, in columns over the control, one for each of its places: over the line the
// electricity that goes into heating, under it the heat that is thrown away, in dots of one and the same amount.
// Where a dot of waste is gone an amber one stands: that heat now warms a neighbour. The column that is set shines.
import { AMBER, GLOW, RED } from './build.js';
import type { Ink, Stroke } from './ink.js';
import { clamp } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const BUY: RGB = [190, 208, 232], LOST = tint(RED, [255, 150, 100], 0.12), OWN = tint(AMBER, GLOW, 0.12), LINE: RGB = [150, 162, 178];
/** how strongly the columns that are not set show, and in them what is no longer there */
const DIM = 0.58, GONE = 0.12;

/** a dot: how much lies between the line and it (kW), and how far out it is, 0…1 */
type Dot = { i: number; kw: number; far: number };
type Column = { x: number; up: Dot[]; low: Dot[]; power: number; waste: number };

export class Steps {
	private s!: Stipple;
	private columns: Column[] = [];
	private rule!: Stroke;
	/** how far they are apart */
	step = 0;
	/** half the width of a column; the line, the highest and the lowest of the dots */
	half = 0;
	axis = 0;
	top = 0;
	low = 0;
	/** how wide a column is where they are `step` apart */
	static wide = (step: number) => step * (step < 40 ? 0.86 : 0.82);
	/** sets the columns out around the places of the control, from `x` on `step` apart, `high` px of them down to `low` */
	lay(s: Stipple, ink: Ink, x: number, step: number, high: number, low: number, all: readonly { power: number; waste: number }[]) {
		const most = { power: all[0].power, waste: all[0].waste }, room = Steps.wide(step);
		// how much a dot stands for and how many lie side by side: the place filled well, dots of the size they have
		// elsewhere, and no row that begins with one or two on their own
		const lone = (many: number, c: number) => many % c > 0 && many % c < 3;
		let unit = 10, across = 6, pitch = 0, best = -Infinity;
		for (const u of [12, 10, 8, 6, 5, 4])
			for (let c = 5; c < 40; c++) {
				const up = Math.round(most.power / u), down = Math.round(most.waste / u), p = Math.min(room / c, (high - 7) / (Math.ceil(up / c) + Math.ceil(down / c)));
				const good = (p * p * (up + down)) / (room * high) - 0.08 * Math.abs(p - 4.7);
				if (good > best && !lone(up, c) && !lone(down, c)) [best, unit, across, pitch] = [good, u, c, p];
			}
		const n = (kw: number) => Math.round(kw / unit);
		const rows = Math.ceil(n(most.power) / across), axis = low - 3 - Math.ceil(n(most.waste) / across) * pitch;
		Object.assign(this, { s, step, half: (across * pitch) / 2, axis, low, top: axis - 3 - rows * pitch });
		this.columns = all.map(({ power, waste }, c) => {
			const mid = x + c * step, pile = (kw: number, dir: number): Dot[] => {
				const many = n(kw), deep = Math.ceil(many / across);
				return Array.from({ length: many }, (_, k) => {
					const row = Math.floor(k / across);
					return { i: s.put(mid + ((k % across) - (across - 1) / 2) * pitch, this.axis + dir * (3.5 + (row + 0.5) * pitch), pitch * 0.32, LINE, 0, 0.5, 7), kw: (k + 0.5) * unit, far: (row + 0.5) / deep };
				});
			};
			return { x: mid, up: pile(most.power, -1), low: pile(most.waste, 1), power, waste };
		});
		this.rule = ink.rule([[x - this.half, this.axis], [x + (all.length - 1) * step + this.half, this.axis]], LINE, 0.42);
		return this.rule;
	}
	/** `at`: the column that is set; `run`: how far its light has come from the line outwards, 0…1; `on`: the one a
	 *  light has come to, whose part in it all shows, and how strongly */
	aim(at: number, run: number, on = -1, glow = 0) {
		const { s } = this;
		this.columns.forEach(({ up, low, power, waste }, c) => {
			const was = this.columns[Math.max(0, c - 1)], mine = c === on ? glow : 0;
			for (const d of up) {
				const lit = c === at && d.far <= run, has = d.kw < power;
				s.ink(d.i, BUY, has ? (lit ? 0.95 : DIM) : Math.max(lit ? 0.2 : GONE, d.kw < was.power ? 0.9 * mine : 0));
			}
			for (const d of low) {
				const lit = c === at && d.far <= run, has = d.kw < waste;
				s.ink(d.i, has ? LOST : OWN, has ? (lit ? 1 : DIM) : Math.max(lit ? 0.85 : 0.17, d.kw < was.waste ? mine : 0));
			}
		});
	}
	/** the column a touch falls on */
	hit(x: number, y: number, low = this.low): number | undefined {
		const c = this.columns.findIndex((c) => Math.abs(x - c.x) <= this.step / 2);
		return c < 0 || y < this.top - 6 || y > low ? undefined : c;
	}
	x = (c: number) => this.columns[clamp(c, 0, this.columns.length - 1)].x;
}
