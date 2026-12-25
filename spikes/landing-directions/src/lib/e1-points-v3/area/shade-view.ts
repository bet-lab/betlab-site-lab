// How the street of the trees is seen: to the north, by somebody who stands in it by the kerb. Across is east,
// away is north. Lines and dots add up like light here and hide nothing, so what stands before something has to say so:
// bodies as outlines on the paper, crowns as rounds that let a little through.
import type { Ink, Stroke } from './ink.js';
import { smooth } from './math.js';
import type { RGB } from './stipple.js';

export type Pt = readonly [x: number, y: number];
/** a place in the street, m: to the east of its middle, over the ground, away from the eye */
export type Spot = readonly [x: number, h: number, z: number];

export class Eye {
	constructor(
		/** the point everything goes away to, px, and how large a metre is a metre away, px */
		readonly x: number,
		readonly y: number,
		readonly f: number,
		/** how high the eye is, and how far to the east of the street's middle, m */
		readonly high: number,
		readonly side = 0
	) {}
	readonly at = (x: number, h: number, z: number): [number, number] => [this.x + (this.f * (x - this.side)) / z, this.y - (this.f * (h - this.high)) / z];
	/** the place on the ground that is seen at a place on the paper */
	readonly ground = (px: number, py: number): [x: number, z: number] => {
		const z = (this.f * this.high) / (py - this.y);
		return [((px - this.x) * z) / this.f + this.side, z];
	};
}

/** something solid, as it stands on the paper, and how far away it is; `of`: whose it is */
export type Body = { poly: readonly Pt[]; z: number; of: number; x0: number; x1: number; y0: number; y1: number };
export const body = (poly: readonly Pt[], z: number, of: number): Body => ({ poly, z, of, x0: Math.min(...poly.map((p) => p[0])), x1: Math.max(...poly.map((p) => p[0])), y0: Math.min(...poly.map((p) => p[1])), y1: Math.max(...poly.map((p) => p[1])) });
export const inside = ({ poly, x0, x1, y0, y1 }: Body, x: number, y: number) => {
	if (x < x0 || x > x1 || y < y0 || y > y1) return false;
	let on = false;
	for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
		const [a, b] = poly[i], [c, d] = poly[j];
		if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on;
	}
	return on;
};
/** the outline of the smallest body without dents around some places */
export function hull(p: readonly Pt[]): Pt[] {
	const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const half = (l: Pt[]) => {
		const out: Pt[] = [];
		for (const q of l) {
			while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
			out.push(q);
		}
		return out.slice(0, -1);
	};
	return [...half(s), ...half(s.reverse())];
}

/** a place of a line: where it is on the paper, how far away, and how strongly it shows */
type Run = [x: number, y: number, z: number, a: number];
/** Many lines of the street as one stroke; how strongly each of its places shows can be told anew at any time. */
export class Lines {
	private readonly x: number[] = [];
	private readonly y: number[] = [];
	private readonly a: number[] = [];
	private readonly z: number[] = [];
	stroke!: Stroke;
	constructor(
		private readonly eye: Eye,
		private readonly seen: (x: number, y: number) => number,
		private readonly bodies: readonly Body[],
		/** where a line needs its places close together, since somebody may stand before it */
		private readonly fine: (x: number, y: number) => boolean = () => false
	) {}
	private put(x: number, y: number, z: number, a: number) {
		this.x.push(x);
		this.y.push(y);
		this.z.push(z);
		this.a.push(a);
	}
	/** a line through places of the street; `of`: the body it belongs to; `apart`: how far its points may be from each other, px */
	add(way: readonly Spot[], a: number, of = -1, apart = 26) {
		let run: Run[] = [];
		const end = () => {
			if (run.length > 1 && run.some((p) => p[3] > 0.012)) {
				// before its first place and after its last it goes on a hair, out of sight, and keeps its way there
				const beyond = (p: Run, q: Run) => {
					const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
					this.put(p[0] + (0.5 * (p[0] - q[0])) / l, p[1] + (0.5 * (p[1] - q[1])) / l, p[2], 0);
				};
				beyond(run[0], run[1]);
				for (const r of run) this.put(...r);
				beyond(run[run.length - 1], run[run.length - 2]);
			}
			run = [];
		};
		for (let i = 1; i < way.length; i++) {
			const [p, q] = [way[i - 1], way[i]], [px, py] = this.eye.at(...p), [qx, qy] = this.eye.at(...q), long = Math.hypot(qx - px, qy - py), n = Math.max(1, Math.ceil(long / 5)), every = Math.max(1, Math.floor(apart / 5));
			for (let j = i > 1 ? 1 : 0; j <= n; j++) {
				// evenly on the paper, and as far away as it is there
				const k = j / n, x = px + (qx - px) * k, y = py + (qy - py) * k, z = 1 / (1 / p[2] + (1 / q[2] - 1 / p[2]) * k);
				if (this.bodies.some((b) => b.of !== of && b.z < z - 0.05 && inside(b, x, y))) {
					end();
					continue;
				}
				if (run.length && j < n && j % every && !this.fine(x, y)) continue;
				run.push([x, y, z, a * this.seen(x, y)]);
			}
		}
		end();
	}
	draw(ink: Ink, c: RGB, w: number): Stroke {
		const s = (this.stroke = ink.stroke(Math.max(2, this.x.length), c, w));
		this.x.forEach((x, i) => {
			s.to(i, x, this.y[i]);
			s.a[i] = this.a[i];
		});
		if (!this.x.length) s.a.fill(0);
		s.ton = 1;
		s.arrive();
		return s;
	}
	/** `by`: how much of a place shows through what stands before it */
	dim(by: (x: number, y: number, z: number) => number) {
		const { stroke, a, x, y, z } = this;
		for (let i = 0; i < a.length; i++) stroke.a[i] = a[i] && a[i] * by(x[i], y[i], z[i]);
	}
}

/** a crown on the paper, and how far away it is */
export type Round = { x: number; y: number; rx: number; ry: number; z: number };
/** how much of a place shows through the crowns before it; `thick`: how little a crown lets through, 0…1 */
export function through(rounds: readonly Round[], thick: number, x: number, y: number, z: number): number {
	let a = 1;
	for (const r of rounds) {
		if (r.z >= z - 1) continue;
		const u = (x - r.x) / r.rx, v = (y - r.y) / r.ry, d = u * u + v * v;
		if (d < 1.1) a *= 1 - thick * (1 - smooth((d - 0.55) / 0.55));
		if (a < 0.02) return 0;
	}
	return a;
}
