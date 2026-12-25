// How the classroom is seen: an eye that stands at its back by the corridor and looks across the rows to the windows,
// with everything upright staying upright. A picture of how near everybody is, kept once at the size of the drawing,
// tells of every place whether somebody sits before it: a line, or a dot in the air.
import type { Ink, Stroke } from './ink.js';
import type { RGB } from './stipple.js';

export type P3 = readonly [number, number, number];
/** a place on the paper, and how far it is from the eye, m */
export type Seen = [x: number, y: number, far: number];

/** The eye: its place (m), how far it is turned from looking straight at the board to the windows (rad), how many px a
 *  metre has that is one metre away, and where on the paper lies what it looks at. x: from the windows to the corridor,
 *  y: into the room, z: up. */
export class Eye {
	private readonly co: number;
	private readonly si: number;
	constructor(
		readonly x: number,
		readonly y: number,
		readonly z: number,
		readonly turn: number,
		readonly s: number,
		readonly px: number,
		readonly py: number
	) {
		this.co = Math.cos(turn);
		this.si = Math.sin(turn);
	}
	/** how far before the eye a place is, m, and how many px a metre has there */
	far = (x: number, y: number) => (y - this.y) * this.co - (x - this.x) * this.si;
	k = (x: number, y: number) => this.s / this.far(x, y);
	at = ([x, y, z]: P3): Seen => {
		const dx = x - this.x, dy = y - this.y, far = dy * this.co - dx * this.si, k = this.s / far;
		return [this.px + (dx * this.co + dy * this.si) * k, this.py + (this.z - z) * k, far];
	};
}

/** How near everything is that hides what is behind it, for every place of a sheet. */
export class Near {
	private readonly w: number;
	private readonly h: number;
	/** 1 / distance; 0 where there is nothing */
	private readonly d: Float32Array;
	constructor(
		private readonly x0: number,
		private readonly y0: number,
		wide: number,
		high: number,
		private readonly res: number
	) {
		this.w = Math.ceil(wide * res);
		this.h = Math.ceil(high * res);
		this.d = new Float32Array(this.w * this.h);
	}
	/** a small square around a place, `half` px to every side */
	spot(x: number, y: number, half: number, far: number) {
		const { w, h, d, res, x0, y0 } = this, z = 1 / far;
		const l = Math.max(0, Math.round((x - half - x0) * res)), r = Math.min(w - 1, Math.round((x + half - x0) * res)), t = Math.max(0, Math.round((y - half - y0) * res)), m = Math.min(h - 1, Math.round((y + half - y0) * res));
		for (let j = t; j <= m; j++) for (let k = j * w + l, end = j * w + r; k <= end; k++) if (z > d[k]) d[k] = z;
	}
	tri(a: Seen, b: Seen, c: Seen) {
		const { w, h, d, res, x0, y0 } = this, ax = (a[0] - x0) * res, ay = (a[1] - y0) * res, bx = (b[0] - x0) * res, by = (b[1] - y0) * res, cx = (c[0] - x0) * res, cy = (c[1] - y0) * res;
		const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
		if (Math.abs(area) < 1e-6) return;
		const l = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), r = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), t = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), m = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
		const da = 1 / a[2], db = 1 / b[2], dc = 1 / c[2];
		for (let j = t; j <= m; j++)
			for (let i = l; i <= r; i++) {
				const x = i + 0.5, y = j + 0.5, v = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area, q = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area, u = 1 - v - q;
				if (u < -1e-4 || v < -1e-4 || q < -1e-4) continue;
				const z = u * da + v * db + q * dc, k = j * w + i;
				if (z > d[k]) d[k] = z;
			}
	}
	/** whether something stands before a place, by more than `slack` m */
	hides(x: number, y: number, far: number, slack = 0): boolean {
		const i = ((x - this.x0) * this.res) | 0, j = ((y - this.y0) * this.res) | 0;
		if (i < 0 || j < 0 || i >= this.w || j >= this.h) return false;
		const d = this.d[j * this.w + i];
		return d > 0 && 1 / d < far - slack;
	}
}

/** a line in the room, and how strongly it shows */
export type Line = { pts: P3[]; a: number };
export const mix3 = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** a smooth way through rows of numbers, `per` steps from one to the next */
export function flow(rows: readonly (readonly number[])[], per: number): number[][] {
	const out: number[][] = [], n = rows.length;
	for (let i = 0; i < n - 1; i++) {
		const [a, b, c, d] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(n - 1, i + 2)]];
		for (let q = 0; q < per; q++) {
			const t = q / per;
			out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
		}
	}
	out.push([...rows[n - 1]]);
	return out;
}

/** a row of places with how strongly the line shows at each, taken down to those it needs */
function few(pts: [number, number, number][], off: number): [number, number, number][] {
	if (pts.length < 3) return pts;
	const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
	keep[0] = keep[pts.length - 1] = 1;
	while (stack.length) {
		const [a, b] = stack.pop()!, [ax, ay, aa] = pts[a], dx = pts[b][0] - ax, dy = pts[b][1] - ay, l = Math.hypot(dx, dy);
		let far = 0, at = -1;
		for (let i = a + 1; i < b; i++) {
			const d = l < 1e-6 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / l, shade = 3 * Math.abs(pts[i][2] - (aa + ((pts[b][2] - aa) * (i - a)) / (b - a)));
			if (Math.max(d, shade) > far) [far, at] = [Math.max(d, shade), i];
		}
		if (far > off) {
			keep[at] = 1;
			stack.push([a, at], [at, b]);
		}
	}
	return pts.filter((_, i) => keep[i]);
}

/** Many pieces of line as one stroke: between them it goes on out of sight. */
export class Pen {
	private readonly p: number[] = [];
	/** `off`: how far a line may lie from where it should, `crumb`: the shortest that is drawn, px */
	constructor(
		private readonly off = 0.12,
		private readonly crumb = 2.4
	) {}
	get n() {
		return this.p.length / 3;
	}
	run(pts: [number, number, number][]) {
		if (!pts.some((p) => p[2] > 0.004)) return;
		// a crumb of a line that is hidden before and after is no line
		let long = 0;
		for (let i = 1; i < pts.length && long < this.crumb; i++) long += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
		if (long < this.crumb) return;
		const q = few(pts, this.off).filter((a, i, l) => !i || Math.hypot(a[0] - l[i - 1][0], a[1] - l[i - 1][1]) > 0.05), n = q.length - 1;
		if (n < 1) return;
		const end = (i: number, j: number) => {
			const l = Math.hypot(q[j][0] - q[i][0], q[j][1] - q[i][1]) || 1;
			this.p.push(q[i][0] - ((q[j][0] - q[i][0]) / l) * 0.4, q[i][1] - ((q[j][1] - q[i][1]) / l) * 0.4, 0);
		};
		end(0, 1);
		for (const [x, y, a] of q) this.p.push(x, y, a);
		end(n, n - 1);
	}
	draw(ink: Ink, c: RGB, w: number, on = 1): Stroke {
		const { p, n } = this, s = ink.stroke(Math.max(2, n), c, w);
		for (let i = 0; i < n; i++) {
			s.to(i, p[3 * i], p[3 * i + 1]);
			s.a[i] = p[3 * i + 2];
		}
		if (!n) s.a.fill(0);
		s.ton = n ? on : 0;
		s.arrive();
		return s;
	}
}

/** What a line is drawn with where it is in sight: with everybody there, only once those who go are gone, and the same
 *  behind what hangs under the ceiling when the fan is there. */
export type Pens = { on: Pen; empty?: Pen; behind?: Pen };
export class Sight {
	constructor(
		readonly eye: Eye,
		/** with everybody in the room, with those alone who stay, and what hangs under the ceiling */
		readonly all: Near,
		readonly stay: Near,
		readonly over: Near,
		/** how much of the picture comes out of the dark at a place of the paper, 0…1 */
		readonly shown: (x: number, y: number) => number
	) {}
	/** a line through places in the room, in the pens it belongs in */
	draw(pts: readonly P3[], a: number | ((p: P3) => number), pens: Pens, { slack = 0.012, step = 2 } = {}) {
		const { eye, all, stay, over, shown } = this, how = typeof a === 'number' ? () => a : a;
		let run: [number, number, number][] = [], was: Pen | undefined;
		const flush = () => {
			if (was && run.length > 1) was.run(run);
			run = [];
		};
		const look = (p: P3) => {
			const [x, y, far] = eye.at(p);
			let pen: Pen | undefined;
			if (over.hides(x, y, far, slack)) pen = all.hides(x, y, far, slack) ? undefined : pens.behind;
			else if (!all.hides(x, y, far, slack)) pen = pens.on;
			else if (!stay.hides(x, y, far, slack)) pen = pens.empty;
			const spot: [number, number, number] = [x, y, how(p) * shown(x, y)];
			if (pen !== was) {
				// a line goes on to where the next begins, so that nothing opens between them
				const last = run[run.length - 1];
				flush();
				was = pen;
				if (last && pen) run.push(last);
			}
			if (pen) run.push(spot);
		};
		look(pts[0]);
		for (let i = 1; i < pts.length; i++) {
			const [ax, ay] = eye.at(pts[i - 1]), [bx, by] = eye.at(pts[i]), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
			for (let k = 1; k <= n; k++) look(mix3(pts[i - 1], pts[i], k / n));
			if (i === pts.length - 1) break;
			// where a line turns back sharply it is taken up anew: in one piece it would thin out before its corner
			const [cx, cy] = eye.at(pts[i + 1]), ux = bx - ax, uy = by - ay, vx = cx - bx, vy = cy - by, corner = run[run.length - 1];
			if (ux * vx + uy * vy < 0.2 * Math.hypot(ux, uy) * Math.hypot(vx, vy)) {
				flush();
				if (corner) run.push(corner);
			}
		}
		flush();
	}
}
