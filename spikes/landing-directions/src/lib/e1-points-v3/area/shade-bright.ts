// What makes it day in the street: the sky between the roofs, and the fronts of the houses, in dots that are the larger the
// more light there is, as in print: they blaze where the sun is on them and are small and a cool blue where it is not. The
// windows stay dark, as they are by day. The crowns, and whoever walks there, hide both.
import { mix, seeded, smooth } from './math.js';
import { HALF, type Day } from './shade-day.js';
import type { Folk } from './shade-folk.js';
import { inside, through, type Body, type Eye, type Round } from './shade-view.js';
import type { RGB, Stipple } from './stipple.js';

/** a house: its side of the street (−1 to the left), where its front is, from where to where along the street, and its roof, m */
export type House = { s: number; x: number; z: number; z1: number; high: number; /** its windows and shops: how high, and where along the street */ holes: (readonly [h0: number, h1: number, z0: number, z1: number])[] };

/** a front in the sun and one that has only the light of the sky */
const BLAZE: RGB = [255, 226, 176], SHADE: RGB = [92, 126, 178];
/** the sky by day over the end of the street and high up, and the same when the sun is low */
const LOW: RGB = [226, 236, 246], HIGH: RGB = [98, 154, 226], EVEN: RGB = [236, 172, 122], DEEP: RGB = [44, 66, 112];
const FAR = 1e6;

type Set = { first: number; n: number; x: number[]; y: number[]; h: number[]; z: number[]; a: number[]; k: number[]; /** how much of each shows past what stands before it */ on: Float32Array };
const none = (): Set => ({ first: 0, n: 0, x: [], y: [], h: [], z: [], a: [], k: [], on: new Float32Array(0) });

export class Bright {
	private s!: Stipple;
	private folk!: Folk;
	private walls: [Set, Set] = [none(), none()];
	private sky = none();
	/** how large a dot is in full light, px */
	private full = 2;
	/** `houses` from the nearest on; `cell`: how far the dots are apart, px; `top`, `w`: where the picture ends above and to the right */
	lay(s: Stipple, eye: Eye, seen: (x: number, y: number) => number, houses: readonly House[], bodies: readonly Body[], folk: Folk, w: number, top: number, cell: number) {
		Object.assign(this, { s, folk, full: 0.43 * cell });
		const next = seeded(23), rows = [-1, 1].map((side) => houses.filter((o) => o.s === side));
		/** the house of a side that is seen at a place across the paper, how far away it is there, and whether it is its end that is
		 *  seen, past the one before it, which has no sun */
		const at = (side: number, x: number): [House, number, boolean] | undefined => {
			for (const o of rows[side > 0 ? 1 : 0]) {
				const z = (eye.f * (o.x - eye.side)) / (x - eye.x);
				if (z <= o.z1) return [o, Math.max(z, o.z), z < o.z];
			}
		};
		// an even field over the whole paper, of which every dot is told what it is seen on
		const walls = [none(), none()], sky = none(), dy = cell * 0.88;
		for (let j = 0, y = top + 2; y < eye.y + 260; j++, y += dy)
			for (let x = (j % 2 ? cell / 2 : 0) - 1; x < w + cell; x += cell) {
				const px = x + (next() - 0.5) * cell * 0.16, py = y + (next() - 0.5) * cell * 0.16, k = next(), side = px > eye.x ? 1 : -1, a = seen(px, py);
				if (a < 0.03) continue;
				const front = Math.abs(px - eye.x) < 1 ? undefined : at(side, px), h = front ? eye.high + ((eye.y - py) * front[1]) / eye.f : 0;
				if (front && h < front[0].high) {
					const [{ holes }, z, end] = front;
					if (end || h < 0.06 || holes.some(([h0, h1, z0, z1]) => h > h0 && h < h1 && z > z0 && z < z1) || bodies.some((b) => b.z < z - 0.05 && inside(b, px, py))) continue;
					const l = walls[side > 0 ? 1 : 0];
					l.x.push(px), l.y.push(py), l.h.push(h), l.z.push(z), l.a.push(a), l.k.push(k);
				} else if (py < eye.y - 0.036 * eye.f) {
					// over the hills where the street ends
					sky.x.push(px), sky.y.push(py), sky.h.push(Math.min(1, (eye.y - py) / (eye.y - top))), sky.z.push(FAR), sky.a.push(a), sky.k.push(k);
				}
			}
		for (const l of [...walls, sky]) {
			l.first = s.n;
			l.n = l.x.length;
			l.on = new Float32Array(l.n);
			for (let i = 0; i < l.n; i++) s.put(l.x[i], l.y[i], 1, l === sky ? LOW : SHADE, 0, l.k[i], 9);
		}
		this.walls = [walls[0], walls[1]];
		this.sky = sky;
	}
	/** how much of it the crowns leave; `thick`: how little one lets through */
	grow(rounds: readonly Round[], thick: number) {
		const { folk, walls, sky } = this, by = [-1, 1].map((side) => rounds.filter((_, i) => (i % 2 ? 1 : -1) === side));
		walls.forEach((l, q) => {
			for (let i = 0; i < l.n; i++) l.on[i] = l.a[i] * folk.shows(l.x[i], l.y[i], l.z[i]) * through(by[q], thick, l.x[i], l.y[i], l.z[i]);
		});
		for (let i = 0; i < sky.n; i++) sky.on[i] = sky.a[i] * folk.shows(sky.x[i], sky.y[i], FAR) * through(rounds, thick, sky.x[i], sky.y[i], FAR);
	}
	light(day: Day) {
		const { s, walls, sky, full } = this, c: [number, number, number] = [0, 0, 0], light = mix(0.3, 1, day.strong);
		walls.forEach((l, q) => {
			const side = q ? 1 : -1, faces = smooth((-side * day.e) / 0.4);
			for (let i = 0; i < l.n; i++) {
				const d = l.first + i;
				if (l.on[i] < 0.01) {
					s.ta[d] = 0;
					continue;
				}
				const on = faces > 0.01 ? faces * day.at(side * (HALF - 0.02), l.h[i], l.z[i]) : 0;
				for (let j = 0; j < 3; j++) c[j] = mix(SHADE[j], BLAZE[j], on);
				s.ink(d, c, l.on[i] * mix(0.62 * light, 0.95, on));
				s.tr[d] = full * mix(0.6, 0.96, on);
			}
		});
		for (let i = 0; i < sky.n; i++) {
			const u = sky.h[i] ** 0.7;
			for (let j = 0; j < 3; j++) c[j] = mix(mix(EVEN[j], DEEP[j], u), mix(LOW[j], HIGH[j], u), day.strong);
			s.ink(sky.first + i, c, sky.on[i] * light * mix(0.95, 0.8, u));
			s.tr[sky.first + i] = full * mix(1.06, 0.74, u) * mix(0.6, 1, day.strong);
		}
	}
}
