// The stage: fine ink lines on paper, one drawing per scene. Every scene is drawn by its own
// function into the slot the page gives it; between two scenes a thin red cursor sweeps the old
// drawing away and leaves the new one behind it. The drawings share a hand (line weights, the
// one accent, a camera with a little depth) and the one signal that keeps them moving.

import { FS, Stream } from './signal.js';
import { Learner, fix, type Fix } from './dsp.js';
import { topics, type Picture } from './content.js';

export type Rect = { x: number; y: number; w: number; h: number };
export type Kind = 'hero' | Picture | 'path' | 'works' | 'contact';
export type Scene = { kind: Kind; id: string; from: number; scrub: number; anchor: number; topic: boolean };
export type Slots = { plot: Rect; ch: Rect[] };

// ---------------------------------------------------------------------------------------------
// Timeline (unit: one screen height of scrolling)
// ---------------------------------------------------------------------------------------------

const T_IN = 0.36;
const SCRUB: Record<Kind, number> = {
	hero: 0.3,
	molecules: 0.5,
	heat: 0.5,
	inference: 0.5,
	learning: 0.5,
	control: 0.5,
	path: 0.46,
	works: 0.3,
	contact: 0.22
};

export function buildScenes(): { scenes: Scene[]; length: number } {
	const kinds: { kind: Kind; id: string; topic: boolean }[] = [
		{ kind: 'hero', id: 'top', topic: false },
		...topics.map((t) => ({ kind: t.picture as Kind, id: t.id, topic: true })),
		{ kind: 'path', id: 'about', topic: false },
		{ kind: 'works', id: 'works', topic: false },
		{ kind: 'contact', id: 'contact', topic: false }
	];
	const scenes: Scene[] = [];
	let at = 0;
	kinds.forEach((k, i) => {
		const lead = i === 0 ? 0 : T_IN;
		const scrub = SCRUB[k.kind];
		const hold = k.kind === 'contact' ? 1 : k.kind === 'path' || k.kind === 'works' ? 0.8 : 0.55;
		scenes.push({ ...k, from: at, scrub, anchor: i === 0 ? 0 : at + lead + scrub * hold });
		at += lead + scrub;
	});
	return { scenes, length: at };
}

export type Place = { a: number; b: number; x: number; ua: number; ub: number };

/** Which scene (or pair of scenes) the scroll position s is in. */
export function locate(scenes: Scene[], s: number, out: Place): Place {
	let i = 0;
	while (i + 1 < scenes.length && s >= scenes[i + 1].from) i++;
	const sc = scenes[i];
	const lead = i === 0 ? 0 : T_IN;
	const t = s - sc.from;
	if (i > 0 && t < lead) {
		out.a = i - 1;
		out.b = i;
		out.x = Math.max(0, t / lead);
		out.ua = 1;
		out.ub = 0;
	} else {
		out.a = i;
		out.b = i;
		out.x = 0;
		out.ua = Math.min(1, Math.max(0, (t - lead) / sc.scrub));
		out.ub = out.ua;
	}
	return out;
}

// ---------------------------------------------------------------------------------------------
// Drawing constants and helpers
// ---------------------------------------------------------------------------------------------

export const PAPER = '#eceeed';
const INK = [17, 23, 28];
const ACC = [226, 54, 26];
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const PEN = 0.955; // where "now" sits on the front row of the record

const ink = (a: number) => `rgba(17,23,28,${a < 0 ? 0 : a > 1 ? 1 : a})`;
const acc = (a: number) => `rgba(226,54,26,${a < 0 ? 0 : a > 1 ? 1 : a})`;
const mix = (t: number, a: number) => {
	const u = t < 0 ? 0 : t > 1 ? 1 : t;
	return `rgba(${Math.round(INK[0] + (ACC[0] - INK[0]) * u)},${Math.round(INK[1] + (ACC[1] - INK[1]) * u)},${Math.round(
		INK[2] + (ACC[2] - INK[2]) * u
	)},${a < 0 ? 0 : a > 1 ? 1 : a})`;
};
const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (v: number) => {
	const t = clamp(v);
	return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const frac = (v: number) => v - Math.floor(v);
const isTall = (R: Rect) => R.h > R.w * 1.05;

/** A camera with a little depth: turn about the vertical, tip forward, then shrink with distance. */
class Cam {
	cx = 0;
	cy = 0;
	k = 1;
	d = 5;
	private sw = 0;
	private cw = 1;
	private sp = 0;
	private cp = 1;
	X = 0;
	Y = 0;
	S = 1;
	set(cx: number, cy: number, k: number, yaw: number, pitch: number, d: number): void {
		this.cx = cx;
		this.cy = cy;
		this.k = k;
		this.d = d;
		this.sw = Math.sin(yaw);
		this.cw = Math.cos(yaw);
		this.sp = Math.sin(pitch);
		this.cp = Math.cos(pitch);
	}
	/** Project a point: x to the right, y up, z away. The result is left in X, Y and S (its scale). */
	p(x: number, y: number, z: number): void {
		const x1 = x * this.cw + z * this.sw;
		const z1 = -x * this.sw + z * this.cw;
		const y2 = y * this.cp + z1 * this.sp;
		const z2 = -y * this.sp + z1 * this.cp;
		const s = this.d / (this.d + z2);
		this.S = s;
		this.X = this.cx + x1 * s * this.k;
		this.Y = this.cy - y2 * s * this.k;
	}
}

export type View = {
	w: number;
	h: number;
	top: number; // height of the header (the cursor fades out before it)
	slots: Slots[]; // per scene, in canvas coordinates
	place: Place;
	pointer: { x: number; y: number } | null;
	meter: Rect | null;
	dt: number; // seconds since the last frame
	intro: number; // 0..1: how far the opening sweep has written the record (1: done)
};

type Draw = (st: Stage, ctx: CanvasRenderingContext2D, s: Slots, u: number, v: View) => void;

const XS = new Float32Array(4096);
const YS = new Float32Array(4096);
const SM_SIZE = 1 << 13;
const SM_WIN = Math.round(1.4 * FS);

function trace(ctx: CanvasRenderingContext2D, n: number, from = 0): void {
	ctx.beginPath();
	ctx.moveTo(XS[from], YS[from]);
	for (let i = from + 1; i < n; i++) ctx.lineTo(XS[i], YS[i]);
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
	ctx.beginPath();
	ctx.arc(x, y, r, 0, TAU);
	ctx.fill();
}

// ---------------------------------------------------------------------------------------------
// The stage
// ---------------------------------------------------------------------------------------------

export class Stage {
	readonly lite: boolean;
	readonly stream: Stream;
	readonly learner: Learner;
	readonly scenes: Scene[];
	readonly length: number;
	readonly cam = new Cam();

	/** The moment being drawn, in samples (one sample behind the newest, so it can be interpolated). */
	now = 0;
	time = 0;
	intro = 1;
	/** Drawing one finished frame (reduced motion): nothing is caught half-drawn. */
	still = false;

	// The pointer, eased: where it leans the camera, and where it presses on the record.
	private parX = 0;
	private parY = 0;
	pressX = 0;
	pressY = 0;
	pressK = 0;

	// The record through a 1.4 s moving average.
	private readonly smBuf = new Float32Array(SM_SIZE);
	private smHead = 0;
	private smAcc = 0;

	/** How rough each practice loop is: the model's miss after that many passes, from 1 down to 0. */
	readonly rough = new Float64Array(7);
	private fitAt = -1e9;

	needleTarget = 0;
	private needle = 0;
	private needleV = 0;

	constructor(lite: boolean, t0 = 0) {
		this.lite = lite;
		this.stream = new Stream(t0 + 1 / FS);
		this.learner = new Learner({ dec: 2, lags: 64, ridge: 1e-3, passes: 8 });
		const made = buildScenes();
		this.scenes = made.scenes;
		this.length = made.length;
		this.initSmooth();
		this.setTime(t0);
	}

	private initSmooth(): void {
		const head = this.stream.head;
		const from = head - SM_SIZE + 1;
		let a = 0;
		for (let k = 1; k <= SM_WIN; k++) a += this.stream.at(from - k);
		for (let n = from; n <= head; n++) {
			a += this.stream.at(n) - this.stream.at(n - SM_WIN);
			this.smBuf[n & (SM_SIZE - 1)] = a / SM_WIN;
		}
		this.smAcc = a;
		this.smHead = head;
	}

	setTime(t: number): void {
		this.time = t;
		this.stream.advance(t + 1 / FS);
		this.now = t * FS;
		const head = this.stream.head;
		if (head - this.smHead > SM_SIZE / 2) this.initSmooth();
		else {
			let a = this.smAcc;
			for (let n = this.smHead + 1; n <= head; n++) {
				a += this.stream.at(n) - this.stream.at(n - SM_WIN);
				this.smBuf[n & (SM_SIZE - 1)] = a / SM_WIN;
			}
			this.smAcc = a;
			this.smHead = head;
		}
	}

	/** The record at a fractional sample number (not beyond the newest). */
	at(n: number): number {
		const i = Math.floor(n);
		const f = n - i;
		return this.stream.at(i) * (1 - f) + this.stream.at(i + 1) * f;
	}
	/** The smoothed record at a fractional sample number. */
	sm(n: number): number {
		const m = Math.min(n, this.smHead - 1);
		const i = Math.floor(m);
		const f = m - i;
		return this.smBuf[i & (SM_SIZE - 1)] * (1 - f) + this.smBuf[(i + 1) & (SM_SIZE - 1)] * f;
	}
	/** The smoothed record with its slow wandering taken out: a wave about zero. */
	wave(n: number): number {
		return this.sm(n) - this.sm(n - 56);
	}

	/** Point the camera. The pointer leans it a little, and it never sits quite still. */
	look(cx: number, cy: number, k: number, yawDeg: number, pitchDeg: number, d: number): void {
		const drift = Math.sin(this.time * 0.21) * 0.012;
		this.cam.set(cx, cy, k, yawDeg * RAD + drift + this.parX * 0.06, pitchDeg * RAD - this.parY * 0.035, d);
	}

	/** Fit the model again every couple of seconds and read off how rough each pass still is. */
	refit(): void {
		if (Math.abs(this.time - this.fitAt) < 2) return;
		this.fitAt = this.time;
		this.learner.fit(this.stream, 120 * FS);
		const L = this.learner.loss;
		const end = Math.sqrt(L[8] / L[0]);
		const pick = [0, 1, 2, 3, 4, 6, 8];
		for (let k = 0; k < 7; k++) {
			const r = Math.sqrt(L[pick[k]] / L[0]);
			this.rough[k] = Math.pow(clamp((r - end) / Math.max(1 - end, 1e-6)), 0.8);
		}
	}

	render(ctx: CanvasRenderingContext2D, view: View): void {
		const { place } = view;
		this.intro = view.intro;

		// Ease the pointer.
		const ease = view.dt > 0 ? Math.min(1, view.dt * 5) : 1;
		const p = view.pointer;
		this.parX += ((p ? clamp((p.x / view.w) * 2 - 1, -1, 1) : 0) - this.parX) * ease;
		this.parY += ((p ? clamp((p.y / view.h) * 2 - 1, -1, 1) : 0) - this.parY) * ease;
		if (p) {
			this.pressX = p.x;
			this.pressY = p.y;
		}
		this.pressK += ((p ? 1 : 0) - this.pressK) * ease;

		ctx.clearRect(0, 0, view.w, view.h);
		ctx.lineJoin = 'round';
		ctx.lineCap = 'butt';

		const A = this.scenes[place.a];
		const B = this.scenes[place.b];
		if (place.a === place.b) DRAW[A.kind](this, ctx, view.slots[place.a], place.ua, view);
		else {
			// The cursor: between two topics it crosses the screen the way the names slide (right to
			// left); between the other scenes it climbs from the bottom.
			const e = smooth((place.x - 0.06) / 0.88);
			const across = A.topic && B.topic;
			const cut = across ? view.w * (1 - e) : view.h * (1 - e);
			ctx.save();
			ctx.beginPath();
			if (across) ctx.rect(0, 0, cut, view.h);
			else ctx.rect(0, 0, view.w, cut);
			ctx.clip();
			DRAW[A.kind](this, ctx, view.slots[place.a], place.ua, view);
			ctx.restore();
			ctx.save();
			ctx.beginPath();
			if (across) ctx.rect(cut, 0, view.w - cut, view.h);
			else ctx.rect(0, cut, view.w, view.h - cut);
			ctx.clip();
			DRAW[B.kind](this, ctx, view.slots[place.b], place.ub, view);
			ctx.restore();
			this.cursor(ctx, view, across, cut, Math.min(1, e * 12, (1 - e) * 12));
		}

		if (view.meter) {
			// A needle with a little mass: a damped spring toward the value.
			const dt = Math.min(view.dt, 0.05);
			if (dt <= 0) this.needle = this.needleTarget;
			else {
				const k = 90;
				const d = 2 * Math.sqrt(k) * 0.82;
				this.needleV += (k * (this.needleTarget - this.needle) - d * this.needleV) * dt;
				this.needle += this.needleV * dt;
			}
			this.drawMeter(ctx, view.meter);
		}
	}

	/** The red cursor of a sweep, with a rule's ticks along it. */
	cursor(ctx: CanvasRenderingContext2D, view: View, across: boolean, at: number, alpha: number): void {
		if (alpha <= 0.01) return;
		const c = Math.round(at) + 0.5;
		ctx.lineWidth = 1;
		ctx.strokeStyle = ink(0.3 * alpha);
		ctx.beginPath();
		if (across) {
			for (let y = view.top + 12, i = 0; y < view.h - 6; y += 12, i++) {
				ctx.moveTo(c, Math.round(y) + 0.5);
				ctx.lineTo(c + (i % 5 === 0 ? 9 : 4), Math.round(y) + 0.5);
			}
		} else {
			for (let x = 12, i = 0; x < view.w - 6; x += 12, i++) {
				ctx.moveTo(Math.round(x) + 0.5, c);
				ctx.lineTo(Math.round(x) + 0.5, c + (i % 5 === 0 ? 9 : 4));
			}
		}
		ctx.stroke();
		ctx.strokeStyle = acc(alpha * (across ? 1 : smooth((at - view.top * 0.4) / view.top)));
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		if (across) {
			ctx.moveTo(c, view.top);
			ctx.lineTo(c, view.h);
		} else {
			ctx.moveTo(0, c);
			ctx.lineTo(view.w, c);
		}
		ctx.stroke();
	}

	private drawMeter(ctx: CanvasRenderingContext2D, M: Rect): void {
		const r = M.w * 0.86;
		const cx = M.x + M.w / 2;
		const cy = M.y + r + 2;
		const sweep = 33 * RAD;
		const ang = (v: number) => -Math.PI / 2 + clamp(v / 1.9, -1.04, 1.04) * sweep;
		ctx.lineWidth = 1;
		ctx.beginPath();
		const ticks = 60;
		for (let i = 0; i <= ticks; i++) {
			const a = -Math.PI / 2 - sweep + (2 * sweep * i) / ticks;
			const len = i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 5;
			ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
			ctx.lineTo(cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len));
		}
		ctx.strokeStyle = ink(0.5);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(cx, cy, r + 0.5, -Math.PI / 2 - sweep, -Math.PI / 2 + sweep);
		ctx.strokeStyle = ink(0.3);
		ctx.stroke();
		const a = ang(this.needle);
		const inner = r - Math.min(M.h - 6, r * 0.42);
		ctx.beginPath();
		ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
		ctx.lineTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1));
		ctx.strokeStyle = acc(1);
		ctx.lineWidth = 1.5;
		ctx.stroke();
	}

	/**
	 * The hero's record as plain paths in the unit square of its slot (for the server): once as
	 * written, once as the ruled sheet it is written onto.
	 */
	poster(w: number, h: number): { written: PosterRow[]; ruled: PosterRow[] } {
		const R = { x: 0, y: 0, w, h };
		const build = (flat: boolean) => {
			const rows: PosterRow[] = [];
			sheet(this, R, 'hero', 0, flat, (j, n, alpha, width) => {
				let d = '';
				const step = flat ? Math.max(1, n - 1) : j > 6 ? 3 : j > 1 ? 2 : 1;
				for (let i = 0; i < n; i += step) {
					const last = i + step >= n ? n - 1 : i;
					d += `${d ? 'L' : 'M'}${((XS[last] / w) * 1000).toFixed(1)} ${((YS[last] / h) * 1000).toFixed(1)}`;
				}
				if (alpha >= 0.004) rows.push({ d, alpha: +alpha.toFixed(3), width: +width.toFixed(2) });
			});
			return rows;
		};
		return { written: build(false), ruled: build(true) };
	}
}

export type PosterRow = { d: string; alpha: number; width: number };

// ---------------------------------------------------------------------------------------------
// The record: row behind row, each one the stretch before the one in front of it (hero, contact)
// ---------------------------------------------------------------------------------------------

const BASE = new Float32Array(4);
type RowSink = (j: number, n: number, alpha: number, width: number) => void;

function sheet(st: Stage, R: Rect, variant: 'hero' | 'contact', u: number, flat: boolean, sink: RowSink): void {
	const tall = st.lite || isTall(R);
	const hero = variant === 'hero';
	const rows = tall ? (hero ? 14 : 15) : hero ? 13 : 12;
	const S = tall ? 256 : 640; // samples in one row
	const dz = tall ? 0.2 : 0.16;
	const amp = tall ? 0.12 : 0.078;
	const c = st.cam;
	st.look(
		R.x + R.w * (hero ? 0.47 : 0.53),
		R.y + R.h * (tall ? 0.9 : 0.84),
		R.w * 0.52,
		hero ? -8 : 7,
		(tall ? 57 : hero ? 21 : 17) + (hero ? 5 * smooth(u) : 0),
		tall ? 6 : 4.6
	);
	const front = R.x + R.w * st.intro;
	const writing = st.intro < 1;
	const press = st.pressK > 0.01;
	const nL = st.now - PEN * S;
	const first = Math.ceil(nL);

	for (let j = rows - 1; j >= 0; j--) {
		const z = j * dz;
		const tEnd = j === 0 ? PEN : 1;
		let n = 0;
		const put = (t: number, v: number) => {
			const x = -1 + 2 * t;
			let y = flat ? 0 : v * amp;
			if (writing && !flat) {
				c.p(x, 0, z);
				y *= 1 - smooth((c.X - front) / 44 + 0.5);
			}
			c.p(x, y, z);
			let Y = c.Y;
			if (press) {
				const dx = c.X - st.pressX;
				const dy = Y - st.pressY;
				Y -= st.pressK * 20 * c.S * Math.exp(-(dx * dx + dy * dy) / 16000);
			}
			XS[n] = c.X;
			YS[n] = Y;
			n++;
		};
		put(0, st.at(nL - j * S));
		for (let s = first; ; s++) {
			const t = PEN - (st.now - s) / S;
			if (t >= tEnd) break;
			put(t, st.stream.at(s - j * S));
		}
		put(tEnd, st.at(st.now - (PEN - tEnd) * S - j * S));

		c.p(-1, -amp * 2.6, z);
		BASE[0] = c.X;
		BASE[1] = c.Y;
		c.p(-1 + 2 * tEnd, -amp * 2.6, z);
		BASE[2] = c.X;
		BASE[3] = c.Y;
		// A row that would lie above the top of its place is left out; the ones near it are faint.
		c.p(0, 0, z);
		const room = smooth((c.Y - R.y) / (R.h * 0.14));
		const alpha = Math.pow(1 - j / rows, 1.3) * (j === 0 ? 1 : 0.82) * room;
		sink(j, n, alpha, (j === 0 ? 1.35 : 1) * Math.max(0.6, Math.pow(c.S, 0.5)));
	}
}

function record(variant: 'hero' | 'contact'): Draw {
	return (st, ctx, s, u) => {
		const R = s.plot;
		sheet(st, R, variant, u, false, (j, n, alpha, width) => {
			if (alpha < 0.004) return;
			// Each row hides what lies behind it.
			ctx.beginPath();
			ctx.moveTo(BASE[0], BASE[1]);
			for (let i = 0; i < n; i++) ctx.lineTo(XS[i], YS[i]);
			ctx.lineTo(BASE[2], BASE[3]);
			ctx.closePath();
			ctx.fillStyle = PAPER;
			ctx.fill();
			trace(ctx, n);
			ctx.strokeStyle = ink(alpha);
			ctx.lineWidth = width;
			ctx.stroke();
			if (j === 0) {
				ctx.fillStyle = ink(1);
				dot(ctx, XS[n - 1], YS[n - 1], 3.1);
			}
		});
		if (st.intro < 1 && variant === 'hero') {
			// The opening sweep: the cursor crosses the sheet once and leaves the record behind it.
			const x = Math.round(R.x + R.w * st.intro) + 0.5;
			ctx.strokeStyle = acc(Math.min(1, (1 - st.intro) * 8));
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(x, R.y + R.h * 0.04);
			ctx.lineTo(x, R.y + R.h);
			ctx.stroke();
		}
		st.needleTarget = st.at(st.now);
	};
}

// ---------------------------------------------------------------------------------------------
// Molecules: a sheet of atoms joined in hexagons, one pore, a small molecule over it
// ---------------------------------------------------------------------------------------------

const LX = new Float32Array(1024);
const LY = new Float32Array(1024);
const LS = new Float32Array(1024);
const LD = new Float32Array(1024);

const molecules: Draw = (st, ctx, s, u) => {
	const R = s.plot;
	const tall = isTall(R);
	const Na = tall ? 12 : 24; // steps along a chain
	const K = tall ? 14 : 10; // chains
	const ax = 0.2;
	const L = ax * 1.1547; // bond length
	const LZ = L * 0.25;
	const dz = L * 1.5;
	const mag = 1 + 0.26 * smooth(u);
	const c = st.cam;
	st.look(
		R.x + R.w * 0.5,
		R.y + R.h * (tall ? 0.56 : 0.6),
		(tall ? R.w * 0.4 : R.w * 0.235) * mag,
		-9 + 15 * u,
		tall ? 58 : 47,
		tall ? 5.2 : 3.5
	);
	// The pore: one hexagon of atoms taken out.
	const pj = tall ? 4 : 3;
	const pa = tall ? 4 : 9 + ((9 + 3 + 1) & 1);
	const pa0 = (pa + pj) & 1 ? pa : pa + 1;
	const gone = (j: number, a: number) => (j === pj || j === pj + 1) && a >= pa0 && a <= pa0 + 2;

	const W = Na + 1;
	const lagA = 5.5;
	const lagJ = 13;
	for (let j = 0; j < K; j++) {
		for (let a = 0; a <= Na; a++) {
			const d = 0.44 * L * st.wave(st.now - a * lagA - j * lagJ);
			const z = (j - (K - 1) / 2) * dz + ((a + j) & 1 ? LZ : -LZ);
			c.p((a - Na / 2) * ax, d, z);
			const i = j * W + a;
			LX[i] = c.X;
			LY[i] = c.Y;
			LS[i] = c.S;
			LD[i] = d / L;
		}
	}
	const fade = (j: number) =>
		(0.2 + 0.8 * Math.pow(1 - j / (K - 1), 1.15)) * smooth((LY[j * W + (Na >> 1)] - R.y) / (R.h * 0.1) + 0.2);
	// Bonds, back to front.
	for (let j = K - 1; j >= 0; j--) {
		const f = fade(j);
		ctx.beginPath();
		let open = false;
		for (let a = 0; a <= Na; a++) {
			const i = j * W + a;
			if (gone(j, a)) {
				open = false;
				continue;
			}
			if (open) ctx.lineTo(LX[i], LY[i]);
			else ctx.moveTo(LX[i], LY[i]);
			open = true;
		}
		ctx.strokeStyle = ink(f * 0.92);
		ctx.lineWidth = Math.max(0.6, 1.1 * Math.pow(LS[j * W + (Na >> 1)], 0.5));
		ctx.stroke();
		if (j + 1 < K) {
			// The bonds to the chain behind are no stronger than that chain.
			ctx.beginPath();
			for (let a = 0; a <= Na; a++) {
				if (!((a + j) & 1) || gone(j, a) || gone(j + 1, a)) continue;
				ctx.moveTo(LX[j * W + a], LY[j * W + a]);
				ctx.lineTo(LX[(j + 1) * W + a], LY[(j + 1) * W + a]);
			}
			ctx.strokeStyle = ink(Math.min(f, fade(j + 1)) * 0.92);
			ctx.stroke();
		}
	}
	// Atoms. One lifted by the wave turns toward the accent.
	for (let j = K - 1; j >= 0; j--) {
		const f = fade(j);
		for (let a = 0; a <= Na; a++) {
			if (gone(j, a)) continue;
			const i = j * W + a;
			const r = Math.max(1.4, 0.05 * L * c.k * LS[i]);
			ctx.fillStyle = PAPER;
			dot(ctx, LX[i], LY[i], r + 1.7);
			ctx.fillStyle = mix((LD[i] - 0.1) / 0.3, Math.min(1, f * 1.15));
			dot(ctx, LX[i], LY[i], r);
		}
	}
	// The small molecule: three atoms, bent, turning slowly as it sinks toward the pore.
	const gx = (pa0 + 1 - Na / 2) * ax;
	const gz = (pj + 0.5 - (K - 1) / 2) * dz;
	const gy = L * (2.3 - 1.5 * smooth(u)) + 0.05 * st.wave(st.now - 30);
	const turn = st.time * 0.35;
	const arm = L * 0.82;
	const bx = Math.sin(52 * RAD) * arm;
	const by = Math.cos(52 * RAD) * arm;
	c.p(gx, gy, gz);
	const mx = c.X;
	const my = c.Y;
	const ms = c.S;
	ctx.lineWidth = 1.5 * Math.pow(ms, 0.5);
	ctx.strokeStyle = ink(1);
	const ends: number[] = [];
	for (const sgn of [-1, 1]) {
		c.p(gx + sgn * bx * Math.cos(turn), gy + by, gz + sgn * bx * Math.sin(turn));
		ends.push(c.X, c.Y, c.S);
		ctx.beginPath();
		ctx.moveTo(mx, my);
		ctx.lineTo(c.X, c.Y);
		ctx.stroke();
	}
	for (let e = 0; e < 2; e++) {
		const r = Math.max(1.8, 0.062 * L * c.k * ends[e * 3 + 2]);
		ctx.fillStyle = PAPER;
		dot(ctx, ends[e * 3], ends[e * 3 + 1], r + 1.8);
		ctx.fillStyle = ink(1);
		dot(ctx, ends[e * 3], ends[e * 3 + 1], r);
	}
	const rc = Math.max(2.6, 0.1 * L * c.k * ms);
	ctx.fillStyle = PAPER;
	dot(ctx, mx, my, rc + 2);
	ctx.fillStyle = acc(1);
	dot(ctx, mx, my, rc);

	st.needleTarget = 1.6 * st.wave(st.now);
};

// ---------------------------------------------------------------------------------------------
// Heat: a coil glowing red, and the air above it rising, leaning together and rolling over
// ---------------------------------------------------------------------------------------------

/** Line j of the plume at t in 0..1, in the half-plane (distance from the axis, height). */
function plume(j: number, t: number, out: Float32Array): void {
	const q1 = frac(j * 0.618034 + 0.11);
	const q2 = frac(j * 0.381966 + 0.3);
	const q3 = frac(j * 0.754878 + 0.52);
	const r0 = 0.1 + 0.4 * q1;
	const rc = 0.37 + 0.15 * q2;
	const yc = 1.2 + 0.17 * q3;
	const rho = 0.23 + 0.15 * q1;
	const a0 = 205 * RAD;
	const rs = rc + rho * Math.cos(a0);
	const ys = yc + rho * Math.sin(a0);
	if (t < 0.56) {
		// The stem: straight up off the coil, then in toward the axis.
		const v = t / 0.56;
		const w = 1 - v;
		const p1r = r0;
		const p1y = 0.46 * ys;
		const p2r = rs + 0.169 * ys;
		const p2y = ys - 0.362 * ys;
		out[0] = w * w * w * r0 + 3 * w * w * v * p1r + 3 * w * v * v * p2r + v * v * v * rs;
		out[1] = 3 * w * w * v * p1y + 3 * w * v * v * p2y + v * v * v * ys;
	} else {
		// The cap: out over the top, down the outside and back in, tightening.
		const v = (t - 0.56) / 0.44;
		const a = a0 - TAU * 1.3 * v;
		const r = rho * (1 - 0.72 * v);
		out[0] = rc + r * Math.cos(a);
		out[1] = yc + r * Math.sin(a);
	}
}
const PL = new Float32Array(2);

const heat: Draw = (st, ctx, s, u) => {
	const R = s.plot;
	const hl = 0.4 + 0.6 * smooth(u * 1.2); // how hot the coil is
	const k = Math.min(R.h / 2.02, R.w / 1.72);
	const cx = R.x + R.w * 0.5;
	const cy = R.y + R.h - k * 0.24;
	const c = st.cam;
	st.look(cx, cy, k, 0, 13, 7);

	// The glow around the coil.
	ctx.save();
	ctx.translate(cx, cy - k * 0.12);
	ctx.scale(1, 0.62);
	const g = ctx.createRadialGradient(0, 0, 0, 0, 0, k * 0.95);
	g.addColorStop(0, acc(0.3 * hl));
	g.addColorStop(0.45, acc(0.11 * hl));
	g.addColorStop(1, acc(0));
	ctx.fillStyle = g;
	ctx.fillRect(-k, -k, 2 * k, 2 * k);
	ctx.restore();

	// The coil: a flat spiral, hottest at its centre, and its two leads.
	const turns = 4;
	const span = TAU * turns;
	const rOf = (th: number) => 0.07 + 0.45 * (th / span);
	ctx.lineCap = 'round';
	ctx.strokeStyle = ink(0.42);
	ctx.lineWidth = 2;
	ctx.beginPath();
	c.p(0.07, -0.05, 0);
	ctx.moveTo(c.X, c.Y);
	c.p(1.02, -0.05, 0);
	ctx.lineTo(c.X, c.Y);
	ctx.stroke();
	c.p(0.52, 0, 0);
	const lx = c.X;
	const ly = c.Y;
	c.p(1.02, 0, 0);
	const lg = ctx.createLinearGradient(lx, 0, c.X, 0);
	lg.addColorStop(0, mix(hl * 0.62, 1));
	lg.addColorStop(0.7, ink(0.75));
	ctx.strokeStyle = lg;
	ctx.lineWidth = 2.3;
	ctx.beginPath();
	ctx.moveTo(lx, ly);
	ctx.lineTo(c.X, c.Y);
	ctx.stroke();
	const CH = 16;
	const per = 20;
	for (let ch = 0; ch < CH; ch++) {
		ctx.beginPath();
		for (let i = 0; i <= per; i++) {
			const th = ((ch * per + i) / (CH * per)) * span;
			const r = rOf(th);
			c.p(r * Math.cos(th), 0, r * Math.sin(th));
			if (i === 0) ctx.moveTo(c.X, c.Y);
			else ctx.lineTo(c.X, c.Y);
		}
		const r = rOf(((ch + 0.5) / CH) * span);
		ctx.strokeStyle = mix(hl * (1 - 0.38 * (r / 0.52)), 1);
		ctx.lineWidth = 2.5;
		ctx.stroke();
	}
	ctx.lineCap = 'butt';

	// The plume. It rises as the coil heats up; red where it leaves the coil, ink where it has cooled.
	const K = st.lite ? 16 : 22;
	const M = 60;
	const end = 0.5 + 0.5 * smooth(u * 1.12);
	const spin = st.time * 0.07;
	for (let j = 0; j < K; j++) {
		const phi = j * 2.399963 + spin;
		const cs = Math.cos(phi);
		const sn = Math.sin(phi);
		const depth = 0.34 + 0.56 * (0.5 - 0.5 * sn);
		const count = Math.max(2, Math.round(M * end));
		for (let i = 0; i <= count; i++) {
			const t = (i / count) * end;
			plume(j, t, PL);
			const y = PL[1];
			const lean = 0.1 * Math.pow(y / 1.3, 1.6) * st.wave(st.now - y * 26 - j * 3);
			c.p(PL[0] * cs + lean, y, PL[0] * sn);
			XS[i] = c.X;
			YS[i] = c.Y;
		}
		const chunks = 10;
		for (let q = 0; q < chunks; q++) {
			const i0 = Math.floor((q * count) / chunks);
			const i1 = Math.floor(((q + 1) * count) / chunks);
			if (i1 <= i0) continue;
			const tm = (((q + 0.5) / chunks) * end) / 1;
			ctx.beginPath();
			ctx.moveTo(XS[i0], YS[i0]);
			for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(XS[i], YS[i]);
			// Thinning toward the tip, so the line ends like a wisp.
			const tip = 1 - 0.75 * smooth((tm / end - 0.7) / 0.3);
			ctx.strokeStyle = mix(hl * Math.pow(1 - tm, 1.5) * 1.15, depth * tip);
			ctx.lineWidth = 1.05;
			ctx.stroke();
		}
		// Something carried up the line.
		const q = frac(st.time * 0.16 + j * 0.377) * end;
		const i1 = Math.min(count, Math.round((q / end) * count));
		const i0 = Math.max(0, i1 - 4);
		if (i1 > i0) {
			ctx.beginPath();
			ctx.moveTo(XS[i0], YS[i0]);
			for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(XS[i], YS[i]);
			ctx.strokeStyle = mix(hl * Math.pow(1 - q, 1.2) * 1.2, depth);
			ctx.lineWidth = 2.1;
			ctx.stroke();
		}
	}
	st.needleTarget = -1.7 + 3.2 * hl + 0.25 * st.wave(st.now);
};

// ---------------------------------------------------------------------------------------------
// Inference: a few noisy sightlines cross on a bearing ring; the doubt around the crossing closes
// ---------------------------------------------------------------------------------------------

const SIGHT = 6;
const sPsi = [196, 228, 318, 72, 128, 12].map((d) => d * RAD);
const sSd = Float64Array.from([0.13, 0.13, 0.085, 0.065, 0.05, 0.04]);
const sFrom = [-1, -1, 0.08, 0.3, 0.52, 0.74];
const sPx = new Float64Array(SIGHT);
const sPz = new Float64Array(SIGHT);
const sTh = new Float64Array(SIGHT);
const sW = new Float64Array(SIGHT);
const sReach = new Float64Array(SIGHT);
const FIX: Fix = { x: 0, z: 0, a: 0, b: 0, dir: 0 };

const inference: Draw = (st, ctx, s, u) => {
	const R = s.plot;
	const tall = isTall(R);
	const ax = tall ? 1 : 1.45;
	const az = tall ? 1.8 : 1;
	const pitch = tall ? 60 : 35;
	const k = tall
		? Math.min(R.w / 2.3, R.h / 3.5)
		: Math.min(R.w / (2 * ax + 0.5), R.h / (2 * Math.sin(pitch * RAD) + 0.34));
	const c = st.cam;
	st.look(R.x + R.w * 0.5, R.y + R.h * (tall ? 0.53 : 0.56), k, 4 - 8 * u, pitch, tall ? 9 : 6.5);

	// The hidden point, and each sightline's reading of where it is.
	const tx = 0.22 * ax;
	const tz = 0.12 * az;
	for (let i = 0; i < SIGHT; i++) {
		sPx[i] = ax * Math.cos(sPsi[i]);
		sPz[i] = az * Math.sin(sPsi[i]);
		sW[i] = smooth((u - sFrom[i]) / 0.14);
		sReach[i] = Math.hypot(tx - sPx[i], tz - sPz[i]);
		const wander = 1.6 * st.wave(st.now - 260 * i - 120);
		sTh[i] = Math.atan2(tz - sPz[i], tx - sPx[i]) + sSd[i] * wander * 0.9;
	}
	fix(SIGHT, sPx, sPz, sTh, sW, sSd, sReach, 0.4 * Math.min(ax, az), FIX);

	// The bearing ring.
	const N = 120;
	for (let i = 0; i <= N; i++) {
		const a = (i / N) * TAU;
		c.p(ax * Math.cos(a), 0, az * Math.sin(a));
		XS[i] = c.X;
		YS[i] = c.Y;
	}
	trace(ctx, N + 1);
	ctx.strokeStyle = ink(0.4);
	ctx.lineWidth = 1;
	ctx.stroke();
	ctx.beginPath();
	for (let i = 0; i < N; i++) {
		const a = (i / N) * TAU;
		const len = i % 10 === 0 ? 0.07 : i % 5 === 0 ? 0.042 : 0.022;
		c.p(ax * Math.cos(a), 0, az * Math.sin(a));
		ctx.moveTo(c.X, c.Y);
		c.p((ax + len) * Math.cos(a), 0, (az + len) * Math.sin(a));
		ctx.lineTo(c.X, c.Y);
	}
	ctx.strokeStyle = ink(0.34);
	ctx.stroke();

	// Inside the ring: the sightlines (each a narrow fan: the reading and how far off it may be)
	// and the doubt that is left around where they cross.
	ctx.save();
	trace(ctx, N + 1);
	ctx.clip();
	const far = 2.4 * Math.max(ax, az);
	for (let i = 0; i < SIGHT; i++) {
		const w = sW[i];
		if (w < 0.01) continue;
		const spread = sSd[i] * (1 + 2.6 * (1 - w));
		c.p(sPx[i], 0, sPz[i]);
		const x0 = c.X;
		const y0 = c.Y;
		for (let m = -2; m <= 2; m++) {
			const a = sTh[i] + spread * m * 0.8;
			c.p(sPx[i] + far * Math.cos(a), 0, sPz[i] + far * Math.sin(a));
			ctx.beginPath();
			ctx.moveTo(x0, y0);
			ctx.lineTo(c.X, c.Y);
			ctx.strokeStyle = ink((m === 0 ? 0.62 : Math.abs(m) === 1 ? 0.26 : 0.14) * w);
			ctx.lineWidth = m === 0 ? 1.1 : 0.9;
			ctx.stroke();
		}
	}
	const cd = Math.cos(FIX.dir);
	const sd = Math.sin(FIX.dir);
	const rings = [2.8, 1.9, 1];
	for (let q = 0; q < 3; q++) {
		const ra = Math.max(FIX.a, 0.012) * rings[q];
		const rb = Math.max(FIX.b, 0.012) * rings[q];
		const E = 72;
		for (let i = 0; i <= E; i++) {
			const a = (i / E) * TAU;
			const ex = ra * Math.cos(a);
			const ez = rb * Math.sin(a);
			c.p(FIX.x + ex * cd - ez * sd, 0, FIX.z + ex * sd + ez * cd);
			XS[i] = c.X;
			YS[i] = c.Y;
		}
		trace(ctx, E + 1);
		if (q === 2) {
			ctx.fillStyle = acc(0.1);
			ctx.fill();
		}
		ctx.strokeStyle = acc(q === 2 ? 0.95 : q === 1 ? 0.5 : 0.28);
		ctx.lineWidth = q === 2 ? 1.4 : 1;
		ctx.stroke();
	}
	ctx.restore();

	// The points the sightlines are taken from.
	for (let i = 0; i < SIGHT; i++) {
		const w = sW[i];
		if (w < 0.01) continue;
		c.p(sPx[i], 0, sPz[i]);
		ctx.fillStyle = PAPER;
		dot(ctx, c.X, c.Y, 7.5 * w);
		ctx.strokeStyle = ink(w);
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.arc(c.X, c.Y, 5 * w, 0, TAU);
		ctx.stroke();
		ctx.fillStyle = ink(w);
		dot(ctx, c.X, c.Y, 2 * w);
	}
	// The answer: a pin standing where the lines cross.
	c.p(FIX.x, 0, FIX.z);
	const bx = c.X;
	const by = c.Y;
	c.p(FIX.x, 0.2, FIX.z);
	ctx.strokeStyle = acc(1);
	ctx.lineWidth = 1.3;
	ctx.beginPath();
	ctx.moveTo(bx, by);
	ctx.lineTo(c.X, c.Y);
	ctx.stroke();
	ctx.fillStyle = acc(1);
	dot(ctx, bx, by, 1.8);
	dot(ctx, c.X, c.Y, 3.6);

	st.needleTarget = clamp((FIX.x - tx) * 6, -1.8, 1.8);
};

// ---------------------------------------------------------------------------------------------
// Learning: the same loop drawn again and again, rounder each time; then once more, clean at the
// first try, in a new place
// ---------------------------------------------------------------------------------------------

const PASSES = 7;

/** Loop k at angle th: a circle of radius 1, as far off as the model still is after that pass. */
function loopAt(st: Stage, k: number, th: number, out: Float32Array): void {
	const rough = st.rough[k];
	const h1 = frac(k * 0.618034 + 0.17) * TAU;
	const h2 = frac(k * 0.381966 + 0.71) * TAU;
	const h3 = frac(k * 0.754878 + 0.39) * TAU;
	const tm = st.time;
	const wob =
		0.21 * Math.sin(2 * th + h1 + 0.31 * tm) +
		0.15 * Math.sin(3 * th + h2 - 0.23 * tm) +
		0.085 * Math.sin(5 * th + h3 + 0.41 * tm) +
		0.045 * Math.sin(9 * th + h1 * 2 - 0.5 * tm);
	// A hand that has not learned the loop yet does not come back to where it started.
	const r = 1 + rough * (wob + 0.2 * (th / TAU - 0.5));
	out[0] = r * Math.cos(th + 0.5 * Math.PI) + rough * 0.13 * Math.cos(h2);
	out[1] = r * Math.sin(th + 0.5 * Math.PI) + rough * 0.1 * Math.sin(h3);
}

const learning: Draw = (st, ctx, s, u) => {
	st.refit();
	const R = s.plot;
	const tall = isTall(R);
	const c = st.cam;
	const R0 = 0.6;
	const mid = (PASSES - 1) / 2;
	// Wide: the tries stand in a row, the first far off on the left. Tall: they hang one under
	// another, seen from below, the first far off at the top.
	let step = 1.02;
	if (tall) {
		const k = R.w * 0.53;
		step = clamp((R.h * 0.9) / k - 0.72, 1.2, 3) / ((PASSES - 1) * 0.85);
		st.look(R.x + R.w * 0.4, R.y + R.h * 0.52, k, 0, -32, 9);
	} else st.look(R.x + R.w * 0.36, R.y + R.h * 0.45, Math.min(R.w / 6.1, R.h / 2.3), 50, 9, 7.5);
	const put = (q: number, a: number, b: number, rad: number, ox: number, oy: number, oz: number) => {
		if (tall) c.p(ox + rad * a, (mid - q) * step + oy, oz + rad * b);
		else c.p((q - mid) * step + ox, oy + rad * b, oz + rad * a);
	};

	const drawn = 2.6 + (PASSES - 2.6) * clamp(u / 0.66);
	const M = 120;
	const loop = (k: number, q: number, rad: number, f: number, ox: number, oy: number, oz: number, clean: boolean) => {
		const n = Math.max(2, Math.round(M * f));
		for (let i = 0; i <= n; i++) {
			const th = (i / M) * TAU * (clean ? 1 : 1 + 0.05 * st.rough[k]);
			if (clean) {
				PL[0] = Math.cos(th + 0.5 * Math.PI);
				PL[1] = Math.sin(th + 0.5 * Math.PI);
			} else loopAt(st, k, th, PL);
			put(q, PL[0], PL[1], rad, ox, oy, oz);
			XS[i] = c.X;
			YS[i] = c.Y;
		}
		return n + 1;
	};
	for (let k = 0; k < PASSES; k++) {
		const f = clamp(drawn - k);
		const near = k / (PASSES - 1);
		// What the hand is trying for: the same round, dotted, under every try.
		const g = loop(k, k, R0, 1, 0, 0, 0, true);
		if (f >= 1) {
			// A finished loop hides what stands behind it.
			const n = loop(k, k, R0, 1, 0, 0, 0, false);
			trace(ctx, n);
			ctx.closePath();
			ctx.fillStyle = PAPER;
			ctx.globalAlpha = 0.9;
			ctx.fill();
			ctx.globalAlpha = 1;
			loop(k, k, R0, 1, 0, 0, 0, true);
		}
		trace(ctx, g);
		ctx.setLineDash([1.5, 4]);
		ctx.strokeStyle = ink(0.34 + 0.22 * near);
		ctx.lineWidth = 1;
		ctx.stroke();
		ctx.setLineDash([]);
		if (f <= 0) continue;
		const n = loop(k, k, R0, f, 0, 0, 0, false);
		trace(ctx, n);
		ctx.strokeStyle = ink(0.36 + 0.64 * near);
		ctx.lineWidth = 1 + 0.6 * near;
		ctx.stroke();
		if (f < 1) {
			ctx.fillStyle = ink(1);
			dot(ctx, XS[n - 1], YS[n - 1], 3.1);
		}
	}
	// Carried over: the loop drawn in a new place, with nothing to follow, clean at the first try.
	const f = clamp((u - 0.7) / 0.26);
	if (f > 0) {
		const n = tall
			? loop(0, PASSES - 1, R0 * 0.42, f, 0.84, -0.06, -0.1, true)
			: loop(0, PASSES - 1, R0 * 0.8, f, -1.84, 0.72, 3.8, true);
		trace(ctx, n);
		ctx.strokeStyle = acc(1);
		ctx.lineWidth = 1.6;
		ctx.stroke();
		if (f < 1) {
			ctx.fillStyle = ink(1);
			dot(ctx, XS[n - 1], YS[n - 1], 3.1);
		}
	}
	st.needleTarget = 1.7 * st.rough[Math.min(PASSES - 1, Math.floor(drawn - 0.001))] * Math.sin(st.time * 2.3);
};

// ---------------------------------------------------------------------------------------------
// Control: a plate held level above a surface that will not keep still
// ---------------------------------------------------------------------------------------------

const control: Draw = (st, ctx, s, u) => {
	const R = s.plot;
	const tall = isTall(R);
	const c = st.cam;
	const hold = smooth(u * 1.1); // how much of the movement beneath is being countered
	const rows = tall ? 15 : 13;
	const X = tall ? 1.15 : 1.6;
	const Z = tall ? 3.0 : 2.3;
	if (tall) st.look(R.x + R.w * 0.5, R.y + R.h * 0.8, R.w * 0.52, -12, 46, 7);
	else st.look(R.x + R.w * 0.5, R.y + R.h * 0.8, Math.min(R.w * 0.33, R.h * 0.8), -13, 25, 5.4);

	const surf = (x: number, z: number) =>
		0.15 * st.wave(st.now - (x + X) * 38 - z * 20) + 0.05 * st.wave(st.now - 400 + x * 22 - z * 46);
	// The plate, and its four corners.
	const px0 = tall ? -0.56 : -0.72;
	const px1 = -px0;
	const pz0 = tall ? 0.85 : 0.55;
	const pz1 = tall ? 2.0 : 1.55;
	const h0 = tall ? 0.55 : 0.5;
	const free = 1 - hold;
	const c00 = h0 + free * 1.25 * surf(px0, pz0);
	const c10 = h0 + free * 1.25 * surf(px1, pz0);
	const c01 = h0 + free * 1.25 * surf(px0, pz1);
	const c11 = h0 + free * 1.25 * surf(px1, pz1);
	const plateY = (a: number, b: number) => lerp(lerp(c00, c10, a), lerp(c01, c11, a), b);

	// The surface, back to front; every row hides what lies behind it.
	const M = 110;
	for (let j = rows - 1; j >= 0; j--) {
		const z = (j / (rows - 1)) * Z;
		for (let i = 0; i <= M; i++) {
			const x = -X + (2 * X * i) / M;
			c.p(x, surf(x, z), z);
			XS[i] = c.X;
			YS[i] = c.Y;
		}
		c.p(-X, -0.5, z);
		const bx0 = c.X;
		const by0 = c.Y;
		c.p(X, -0.5, z);
		ctx.beginPath();
		ctx.moveTo(bx0, by0);
		for (let i = 0; i <= M; i++) ctx.lineTo(XS[i], YS[i]);
		ctx.lineTo(c.X, c.Y);
		ctx.closePath();
		ctx.fillStyle = PAPER;
		ctx.fill();
		trace(ctx, M + 1);
		ctx.strokeStyle = ink(0.2 + 0.62 * Math.pow(1 - j / rows, 1.2));
		ctx.lineWidth = Math.max(0.6, Math.pow(c.S, 0.5));
		ctx.stroke();
	}

	// The legs: each one as long as the surface beneath it needs just now.
	const nx = 5;
	const nz = 3;
	for (let b = nz - 1; b >= 0; b--) {
		for (let a = 0; a < nx; a++) {
			const fa = a / (nx - 1);
			const fb = b / (nz - 1);
			const x = lerp(px0, px1, 0.06 + 0.88 * fa);
			const z = lerp(pz0, pz1, 0.08 + 0.84 * fb);
			c.p(x, surf(x, z), z);
			const fx = c.X;
			const fy = c.Y;
			c.p(x, plateY(0.06 + 0.88 * fa, 0.08 + 0.84 * fb), z);
			ctx.strokeStyle = ink(0.78 - 0.22 * fb);
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(fx, fy);
			ctx.lineTo(c.X, c.Y);
			ctx.stroke();
			ctx.fillStyle = PAPER;
			dot(ctx, fx, fy, 3.6);
			ctx.fillStyle = ink(0.9 - 0.2 * fb);
			dot(ctx, fx, fy, 2);
		}
	}
	// The plate.
	const corner = (a: number, b: number, i: number) => {
		c.p(lerp(px0, px1, a), plateY(a, b), lerp(pz0, pz1, b));
		XS[i] = c.X;
		YS[i] = c.Y;
	};
	corner(0, 0, 0);
	corner(1, 0, 1);
	corner(1, 1, 2);
	corner(0, 1, 3);
	trace(ctx, 4);
	ctx.closePath();
	ctx.fillStyle = PAPER;
	ctx.globalAlpha = 0.93;
	ctx.fill();
	ctx.globalAlpha = 1;
	ctx.strokeStyle = ink(1);
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.beginPath();
	for (let q = 1; q < 6; q++) {
		c.p(px0, plateY(0, q / 6), lerp(pz0, pz1, q / 6));
		ctx.moveTo(c.X, c.Y);
		c.p(px1, plateY(1, q / 6), lerp(pz0, pz1, q / 6));
		ctx.lineTo(c.X, c.Y);
	}
	ctx.strokeStyle = ink(0.26);
	ctx.lineWidth = 1;
	ctx.stroke();
	// The level it is meant to keep: a red line through its middle, with a mark at each end.
	const zm = (pz0 + pz1) / 2;
	const reach = px1 + (tall ? 0.34 : 0.5);
	c.p(-reach, h0, zm);
	const tx0 = c.X;
	const ty0 = c.Y;
	c.p(reach, h0, zm);
	ctx.strokeStyle = acc(1);
	ctx.lineWidth = 1.4;
	ctx.beginPath();
	ctx.moveTo(tx0, ty0);
	ctx.lineTo(c.X, c.Y);
	ctx.moveTo(tx0, ty0 - 7);
	ctx.lineTo(tx0, ty0 + 7);
	ctx.moveTo(c.X, c.Y - 7);
	ctx.lineTo(c.X, c.Y + 7);
	ctx.stroke();

	st.needleTarget = clamp((plateY(0.5, 0.5) - h0) * 9, -1.8, 1.8);
};

// ---------------------------------------------------------------------------------------------
// How we work: a tangle of threads gathers into one cord, then opens into even, parallel lines
// ---------------------------------------------------------------------------------------------

const path: Draw = (st, ctx, s, u) => {
	const R = s.plot;
	const down = isTall(R); // on a narrow screen the threads run down the side of the steps
	const K = st.lite ? 13 : 17;
	const M = 150;
	const len = down ? R.h : R.w;
	const half = (down ? R.w : R.h) * 0.46;
	const gather = smooth(u / 0.5);
	const order = smooth((u - 0.34) / 0.52);
	const tm = st.time;
	const red = K >> 1;

	const at = (j: number, a: number, i: number) => {
		const h1 = frac(j * 0.618034 + 0.23) * TAU;
		const h2 = frac(j * 0.381966 + 0.61) * TAU;
		// Tangle: every thread wandering on its own.
		const curl = a * 29 + h2 * 2 - tm * 0.42 + 2.2 * Math.sin(a * 5.3 + h1);
		const t1 =
			0.5 * Math.sin(a * 7.1 + h1 + tm * 0.33) +
			0.34 * Math.sin(curl) +
			0.1 * st.wave(st.now - j * 37 - a * 300);
		const t2 = 0.5 * Math.cos(a * 9.3 + h2 + tm * 0.29) + 0.3 * Math.sin(a * 21 + h1 * 2 + tm * 0.4);
		// Cord: all of them twisted together.
		const tw = h1 + a * 26 - tm * 0.6;
		const c1 = 0.055 * Math.cos(tw);
		const c2 = 0.055 * Math.sin(tw);
		// Order: evenly spaced, straight, with a small pulse running along each.
		const beat = frac(tm * 0.14 + j * 0.171);
		const o1 = (j / (K - 1) - 0.5) * 1.5 + 0.035 * Math.exp(-(((a - 0.6 - 0.4 * beat) / 0.018) ** 2));
		const wT = 1 - gather * smooth((a - 0.14) / 0.26);
		const wO = order * smooth((a - 0.56) / 0.2);
		const wC = 1 - wT;
		const p1 = wT * t1 + wC * lerp(c1, o1, wO);
		const p2 = wT * t2 + wC * lerp(c2, 0, wO);
		// Seen a little from above: depth lifts a thread and pushes it along.
		const across = (p1 * 0.86 + p2 * 0.3) * half;
		const along =
			a * len + p2 * half * 0.16 + (down ? -1 : 1) * wO * p1 * half * 0.22 + wT * half * (down ? 0.75 : 0.5) * Math.cos(curl);
		if (down) {
			XS[i] = R.x + R.w / 2 + across;
			YS[i] = R.y + along;
		} else {
			XS[i] = R.x + along;
			YS[i] = R.y + R.h / 2 + across;
		}
	};
	for (let j = 0; j < K; j++) {
		for (let i = 0; i <= M; i++) at(j, i / M, i);
		const g = down
			? ctx.createLinearGradient(0, R.y, 0, R.y + R.h)
			: ctx.createLinearGradient(R.x, 0, R.x + R.w, 0);
		// One thread is the answer: it cannot be told from the others until the cord, then it is red.
		const isRed = j === red;
		const a0 = isRed ? 0.5 : 0.34;
		g.addColorStop(0, ink(0));
		g.addColorStop(0.04, ink(a0));
		g.addColorStop(0.2, ink(a0));
		if (isRed) {
			g.addColorStop(0.2 + 0.22 * (1 - gather) + 0.12, mix(gather, 0.5 + 0.5 * gather));
			g.addColorStop(0.97, mix(gather, 0.5 + 0.5 * gather));
			g.addColorStop(1, mix(gather, 0));
		} else {
			g.addColorStop(0.62, ink(lerp(a0, 0.5, gather)));
			g.addColorStop(0.8, ink(lerp(a0, 0.72, order)));
			g.addColorStop(0.97, ink(lerp(a0, 0.72, order)));
			g.addColorStop(1, ink(0));
		}
		trace(ctx, M + 1);
		ctx.strokeStyle = g;
		ctx.lineWidth = isRed ? 1.6 : 1;
		ctx.stroke();
	}
	st.needleTarget = 1.5 * (1 - order) * st.wave(st.now);
};

// ---------------------------------------------------------------------------------------------
// Evidence: two small drawings, one beside each tool, being drawn over and over by the pen
// ---------------------------------------------------------------------------------------------

/** Lay the camera over a table top that fills r: x across, z away, seen from above the near edge. */
function table(st: Stage, r: Rect, yaw: number): number {
	const k = Math.min(r.w / 2.5, r.h / 1.5);
	st.look(r.x + r.w * 0.5, r.y + r.h * 0.6, k, yaw, 50, 6);
	return k;
}

/** A line on the table from (x0, z0) to (x1, z1). */
function rule(st: Stage, ctx: CanvasRenderingContext2D, x0: number, z0: number, x1: number, z1: number, y = 0): void {
	const c = st.cam;
	c.p(x0, y, z0);
	ctx.moveTo(c.X, c.Y);
	c.p(x1, y, z1);
	ctx.lineTo(c.X, c.Y);
}

/** A four-cornered card on the table, turned by `turn` about (px, pz); paper inside, an ink edge. */
function card(
	st: Stage,
	ctx: CanvasRenderingContext2D,
	px: number,
	pz: number,
	turn: number,
	x0: number,
	z0: number,
	x1: number,
	z1: number,
	y: number,
	edge: number
): void {
	const c = st.cam;
	const cs = Math.cos(turn);
	const sn = Math.sin(turn);
	const xs = [x0, x1, x1, x0];
	const zs = [z0, z0, z1, z1];
	for (let i = 0; i < 4; i++) {
		c.p(px + xs[i] * cs - zs[i] * sn, y, pz + xs[i] * sn + zs[i] * cs);
		XS[i] = c.X;
		YS[i] = c.Y;
	}
	trace(ctx, 4);
	ctx.closePath();
	ctx.fillStyle = PAPER;
	ctx.fill();
	ctx.strokeStyle = ink(edge);
	ctx.lineWidth = 1.2;
	ctx.stroke();
}

/** A fan of swatch cards on one pin: each carries one stroke (weight, dash, mark) of a style set. */
function glyphStyles(st: Stage, ctx: CanvasRenderingContext2D, r: Rect): void {
	const c = st.cam;
	const k = table(st, r, -10);
	const n = 5;
	const px = -0.98;
	const pz = 0.1;
	const len = 2.0;
	const wid = 0.3;
	// The fan breathes: it is never quite still, and never shut.
	const open = st.still ? 1 : 0.86 + 0.14 * Math.sin(st.time * 0.5);
	for (let q = n - 1; q >= 0; q--) {
		const turn = (0.5 - q * 0.21) * open + 0.05;
		const cs = Math.cos(turn);
		const sn = Math.sin(turn);
		const y = (n - 1 - q) * 0.012;
		card(st, ctx, px, pz, turn, -0.1, -wid / 2, len, wid / 2, y, 0.34 + 0.56 * (1 - q / (n - 1)));
		const at = (x: number) => {
			c.p(px + x * cs, y, pz + x * sn);
		};
		// The stroke along the card, drawn again every few seconds.
		const cycle = frac(st.time / 9 + q * 0.07);
		const f = st.still ? 1 : smooth(cycle / 0.24) * (1 - smooth((cycle - 0.95) / 0.04));
		// Only the top card shows its whole length; the others show past where the one above ends.
		const from = q === 0 ? 0.24 : 0.92;
		at(from);
		const sx = c.X;
		const sy = c.Y;
		const red = q === 1;
		ctx.lineWidth = [2.6, 1.7, 1.2, 1.2, 0.9][q];
		ctx.setLineDash(q === 2 ? [8, 5] : q === 3 ? [1.6, 5] : []);
		ctx.lineCap = q === 3 ? 'round' : 'butt';
		// The stroke as it was last drawn stays, faint, under the one being drawn now.
		at(len - 0.16);
		ctx.strokeStyle = red ? acc(0.3) : ink(0.24);
		ctx.beginPath();
		ctx.moveTo(sx, sy);
		ctx.lineTo(c.X, c.Y);
		ctx.stroke();
		at(lerp(from, len - 0.16, f));
		ctx.strokeStyle = red ? acc(1) : ink(q === 4 ? 0.75 : 1);
		ctx.beginPath();
		ctx.moveTo(sx, sy);
		ctx.lineTo(c.X, c.Y);
		ctx.stroke();
		ctx.setLineDash([]);
		ctx.lineCap = 'butt';
		if (f > 0.02 && f < 0.98) {
			ctx.fillStyle = ink(1);
			dot(ctx, c.X, c.Y, 2.6);
		}
		// The mark each stroke starts from: disc, ring, square, diamond, cross.
		const m = Math.max(3.2, k * 0.026);
		ctx.fillStyle = red ? acc(1) : ink(1);
		ctx.strokeStyle = red ? acc(1) : ink(1);
		ctx.lineWidth = 1.3;
		if (q === 0) dot(ctx, sx, sy, m);
		else if (q === 1) {
			ctx.fillStyle = PAPER;
			dot(ctx, sx, sy, m);
			ctx.beginPath();
			ctx.arc(sx, sy, m, 0, TAU);
			ctx.stroke();
		} else if (q === 2) ctx.fillRect(sx - m * 0.85, sy - m * 0.85, m * 1.7, m * 1.7);
		else if (q === 3) {
			ctx.beginPath();
			ctx.moveTo(sx, sy - m * 1.2);
			ctx.lineTo(sx + m * 1.2, sy);
			ctx.lineTo(sx, sy + m * 1.2);
			ctx.lineTo(sx - m * 1.2, sy);
			ctx.closePath();
			ctx.stroke();
		} else {
			ctx.beginPath();
			ctx.moveTo(sx - m, sy - m);
			ctx.lineTo(sx + m, sy + m);
			ctx.moveTo(sx + m, sy - m);
			ctx.lineTo(sx - m, sy + m);
			ctx.stroke();
		}
	}
	// The pin that holds the fan.
	c.p(px, 0.05, pz);
	ctx.fillStyle = PAPER;
	dot(ctx, c.X, c.Y, 5.5);
	ctx.strokeStyle = ink(1);
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.arc(c.X, c.Y, 4, 0, TAU);
	ctx.stroke();
}

/** Pages of a manuscript: a passage marked, struck out and written again, a pin in the margin. */
function glyphPage(st: Stage, ctx: CanvasRenderingContext2D, r: Rect): void {
	const c = st.cam;
	table(st, r, 12);
	const W = 1.5;
	const D = 1.9;
	const x0 = -W / 2;
	const z0 = -0.5;
	// The pages underneath, each a little out of square with the one above.
	card(st, ctx, 0.14, 0.06, 0.09, x0, z0, x0 + W, z0 + D, 0, 0.3);
	card(st, ctx, 0.06, 0.02, -0.05, x0, z0, x0 + W, z0 + D, 0.012, 0.45);
	card(st, ctx, 0, 0, 0, x0, z0, x0 + W, z0 + D, 0.024, 0.9);
	const y = 0.024;
	const lines = 11;
	const lens = [0.6, 0.94, 0.9, 0.96, 0.72, 0.93, 0.88, 0.95, 0.5, 0.92, 0.8];
	const struck = 5;
	const cycle = frac(st.time / 8 + 0.4);
	const off = st.still ? 0 : smooth((cycle - 0.93) / 0.05);
	const f0 = st.still ? 1 : smooth((cycle - 0.04) / 0.1) * (1 - off);
	const f1 = st.still ? 1 : smooth((cycle - 0.16) / 0.12) * (1 - off);
	const f2 = st.still ? 1 : smooth((cycle - 0.3) / 0.26) * (1 - off);
	const m = 0.14;
	const zOf = (q: number) => z0 + D - 0.2 - (q * (D - 0.4)) / (lines - 1);
	ctx.lineWidth = 1.1;
	for (let q = 0; q < lines; q++) {
		const z = zOf(q) + (q > struck ? -0.07 * f2 : 0);
		ctx.strokeStyle = ink(q === 0 ? 0.85 : q === struck ? 0.3 : 0.48);
		ctx.lineWidth = q === 0 ? 1.8 : 1.1;
		ctx.beginPath();
		rule(st, ctx, x0 + m, z, x0 + m + (W - 2 * m) * lens[q], z, y);
		ctx.stroke();
	}
	// The passage picked out: a dashed frame around it.
	const zs = zOf(struck);
	if (f0 > 0.01) {
		ctx.strokeStyle = acc(0.9 * f0);
		ctx.lineWidth = 1;
		ctx.setLineDash([3, 3]);
		ctx.beginPath();
		rule(st, ctx, x0 + m - 0.05, zs + 0.075, x0 + W - m + 0.05, zs + 0.075, y);
		rule(st, ctx, x0 + W - m + 0.05, zs + 0.075, x0 + W - m + 0.05, zs - 0.15, y);
		rule(st, ctx, x0 + W - m + 0.05, zs - 0.15, x0 + m - 0.05, zs - 0.15, y);
		rule(st, ctx, x0 + m - 0.05, zs - 0.15, x0 + m - 0.05, zs + 0.075, y);
		ctx.stroke();
		ctx.setLineDash([]);
	}
	// Struck out, then written again just beneath, in red.
	const full = (W - 2 * m) * lens[struck];
	ctx.strokeStyle = acc(1);
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	rule(st, ctx, x0 + m - 0.02, zs + 0.03, x0 + m - 0.02 + (full + 0.04) * f1, zs + 0.03 - 0.06 * f1, y);
	ctx.stroke();
	ctx.lineWidth = 1.6;
	ctx.beginPath();
	rule(st, ctx, x0 + m, zs - 0.085, x0 + m + (W - 2 * m) * 0.84 * f2, zs - 0.085, y);
	ctx.stroke();
	if (f2 > 0.02 && f2 < 0.98) {
		c.p(x0 + m + (W - 2 * m) * 0.84 * f2, y, zs - 0.085);
		ctx.fillStyle = ink(1);
		dot(ctx, c.X, c.Y, 2.6);
	}
	// The pin in the margin beside it.
	if (f0 > 0.01) {
		c.p(x0 + W - 0.06, y, zs - 0.04);
		const bx = c.X;
		const by = c.Y;
		c.p(x0 + W - 0.06, y + 0.3 * f0, zs - 0.04);
		ctx.strokeStyle = acc(1);
		ctx.lineWidth = 1.3;
		ctx.beginPath();
		ctx.moveTo(bx, by);
		ctx.lineTo(c.X, c.Y);
		ctx.stroke();
		ctx.fillStyle = acc(1);
		dot(ctx, bx, by, 1.8);
		dot(ctx, c.X, c.Y, 4.2 * f0);
	}
}

const works: Draw = (st, ctx, s) => {
	if (s.ch[0]) glyphStyles(st, ctx, s.ch[0]);
	if (s.ch[1]) glyphPage(st, ctx, s.ch[1]);
	st.needleTarget = 0.5 * st.wave(st.now);
};

const DRAW: Record<Kind, Draw> = {
	hero: record('hero'),
	molecules,
	heat,
	inference,
	learning,
	control,
	path,
	works,
	contact: record('contact')
};
