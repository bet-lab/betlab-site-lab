// The swarm controller: holds the dots that left the photo, the shapes they take, and the
// transitions between shapes. Every frame it evaluates at most two shapes, blends them per dot
// (each dot leaves at its own moment, bends away from the straight line and catches up), and
// writes the GPU buffer. Positions are a pure function of scroll and a slow living clock, so
// scrolling back plays everything in reverse.
import type { Fig } from './figure.js';
import { rng, smooth } from './geom.js';
import { GRID_STRIDE, blobMask, litOf, turnK, type PhotoData } from './photo.js';
import { SWARM_STRIDE } from './engine.js';

export interface Shape {
	n: number;
	X: Float32Array;
	Y: Float32Array;
	S: Float32Array;
	A: Float32Array;
	R: Float32Array;
	G: Float32Array;
	B: Float32Array;
	M: Float32Array;
	/** 0 = over the dark photo (true colours), 1 = over cream */
	cream: number;
	place(t: number, focus: number, ox: number, oy: number): void;
}

/** The swarm sitting in the photo: as the opening (zoom + organic mask) or rebuilt inside a frame. */
export class PhotoShape implements Shape {
	n: number;
	X: Float32Array;
	Y: Float32Array;
	S: Float32Array;
	A: Float32Array;
	R: Float32Array;
	G: Float32Array;
	B: Float32Array;
	M: Float32Array;
	cream = 0;
	zoom = 1;
	open = 1.25;
	time = 0;
	/** v2: photograph (0) -> dots (1) */
	turn = 1;
	/** join map: screen = (jx, jy) + photo * js; null = opening */
	map: [number, number, number] | null = null;
	/** join: the frame the photo is rebuilt in (dots outside it fade on arrival) */
	clip: [number, number, number, number] = [0, 0, 1, 1];
	constructor(
		private sw: Swarm,
		join: boolean
	) {
		const n = sw.n;
		this.n = n;
		this.X = new Float32Array(n);
		this.Y = new Float32Array(n);
		this.S = new Float32Array(n);
		this.A = new Float32Array(n);
		this.R = new Float32Array(n);
		this.G = new Float32Array(n);
		this.B = new Float32Array(n);
		this.M = new Float32Array(n);
		if (join) this.map = [0, 0, 1];
	}
	place() {
		const s = this.sw;
		const d = s.photo;
		const f = d.f;
		for (let i = 0; i < this.n; i++) {
			const px = s.px[i];
			const py = s.py[i];
			if (this.map) {
				const [jx, jy, js] = this.map;
				this.X[i] = jx + px * js;
				this.Y[i] = jy + py * js;
				this.S[i] = (s.psize[i] * Math.max(0.62, js)) / s.size[i];
				const [cx, cy, cw, ch] = this.clip;
				const x = this.X[i];
				const y = this.Y[i];
				const out = Math.max(cx - x, x - (cx + cw), cy - y, y - (cy + ch));
				this.A[i] = out > 0 ? Math.max(0, 1 - out / 14) : 1;
			} else {
				const zx = f.focus.x + (px - f.focus.x) * this.zoom;
				const zy = f.focus.y + (py - f.focus.y) * this.zoom;
				const edge = blobMask(f, d.w, d.h, zx, zy, this.open, this.time, 0.24);
				// v2: same turn as the photo layer's dots (engine.ts PHOTO_VS)
				const lit = litOf(s.cr[i], s.cg[i], s.cb[i]);
				let k = turnK(f, d.w, d.h, px, py, lit, s.r1[i], this.turn);
				if (lit >= 0.6) k = Math.max(k, lit * (0.22 + 0.1 * Math.sin(this.time * 1.2 + s.r1[i] * 6.2832)));
				const a = k <= 0 ? 0 : k >= 0.35 ? 1 : (k / 0.35) * (k / 0.35) * (3 - (2 * k) / 0.35);
				this.X[i] = zx;
				const lift = Math.sin(Math.PI * k);
				this.Y[i] = zy - 6 * lit * lift;
				this.S[i] =
					(s.psize[i] * Math.pow(this.zoom, 0.9) * (0.55 + 0.45 * edge) * Math.pow(k, 0.7) * (1 + 0.7 * lit * lift)) /
					s.size[i];
				this.A[i] = (s.r2[i] * 0.95 < edge ? 1 : 0) * a;
				// the same brief glow the photo layer gives a lifting window (engine.ts vGlow)
				this.R[i] = Math.min(1, s.cr[i] * 1.35 + 0.08);
				this.G[i] = Math.min(1, s.cg[i] * 1.35 + 0.08);
				this.B[i] = Math.min(1, s.cb[i] * 1.35 + 0.08);
				this.M[i] = 0.6 * lit * lift;
			}
		}
	}
}

/** A Fig (formation) wrapped as a Shape. */
export class FigShape implements Shape {
	cream = 1;
	constructor(public fig: Fig) {}
	get n() {
		return this.fig.n;
	}
	get X() {
		return this.fig.X;
	}
	get Y() {
		return this.fig.Y;
	}
	get S() {
		return this.fig.S;
	}
	get A() {
		return this.fig.A;
	}
	get R() {
		return this.fig.R;
	}
	get G() {
		return this.fig.G;
	}
	get B() {
		return this.fig.B;
	}
	get M() {
		return this.fig.M;
	}
	place(t: number, focus: number, ox: number, oy: number) {
		this.fig.place(t, focus, ox, oy);
	}
}

export type Seg = {
	a: number;
	b: number;
	y0: number;
	y1: number;
	/** per-dot departure order 0..1 */
	sweep: Float32Array;
	span: number;
};

export type Eval = { a: number; b: number; t: number };

export class Swarm {
	n: number;
	photo: PhotoData;
	px: Float32Array;
	py: Float32Array;
	psize: Float32Array;
	cr: Float32Array;
	cg: Float32Array;
	cb: Float32Array;
	r1: Float32Array;
	r2: Float32Array;
	r3: Float32Array;
	z: Float32Array;
	size: Float32Array;
	buf: Float32Array;
	private prevX: Float32Array;
	private prevY: Float32Array;
	private hasPrev = false;

	constructor(photo: PhotoData) {
		this.photo = photo;
		const n = photo.swarm.length;
		this.n = n;
		const g = photo.grid;
		const mk = () => new Float32Array(n);
		this.px = mk();
		this.py = mk();
		this.psize = mk();
		this.cr = mk();
		this.cg = mk();
		this.cb = mk();
		this.r1 = mk();
		this.r2 = mk();
		this.r3 = mk();
		this.z = mk();
		this.size = mk();
		this.prevX = mk();
		this.prevY = mk();
		const r = rng(99);
		for (let i = 0; i < n; i++) {
			const o = photo.swarm[i] * GRID_STRIDE;
			this.px[i] = g[o];
			this.py[i] = g[o + 1];
			this.psize[i] = g[o + 2];
			this.cr[i] = g[o + 3];
			this.cg[i] = g[o + 4];
			this.cb[i] = g[o + 5];
			this.r1[i] = g[o + 6];
			this.r2[i] = g[o + 7];
			this.r3[i] = r();
			// depth: most dots small and far, a few large and near
			const zz = Math.pow(r(), 1.7);
			this.z[i] = zz;
			this.size[i] = (photo.f.portrait ? 2.0 : 2.3) + zz * (photo.f.portrait ? 3.4 : 4.4);
		}
		this.buf = new Float32Array(n * SWARM_STRIDE);
	}

	/** departure order for a transition */
	sweep(kind: 'x' | '-x' | 'y' | 'r'): Float32Array {
		const n = this.n;
		const s = new Float32Array(n);
		for (let i = 0; i < n; i++) {
			const rx = i / n;
			if (kind === 'y') s[i] = 0.72 * (1 - this.py[i] / this.photo.h) + 0.28 * this.r1[i];
			else if (kind === 'x') s[i] = 0.7 * rx + 0.3 * this.r3[i];
			else if (kind === '-x') s[i] = 0.7 * (1 - rx) + 0.3 * this.r3[i];
			else s[i] = this.r3[i];
		}
		return s;
	}

	static evaluate(segs: Seg[], y: number): Eval {
		for (const s of segs) {
			if (y >= s.y0 && y <= s.y1) return { a: s.a, b: s.b, t: (y - s.y0) / (s.y1 - s.y0) };
		}
		let last = -1;
		for (let i = 0; i < segs.length; i++) if (y > segs[i].y1) last = i;
		if (last < 0) return { a: segs[0]?.a ?? 0, b: segs[0]?.a ?? 0, t: 0 };
		const s = segs[last];
		return { a: s.b, b: s.b, t: 0 };
	}

	resetVelocity() {
		this.hasPrev = false;
	}

	/** Blend shape A (already placed) into shape B (already placed) at t, write the buffer. */
	blend(A: Shape, B: Shape, t: number, seg: Seg | null) {
		const n = this.n;
		const buf = this.buf;
		const span = seg?.span ?? 0.5;
		const single = A === B || t <= 0;
		for (let i = 0; i < n; i++) {
			let e = 0;
			if (!single) {
				const sw = seg ? seg.sweep[i] : 0;
				e = smooth((t - span * sw) / (1 - span));
			}
			const ax = A.X[i];
			const ay = A.Y[i];
			let x = ax;
			let y = ay;
			let size = A.S[i] * this.size[i];
			let alpha = A.A[i];
			let mA = A.M[i];
			let r = this.cr[i] + (A.R[i] - this.cr[i]) * mA;
			let g = this.cg[i] + (A.G[i] - this.cg[i]) * mA;
			let b = this.cb[i] + (A.B[i] - this.cb[i]) * mA;
			let cream = A.cream;
			if (e > 0) {
				const bx = B.X[i];
				const by = B.Y[i];
				const dx = bx - ax;
				const dy = by - ay;
				const dist = Math.hypot(dx, dy) || 1;
				// bend sideways on the way (each dot its own side and amount), deeper dots bend more
				const bend = Math.sin(Math.PI * e) * (0.04 + 0.16 * this.r2[i]) * Math.min(dist, 480) * (this.r3[i] > 0.5 ? 1 : -1);
				x = ax + dx * e + (-dy / dist) * bend;
				y = ay + dy * e + (dx / dist) * bend;
				const lift = 1 + 0.65 * this.z[i] * Math.sin(Math.PI * e);
				size = (A.S[i] + (B.S[i] - A.S[i]) * e) * this.size[i] * lift;
				alpha = A.A[i] + (B.A[i] - A.A[i]) * e;
				mA = B.M[i];
				const rb = this.cr[i] + (B.R[i] - this.cr[i]) * mA;
				const gb = this.cg[i] + (B.G[i] - this.cg[i]) * mA;
				const bb = this.cb[i] + (B.B[i] - this.cb[i]) * mA;
				r += (rb - r) * e;
				g += (gb - g) * e;
				b += (bb - b) * e;
				cream += (B.cream - cream) * e;
			}
			const o = i * SWARM_STRIDE;
			let vx = 0;
			let vy = 0;
			if (this.hasPrev) {
				vx = x - this.prevX[i];
				vy = y - this.prevY[i];
				if (vx * vx + vy * vy > 160 * 160) {
					vx = 0;
					vy = 0;
				}
			}
			this.prevX[i] = x;
			this.prevY[i] = y;
			buf[o] = x;
			buf[o + 1] = y;
			buf[o + 2] = size;
			buf[o + 3] = alpha;
			buf[o + 4] = r;
			buf[o + 5] = g;
			buf[o + 6] = b;
			buf[o + 7] = cream;
			buf[o + 8] = vx;
			buf[o + 9] = vy;
		}
		this.hasPrev = true;
	}
}
