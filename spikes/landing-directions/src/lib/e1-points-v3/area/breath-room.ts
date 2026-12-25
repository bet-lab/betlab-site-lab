// The classroom as the last row sees it: windows to the winter on the left, the corridor on the right, the board at the
// far end, twenty-five at their desks and one at the board. Whoever sits there and what stands there are dots of a
// photograph (breath-class.ts), its walls and what opens in them are lines. Windows open as they do in life: tilted in
// at the top, or turned in wide. In the breaks most of the class goes out, and what they sat before is left.
import { MOUTHS } from './breath-class.js';
import { ring, type Thing } from './breath-unit.js';
import { Eye, mix3, Near, Pen, Sight, type Line, type P3, type Pens } from './breath-view.js';
import { CLASS } from './breath.js';
import type { Ink, Stroke } from './ink.js';
import { clamp, mix, smooth } from './math.js';
import type { Plate } from './plate.js';
import { quads } from './quarter-pen.js';
import type { RGB } from './stipple.js';

/** m: from the windows to the corridor, from the back to the board, high */
export const W = CLASS.deep, D = CLASS.long, H = CLASS.high;
const LINE: RGB = [150, 168, 196], BODY: RGB = [222, 230, 242], GLASS: RGB = [74, 136, 208], WARM: RGB = [226, 150, 84];
/** the windows: where along the wall, and their lower and upper edges; those to the corridor lie high */
export const PANES: readonly (readonly [number, number])[] = [[0.42, 2.22], [2.62, 4.42], [4.82, 6.62], [7.0, 8.7]];
export const SILL = 0.92, HEAD = 2.38;
export const HIGH: readonly (readonly [number, number])[] = [[1.75, 3.1], [3.25, 4.6], [4.75, 6.1]];
export const LOW2 = 1.95, TOP2 = 2.48;
const DOOR = [7.25, 8.17] as const, BOARD = { x0: 2.05, x1: 5.75, z0: 0.88, z1: 2.08 };
/** the group of the photograph that is the teacher; what is behind a student is this many groups further */
const TEACHER = 26, BEHIND = 32;
/** who stays in during a break; the teacher does */
const STAYS = new Set([0, 3, 8, 11, 12, 22, TEACHER - 1]);
const goes = (i: number) => !STAYS.has(i);
const STUDENTS = TEACHER - 1;
/** nobody does anything at the same moment as the next: how much later than the first, 0…1 */
const late = (i: number) => ((i * 7) % 10) / 10;

type Leaf = { line: Stroke; y0: number; y1: number; /** the side it hangs on */ hinge: number; high: boolean; pane: number; tilt: number; turn: number };
const STEPS = 7;
export type Sheet = { x: number; y: number; w: number; h: number; res: number };

export class Room {
	eye!: Eye;
	sight!: Sight;
	/** where everybody breathes out */
	readonly mouths = MOUTHS as unknown as readonly P3[];
	private ink!: Ink;
	private plate!: Plate;
	/** what shows only once those who go are gone, and what only where nothing hangs before it */
	private empty: Stroke[] = [];
	private behind: Stroke[] = [];
	/** the heaters: what is seen of them with everybody there, and what only once those who go are gone */
	private heaters: Stroke[] = [];
	/** and their warmth, which is seen behind everybody */
	private glow: Stroke[] = [];
	private gone = 0;
	/** the ceiling's edges, px: from the near end of the windows' wall round the far wall to the near end of the corridor's */
	private rim: [number, number][] = [];
	private leaves: Leaf[] = [];
	private hands: Stroke[] = [];
	private writing!: Stroke;
	private pens: { pen: Pens; c: RGB; w: number }[] = [];

	/** `wide`: how wide the photograph is, px; `over`: what hangs under the ceiling when the fan is there; `shown`: how much of the picture comes out of the dark */
	lay(ink: Ink, eye: Eye, plate: Plate, wide: number, sheet: Sheet, over: Thing, small: boolean, shown: (x: number, y: number) => number) {
		Object.assign(this, { ink, eye, plate });
		this.rim = ([[0, 0, H], [0, D, H], [W, D, H], [W, 0.4, H]] as const).map((p) => [eye.at(p)[0], eye.at(p)[1]]);
		this.pens = [];
		this.empty = [];
		this.behind = [];
		this.glow = [];
		const { x, y, w, h, res } = sheet, all = new Near(x, y, w, h, res), stay = new Near(x, y, w, h, res), hung = new Near(x, y, w, h, 2 * res);
		// who sits before what: every dot of a person hides what is behind that person
		const half = Math.max(1.6, 0.0044 * wide), fars = this.mouths.map(([a, b]) => eye.far(a, b));
		plate.each((px, py, g) => {
			if (!g || g > TEACHER) return;
			all.spot(px, py, half, fars[g - 1]);
			if (!goes(g - 1)) stay.spot(px, py, half, fars[g - 1]);
		});
		for (const f of over.faces) {
			const s = f.map(eye.at);
			for (let k = 1; k < s.length - 1; k++) hung.tri(s[0], s[k], s[k + 1]);
		}
		this.sight = new Sight(eye, all, stay, hung, shown);

		const thin = this.pen(LINE, small ? 0.75 : 0.95, small ? 0.24 : 0.2), fade = (a: number) => (p: P3) => a * mix(1, 0.7, clamp(p[1] / D));
		for (const l of [...this.shell(), ...this.lamps(), ...this.sides(), ...this.board()]) this.sight.draw(l.pts, fade(l.a), thin, { slack: 0.05 });
		this.write(small);
		for (const { pen, c, w } of this.pens) {
			pen.on.draw(ink, c, w);
			const e = pen.empty!.draw(ink, c, w), b = pen.behind!.draw(ink, c, w);
			e.on = e.ton = 0;
			this.empty.push(e);
			this.behind.push(b);
		}
		this.warm(small);
		this.hang(small);
		this.hands = [0, 1].map((i) => ink.rule([[0, 0], [1, 1]], BODY, 0.95, i ? 1.1 : 1.4));
	}
	private pen(c: RGB, w: number, off: number): Pens {
		const pen = { on: new Pen(off), empty: new Pen(off), behind: new Pen(off) };
		this.pens.push({ pen, c, w });
		return pen;
	}
	/** where the walls meet each other, the ceiling and the floor */
	private shell(): Line[] {
		return [{ pts: [[0, 0, H], [0, D, H], [W, D, H], [W, 0, H]], a: 0.7 }, { pts: [[0, 0, 0], [0, D, 0], [W, D, 0], [W, 0, 0]], a: 0.3 }, ...[0, W].map((x): Line => ({ pts: [[x, D, 0], [x, D, H]], a: 0.6 }))];
	}
	/** the lamps on the ceiling, in two rows along the room: they tell where it is. The nearest by the corridor would hang behind words */
	private lamps(): Line[] {
		return [1.9, 5.6].flatMap((x) => [0.9, 2.95, 5.0, 7.05].slice(x > 4 ? 1 : 0).map((y): Line => ({ pts: ring([[x - 0.15, y, H], [x + 0.15, y, H], [x + 0.15, y + 1.25, H], [x - 0.15, y + 1.25, H]]), a: 0.42 })));
	}
	/** the far wall: the board and the clock */
	private board(): Line[] {
		const { x0, x1, z0, z1 } = BOARD, y = D, r = (a: number, b: number, c: number, d: number, s: number): Line => ({ pts: ring([[a, y, c], [b, y, c], [b, y, d], [a, y, d]]), a: s }), [cx, , cz] = CLOCK;
		return [
			r(x0, x1, z0, z1, 1),
			r(x0 + 0.06, x1 - 0.06, z0 + 0.06, z1 - 0.06, 0.5),
			{ pts: [[x0 + 0.1, y - 0.1, z0 - 0.02], [x1 - 0.1, y - 0.1, z0 - 0.02]], a: 0.7 },
			...([[0.23, 1], [0.2, 0.5]] as const).map(([q, a]): Line => ({ pts: Array.from({ length: 33 }, (_, i): P3 => [cx + q * Math.sin((i / 16) * Math.PI), y, cz + q * Math.cos((i / 16) * Math.PI)]), a }))
		];
	}
	/** what the teacher writes on the board, line after line */
	private write(small: boolean) {
		const pen = new Pen(small ? 0.24 : 0.16);
		[[1.86, 5.35], [1.66, 5.05], [1.46, 5.5], [1.26, 4.5]].forEach(([z, to], i) => {
			const n = Math.round((to - 3.72) / 0.055), words = [5 + i, 13 + 2 * i, 21 + i];
			let run: P3[] = [];
			for (let k = 0; k <= n + 1; k++) {
				if (k > n || words.includes(k)) {
					if (run.length > 1) this.sight.draw(run, 0.62, { on: pen });
					run = [];
				} else run.push([3.72 + k * 0.055, D, z + 0.036 * Math.sin(k * 2.4 + i) * (0.6 + 0.4 * Math.sin(k * 1.3 + 2 * i))]);
			}
		});
		this.writing = pen.draw(this.ink, BODY, small ? 0.6 : 0.8);
	}
	/** the two long walls: the frames of the windows, the door */
	private sides(): Line[] {
		const out: Line[] = [], r = (x: number, a: number, b: number, c: number, d: number, s: number) => out.push({ pts: ring([[x, a, c], [x, b, c], [x, b, d], [x, a, d]]), a: s });
		for (const [a, b] of PANES) {
			r(0, a, b, SILL, HEAD, 0.85);
			r(-0.12, a, b, SILL, HEAD, 0.45);
			for (const [y, z] of [[a, SILL], [b, SILL], [a, HEAD], [b, HEAD]]) out.push({ pts: [[0, y, z], [-0.12, y, z]], a: 0.55 });
			out.push({ pts: [[0.05, a - 0.03, SILL - 0.02], [0.05, b + 0.03, SILL - 0.02]], a: 0.7 });
			out.push({ pts: [[-0.1, (a + b) / 2, SILL], [-0.1, (a + b) / 2, HEAD]], a: 0.55 });
		}
		for (const [a, b] of HIGH) {
			r(W, a, b, LOW2, TOP2, 0.75);
			r(W + 0.08, a, b, LOW2, TOP2, 0.4);
		}
		r(W, DOOR[0], DOOR[1], 0, 2.12, 0.85);
		r(W, DOOR[0] + 0.16, DOOR[1] - 0.16, 1.1, 1.9, 0.5);
		return out;
	}
	/** the heaters under the windows, and the cold light in the panes */
	private warm(small: boolean) {
		const { ink, eye, sight } = this, pen = new Pen(small ? 0.2 : 0.12, small ? 4 : 8), later = new Pen(small ? 0.2 : 0.12, small ? 4 : 8), x = 0.13, line = { on: pen, empty: later }, at = (p: P3): [number, number] => [eye.at(p)[0], eye.at(p)[1]];
		for (const [a, b] of PANES) {
			const [y0, y1] = [a + 0.12, b - 0.12];
			sight.draw(ring([[x, y0, 0.16], [x, y1, 0.16], [x, y1, 0.74], [x, y0, 0.74]]), 0.95, line);
			const n = small ? 7 : 13;
			for (let i = 1; i < n; i++) sight.draw([[x, mix(y0, y1, i / n), 0.19], [x, mix(y0, y1, i / n), 0.71]], 0.7, line);
			// its warmth is a light behind them: strong between two people, fainter through one, and never with an edge
			const m = 49, light = ink.stroke(m, WARM, small ? 26 : 52), spots = Array.from({ length: m }, (_, i) => eye.at([x, mix(y0, y1, i / (m - 1)), 0.48])), open = spots.map(([px, py, far]) => (sight.all.hides(px, py, far) ? 0.4 : 1));
			spots.forEach(([px, py], i) => {
				const near = open.slice(Math.max(0, i - 6), i + 7);
				light.to(i, px, py);
				light.a[i] = (near.reduce((s, a) => s + a, 0) / near.length) * smooth(4 * Math.min(i, m - 1 - i) / (m - 1)) * sight.shown(px, py);
			});
			light.arrive();
			this.glow.push(light);
			// a pane is lit in slices, so that the first of them can come out of the dark with everything around it
			const cut = sight.shown(...at([-0.12, a, 1.6])) < 0.99 ? 56 : 1;
			for (let i = 0; i < cut; i++) {
				const [c, d] = [mix(a, b, i / cut), mix(a, b, (i + 1) / cut)], on = sight.shown(...at([-0.12, (c + d) / 2, 1.6]));
				if (on > 0.02) quads(ink, [[at([-0.12, c, HEAD]), at([-0.12, d, HEAD]), at([-0.12, c, SILL]), at([-0.12, d, SILL])]], GLASS, 0.3 * on, 0.16 * on);
			}
		}
		this.heaters = [pen, later].map((p) => p.draw(ink, WARM, small ? 0.8 : 1));
	}
	/** how warm the heaters are, 0…1 */
	heat(k: number) {
		const line = 0.24 + 0.34 * k;
		[line, line * clamp(this.gone * 1.4 - 0.4)].forEach((a, i) => (this.heaters[i].on = this.heaters[i].ton = a));
		for (const g of this.glow) g.on = g.ton = 0.02 + 0.3 * k * mix(1, 1.4, this.gone);
	}
	/** how far under the ceiling's edge a place of the paper lies, px */
	under(x: number, y: number) {
		const { rim } = this, i = x < rim[1][0] ? 0 : x < rim[2][0] ? 1 : 2, [a, b] = [rim[i], rim[i + 1]];
		return y - a[1] - ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
	}
	/** Whether something is seen from inside, 0…1: what is outside is only seen through a window. */
	through([x, y, z]: P3): number {
		if (x >= 0 && x <= W) return 1;
		const { eye } = this, wall = x < 0 ? 0 : W, k = (wall - eye.x) / (x - eye.x), at = eye.y + (y - eye.y) * k, up = eye.z + (z - eye.z) * k, [low, top] = x < 0 ? [SILL, HEAD] : [LOW2, TOP2];
		return Math.max(...(x < 0 ? PANES : HIGH).map(([a, b]) => clamp(Math.min(at - a, b - at, up - low, top - up) / 0.05)));
	}

	private hang(small: boolean) {
		this.leaves = [];
		const one = (y0: number, y1: number, hinge: number, high: boolean, pane: number) => {
			const line = this.ink.stroke(2 * (4 * STEPS + 1) + 2, high ? LINE : [176, 200, 232], small ? 0.85 : 1.15);
			line.ton = line.on = 1;
			this.leaves.push({ line, y0, y1, hinge, high, pane, tilt: -1, turn: -1 });
		};
		PANES.forEach(([a, b], i) => {
			const m = (a + b) / 2;
			one(a + 0.03, m - 0.01, 0, false, i);
			one(m + 0.01, b - 0.03, 1, false, i);
		});
		HIGH.forEach(([a, b], i) => one(a + 0.03, b - 0.03, 0, true, i));
		this.open([0, 0, 0, 0], [0, 0, 0, 0], 0);
	}
	/** opens the windows: how far each is tilted and turned in, and how far those to the corridor are, rad */
	open(tilt: readonly number[], turn: readonly number[], high: number) {
		const { eye, sight } = this;
		for (const l of this.leaves) {
			const a = l.high ? high : tilt[l.pane], b = l.high ? 0 : turn[l.pane];
			if (Math.abs(a - l.tilt) < 1e-4 && Math.abs(b - l.turn) < 1e-4) continue;
			Object.assign(l, { tilt: a, turn: b });
			const [z0, z1] = l.high ? [LOW2 + 0.02, TOP2 - 0.02] : [SILL + 0.03, HEAD - 0.03], wide = l.y1 - l.y0, from = l.high ? W : -0.05, dir = l.high ? -1 : 1;
			const at = (d: number, z: number): P3 => [from + dir * (Math.sin(a) * (z - z0) + Math.sin(b) * d), l.hinge ? l.y1 - Math.cos(b) * d : l.y0 + Math.cos(b) * d, z0 + Math.cos(a) * (z - z0)];
			let i = 0;
			for (const in2 of [0, l.high ? 0.05 : 0.07]) {
				const c = [at(in2, z0 + in2), at(wide - in2, z0 + in2), at(wide - in2, z1 - in2), at(in2, z1 - in2)], strong = in2 ? 0.55 : 1;
				for (let k = 0; k <= 4 * STEPS; k++) {
					const e = Math.min(3, Math.floor(k / STEPS)), p = mix3(c[e], c[(e + 1) % 4], k / STEPS - e), [x, y, far] = eye.at(p), seen = !sight.all.hides(x, y, far, 0.02);
					const show = strong * (seen ? 1 : 0) * mix(1, 0.7, p[1] / D) * sight.shown(x, y);
					if (!k) this.spot(l.line, i++, x, y, 0);
					this.spot(l.line, i++, x, y, show);
				}
			}
		}
	}
	private spot(s: Stroke, i: number, x: number, y: number, a: number) {
		s.x[i] = s.tx[i] = x;
		s.y[i] = s.ty[i] = y;
		s.a[i] = a;
	}
	/** Who is there: `out` 0 with everybody, 1 when those who go are gone, each a little earlier or later than the others;
	 *  they breathe (`t`: s, `still`: they do not); `over`: whether something hangs under the ceiling, 0…1. */
	there(out: number, over: number, t: number, still: boolean) {
		const { plate, eye, mouths } = this, { by } = plate;
		this.gone = out;
		for (let i = 0; i <= STUDENTS; i++) {
			const g = 4 * (i + 1), [x, y] = mouths[i], k = eye.k(x, y), gone = goes(i) ? smooth(clamp(out * 1.7 - 0.7 * late(i))) : 0;
			by[g] = 1 - gone;
			by[g + 1] = 0.42 * k;
			// a chest goes up by a hair, and down while its breath goes out
			by[g + 2] = still ? 0 : 0.0065 * k * (0.5 + 0.5 * Math.cos(2 * Math.PI * this.breath(i, t)));
			if (i < STUDENTS) by[4 * (BEHIND + i + 1)] = gone;
		}
		for (const e of this.empty) e.ton = clamp(out * 1.4 - 0.4);
		for (const b of this.behind) b.ton = 1 - over;
	}
	/** How far somebody is in a breath, 0…1: it goes out in the first half, and in again. Each has a time of their own. */
	breath(i: number, t: number) {
		const p = (t * (1.45 + 0.3 * late(i)) + 2.4 * i) / (2 * Math.PI) - 0.25;
		return p - Math.floor(p);
	}
	/** whether somebody is there, 0…1 */
	here(i: number) {
		return this.plate.by[4 * (i + 1)];
	}
	/** where somebody looks: 1 to the board, −1 to the class */
	looks(i: number) {
		return i === STUDENTS ? -1 : 1;
	}
	/** how much of what the teacher writes is on the board, 0…1 */
	written(k: number) {
		this.writing.upto = this.writing.tupto = k;
	}
	/** the hands of the clock on the wall, at an hour */
	time(h: number) {
		const [cx, y, cz] = CLOCK;
		[[h / 12, 0.11], [h, 0.165]].forEach(([turn, long], i) => {
			const t = 2 * Math.PI * turn, [x0, y0] = this.eye.at([cx, y, cz]), [x1, y1] = this.eye.at([cx + long * Math.sin(t), y, cz + long * Math.cos(t)]);
			this.spot(this.hands[i], 0, x0, y0, 1);
			this.spot(this.hands[i], 1, x1, y1, 1);
		});
	}
}
/** the clock on the wall: its middle */
const CLOCK: P3 = [6.96, D, 2.06];
