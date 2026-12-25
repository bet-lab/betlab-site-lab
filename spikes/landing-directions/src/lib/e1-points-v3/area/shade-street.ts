// The street itself, as an architect would set it up: two rows of buildings of five floors (shade-front.ts), the kerbs,
// and hills where it ends. All of it in fine lines with a faint shine on the glass, quieter than the trees, and quieter
// still where a crown stands before it.
import { AMBER, GLOW } from './build.js';
import type { Field, Ink } from './ink.js';
import { mix, seeded, smooth } from './math.js';
import { HALF, type Day } from './shade-day.js';
import type { Folk } from './shade-folk.js';
import type { House } from './shade-bright.js';
import { front, type Pen } from './shade-front.js';
import { body, hull, inside, Lines, through, type Body, type Eye, type Round, type Spot } from './shade-view.js';
import { STREET } from './shade.js';
import { tint, type RGB } from './stipple.js';

const WALL: RGB = [142, 164, 198], LIT = tint(AMBER, GLOW, 0.35), GLASS: RGB = [120, 158, 214];
/** the kerbs, m from the middle, and how high they are */
export const KERB = 3.9, STEP = 0.14;
/** how far away the street ends, m */
export const END = 150;

/** in how many pieces the light on a row of houses is */
const PANES = 36;

type Drawn = { way: Spot[]; a: number; of: number };
/** the shine of the sky on a pane: which side it is on, where its middle is, px, how far away, m, and how much of it the crowns leave */
type Pane = { f: Field; side: number; x: number; y: number; z: number; clear: number };

export class Street {
	/** the houses on the left and those on the right */
	private walls: Lines[] = [];
	private sunny: Field[][] = [];
	private panes: Pane[] = [];
	private eye!: Eye;
	private folk!: Folk;
	/** the houses, from the nearest on, and all that stands out from them */
	houses: House[] = [];
	bodies: Body[] = [];
	/** `near`: how near to the eye it begins, m; `folk`: who stands before it */
	lay(ink: Ink, eye: Eye, seen: (x: number, y: number) => number, w: number, near: number, folk: Folk, top: number, small: boolean) {
		Object.assign(this, { top, eye, folk });
		const next = seeded(16), bodies: Body[] = (this.bodies = []), houses: House[] = (this.houses = []), drawn: Drawn[] = [], old = (z: number) => mix(1, 0.3, smooth((z - 14) / 90));
		let whose = 1;
		const line = (a: number, of: number, ...way: Spot[]) => {
			const from = way.map(([x, h, z]): Spot => [x, h, Math.max(z, near)]);
			if (way.every((p) => p[2] <= near)) return;
			drawn.push({ way: from, a: a * old(way.reduce((s, p) => s + p[2], 0) / way.length), of });
		};
		/** a box that stands out from a wall: the side that looks to the eye, its edges away from it, and what it hides */
		const box = (a: number, x0: number, x1: number, h0: number, h1: number, z0: number, z1: number) => {
			if (z0 < near + 0.4) return 0;
			const of = whose++, face: Spot[] = [[x0, h0, z0], [x1, h0, z0], [x1, h1, z0], [x0, h1, z0]], back = face.map(([x, h]): Spot => [x, h, z1]);
			bodies.push(body(hull([...face, ...back].map((p) => eye.at(...p))), z0, of));
			line(a, of, ...face, face[0]);
			// of the edges that go away from the eye those that are seen: along the side to the street, and above or below
			const under = h0 > eye.high;
			line(a * 0.8, of, face[1], back[1]);
			line(a * 0.8, of, face[2], back[2]);
			line(a * 0.8, of, back[1], back[2]);
			if (under) line(a * 0.8, of, face[0], back[0], back[1]);
			else if (h1 < eye.high) line(a * 0.8, of, face[3], back[3], back[2]);
			return of;
		};
		const glass: Parameters<Pen['pane']>[] = [];
		const pen: Pen = {
			next,
			line,
			box,
			body: (z, ...corners) => {
				bodies.push(body(hull(corners.map((p) => eye.at(...p))), z, whose));
				return whose++;
			},
			pane: (...p) => glass.push(p),
			hole: (...h) => houses[houses.length - 1].holes.push(h)
		};
		for (const s of [-1, 1]) {
			let z = near - 5 - 4 * next(), was = 0;
			while (z < END - 8) {
				const wide = 9 + 6 * next(), z1 = Math.min(z + wide, END), high = STREET.high + (next() - 0.5) * 2.2, x = s * (HALF + (next() < 0.35 ? 0.35 : 0)), px = eye.f / Math.max(near, (z + z1) / 2), up = (a: number, h: number) => line(a, 0, [x, h, z], [x, h, z1]);
				line(0.62, 0, [x, 0, z], [x, high, z]);
				line(0.62, 0, [x, 0, z1], [x, high, z1]);
				up(0.72, high);
				up(0.4, 0);
				// the side of a house that is higher than the one before it
				if (z > near && high > was + 0.3) line(0.5, 0, [x, was, z], [x, high, z], [x + s * 5, high, z]);
				was = high;
				houses.push({ s, x, z: Math.max(z, near), z1, high, holes: [] });
				if (px > 6) front(pen, s, x, z, z1, high, px, near);
				z = z1 + (next() < 0.5 ? 0.5 : 0);
			}
			// the kerb
			for (const [d, h, a] of [[0, 0, 0.55], [0, STEP, 0.7], [0.16, STEP, 0.4]] as const) line(a, 0, [s * (KERB + d), h, near], [s * (KERB + d), h, 12], [s * (KERB + d), h, END]);
		}
		// hills, where the street ends
		const ridge = Array.from({ length: 25 }, (_, i): Spot => {
			const x = mix(-HALF, HALF, i / 24);
			return [x, 5.6 + 2.6 * Math.sin(0.22 * x + 0.9) + 0.8 * Math.sin(0.9 * x), END];
		});
		drawn.push({ way: ridge, a: 0.34, of: 0 });
		this.walls = [-1, 1].map((s) => {
			const l = new Lines(eye, seen, bodies, folk.near);
			for (const { way, a, of } of drawn) if (way[0][0] * s > 0 || (way === ridge && s > 0)) l.add(way, a, of);
			return l;
		});
		// the shine of the glass in upright strips, but for those that something stands before
		this.panes = [];
		for (const [a, x, h0, h1, z0, z1] of glass) {
			if (z1 < near + 0.3) continue;
			const from = Math.max(z0, near), n = Math.max(1, Math.round(Math.abs(eye.at(x, 0, from)[0] - eye.at(x, 0, z1)[0]) / 11)), at = (i: number) => 1 / mix(1 / from, 1 / z1, i / n);
			for (let i = 0; i < n; i++) {
				const za = at(i), zb = at(i + 1), [xa, ta] = eye.at(x, h1, za), [xb, tb] = eye.at(x, h1, zb), px = (xa + xb) / 2, py = eye.at(x, (h0 + h1) / 2, (za + zb) / 2)[1], on = a * seen(px, Math.max(py, top + 6));
				if (on < 0.006 || Math.max(xa, xb) < 0 || Math.min(xa, xb) > w || eye.at(x, h0, za)[1] < top || bodies.some((b) => b.z < za - 0.05 && inside(b, px, py))) continue;
				// as in a window: the light comes from above
				const f = ink.field(2, GLASS, on, 0.35 * on);
				f.to(0, xa, ta, eye.at(x, h0, za)[1]);
				f.to(1, xb, tb, eye.at(x, h0, zb)[1]);
				f.arrive();
				this.panes.push({ f, side: x > 0 ? 1 : 0, x: px, y: Math.max(py, top), z: zb, clear: 1 });
			}
		}
		// a wall in the sun
		// it begins where the walls come into the picture
		this.near = Math.max(near, Math.min((eye.f * (HALF + eye.side)) / (eye.x + 60), (eye.f * (HALF - eye.side)) / (w - eye.x + 60)));
		this.sunny = [-1, 1].map((s) =>
			Array.from({ length: PANES }, (_, j) => {
				// in upright pieces, each as strong as the picture is where it stands
				const at = [0, 1, 2].map((i) => this.along(j, i)), x = at.map((z) => eye.at(s * HALF, 0, z)[0]), y = eye.at(s * HALF, 4, at[1])[1], a = seen(x[1], Math.max(y, this.top + 90)), f = ink.field(3, AMBER, 0.075 * a, 0.045 * a);
				at.forEach((_, i) => f.to(i, x[i], 0, 0));
				f.pace = 60;
				// what goes on over the edge of the picture comes out of the dark there
				f.atop *= smooth((eye.at(0, STREET.high, at[1])[1] - this.top) / 90);
				return f;
			})
		);
		for (const l of this.walls) l.draw(ink, WALL, small ? 0.75 : 0.85);
	}
	private near = 3;
	/** how much of every piece of a wall's light the crowns leave */
	private clear: number[][] = [];
	private mild = [1, 1];
	/** where the picture ends above, px */
	private top = 0;
	/** how far away the edges and the middle (`i`: 0, 1, 2) of a piece of a wall's light are */
	private along = (j: number, i: number) => 1 / mix(1 / this.near, 1 / END, (j + i / 2) / PANES);
	/** how much of the houses the crowns leave */
	grow(rounds: readonly Round[], thick: number) {
		const by = [-1, 1].map((s) => rounds.filter((r) => (r.x - this.eye.x) * s > 0)), t = Math.min(0.93, thick * 1.05);
		this.walls.forEach((l, i) => l.dim((x, y, z) => this.folk.shows(x, y, z) * through(by[i], t, x, y, z)));
		this.clear = by.map((r, i) =>
			Array.from({ length: PANES }, (_, j) => {
				const z = this.along(j, 1), [x] = this.eye.at((i ? 1 : -1) * HALF, 0, z);
				return [2, 5, 8, 11].reduce((q, h) => q + through(r, t, x, Math.max(this.top, this.eye.at(0, h, z)[1]), z) / 4, 0);
			})
		);
		for (const p of this.panes) p.clear = through(by[p.side], t, p.x, p.y, p.z) * this.folk.past(this.folk.at(p.x, p.y), p.z);
		this.mild = this.clear.map((l) => l.reduce((a, b) => a + b, 0) / l.length);
	}
	/** the sun on the walls: from the roof down to where the houses over the way begin to shade it */
	light(day: Day) {
		const { eye } = this;
		for (const { f, clear } of this.panes) f.on = f.ton = clear * mix(0.45, 1, day.strong);
		this.sunny.forEach((panes, i) => {
			const s = i ? 1 : -1, faces = -s * day.e, low = faces > 0.02 ? Math.max(0, STREET.high - (2 * HALF * day.u) / faces) : STREET.high, on = smooth(faces / 0.4) * day.strong;
			panes.forEach((f, j) => {
				for (let q = 0; q < 3; q++) {
					const z = this.along(j, q);
					f.ttop[q] = f.top[q] = Math.max(this.top, eye.at(0, STREET.high, z)[1]);
					f.tlow[q] = f.low[q] = Math.max(this.top, eye.at(0, Math.min(low, STREET.high), z)[1]);
				}
				f.on = f.ton = on * (this.clear[i]?.[j] ?? 1);
			});
			const { stroke } = this.walls[i];
			stroke.c = stroke.tc = tint(WALL, LIT, 0.75 * on * smooth(this.mild[i] * 1.25));
			stroke.on = stroke.ton = 0.86 + 0.14 * on;
		});
	}
}
