// The heat pump as it hangs on a wall out of doors, seen from in front: the closed side that the electricity goes into,
// and the fan that draws the air in behind its grille. It hangs as high up as it has to lift the heat; the heat it fetches
// rises to it out of the air, a dot for each of the hundred parts of heat that the room gets.
import { cells, GLOW } from './build.js';
import type { Ink, Stroke } from './ink.js';
import { mix, seeded, smooth } from './math.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const LINE: RGB = [158, 174, 198];
const AIR: RGB = [98, 158, 226];
const HEAT = tint(AIR, GLOW, 0.14);
/** the dots of heat there is a place for, side by side in so many columns, and how many s one takes to the fan */
const PLACES = 80, COLUMNS = 8, RISE = 13;

export class Unit {
	private lines: { line: Stroke; y: number[] }[] = [];
	private skin: { i: number; y: number }[] = [];
	private blades: Stroke[] = [];
	private heat: { i: number; k: number; x: number; turn: number }[] = [];
	private cx = 0;
	private r = 0;
	private from = 0;
	private foot!: Stroke;
	high = 0;
	/** px: the left and the right edge of its fan's side */
	fan: readonly [number, number] = [0, 0];
	/** `edge`: that of its closed side, which is so wide; `turned`: with its fan at the left; `from`: how deep in the air
	 *  the heat comes from; `size`: how far apart the dots of its skin are */
	lay(s: Stipple, ink: Ink, edge: number, closed: number, turned: boolean, high: number, from: number, size: number) {
		const rim = high > 90 ? 8 : 6, r = high / 2 - rim, to = turned ? -1 : 1, split = edge + to * closed, far = split + to * (2 * r + 2 * rim - 2), cx = split + to * (r + rim - 1), next = seeded(31), mid = -high / 2, x0 = Math.min(edge, far), x1 = Math.max(edge, far);
		Object.assign(this, { cx, r, high, from, fan: [Math.min(split, far), Math.max(split, far)] });
		this.lines = [];
		const part = (pts: [number, number][], a: number, w = 1) => {
			const line = ink.stroke(pts.length, LINE, w);
			pts.forEach(([x], i) => line.to(i, x, 0));
			line.ton = a;
			this.lines.push({ line, y: pts.map((p) => p[1]) });
			return line;
		};
		const c = 5, corner = (x: number, y: number, a: number) => Array.from({ length: 5 }, (_, i): [number, number] => [x + c * Math.cos(a + (i / 8) * Math.PI), y + c * Math.sin(a + (i / 8) * Math.PI)]);
		part([...corner(x1 - c, c - high, -Math.PI / 2), ...corner(x1 - c, -c, 0), ...corner(x0 + c, -c, Math.PI / 2), ...corner(x0 + c, c - high, Math.PI), [x1 - c, -high]], 0.85, 1.4);
		part([[split, -high], [split, 0]], 0.42);
		// the grille: rings of wire on four bars
		for (let j = 0; j < 9; j++) {
			const k = r * (1 - j / 9.6);
			part(Array.from({ length: 41 }, (_, i) => [cx + k * Math.cos((i / 20) * Math.PI), mid + k * Math.sin((i / 20) * Math.PI)]), j ? 0.26 : 0.8, j ? 0.9 : 1.3);
		}
		for (let j = 0; j < 8; j++) {
			const a = (j / 4 + 0.125) * Math.PI;
			part([[cx + 0.15 * r * Math.cos(a), mid + 0.15 * r * Math.sin(a)], [cx + r * Math.cos(a), mid + r * Math.sin(a)]], 0.24);
		}
		// its two feet
		for (const x of [x0 + 0.13 * (x1 - x0), x1 - 0.13 * (x1 - x0)]) part([[x - 0.08 * high, 0], [x - 0.08 * high, 4], [x + 0.08 * high, 4], [x + 0.08 * high, 0]], 0.55);
		this.foot = this.lines[1].line;
		// its skin, lit from above
		this.skin = [];
		cells(x0 + 3, 3 - high, x1 - 3, -2, size, 9, (x, y, k, q) => {
			const d = Math.hypot(x - cx, y - mid) / r;
			if (d < 1.05) return;
			this.skin.push({ i: s.put(x, y, 0.55 + 0.4 * k, LINE, (0.12 + 0.3 * q) * (0.35 + 0.65 * (-y / high)), q, 5), y });
		});
		this.blades = Array.from({ length: 12 }, () => ink.stroke(9, tint(LINE, GLOW, 0.3), high > 90 ? 1.6 : 1));
		const wide = 2 * r - 4, order = Array.from({ length: PLACES }, (_, i) => (i * 37) % PLACES);
		this.heat = Array.from({ length: PLACES }, (_, i) => {
			const col = i % COLUMNS, row = Math.floor(i / COLUMNS);
			return { i: s.put(0, 0, high > 90 ? 2.1 : 1.6, HEAT, 0, next(), 6), k: ((row + ((col * 0.618034) % 1)) * COLUMNS) / PLACES, x: cx + wide * ((col + 0.5) / COLUMNS - 0.5), turn: order[i] };
		});
	}
	/** hangs it so that its foot is at `y` */
	aim(s: Stipple, y: number) {
		for (const { line, y: at } of this.lines) for (let i = 0; i < line.n; i++) line.ty[i] = y + at[i];
		for (const { i, y: at } of this.skin) s.ty[i] = y + at;
	}
	live(s: Stipple, t: number, count: number, still: boolean) {
		const { cx, r, foot, from, high } = this, base = still ? foot.ty[1] : foot.y[1], cy = base - high / 2;
		this.blades.forEach((l, j) => {
			// three blades, each four lines wide
			const blade = Math.floor(j / 4), k = j % 4;
			l.way((u) => {
				const a = (blade / 3) * 2 * Math.PI + t * 4.4 + 0.75 * u + k * (0.1 + 0.16 * u), d = r * (0.17 + 0.75 * u);
				return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
			});
			l.x.set(l.tx);
			l.y.set(l.ty);
			l.on = l.ton = 0.5 - 0.09 * k;
		});
		for (const { i, k, x, turn } of this.heat) {
			const u = (k + t / RISE) % 1, y = mix(from, cy + 0.25 * r, u), into = smooth((base - y) / (0.7 * r));
			s.set(i, mix(x, cx + 0.3 * (x - cx), into), y, turn < count ? 0.95 * smooth(u * 14) * (1 - smooth((u - 0.9) * 10)) : 0);
		}
	}
}
