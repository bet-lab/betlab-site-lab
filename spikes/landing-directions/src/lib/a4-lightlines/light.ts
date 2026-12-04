// The code half of A4: crisp points of light and lines being drawn, laid exactly on the lines of
// the render underneath (their paths were traced from the render pixels, see paths.ts).
//
// - While a transition plays, every line that appears in it is drawn by a bright head with a
//   short fading trail, at the moment the clip lights that line (times measured from the clip).
// - At rest the screen never stops: pulses climb the edges, points travel the arcs between roofs
//   and land with a small flash, sparks stream up the fan. How much of each depends on the state.
// - At the end one line leaves the district's network (its leftmost node, where the arcs begin)
//   and runs into the rule of the one door; points of light keep flowing along it into the door.
// Drawn on its own transparent canvas over the plate, so the plate only repaints when it changes.

import { lines, type PlateLines } from './paths.js';
import type { Rect } from './plate.js';
import type { Variant } from './scenes.js';
import { clipTime } from './timeline.js';

type Path = {
	/** device-pixel points, flat */
	xy: Float32Array;
	/** cumulative length at each point */
	acc: Float32Array;
	len: number;
	warm: boolean;
	/** when its two ends light in the transition (0…1), widened so the head leads the render */
	a: number;
	b: number;
	/** when the measuring sweep reaches it (0…1 of the sweep) */
	sw: number;
};

type Spark = {
	path: Path;
	/** distance along the path (device px) */
	d: number;
	speed: number;
	trail: number;
	alpha: number;
	/** 0 edge pulse, 1 arc point, 2 fan spark, 3 the first point on the plinth */
	kind: number;
	life: number;
};

const AMBER = [228, 165, 86];
const AMBER_CORE = [255, 232, 196];
const ICE = [166, 205, 225];
const ICE_CORE = [236, 247, 255];

const smooth = (a: number, b: number, v: number) => {
	const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
const mixc = (c1: number[], c2: number[], k: number) => c1.map((v, i) => Math.round(v + (c2[i] - v) * k));

function sprite(core: number[], glow: number[]): HTMLCanvasElement {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const g = c.getContext('2d');
	if (!g) return c;
	const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
	grd.addColorStop(0, rgba(core, 1));
	grd.addColorStop(0.08, rgba(core, 0.95));
	grd.addColorStop(0.2, rgba(glow, 0.42));
	grd.addColorStop(0.5, rgba(glow, 0.1));
	grd.addColorStop(1, rgba(glow, 0));
	g.fillStyle = grd;
	g.fillRect(0, 0, 64, 64);
	return c;
}

export class Light {
	private canvas: HTMLCanvasElement;
	private ctx: CanvasRenderingContext2D | null;
	private variant: Variant;
	private set: PlateLines;
	private edges: Path[] = [];
	private arcs: Path[] = [];
	private fan: Path[] = [];
	private plinth: Path[] = [];
	private sparks: Spark[] = [];
	private flashes: { x: number; y: number; warm: boolean; age: number }[] = [];
	private dpr = 1;
	private warmSprite: HTMLCanvasElement | null = null;
	private iceSprite: HTMLCanvasElement | null = null;
	private spawn = { edge: 0, fan: 0 };
	private arcClock: number[] = [];
	private plinthAt = 0;
	/** leftmost end of the arcs between roofs, where the line to the door leaves the district */
	private node: [number, number] | null = null;
	/** the line to the door: a curve from the node to the rule's near end, then along the rule */
	private doorPath: Path | null = null;
	private doorReach = 0;
	private doorKey = '';
	private doorSparks: number[] = [];
	private doorClock = 0;

	constructor(canvas: HTMLCanvasElement, variant: Variant) {
		this.canvas = canvas;
		this.variant = variant;
		this.set = lines[variant];
		this.ctx = canvas.getContext('2d');
		if (this.ctx) {
			this.warmSprite = sprite(AMBER_CORE, AMBER);
			this.iceSprite = sprite(ICE_CORE, ICE);
		}
	}

	/** Match the plate canvas: same device size, same plate rectangle. */
	resize(rect: Rect): void {
		const { canvas } = this;
		const cw = canvas.clientWidth;
		const ch = canvas.clientHeight;
		if (!cw || !ch) return;
		this.dpr = Math.min(window.devicePixelRatio || 1, 2);
		const W = Math.round(cw * this.dpr);
		const H = Math.round(ch * this.dpr);
		if (canvas.width !== W || canvas.height !== H) {
			canvas.width = W;
			canvas.height = H;
		}
		const toPath = (p: number[], warm: boolean, t: [number, number], lead: number, minDur: number): Path => {
			const n = p.length / 2;
			const xy = new Float32Array(p.length);
			const acc = new Float32Array(n);
			for (let i = 0; i < n; i++) {
				xy[i * 2] = rect.x + p[i * 2] * rect.w;
				xy[i * 2 + 1] = rect.y + p[i * 2 + 1] * rect.h;
				if (i > 0) acc[i] = acc[i - 1] + Math.hypot(xy[i * 2] - xy[i * 2 - 2], xy[i * 2 + 1] - xy[i * 2 - 1]);
			}
			const a = t[0] - lead;
			const b = Math.max(t[1], a + minDur);
			return { xy, acc, len: acc[n - 1], warm, a, b, sw: 0 };
		};
		const s = this.set;
		this.edges = s.edges.map((e) => toPath(e.p, e.w, e.t, 0.07, 0.1));
		this.arcs = s.arcs.map((e) => toPath(e.p, e.w, e.t, 0.04, 0.14));
		this.fan = s.fan.map((e) => toPath(e.p, true, e.t, 0.02, 0.2));
		// the first point travels the plinth: the long low edges at the front of the district
		this.plinth = this.edges
			.filter((e) => {
				const y = (e.xy[1] + e.xy[e.xy.length - 1]) / 2;
				return y > rect.y + rect.h * (this.variant === 'd' ? 0.68 : 0.6) && e.len > rect.w * 0.12;
			})
			.sort((a, b) => b.len - a.len)
			.slice(0, 3);
		// the sweep climbs: bottom edges first, a little left to right
		let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
		for (const e of this.edges) {
			const yb = Math.max(e.xy[1], e.xy[e.xy.length - 1]);
			y0 = Math.min(y0, yb); y1 = Math.max(y1, yb);
			x0 = Math.min(x0, e.xy[0]); x1 = Math.max(x1, e.xy[0]);
		}
		for (const e of this.edges) {
			const yb = Math.max(e.xy[1], e.xy[e.xy.length - 1]);
			e.sw = 0.66 * (1 - (yb - y0) / (y1 - y0 || 1)) + 0.12 * ((e.xy[0] - x0) / (x1 - x0 || 1));
		}
		this.arcClock = this.arcs.map((_, i) => -i * 0.9);
		this.node = null;
		for (const a of this.arcs) {
			for (const k of [0, a.xy.length - 2]) {
				if (!this.node || a.xy[k] < this.node[0]) this.node = [a.xy[k], a.xy[k + 1]];
			}
		}
		this.doorKey = '';
		this.doorPath = null;
		this.sparks = [];
		this.flashes = [];
	}

	/** Where the door's rule is, in CSS px of the canvas box, and which end the line lands on. */
	setDoor(left: number, right: number, y: number, from: 'left' | 'right'): void {
		const k = this.dpr;
		const key = `${left.toFixed(1)}:${right.toFixed(1)}:${y.toFixed(1)}:${from}:${k}`;
		if (key === this.doorKey || !this.node) return;
		this.doorKey = key;
		const [nx, ny] = this.node;
		const rx = (from === 'right' ? right : left) * k;
		const ry = y * k;
		const fx = (from === 'right' ? left : right) * k;
		// arrive along the rule's own direction: from the right into its right end, from below into
		// its left end (the district is below the copy on the portrait plate)
		const c1: [number, number] = from === 'right' ? [nx + (rx - nx) * 0.45, ny] : [nx + (rx - nx) * 0.7, ny];
		const c2: [number, number] = from === 'right' ? [rx + (nx - rx) * 0.45, ry] : [rx, ry + (ny - ry) * 0.55];
		const pts: number[] = [];
		const n = 48;
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			const u = 1 - t;
			pts.push(
				u * u * u * nx + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * rx,
				u * u * u * ny + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * ry
			);
		}
		const steps = 12;
		for (let i = 1; i <= steps; i++) pts.push(rx + ((fx - rx) * i) / steps, ry);
		const m = pts.length / 2;
		const xy = new Float32Array(pts);
		const acc = new Float32Array(m);
		for (let i = 1; i < m; i++) acc[i] = acc[i - 1] + Math.hypot(xy[i * 2] - xy[i * 2 - 2], xy[i * 2 + 1] - xy[i * 2 - 1]);
		this.doorReach = acc[n];
		this.doorPath = { xy, acc, len: acc[m - 1], warm: false, a: 0, b: 1, sw: 0 };
	}

	/** Draw one frame: playhead `p` (0…4), clock `time` and step `dt` in seconds, how far the
	 *  scroll-driven measuring sweep has climbed (`sweep`, 0…1) and how far the door has come in
	 *  (`door`, 0…1). */
	frame(p: number, time: number, dt: number, sweep = 0, door = 0): void {
		const { ctx, canvas } = this;
		if (!ctx) return;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalCompositeOperation = 'source-over';
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.globalCompositeOperation = 'lighter';
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		const px = this.dpr;

		const seg = Math.min(3, Math.max(0, Math.floor(p)));
		const t = Math.min(1, Math.max(0, p - seg));
		const tau = this.variant === 'd' ? clipTime(seg, t) : t;
		const moving = t > 0.0005 && t < 0.9995;

		// ---- lines being drawn, in the transition that brings them
		if (moving && seg < 3) {
			const list = seg === 0 ? this.edges : seg === 1 ? this.arcs : this.fan;
			const trail = (seg === 0 ? 90 : seg === 1 ? 130 : 64) * px;
			// the fan has a hundred strands growing at once: each one stays faint, and only every
			// third carries a head, so the front reads as a fine sparkle, not a white mass
			const strength = seg === 2 ? 0.24 : seg === 0 ? 0.85 : 1;
			list.forEach((path, i) => {
				const u = (tau - path.a) / (path.b - path.a);
				if (u <= 0) return;
				if (u < 1) {
					const d = path.len * u;
					const colour = seg === 2 ? mixc(AMBER_CORE, ICE_CORE, Math.min(1, u * 1.3)) : path.warm ? AMBER_CORE : ICE_CORE;
					this.trail(path, d, trail, colour, strength, (seg === 2 ? 0.8 : 1.1) * px);
					if (seg !== 2) this.head(path, d, !path.warm, 0.8, seg === 0 ? 0.42 : 0.55);
					else if (i % 3 === 0) this.head(path, d, u > 0.45, 0.32 * smooth(0.08, 0.25, u), 0.3);
				} else if (seg < 2) {
					// the line is the render's now; a brief, small flash where it lands
					const after = (tau - path.b) / 0.05;
					if (after < 1) {
						const n = path.xy.length;
						this.glow(path.xy[n - 2], path.xy[n - 1], !path.warm, (1 - after) * 0.55, 0.5);
					}
				}
			});
		}

		// ---- the measuring sweep: one pulse up every edge, bottom first, carried by the scroll; the
		//      edge it has passed stays brighter for a moment, so a wave of light climbs the district
		if (sweep > 0 && sweep < 1 && p > 0.98) {
			const span = 0.2;
			for (const path of this.edges) {
				const u = (sweep - path.sw) / span;
				if (u <= 0 || u >= 2.4) continue;
				const colour = path.warm ? AMBER_CORE : ICE_CORE;
				if (u < 1) {
					const env = 0.62 + 0.38 * Math.sin(Math.PI * u);
					this.trail(path, path.len * u, Math.max(90 * px, path.len * u), colour, 0.9 * env, 1.2 * px);
					this.head(path, path.len * u, !path.warm, 0.9, 0.46);
				} else {
					const k = 1 - (u - 1) / 1.4;
					this.trail(path, path.len, path.len, colour, 0.55 * k * k, 1.2 * px, true);
				}
			}
		}

		// ---- running light at rest (and under the transitions)
		const wPre = 1 - smooth(0.04, 0.5, p);
		const level = (at1: number, at2: number, at3: number, at4: number) =>
			p < 2 ? at1 + (at2 - at1) * smooth(1, 2, p) : p < 3 ? at2 + (at3 - at2) * smooth(2, 3, p) : at3 + (at4 - at3) * smooth(3, 4, p);
		const wEdge = smooth(0.82, 1, p) * level(1, 0.55, 0.3, 0.42);
		const wArc = smooth(1.8, 2, p) * level(0, 1, 0.55, 0.55);
		const wFan = smooth(2.55, 3, p) * (1 - smooth(3.05, 3.55, p));
		const calm = p > 3.5 ? 0.6 : 1;

		if (wPre > 0.01 && this.plinth.length) this.prelude(dt, wPre);
		this.spawn.edge += dt * 2.6 * wEdge;
		while (this.spawn.edge > 1) {
			this.spawn.edge -= 1;
			if (this.sparks.filter((s) => s.kind === 0).length < 10) {
				const path = this.pick(this.edges);
				this.sparks.push({ path, d: 0, speed: (140 + Math.random() * 90) * px * calm, trail: 48 * px, alpha: 0.9, kind: 0, life: 0 });
			}
		}
		if (wArc > 0.01) {
			this.arcs.forEach((path, i) => {
				this.arcClock[i] += dt;
				const period = path.len / (125 * px * calm) + 1.4 + (i % 3) * 0.5;
				if (this.arcClock[i] > period) {
					this.arcClock[i] = 0;
					this.sparks.push({ path, d: 0, speed: 125 * px * calm, trail: 80 * px, alpha: 1, kind: 1, life: 0 });
				}
			});
		}
		this.spawn.fan += dt * 34 * wFan;
		while (this.spawn.fan > 1 && this.fan.length) {
			this.spawn.fan -= 1;
			const path = this.fan[Math.floor(Math.random() * this.fan.length)];
			this.sparks.push({ path, d: 0, speed: (230 + Math.random() * 120) * px, trail: 38 * px, alpha: 0.75, kind: 2, life: 0 });
		}

		const weight = [wEdge, wArc, wFan, 1];
		const keep: Spark[] = [];
		for (const s of this.sparks) {
			s.life += dt;
			const accel = s.kind === 2 ? 1 + (s.d / s.path.len) * 1.2 : 1;
			s.d += s.speed * accel * dt;
			if (s.d >= s.path.len + s.trail) {
				if (s.kind === 1) {
					const n = s.path.xy.length;
					this.flashes.push({ x: s.path.xy[n - 2], y: s.path.xy[n - 1], warm: s.path.warm, age: 0 });
				}
				continue;
			}
			const w = weight[s.kind];
			if (w < 0.004) continue;
			keep.push(s);
			const k = s.d / s.path.len;
			const fade = s.kind === 2 ? 1 - smooth(0.55, 1, k) : 1;
			const fadeIn = Math.min(1, s.life / 0.25);
			const a = s.alpha * w * fade * fadeIn;
			const colour = s.kind === 2 ? mixc(AMBER_CORE, ICE_CORE, Math.min(1, k * 1.4)) : s.path.warm ? AMBER_CORE : ICE_CORE;
			this.trail(s.path, Math.min(s.d, s.path.len), s.trail, colour, a, (s.kind === 2 ? 0.9 : 1.1) * px);
			if (s.d <= s.path.len) this.head(s.path, s.d, s.kind === 2 ? k > 0.4 : !s.path.warm, a, s.kind === 2 ? 0.42 : 0.62);
		}
		this.sparks = keep;
		if (door > 0 && this.doorPath && this.node) this.toDoor(door, dt);
		else this.doorSparks = [];

		this.flashes = this.flashes.filter((f) => {
			f.age += dt;
			const a = 1 - f.age / 0.6;
			if (a <= 0) return false;
			this.glow(f.x, f.y, !f.warm, a * a * wArc, 0.95);
			return true;
		});
		ctx.globalCompositeOperation = 'source-over';
	}

	destroy(): void {
		this.sparks = [];
		this.flashes = [];
		this.doorSparks = [];
	}

	/** The line from the district into the door: drawn by a head as the door comes in, then it stays
	 *  as a quiet line and points of light keep flowing along it into the door's rule. */
	private toDoor(door: number, dt: number): void {
		const path = this.doorPath;
		const node = this.node;
		if (!path || !node) return;
		const px = this.dpr;
		const reach = this.doorReach;
		const c = smooth(0.02, 0.5, door);
		const drawn = reach * c;
		// the line so far, steady and faint like the settled lines of the render
		if (drawn > 1) this.trail(path, drawn, drawn, ICE_CORE, 0.42, 1 * px, true);
		if (c < 1) {
			this.trail(path, drawn, 110 * px, ICE_CORE, 0.95, 1.2 * px);
			this.head(path, drawn, true, 0.9, 0.5);
		}
		// a small flash where it leaves the district
		const start = smooth(0.02, 0.08, door) * (1 - smooth(0.1, 0.3, door));
		if (start > 0.01) this.glow(node[0], node[1], true, start * 0.8, 0.7);
		// once it has arrived, points of light run along it and on along the rule
		if (c >= 1) {
			this.doorClock += dt;
			if (this.doorClock > 1.5) {
				this.doorClock = 0;
				this.doorSparks.push(0);
			}
		}
		const keep: number[] = [];
		for (let d of this.doorSparks) {
			d += 150 * px * dt;
			if (d < path.len + 70 * px) {
				keep.push(d);
				const fade = 1 - smooth(path.len - 60 * px, path.len, d);
				this.trail(path, Math.min(d, path.len), 70 * px, ICE_CORE, 0.85 * fade * door, 1.1 * px);
				if (d <= path.len) this.head(path, d, true, 0.8 * fade * door, 0.45);
			}
		}
		this.doorSparks = keep;
	}

	/** The first light: one point slowly travelling the front of the plinth, drawing a line that
	 *  fades behind it — the district is about to switch on. */
	private prelude(dt: number, w: number): void {
		const total = this.plinth.reduce((s, e) => s + e.len, 0);
		const speed = 70 * this.dpr;
		const gap = 0.9 * speed;
		this.plinthAt = (this.plinthAt + speed * dt) % (total + gap * this.plinth.length);
		let d = this.plinthAt;
		for (const path of this.plinth) {
			if (d < path.len + gap) {
				if (d <= path.len + 240 * this.dpr) {
					const head = Math.min(d, path.len);
					const tail = 240 * this.dpr;
					this.trail(path, head, tail, ICE_CORE, 0.6 * w * (d > path.len ? Math.max(0, 1 - (d - path.len) / gap) : 1), 1 * this.dpr);
					if (d <= path.len) this.head(path, head, true, 0.85 * w, 0.6);
				}
				return;
			}
			d -= path.len + gap;
		}
	}

	private pick(list: Path[]): Path {
		let total = 0;
		for (const p of list) total += p.len;
		let r = Math.random() * total;
		for (const p of list) {
			r -= p.len;
			if (r <= 0) return p;
		}
		return list[list.length - 1];
	}

	private at(path: Path, d: number): [number, number] {
		const { acc, xy } = path;
		const n = acc.length;
		if (d <= 0) return [xy[0], xy[1]];
		if (d >= path.len) return [xy[n * 2 - 2], xy[n * 2 - 1]];
		let lo = 0;
		let hi = n - 1;
		while (hi - lo > 1) {
			const mid = (lo + hi) >> 1;
			if (acc[mid] < d) lo = mid;
			else hi = mid;
		}
		const k = (d - acc[lo]) / (acc[hi] - acc[lo] || 1);
		return [xy[lo * 2] + (xy[hi * 2] - xy[lo * 2]) * k, xy[lo * 2 + 1] + (xy[hi * 2 + 1] - xy[lo * 2 + 1]) * k];
	}

	/** A line from `d − len` to `d` along the path, transparent at its tail and bright at its head. */
	private trail(path: Path, d: number, len: number, colour: number[], alpha: number, width: number, flat = false): void {
		const { ctx } = this;
		if (!ctx || alpha < 0.004) return;
		const start = Math.max(0, d - len);
		const pieces = 7;
		const step = (d - start) / pieces;
		if (step <= 0) return;
		let prev = this.at(path, start);
		for (let i = 1; i <= pieces; i++) {
			const q = this.at(path, start + step * i);
			const k = flat ? 1 : i / pieces;
			ctx.strokeStyle = rgba(colour, alpha * k * k);
			ctx.lineWidth = width;
			ctx.beginPath();
			ctx.moveTo(prev[0], prev[1]);
			ctx.lineTo(q[0], q[1]);
			ctx.stroke();
			if (i > pieces - 3) {
				ctx.strokeStyle = rgba(colour, alpha * k * 0.16);
				ctx.lineWidth = width * 4;
				ctx.stroke();
			}
			prev = q;
		}
	}

	private head(path: Path, d: number, cool: boolean, alpha: number, size: number): void {
		const [x, y] = this.at(path, d);
		this.glow(x, y, cool, alpha, size);
	}

	private glow(x: number, y: number, cool: boolean, alpha: number, size: number): void {
		const { ctx } = this;
		const img = cool ? this.iceSprite : this.warmSprite;
		if (!ctx || !img || alpha < 0.004) return;
		const r = 32 * size * this.dpr;
		ctx.globalAlpha = Math.min(1, alpha);
		ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
		ctx.globalAlpha = 1;
	}
}
