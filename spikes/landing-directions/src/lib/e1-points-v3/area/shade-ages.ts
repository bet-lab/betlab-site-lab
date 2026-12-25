// One tree of the street at every fifth year of its life, side by side over the control and all to one scale, each with
// what the street feels like then. The one that is set shines, and a touch on another asks for its age.
import { AMBER, GLOW } from './build.js';
import type { Label } from './scene.js';
import type { Ink, Stroke } from './ink.js';
import { mix, smooth } from './math.js';
import { trunk } from './shade-rows.js';
import { crown, leafy, type Tree } from './shade-tree.js';
import { feels, LAST, tree } from './shade.js';
import { tint, type RGB, type Stipple } from './stipple.js';

const WOOD: RGB = [172, 182, 192], LEAF: RGB = [144, 165, 152], SUN = tint(AMBER, GLOW, 0.1), SOIL: RGB = [150, 162, 178];
const DIM = 0.5;
/** one for every fifth year */
const TREES = LAST / 5 + 1;

type One = { y: number; x: number; high: number; lines: { s: Stroke; full: number }[]; leaves: { i: number; full: number }[] };

export class Ages {
	private all: One[] = [];
	private s!: Stipple;
	private gap = 0;
	private foot = 0;
	/** how far under the ground what it feels like is written, px */
	under = 4;
	private v = 0;
	/** `foot`: where the ground is, px; `m`: how large a metre is */
	lay(s: Stipple, ink: Ink, t: Tree, x: number, foot: number, w: number, m: number) {
		Object.assign(this, { s, foot, gap: w / (TREES - 1), under: 4 });
		this.all = Array.from({ length: TREES }, (_, k) => {
			const y = (LAST * k) / (TREES - 1), at = x + k * this.gap, { low, up, r } = crown(y), rad = Math.max(trunk(y) * m, 0.35), one: One = { y, x: at, high: tree(y).high * m, lines: [], leaves: [] };
			t.set(y);
			const put = (i: number): [number, number] => [at + t.x[i] * m, foot - (low + t.y[i]) * m];
			const add = (stroke: Stroke, full: number) => {
				stroke.pace = 7;
				stroke.arrive();
				one.lines.push({ s: stroke, full });
			};
			// the trunk with both its edges once it is thick enough for them
			for (const side of rad > 0.8 ? [-1, 1] : [0]) {
				const l = ink.stroke(5, WOOD, rad > 0.8 ? 0.8 : 1.1);
				l.way((u) => [at + side * rad * (1 + 0.6 * Math.exp(-u * 9)), foot - low * m * u]);
				add(l, 0.9);
			}
			t.pieces.forEach((list, kind) => {
				if (kind === 3 || (kind === 2 && y < 8)) return;
				const way: [number, number, number][] = [];
				for (const p of list) {
					const some = p.filter((i, j) => t.on[i] > 0 && (j === 0 || j === p.length - 1 || j % 2 === 0 || t.on[i] < 1));
					if (some.length < 2) continue;
					const pts = some.map(put);
					way.push([...pts[0], 0], ...pts.map(([a, b]): [number, number, number] => [a, b, 1]), [...pts[pts.length - 1], 0]);
				}
				if (!way.length) return;
				const l = ink.stroke(way.length, WOOD, [1.1, 0.85, 0.65][kind]);
				way.forEach(([a, b, on], i) => {
					l.to(i, a, b);
					l.a[i] = on;
				});
				add(l, [0.75, 0.6, 0.42][kind]);
			});
			const many = Math.round(mix(14, 120, leafy(y)));
			for (let i = 0; i < many; i++) {
				// the sun from the left, as it is in the afternoon
				const [lx, ly] = t.leaf(i), face = (-lx / r) * 0.62 + ((ly - up) / up) * 0.78, on = smooth((face + 0.1) / 0.7);
				one.leaves.push({ i: s.put(at + lx * m, foot - (low + ly) * m, mix(0.7, 0.95, t.k[i]), tint(LEAF, SUN, on), 0, 0.5, 7), full: mix(0.55, 0.95, on) });
			}
			return one;
		});
		ink.rule([[x - 10, foot + 0.5], [x + w + 10, foot + 0.5]], SOIL, 0.28, 1);
	}
	/** whether a tree is the one that is set: within a year of it */
	private near = (y: number) => 1 - smooth((Math.abs(y - this.v) - 1) / 0.5);
	aim(v: number) {
		this.v = v;
		for (const o of this.all) {
			const k = mix(DIM, 1, this.near(o.y));
			for (const { s, full } of o.lines) s.ton = full * k;
			for (const { i, full } of o.leaves) this.s.ta[i] = full * k;
		}
	}
	hit(x: number, y: number): number | undefined {
		return this.all.find((o) => Math.abs(x - o.x) < this.gap / 2 && y > this.foot - 64 && y < this.foot + this.under + 20)?.y;
	}
	labels(): Label[] {
		return this.all.map((o) => ({ key: `a${o.y}`, x: o.x, y: this.foot + this.under, text: '', says: `${Math.round(feels(o.y, 15))} °C`, kind: 'mark', at: 'middle', tone: this.near(o.y) > 0.5 ? undefined : 'quiet' }));
	}
}
