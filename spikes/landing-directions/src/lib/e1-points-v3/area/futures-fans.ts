// The fans of the other thicknesses, side by side over the control: each the hundred futures of that thickness as a
// thumbnail of the large fan, on the same scale, blue under the line of break-even and amber over it. The one that is
// set shines, and a touch on another asks for it.
import type { Label } from './scene.js';
import { futures, THICKEST, worth, YEARS } from './futures.js';
import type { Ink, Stroke } from './ink.js';
import { clamp, mix } from './math.js';
import type { RGB } from './stipple.js';

/** how strongly the ones that are not set show, and how many of the hundred stand for all of them */
const DIM = 0.36, SHOWN = 20;
/** the points of a thread on either side of its turn */
const POINTS = 5;
const EVEN: RGB = [200, 208, 220];

/** Lines that stay where they are, as one: `draw` puts their points down, and lifts the pen after each. */
export function many(ink: Ink, c: RGB, w: number, a: number, draw: (put: (x: number, y: number, a: number) => void, lift: () => void) => void): Stroke {
	const all: [x: number, y: number, a: number][] = [], line: [number, number, number][] = [];
	const lift = () => {
		if (line.length < 2) return;
		// out of sight from the end of one to the beginning of the next: it goes on straight for a hair, then turns
		const beyond = ([x, y]: number[], [px, py]: number[], by: number): [number, number, number] => {
			const l = (100 / by) * (Math.hypot(x - px, y - py) || 1);
			return [x + (x - px) / l, y + (y - py) / l, 0];
		};
		all.push(beyond(line[0], line[1], 2), beyond(line[0], line[1], 1), ...line, beyond(line.at(-1)!, line.at(-2)!, 1), beyond(line.at(-1)!, line.at(-2)!, 2));
		line.length = 0;
	};
	draw((x, y, k) => line.push([x, y, k]), lift);
	const s = ink.rule(all.map(([x, y]) => [x, y] as const), c, a, w);
	all.forEach((p, i) => (s.a[i] = p[2]));
	return s;
}

type Fan = { mm: number; x: number; parts: { line: Stroke; full: number }[] };

export class Fans {
	private fans: Fan[] = [];
	private gap = 0;
	private y = 0;
	private h = 0;
	private v = 0;
	/** sets out `n` of them, their middles from `x` over `w`, each `wide` and `h` high from `y` down; `high` and `low`: the money at its edges */
	lay(ink: Ink, { x, y, w, wide, h, n, high, low, owe, own }: { x: number; y: number; w: number; wide: number; h: number; n: number; high: number; low: number; owe: RGB; own: RGB }) {
		Object.assign(this, { gap: w / (n - 1), y, h });
		const py = (won: number) => y + ((high - won) / (high - low)) * h;
		this.fans = Array.from({ length: n }, (_, i) => {
			const mm = (THICKEST * i) / (n - 1), at = x + this.gap * i, left = at - wide / 2, px = (year: number) => left + (year / YEARS) * wide, parts: Fan['parts'] = [];
			const add = (line: Stroke, full: number) => {
				line.pace = 7;
				parts.push({ line, full });
			};
			add(ink.rule([[left, py(0)], [left + wide, py(0)]], EVEN, 0, 1), 0.85);
			if (!mm) return { mm, x: at, parts };
			const { paths, back } = futures(mm), order = Array.from(paths.keys()).sort((a, b) => paths[b][YEARS] - paths[a][YEARS]);
			const some = Array.from({ length: SHOWN }, (_, j) => order[Math.floor(((j + 0.5) * order.length) / SHOWN)]);
			const half = (c: RGB, a: number, from: (turn: number) => number, to: (turn: number) => number, k: (u: number, turn: number) => number) =>
				add(
					many(ink, c, 0.8, 0, (put, lift) => {
						for (const o of some) {
							const turn = Math.min(back[o], YEARS);
							if (to(turn) - from(turn) < 0.05) continue;
							for (let p = 0; p < POINTS; p++) {
								const u = p / (POINTS - 1), year = mix(from(turn), to(turn), u);
								put(px(year), py(worth(paths[o], year)), k(u, turn));
							}
							lift();
						}
					}),
					a
				);
			half(owe, 0.62, () => 0, (t) => t, (u, t) => 0.12 + 0.88 * clamp((u * t) / 9));
			half(own, 0.66, (t) => t, () => YEARS, () => 1);
			add(ink.rule([[left, py(0)], [left, py(paths[0][0])]], owe, 0, 1), 0.9);
			return { mm, x: at, parts };
		});
	}
	private near = (mm: number) => clamp(1 - (Math.abs(mm - this.v) * (this.fans.length - 1)) / THICKEST);
	aim(v: number) {
		this.v = v;
		for (const f of this.fans) for (const { line, full } of f.parts) line.ton = full * mix(DIM, 1, this.near(f.mm));
	}
	hit(x: number, y: number): number | undefined {
		return this.fans.find((f) => Math.abs(x - f.x) < this.gap / 2 && y > this.y - 8 && y < this.y + this.h + 24)?.mm;
	}
	/** where the numbers under them stand */
	get foot() {
		return this.y + this.h + 5;
	}
	/** how many of the hundred pay back at each: the words `p<mm>`; `good`: whether a thickness does about as well as the best */
	labels(good: (mm: number) => boolean): Label[] {
		return this.fans.map((f) => ({ key: `p${f.mm}`, x: f.x, y: this.foot, text: `p${f.mm}`, kind: 'mark' as const, at: 'middle' as const, tone: good(f.mm) ? ('warm' as const) : this.near(f.mm) >= 0.5 ? undefined : ('quiet' as const) }));
	}
}
