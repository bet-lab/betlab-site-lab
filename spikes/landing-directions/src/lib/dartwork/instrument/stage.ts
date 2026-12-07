// The sheet: one bundle of fine lines, all drawn from the one signal, that takes a different form
// in every scene. A scene says where its lines sit (camera and style) and what each line's value
// is at every sample; between two scenes the sheet blends cameras, styles and values, so any scene
// can follow any other and the order of the topics is free.

import { FS, Stream } from './signal.js';
import { Conduction, Estimator, Learner } from './dsp.js';
import { topics, type Reading } from './content.js';

export type Rect = { x: number; y: number; w: number; h: number };
export type Kind = 'hero' | Reading | 'path' | 'works' | 'contact';
export type Scene = { kind: Kind; id: string; from: number; scrub: number; anchor: number };
export type Slots = { plot: Rect; ch?: Rect[] };

// ---------------------------------------------------------------------------------------------
// Timeline (unit: one screen height of scrolling)
// ---------------------------------------------------------------------------------------------

const T_IN = 0.36;
const SCRUB: Record<Kind, number> = {
	hero: 0.3,
	lattice: 0.46,
	heat: 0.46,
	inference: 0.46,
	learning: 0.46,
	control: 0.46,
	path: 0.42,
	works: 0.3,
	contact: 0.22
};

export function buildScenes(): { scenes: Scene[]; length: number } {
	const kinds: { kind: Kind; id: string }[] = [
		{ kind: 'hero', id: 'top' },
		...topics.map((t) => ({ kind: t.reading as Kind, id: t.id })),
		{ kind: 'path', id: 'about' },
		{ kind: 'works', id: 'works' },
		{ kind: 'contact', id: 'contact' }
	];
	const scenes: Scene[] = [];
	let at = 0;
	kinds.forEach((k, i) => {
		const lead = i === 0 ? 0 : T_IN;
		const scrub = SCRUB[k.kind];
		const hold = k.kind === 'contact' ? 1 : k.kind === 'path' || k.kind === 'works' ? 0.7 : 0.4;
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
// Drawing constants
// ---------------------------------------------------------------------------------------------

export const PAPER = '#eceeed';
const INK = [17, 23, 28];
const ACC = [226, 54, 26];
const MONO = '"Spline Sans Mono Variable", ui-monospace, monospace';

const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (t: number, a: number) =>
	`rgba(${Math.round(INK[0] + (ACC[0] - INK[0]) * t)},${Math.round(INK[1] + (ACC[1] - INK[1]) * t)},${Math.round(
		INK[2] + (ACC[2] - INK[2]) * t
	)},${a})`;
const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (v: number) => {
	const t = clamp(v);
	return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Cam = {
	x0: number; // left end of the front row
	w: number; // its width
	yf: number; // baseline of the front row
	yh: number; // where rows infinitely far away would sit
	vx: number; // the x they converge to
	c: number; // how fast rows shrink with depth (0: no perspective)
	amp: number; // pixels per unit of signal on the front row
	pen: number; // where "now" sits on the row, 0..1
	sec: number; // seconds across the full row
	cover: number; // how much a row hides the rows behind it
	rule: number; // opacity of the ground scale
	ry: number; // its y
	penA: number; // opacity of the pen
};
const CAM_KEYS: (keyof Cam)[] = ['x0', 'w', 'yf', 'yh', 'vx', 'c', 'amp', 'pen', 'sec', 'cover', 'rule', 'ry', 'penA'];

type Style = { z: number; off: number; alpha: number; tint: number; width: number; xe: number; warm: number };
const STYLE_KEYS: (keyof Style)[] = ['z', 'off', 'alpha', 'tint', 'width', 'xe', 'warm'];
const newStyle = (): Style => ({ z: 0, off: 0, alpha: 0, tint: 0, width: 1, xe: 1, warm: 0 });

export type View = {
	w: number;
	h: number;
	slots: Slots[]; // per scene, in canvas coordinates
	place: Place;
	probe: { x: number; y: number } | null;
	meter: Rect | null;
	dt: number; // seconds since the last frame (for the needle)
};

export type Readout = { k: string; v: string }[];

const KMAX = 24;
const MAXP = 1536;
const LAT_Z = 0.2;

type Def = {
	lines: (sh: Sheet) => number;
	cam: (sh: Sheet, s: Slots, u: number, out: Cam) => void;
	prepare?: (sh: Sheet, u: number, n0: number, count: number) => void;
	/** Value of line j at samples n0 .. n0 + count - 1 (NaN where the line has nothing to say). */
	fill: (sh: Sheet, j: number, u: number, n0: number, count: number, out: Float32Array) => void;
	style: (sh: Sheet, j: number, u: number, out: Style) => void;
	extras?: (sh: Sheet, ctx: CanvasRenderingContext2D, u: number, presence: number) => void;
	needle: (sh: Sheet, u: number) => { v: number; half: number };
	readout: (sh: Sheet, u: number) => Readout;
};

const fmt = (v: number, d = 3) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(d);

// ---------------------------------------------------------------------------------------------
// The sheet
// ---------------------------------------------------------------------------------------------

export class Sheet {
	readonly lite: boolean;
	readonly stream: Stream;
	readonly est: Estimator;
	readonly learner: Learner;
	readonly cond: Conduction;
	readonly scenes: Scene[];
	readonly length: number;

	/** The moment being drawn, in samples (one sample behind the newest, so it can be interpolated). */
	now = 0;
	time = 0;

	// What the current frame is drawn with (set in render, read by the scene definitions).
	cam: Cam = {} as Cam;
	rowS = 1;
	xs = new Float32Array(MAXP);
	n0 = 0;
	count = 0;
	private va = Array.from({ length: KMAX }, () => new Float32Array(MAXP));
	private vb = Array.from({ length: KMAX }, () => new Float32Array(MAXP));
	private px = new Float32Array(MAXP + 4);
	private py = new Float32Array(MAXP + 4);
	private camA = {} as Cam;
	private camB = {} as Cam;
	private stA = newStyle();
	private stB = newStyle();
	private st = newStyle();

	// Scene scratch.
	smoothed = new Float32Array(MAXP + 64);
	smoothN0 = 0;
	expected = new Float64Array(6144);
	expHead = 0;
	expCount = 0;
	ahead = new Float64Array(256);
	gain = 0;
	gap = 0;
	chOff = [0, 0, 0];
	penRaw = 0;
	latMix = 0;
	histRow = 0;
	private fitHead = -1;
	readonly xi: Float32Array[] = [];
	private needle = 0;
	private needleV = 0;
	private half = 0;
	offTarget = 0;

	constructor(lite: boolean, t0 = 0) {
		this.lite = lite;
		this.stream = new Stream(t0 + 1 / FS);
		this.est = new Estimator(MAXP, 112, 2);
		this.learner = new Learner({ dec: 2, lags: 64, ridge: 1e-3, passes: 8 });
		this.cond = new Conduction(lite ? 9 : 12, MAXP);
		const made = buildScenes();
		this.scenes = made.scenes;
		this.length = made.length;
		// Smooth unit-variance wanderings, one per line of the inference bundle.
		for (let j = 0; j < KMAX; j++) {
			const t = new Float32Array(1024);
			for (let m = 0; m < 3; m++) {
				const cyc = 9 + ((j * 7 + m * 13) % 23) + m * 11;
				const ph = ((j * 0.6180339 + m * 0.33) % 1) * Math.PI * 2;
				for (let i = 0; i < 1024; i++) t[i] += Math.sin((i / 1024) * Math.PI * 2 * cyc + ph) * 0.8165;
			}
			this.xi.push(t);
		}
		this.setTime(t0);
	}

	setTime(t: number): void {
		this.time = t;
		this.stream.advance(t + 1 / FS);
		this.now = t * FS;
	}

	/** Linear interpolation of the record at a fractional sample number (not beyond the newest). */
	at(n: number): number {
		const i = Math.floor(n);
		const f = n - i;
		return this.stream.at(i) * (1 - f) + this.stream.at(i + 1) * f;
	}

	/** Fit the model on the last two minutes and trace its expectations back over `span` samples. */
	fit(span = this.count + 8): void {
		const dec = this.learner.o.dec;
		const head = Math.floor(this.stream.head / dec) * dec;
		const want = Math.min(this.expected.length, Math.floor(span / dec) + 4);
		if (this.fitHead === head && want <= this.expCount) return;
		if (this.fitHead !== head) {
			this.fitHead = head;
			this.learner.fit(this.stream, 120 * FS);
		}
		this.expCount = want;
		this.learner.trace(this.stream, 8, want, this.expected);
		this.expHead = this.learner.head;
	}

	/** What the model expected sample n to be, one step before it arrived. */
	exp(n: number): number {
		const dec = this.learner.o.dec;
		const k = (n - this.expHead) / dec + this.expCount - 1;
		if (k <= 0) return this.expected[0];
		if (k >= this.expCount - 1) return this.expected[this.expCount - 1];
		const i = Math.floor(k);
		const f = k - i;
		return this.expected[i] * (1 - f) + this.expected[i + 1] * f;
	}

	/** Screen position of a point: xs along the row, depth z, value v, offset off. */
	sx(xs: number, z: number): number {
		const c = this.cam;
		const s = 1 / (1 + c.c * z);
		return c.vx + (c.x0 + xs * c.w - c.vx) * s;
	}
	sy(v: number, z: number, off: number): number {
		const c = this.cam;
		const s = 1 / (1 + c.c * z);
		return c.yh + (c.yf - c.yh) * s - v * c.amp * s + off * s;
	}
	/** Row position of a sample number. */
	xOf(n: number): number {
		return this.cam.pen - (this.now - n) / this.rowS;
	}

	/** The samples on screen: from the left end of the row to as far right as any line reaches. */
	private span(): void {
		const cam = this.cam;
		this.rowS = cam.sec * FS;
		const n0 = Math.floor(this.now - cam.pen * this.rowS) - 1;
		const n1 = Math.ceil(this.now + (1 - cam.pen) * this.rowS) + 1;
		this.n0 = n0;
		this.count = Math.min(n1 - n0 + 1, MAXP);
		for (let i = 0; i < this.count; i++) this.xs[i] = this.xOf(n0 + i);
	}

	/** The numbers of scene i at scrub u without drawing anything (the server's first render). */
	snapshot(i: number, u: number, w = 1344, h = 480): Readout {
		const def = DEFS[this.scenes[i].kind];
		const r = { x: 0, y: 0, w, h };
		def.cam(this, { plot: r, ch: [r, r, r] }, u, this.cam);
		this.span();
		def.prepare?.(this, u, this.n0, this.count);
		return def.readout(this, u);
	}

	render(ctx: CanvasRenderingContext2D, view: View): void {
		const { place } = view;
		const A = DEFS[this.scenes[place.a].kind];
		const B = DEFS[this.scenes[place.b].kind];
		const two = place.a !== place.b;
		const e = two ? smooth((place.x - 0.08) / 0.84) : 0;

		A.cam(this, view.slots[place.a], place.ua, this.camA);
		if (two) B.cam(this, view.slots[place.b], place.ub, this.camB);
		const cam = this.cam;
		for (const k of CAM_KEYS) cam[k] = two ? lerp(this.camA[k], this.camB[k], e) : this.camA[k];
		this.span();
		const n0 = this.n0;
		const count = this.count;

		this.latMix = this.latticeMix(place, e);
		A.prepare?.(this, place.ua, n0, count);
		if (two) B.prepare?.(this, place.ub, n0, count);

		const ka = A.lines(this);
		const kb = two ? B.lines(this) : ka;
		const K = Math.max(ka, kb);

		ctx.clearRect(0, 0, view.w, view.h);
		ctx.lineJoin = 'round';
		ctx.lineCap = 'butt';

		// Extras that belong under the lines.
		this.rule(ctx, cam);

		const st = this.st;
		const px = this.px;
		const py = this.py;
		for (let j = K - 1; j >= 0; j--) {
			const inA = j < ka;
			const inB = j < kb;
			if (inA) {
				A.style(this, j, place.ua, this.stA);
				A.fill(this, j, place.ua, n0, count, this.va[j]);
			}
			if (two && inB) {
				B.style(this, j, place.ub, this.stB);
				B.fill(this, j, place.ub, n0, count, this.vb[j]);
			}
			if (!two) Object.assign(st, this.stA);
			else if (inA && inB) for (const k of STYLE_KEYS) st[k] = lerp(this.stA[k], this.stB[k], e);
			else if (inA) {
				Object.assign(st, this.stA);
				st.alpha *= 1 - smooth(place.x / 0.55);
			} else {
				Object.assign(st, this.stB);
				st.alpha *= smooth((place.x - 0.45) / 0.55);
			}
			if (st.alpha < 0.004) continue;

			const va = this.va[j];
			const vb = this.vb[j];
			const lat = this.latMix;
			if (j === 0) this.front(inA ? va : vb, two && inA && inB ? vb : null, e, st.off);
			let m = 0;
			let lastX = 0;
			let lastV = 0;
			let have = false;
			for (let i = 0; i < count; i++) {
				let v: number;
				if (!two || !inB) v = va[i];
				else if (!inA) v = vb[i];
				else {
					const a = va[i];
					const b = vb[i];
					v = a !== a ? b : b !== b ? a : a + (b - a) * e;
				}
				if (v !== v) break;
				let x = this.xs[i];
				if (x < 0) {
					lastX = x;
					lastV = v;
					have = true;
					continue;
				}
				if (m === 0 && have && x > 0) {
					// Start exactly at the left end of the row.
					const f = -lastX / (x - lastX);
					this.put(m++, 0, lastV + (v - lastV) * f, st, lat, j);
				}
				if (x > st.xe) {
					if (m > 0) {
						const f = (st.xe - lastX) / (x - lastX);
						this.put(m++, st.xe, lastV + (v - lastV) * f, st, lat, j);
					}
					break;
				}
				// The front line ends at "now", between two samples.
				if (n0 + i > this.now && st.xe <= cam.pen + 1e-6) {
					const f = (this.now - (n0 + i - 1)) / 1;
					x = cam.pen;
					v = lastV + (v - lastV) * f;
					this.put(m++, x, v, st, lat, j);
					break;
				}
				this.put(m++, x, v, st, lat, j);
				lastX = x;
				lastV = v;
				have = true;
			}
			if (m < 2) continue;

			const s = 1 / (1 + cam.c * st.z);
			if (cam.cover > 0.01 || st.warm > 0.01) {
				const base = cam.yh + (cam.yf - cam.yh) * s + st.off * s + cam.amp * s * 1.9;
				ctx.beginPath();
				ctx.moveTo(px[0], base);
				for (let i = 0; i < m; i++) ctx.lineTo(px[i], py[i]);
				ctx.lineTo(px[m - 1], base);
				ctx.closePath();
				if (cam.cover > 0.01) {
					ctx.globalAlpha = cam.cover;
					ctx.fillStyle = PAPER;
					ctx.fill();
					ctx.globalAlpha = 1;
				}
				if (st.warm > 0.01) {
					// Warmth under the line, fading as it sinks.
					const top = base - cam.amp * s * 3.3;
					const g = ctx.createLinearGradient(0, top, 0, base);
					g.addColorStop(0, rgba(ACC, 0.2 * st.warm * Math.min(1, st.alpha * 1.5)));
					g.addColorStop(1, rgba(ACC, 0));
					ctx.fillStyle = g;
					ctx.fill();
				}
			}
			ctx.beginPath();
			ctx.moveTo(px[0], py[0]);
			for (let i = 1; i < m; i++) ctx.lineTo(px[i], py[i]);
			ctx.strokeStyle = mix(clamp(st.tint), clamp(st.alpha));
			ctx.lineWidth = st.width * (cam.c > 0.001 ? Math.max(0.55, Math.pow(s, 0.4)) : 1);
			ctx.stroke();
			if (j === 0) {
				this.penX = px[m - 1];
				this.penY = py[m - 1];
				this.penV = this.lastPut;
			}
		}

		A.extras?.(this, ctx, place.ua, two ? 1 - smooth(place.x / 0.5) : 1);
		if (two) B.extras?.(this, ctx, place.ub, smooth((place.x - 0.5) / 0.5));

		this.drawPen(ctx, cam);
		if (view.probe) this.drawProbe(ctx, view.probe, cam);

		if (view.meter) {
			const na = A.needle(this, place.ua);
			const nb = two ? B.needle(this, place.ub) : na;
			const target = lerp(na.v, nb.v, e);
			this.half = lerp(na.half, nb.half, e);
			// A needle with a little mass: a damped spring toward the value.
			const dt = Math.min(view.dt, 0.05);
			if (dt <= 0) this.needle = target;
			else {
				const k = 90;
				const d = 2 * Math.sqrt(k) * 0.82;
				this.needleV += (k * (target - this.needle) - d * this.needleV) * dt;
				this.needle += this.needleV * dt;
			}
			this.drawMeter(ctx, view.meter);
		}
	}

	penX = 0;
	penY = 0;
	penV = 0;
	private lastPut = 0;

	private latticeMix(place: Place, e: number): number {
		const a = this.scenes[place.a].kind === 'lattice' ? 1 : 0;
		const b = this.scenes[place.b].kind === 'lattice' ? 1 : 0;
		return place.a === place.b ? a : lerp(a, b, e);
	}

	private put(m: number, x: number, v: number, st: Style, lat: number, j: number): void {
		let z = st.z;
		if (lat > 0.001) z += lat * this.zig(x, j);
		this.px[m] = this.sx(x, z);
		this.py[m] = this.sy(v, z, st.off);
		this.lastPut = v;
	}

	// ---- lattice geometry -------------------------------------------------------------------

	atoms(): number {
		return this.lite ? 11 : 30;
	}
	/** Depth offset of chain j at row position x: the zigzag of a honeycomb's chains. */
	zig(x: number, j: number): number {
		const f = x * this.atoms();
		const a = Math.floor(f);
		const fr = f - a;
		const z0 = (a + j) & 1 ? LAT_Z : -LAT_Z;
		return z0 - 2 * z0 * fr;
	}

	// ---- shared marks ------------------------------------------------------------------------

	private rule(ctx: CanvasRenderingContext2D, cam: Cam): void {
		if (cam.rule < 0.01) return;
		const y = Math.round(cam.ry) + 0.5;
		ctx.strokeStyle = rgba(INK, 0.22 * cam.rule);
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(cam.x0, y);
		ctx.lineTo(cam.x0 + cam.w, y);
		ctx.stroke();
		// Ticks that travel with the record: every half second, taller every 2 and 10 seconds.
		const half = FS / 2;
		const first = Math.ceil((this.now - cam.pen * this.rowS) / half);
		const last = Math.floor((this.now + (1 - cam.pen) * this.rowS) / half);
		const dense = (cam.w / this.rowS) * half < 5;
		ctx.beginPath();
		for (let k = first; k <= last; k++) {
			const major = k % 20 === 0;
			const mid = k % 4 === 0;
			if (dense && !mid) continue;
			const x = Math.round(cam.x0 + this.xOf(k * half) * cam.w) + 0.5;
			ctx.moveTo(x, y);
			ctx.lineTo(x, y - (major ? 11 : mid ? 7 : 4));
		}
		ctx.strokeStyle = rgba(INK, 0.34 * cam.rule);
		ctx.stroke();
	}

	private drawPen(ctx: CanvasRenderingContext2D, cam: Cam): void {
		if (cam.penA < 0.01) return;
		ctx.fillStyle = rgba(INK, cam.penA);
		ctx.beginPath();
		ctx.arc(this.penX, this.penY, 3.1, 0, Math.PI * 2);
		ctx.fill();
		ctx.font = `500 12px ${MONO}`;
		ctx.textBaseline = 'middle';
		ctx.textAlign = 'left';
		ctx.fillStyle = rgba(INK, 0.86 * cam.penA);
		const room = cam.x0 + cam.w - this.penX;
		const label = fmt(this.penV);
		if (room > 64) ctx.fillText(label, this.penX + 10, this.penY - 14);
		else {
			ctx.textAlign = 'right';
			ctx.fillText(label, this.penX + Math.min(room, 4), this.penY - 20);
		}
	}

	private drawProbe(ctx: CanvasRenderingContext2D, p: { x: number; y: number }, cam: Cam): void {
		if (cam.penA < 0.5 || cam.rule < 0.5) return;
		const xs = (p.x - cam.x0) / cam.w;
		if (xs < 0.004 || xs > cam.pen - 0.012) return;
		if (p.y < cam.yf - cam.amp * 3.2 || p.y > cam.ry + 24) return;
		const n = this.now - (cam.pen - xs) * this.rowS;
		const i = n - this.n0;
		const i0 = Math.floor(i);
		if (i0 < 0 || i0 + 1 >= this.count) return;
		// Read the front line where the probe stands.
		const y0 = this.frontY(i0);
		const y1 = this.frontY(i0 + 1);
		if (y0 !== y0 || y1 !== y1) return;
		const f = i - i0;
		const y = y0 + (y1 - y0) * f;
		const v = (cam.yf - y) / cam.amp;
		const x = Math.round(p.x) + 0.5;
		ctx.strokeStyle = rgba(INK, 0.4);
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(x, y + 5);
		ctx.lineTo(x, cam.ry);
		ctx.stroke();
		ctx.fillStyle = PAPER;
		ctx.beginPath();
		ctx.arc(p.x, y, 4, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = rgba(INK, 0.9);
		ctx.lineWidth = 1.2;
		ctx.stroke();
		ctx.font = `500 12px ${MONO}`;
		ctx.textBaseline = 'middle';
		ctx.textAlign = 'center';
		ctx.fillStyle = rgba(INK, 0.86);
		ctx.fillText(fmt(v), p.x, y - 16);
		const ago = (this.now - n) / FS;
		ctx.fillStyle = rgba(INK, 0.6);
		ctx.textBaseline = 'top';
		ctx.fillText(`−${ago.toFixed(1)} s`, p.x, cam.ry + 7);
	}

	private frontA: Float32Array = this.va[0];
	private frontB: Float32Array | null = null;
	private frontE = 0;
	private frontOff = 0;
	private frontY(i: number): number {
		let v = this.frontA[i];
		if (this.frontB) {
			const b = this.frontB[i];
			v = v !== v ? b : b !== b ? v : v + (b - v) * this.frontE;
		}
		return this.cam.yf - v * this.cam.amp + this.frontOff;
	}

	private drawMeter(ctx: CanvasRenderingContext2D, M: Rect): void {
		const r = M.w * 0.86;
		const cx = M.x + M.w / 2;
		const cy = M.y + r + 2;
		const sweep = (33 * Math.PI) / 180;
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
		ctx.strokeStyle = rgba(INK, 0.5);
		ctx.stroke();
		ctx.beginPath();
		ctx.arc(cx, cy, r + 0.5, -Math.PI / 2 - sweep, -Math.PI / 2 + sweep);
		ctx.strokeStyle = rgba(INK, 0.3);
		ctx.stroke();
		if (this.half > 0.004) {
			// How far the answer could still be from where the needle points.
			const lo = ang(this.needle - this.half);
			const hi = ang(this.needle + this.half);
			ctx.beginPath();
			ctx.arc(cx, cy, r - 19, lo, hi);
			ctx.strokeStyle = rgba(ACC, 0.3);
			ctx.lineWidth = 6;
			ctx.stroke();
		}
		const a = ang(this.needle);
		const inner = r - Math.min(M.h - 6, r * 0.42);
		ctx.beginPath();
		ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
		ctx.lineTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1));
		ctx.strokeStyle = rgba(ACC, 1);
		ctx.lineWidth = 1.5;
		ctx.stroke();
	}

	/** The numbers of a scene, for the page to print. */
	readout(i: number, u: number): Readout {
		return DEFS[this.scenes[i].kind].readout(this, u);
	}

	clock(): string {
		const t = Math.max(0, this.time);
		const h = Math.floor(t / 3600);
		const m = Math.floor(t / 60) % 60;
		const s = t % 60;
		const p = (v: number) => String(v).padStart(2, '0');
		return `${p(h)}:${p(m)}:${s.toFixed(1).padStart(4, '0')}`;
	}

	/** Called by render through the definitions: remember which values the front line is made of. */
	front(a: Float32Array, b: Float32Array | null, e: number, off: number): void {
		this.frontA = a;
		this.frontB = b;
		this.frontE = e;
		this.frontOff = off;
	}

	/** The first frame of the hero as polylines in the unit square of its slot (for the server). */
	poster(w: number, h: number): { d: string; alpha: number; width: number }[] {
		DEFS.hero.cam(this, { plot: { x: 0, y: 0, w, h } }, 0, this.cam);
		this.span();
		const n0 = this.n0;
		const count = this.count;
		const K = DEFS.hero.lines(this);
		const out: { d: string; alpha: number; width: number }[] = [];
		const st = newStyle();
		const v = new Float32Array(MAXP);
		for (let j = K - 1; j >= 0; j--) {
			DEFS.hero.style(this, j, 0, st);
			DEFS.hero.fill(this, j, 0, n0, count, v);
			let d = '';
			const step = j > 5 ? 3 : j > 1 ? 2 : 1;
			for (let i = 0; i < count; i += step) {
				const x = this.xOf(n0 + i);
				if (x < 0 || x > st.xe || v[i] !== v[i]) continue;
				const X = (this.sx(x, st.z) / w) * 1000;
				const Y = (this.sy(v[i], st.z, 0) / h) * 1000;
				d += `${d ? 'L' : 'M'}${X.toFixed(1)} ${Y.toFixed(1)}`;
			}
			out.push({ d, alpha: st.alpha, width: st.width });
		}
		return out;
	}
}

// ---------------------------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------------------------

const rowSec = (w: number) => clamp(w / 23, 16, 82);

function flatCam(R: Rect, out: Cam, pen: number, sec: number): void {
	out.x0 = R.x;
	out.w = R.w;
	out.yf = R.y + R.h * 0.5;
	out.yh = out.yf;
	out.vx = R.x + R.w * 0.72;
	out.c = 0;
	out.amp = R.h / 4.4;
	out.pen = pen;
	out.sec = sec;
	out.cover = 0;
	out.rule = 1;
	out.ry = R.y + R.h - 1;
	out.penA = 1;
}

function sheetCam(R: Rect, out: Cam): void {
	out.x0 = R.x;
	out.w = R.w;
	out.yf = R.y + R.h * 0.8;
	out.yh = R.y + R.h * 0.03;
	out.vx = R.x + R.w * 0.72;
	out.c = 0.19;
	out.amp = R.h * 0.07;
	out.pen = 0.955;
	out.sec = rowSec(R.w);
	out.cover = 1;
	out.rule = 1;
	out.ry = R.y + R.h - 1;
	out.penA = 1;
}

const raw = (sh: Sheet, n0: number, count: number, out: Float32Array, shift = 0) => {
	const head = sh.stream.head;
	for (let i = 0; i < count; i++) {
		const n = n0 + i - shift;
		out[i] = n <= head ? sh.stream.at(n) : NaN;
	}
};

/** The record as a sheet: row behind row, each one the stretch before the one in front of it. */
function history(rows: (sh: Sheet) => number): Def {
	// Samples in one row: where a row ends the next one begins.
	let row = 0;
	return {
		lines: rows,
		cam: (sh, s, _u, out) => {
			sheetCam(s.plot, out);
			row = Math.round(out.sec * FS);
		},
		fill: (sh, j, _u, n0, count, out) => raw(sh, n0, count, out, j * row),
		style: (sh, j, _u, out) => {
			const K = rows(sh);
			out.z = j;
			out.off = 0;
			out.alpha = Math.pow(1 - j / K, 1.3) * (j === 0 ? 1 : 0.82);
			out.tint = 0;
			out.width = j === 0 ? 1.35 : 1;
			out.xe = j === 0 ? sh.cam.pen : 1;
			out.warm = 0;
		},
		needle: (sh) => ({ v: sh.at(sh.now), half: 0 }),
		readout: () => []
	};
}

const LAT_LAG = 0.9 * FS;
const LAT_GAIN = 0.62;

const lattice: Def = {
	lines: (sh) => (sh.lite ? 7 : 9),
	cam: (sh, s, u, out) => {
		const R = s.plot;
		const mag = 1 + 0.45 * smooth(u);
		const vx = R.x + R.w * 0.58;
		const w = R.w * 1.06 * mag;
		out.x0 = vx - (vx - (R.x - R.w * 0.03)) * mag;
		out.w = w;
		out.yh = R.y - R.h * 0.5 - R.h * 0.12 * (mag - 1);
		out.yf = R.y + R.h * (0.8 + 0.5 * (mag - 1));
		out.vx = vx;
		out.c = 0.115;
		out.amp = R.h * 0.07 * mag;
		out.pen = 0.999;
		out.sec = clamp(R.w / 64, 7, 34) * mag;
		out.cover = 0;
		out.rule = 0;
		out.ry = R.y + R.h - 1;
		out.penA = 0;
	},
	prepare: (sh, _u, n0, count) => {
		// The record through a 1.4 s moving average: the wave the lattice can carry.
		const win = Math.round(1.4 * FS);
		const K = lattice.lines(sh);
		const from = n0 - Math.ceil((K + 1) * LAT_LAG) - win - 2;
		const len = Math.min(sh.smoothed.length, count + Math.ceil((K + 1) * LAT_LAG) + win + 4);
		let acc = 0;
		for (let k = 0; k < win; k++) acc += sh.at(Math.min(from + k - win, sh.now));
		for (let i = 0; i < len; i++) {
			acc += sh.at(Math.min(from + i, sh.now)) - sh.at(Math.min(from + i - win, sh.now));
			sh.smoothed[i] = acc / win;
		}
		sh.smoothN0 = from;
	},
	fill: (sh, j, _u, n0, count, out) => {
		const Na = sh.atoms();
		for (let i = 0; i < count; i++) {
			const x = sh.xs[i];
			const f = x * Na;
			const a = Math.floor(f);
			const fr = f - a;
			out[i] = latDisp(sh, j, a) * (1 - fr) + latDisp(sh, j, a + 1) * fr;
		}
	},
	style: (sh, j, _u, out) => {
		const K = lattice.lines(sh);
		out.z = j;
		out.off = 0;
		out.alpha = 0.3 + 0.7 * Math.pow(1 - j / K, 1.15);
		out.tint = 0;
		out.width = 1;
		out.xe = 1;
		out.warm = 0;
	},
	extras: (sh, ctx, _u, present) => {
		// Atoms only once the lines have nearly become the chains they sit on.
		const presence = present * present * present;
		if (presence < 0.01) return;
		const K = lattice.lines(sh);
		const Na = sh.atoms();
		const cam = sh.cam;
		const LZ = LAT_Z * sh.latMix;
		for (let j = K - 1; j >= 0; j--) {
			const fade = (0.3 + 0.7 * Math.pow(1 - j / K, 1.15)) * presence;
			// Rungs to the chain behind.
			if (j + 1 < K) {
				ctx.beginPath();
				for (let a = 0; a <= Na; a++) {
					if (!((a + j) & 1)) continue;
					const x = a / Na;
					ctx.moveTo(sh.sx(x, j + LZ), sh.sy(latDisp(sh, j, a), j + LZ, 0));
					ctx.lineTo(sh.sx(x, j + 1 - LZ), sh.sy(latDisp(sh, j + 1, a), j + 1 - LZ, 0));
				}
				ctx.strokeStyle = rgba(INK, fade * 0.9);
				ctx.lineWidth = Math.max(0.55, Math.pow(1 / (1 + cam.c * (j + 0.5)), 0.4));
				ctx.stroke();
			}
			for (let a = 0; a <= Na; a++) {
				const z = j + ((a + j) & 1 ? LZ : -LZ);
				const d = latDisp(sh, j, a);
				const s = 1 / (1 + cam.c * z);
				const x = sh.sx(a / Na, z);
				const y = sh.sy(d, z, 0);
				const r = Math.max(1.3, cam.amp * 0.075 * s);
				// An atom lifted by the wave turns toward the accent.
				const lift = clamp((d - 0.12) / 0.5);
				ctx.fillStyle = PAPER;
				ctx.beginPath();
				ctx.arc(x, y, r + 1.6, 0, Math.PI * 2);
				ctx.fill();
				ctx.fillStyle = mix(lift, Math.min(1, fade * 1.15));
				ctx.beginPath();
				ctx.arc(x, y, r, 0, Math.PI * 2);
				ctx.fill();
			}
		}
	},
	needle: (sh) => ({ v: sh.at(sh.now), half: 0 }),
	readout: (sh, u) => {
		const K = lattice.lines(sh);
		return [
			{ k: 'atoms in view', v: String(K * (sh.atoms() + 1)) },
			{ k: 'magnification', v: `×${(1 + 0.45 * smooth(u)).toFixed(2)}` }
		];
	}
};

/** Height of atom a of chain j: the smoothed record, a little later for every chain further back. */
function latDisp(sh: Sheet, j: number, a: number): number {
	const n = sh.now - (sh.cam.pen - a / sh.atoms()) * sh.rowS - j * LAT_LAG;
	const k = Math.min(n, sh.now) - sh.smoothN0;
	const i = Math.floor(k);
	if (i < 0 || i + 1 >= sh.smoothed.length) return 0;
	const f = k - i;
	return (sh.smoothed[i] * (1 - f) + sh.smoothed[i + 1] * f) * LAT_GAIN;
}

const heatRate = (u: number) => 0.25 * Math.pow(90, smooth(u));

const heat: Def = {
	lines: (sh) => sh.cond.layers,
	cam: (sh, s, _u, out) => {
		sheetCam(s.plot, out);
		out.c = 0.15;
	},
	prepare: (sh, u, n0) => {
		const len = Math.min(MAXP, sh.stream.head - n0 + 1);
		sh.cond.run(sh.stream, len, heatRate(u), Math.round(60 * FS));
	},
	fill: (sh, j, _u, n0, count, out) => {
		const c = sh.cond;
		const row = c.rows[j];
		for (let i = 0; i < count; i++) {
			const k = n0 + i - c.n0;
			out[i] = k >= 0 && k < c.len ? row[k] : NaN;
		}
	},
	style: (sh, j, _u, out) => {
		const c = sh.cond;
		const act = clamp(c.swing[j] / Math.max(c.swing[0], 1e-6));
		const K = c.layers;
		out.z = j;
		out.off = 0;
		out.alpha = (0.26 + 0.74 * Math.pow(act, 0.7)) * Math.pow(1 - j / (K + 3), 0.8);
		out.tint = Math.pow(act, 0.85);
		out.width = j === 0 ? 1.4 : 1.05;
		out.xe = sh.cam.pen;
		out.warm = act;
	},
	needle: (sh) => ({ v: sh.at(sh.now), half: 0 }),
	readout: (sh) => {
		const c = sh.cond;
		let reached = 0;
		for (let k = 0; k < c.layers; k++) if (c.swing[k] > 0.25 * c.swing[0]) reached++;
		return [
			{ k: 'layers warmed', v: `${reached} of ${c.layers}` },
			{ k: 'at the surface', v: fmt(sh.at(sh.now)) }
		];
	}
};

const density = (u: number) => 0.015 + 0.86 * Math.pow(clamp(u), 1.35);
const infSec = (w: number) => clamp(w / 62, 6.5, 22);

const inference: Def = {
	lines: (sh) => 1 + (sh.lite ? 10 : 18),
	cam: (sh, s, _u, out) => flatCam(s.plot, out, 0.955, infSec(s.plot.w)),
	prepare: (sh, u, n0) => {
		const len = Math.min(MAXP, sh.stream.head - n0 + 1);
		sh.est.run(sh.stream, len, density(u));
	},
	fill: (sh, j, _u, n0, count, out) => {
		const p = sh.est.post;
		const xi = sh.xi[j % KMAX];
		for (let i = 0; i < count; i++) {
			const n = n0 + i;
			const k = n - p.n0;
			if (k < 0 || k >= p.len) {
				out[i] = k < 0 && p.len > 0 ? p.mean[0] : NaN;
				continue;
			}
			out[i] = j === 0 ? p.mean[k] : p.mean[k] + p.sd[k] * 1.25 * xi[n & 1023];
		}
	},
	style: (sh, j, _u, out) => {
		out.z = 0;
		out.off = 0;
		out.alpha = j === 0 ? 1 : 0.3;
		out.tint = j === 0 ? 1 : 0;
		out.width = j === 0 ? 1.7 : 0.8;
		out.xe = sh.cam.pen;
		out.warm = 0;
	},
	extras: (sh, ctx, _u, presence) => {
		if (presence < 0.01) return;
		const p = sh.est.post;
		for (let i = 0; i < p.n; i++) {
			const x = sh.xOf(p.obsN[i]);
			if (x < 0 || x > sh.cam.pen) continue;
			const X = sh.sx(x, 0);
			const Y = sh.sy(p.obsY[i], 0, 0);
			ctx.fillStyle = PAPER;
			ctx.beginPath();
			ctx.arc(X, Y, 4.4 * presence, 0, Math.PI * 2);
			ctx.fill();
			ctx.fillStyle = rgba(INK, presence);
			ctx.beginPath();
			ctx.arc(X, Y, 2.5 * presence, 0, Math.PI * 2);
			ctx.fill();
		}
	},
	needle: (sh) => {
		const p = sh.est.post;
		return p.len ? { v: p.mean[p.len - 1], half: 1.96 * p.sd[p.len - 1] } : { v: 0, half: 0 };
	},
	readout: (sh) => {
		const p = sh.est.post;
		let n = 0;
		for (let i = 0; i < p.n; i++) if (p.obsN[i] >= p.n0) n++;
		return [
			{ k: 'clues', v: String(n) },
			{ k: 'answer within', v: `±${p.doubt.toFixed(2)}` }
		];
	}
};

const passes = (u: number) => 8 * smooth(u * 1.04);

function drawAhead(
	sh: Sheet,
	ctx: CanvasRenderingContext2D,
	pass: number,
	sign: number,
	gain: number,
	color: number[],
	alpha: number,
	width: number
): void {
	const cam = sh.cam;
	const dec = sh.learner.o.dec;
	const room = (1 - cam.pen) * sh.rowS;
	const cnt = Math.min(sh.ahead.length, Math.floor(room / dec) + 2);
	if (cnt < 2) return;
	sh.learner.ahead(pass, cnt, sh.ahead);
	const x0 = sh.sx(cam.pen, 0);
	const x1 = sh.sx(1, 0);
	const g = ctx.createLinearGradient(x0, 0, x1, 0);
	g.addColorStop(0, rgba(color, alpha));
	g.addColorStop(0.55, rgba(color, alpha * 0.62));
	g.addColorStop(1, rgba(color, 0));
	ctx.strokeStyle = g;
	ctx.lineWidth = width;
	ctx.beginPath();
	ctx.moveTo(sh.penX, sh.sy(sign * gain * sh.penRaw, 0, 0));
	for (let k = 0; k < cnt; k++) {
		const n = sh.learner.head + (k + 1) * dec;
		if (n <= sh.now) continue;
		const x = sh.xOf(n);
		if (x > 1) break;
		ctx.lineTo(sh.sx(x, 0), sh.sy(sign * gain * sh.ahead[k], 0, 0));
	}
	ctx.stroke();
}

const learning: Def = {
	lines: () => 1,
	cam: (sh, s, _u, out) => flatCam(s.plot, out, 0.6, rowSec(s.plot.w)),
	prepare: (sh) => sh.fit(),
	fill: (sh, _j, _u, n0, count, out) => raw(sh, n0, count, out),
	style: (sh, _j, _u, out) => {
		out.z = 0;
		out.off = 0;
		out.alpha = 1;
		out.tint = 0;
		out.width = 1.35;
		out.xe = sh.cam.pen;
		out.warm = 0;
	},
	extras: (sh, ctx, u, presence) => {
		if (presence < 0.01) return;
		const P = passes(u);
		sh.penRaw = sh.at(sh.now);
		// Where the record ends and the guess begins.
		const x = Math.round(sh.sx(sh.cam.pen, 0)) + 0.5;
		ctx.strokeStyle = rgba(INK, 0.2 * presence);
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(x, sh.cam.yf - sh.cam.amp * 1.85);
		ctx.lineTo(x, sh.cam.ry);
		ctx.stroke();
		ctx.save();
		ctx.beginPath();
		ctx.rect(x, sh.cam.yf - sh.cam.amp * 1.95, sh.cam.x0 + sh.cam.w - x + 40, sh.cam.amp * 3.9);
		ctx.clip();
		for (let p = 0; p < Math.floor(P + 1e-6); p++) drawAhead(sh, ctx, p, 1, 1, INK, 0.2 * presence, 0.9);
		drawAhead(sh, ctx, P, 1, 1, ACC, presence, 1.7);
		ctx.restore();
	},
	needle: (sh) => ({ v: sh.at(sh.now), half: 0 }),
	readout: (sh, u) => {
		const sec = ((1 - sh.cam.pen) * sh.rowS) / FS;
		return [
			{ k: 'passes over the record', v: String(Math.round(passes(u))) },
			{ k: 'drawn ahead', v: `${Math.min(sec, 100).toFixed(0)} s` }
		];
	}
};

const control: Def = {
	lines: () => 3,
	cam: (sh, s, _u, out) => flatCam(s.plot, out, 0.74, rowSec(s.plot.w)),
	prepare: (sh, u) => {
		sh.fit();
		sh.gain = smooth(u * 1.06);
		// How far the held line strays, over the last four seconds.
		let se = 0;
		const m = 4 * FS;
		for (let k = 0; k < m; k++) {
			const n = sh.stream.head - k;
			const r = sh.stream.at(n) - sh.gain * sh.exp(n);
			se += r * r;
		}
		sh.offTarget = Math.sqrt(se / m);
	},
	fill: (sh, j, _u, n0, count, out) => {
		const head = sh.stream.head;
		const g = sh.gain;
		for (let i = 0; i < count; i++) {
			const n = n0 + i;
			if (n > head) {
				out[i] = NaN;
				continue;
			}
			const x = sh.stream.at(n);
			out[i] = j === 1 ? x : j === 2 ? -g * sh.exp(n) : x - g * sh.exp(n);
		}
	},
	style: (sh, j, _u, out) => {
		out.z = 0;
		out.off = 0;
		out.alpha = j === 0 ? 1 : j === 1 ? 0.3 : 0.9;
		out.tint = j === 2 ? 1 : 0;
		out.width = j === 0 ? 1.6 : j === 1 ? 1 : 1.15;
		out.xe = sh.cam.pen;
		out.warm = 0;
	},
	extras: (sh, ctx, _u, presence) => {
		if (presence < 0.01) return;
		const cam = sh.cam;
		// The target.
		const y = Math.round(cam.yf) + 0.5;
		ctx.strokeStyle = rgba(INK, 0.3 * presence);
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(cam.x0, y);
		ctx.lineTo(cam.x0 + cam.w, y);
		ctx.stroke();
		// The move already planned for what is about to arrive.
		sh.penRaw = sh.exp(sh.now);
		if (sh.gain > 0.02) drawAhead(sh, ctx, 8, -1, sh.gain, ACC, 0.9 * presence, 1.15);
	},
	needle: (sh) => ({ v: sh.at(sh.now) - sh.gain * sh.exp(sh.now), half: 0 }),
	readout: (sh) => [
		{ k: 'correction applied', v: `${Math.round(sh.gain * 100)} %` },
		{ k: 'off target by', v: `±${sh.offTarget.toFixed(2)}` }
	]
};

const PATH_B = 8;

const path: Def = {
	lines: () => 2 + PATH_B + 1,
	cam: (sh, s, _u, out) => {
		const ch = s.ch ?? [s.plot, s.plot, s.plot];
		flatCam(ch[0], out, 0.955, rowSec(ch[0].w));
		out.amp = ch[0].h / 4.7;
		out.rule = 0;
		out.ry = ch[2].y + ch[2].h;
		sh.chOff[0] = 0;
		sh.chOff[1] = ch[1].y + ch[1].h / 2 - out.yf;
		sh.chOff[2] = ch[2].y + ch[2].h / 2 - out.yf;
	},
	prepare: (sh, _u, n0) => {
		const len = Math.min(MAXP, sh.stream.head - n0 + 1);
		sh.est.run(sh.stream, len, 0.085);
		sh.fit();
	},
	fill: (sh, j, _u, n0, count, out) => {
		if (j === 0) return raw(sh, n0, count, out);
		const head = sh.stream.head;
		if (j === 1 + PATH_B + 1) {
			for (let i = 0; i < count; i++) {
				const n = n0 + i;
				out[i] = n <= head ? sh.stream.at(n) - sh.exp(n) : NaN;
			}
			return;
		}
		const p = sh.est.post;
		const xi = sh.xi[j % KMAX];
		for (let i = 0; i < count; i++) {
			const n = n0 + i;
			const k = n - p.n0;
			if (k < 0 || k >= p.len) {
				out[i] = NaN;
				continue;
			}
			out[i] = j === 1 ? p.mean[k] : p.mean[k] + p.sd[k] * 1.25 * xi[n & 1023];
		}
	},
	style: (sh, j, u, out) => {
		const second = smooth(u / 0.42);
		const third = smooth((u - 0.38) / 0.42);
		out.z = 0;
		out.warm = 0;
		out.xe = sh.cam.pen;
		if (j === 0) {
			out.off = 0;
			out.alpha = 1;
			out.tint = 0;
			out.width = 1.3;
		} else if (j === 1 + PATH_B + 1) {
			out.off = sh.chOff[2];
			out.alpha = third;
			out.tint = 0;
			out.width = 1.5;
		} else {
			out.off = sh.chOff[1];
			out.alpha = (j === 1 ? 1 : 0.3) * second;
			out.tint = j === 1 ? 1 : 0;
			out.width = j === 1 ? 1.6 : 0.8;
		}
	},
	extras: (sh, ctx, u, presence) => {
		if (presence < 0.01) return;
		const cam = sh.cam;
		const third = smooth((u - 0.38) / 0.42);
		// The line the running system holds.
		const y = Math.round(cam.yf + sh.chOff[2]) + 0.5;
		ctx.strokeStyle = rgba(INK, 0.28 * presence * third);
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(cam.x0, y);
		ctx.lineTo(cam.x0 + cam.w, y);
		ctx.stroke();
	},
	needle: (sh) => ({ v: sh.at(sh.now) - sh.exp(sh.now), half: 0 }),
	readout: () => []
};

/**
 * The record with what the model expected taken away: only what it could not have known is left.
 * Set like a page of writing, the oldest line at the top and the newest still being written.
 */
const worksRows = (sh: Sheet) => (sh.lite ? 6 : 8);
let worksRow = 0;

const works: Def = {
	lines: worksRows,
	cam: (sh, s, _u, out) => {
		const R = s.plot;
		const K = worksRows(sh);
		flatCam(R, out, 0.955, rowSec(R.w));
		sh.gap = R.h / (K + 0.4);
		out.yf = R.y + R.h - sh.gap * 0.9;
		out.yh = out.yf;
		out.amp = sh.gap * 1.15;
		worksRow = Math.round(out.sec * FS);
	},
	prepare: (sh, _u, _n0, count) => sh.fit(worksRows(sh) * worksRow + count + 8),
	fill: (sh, j, _u, n0, count, out) => {
		const head = sh.stream.head;
		for (let i = 0; i < count; i++) {
			const n = n0 + i - j * worksRow;
			out[i] = n <= head ? sh.stream.at(n) - sh.exp(n) : NaN;
		}
	},
	style: (sh, j, _u, out) => {
		out.z = 0;
		out.off = -j * sh.gap;
		out.alpha = j === 0 ? 1 : 0.62 - 0.3 * (j / worksRows(sh));
		out.tint = 0;
		out.width = j === 0 ? 1.35 : 1;
		out.xe = j === 0 ? sh.cam.pen : 1;
		out.warm = 0;
	},
	needle: (sh) => ({ v: sh.at(sh.now) - sh.exp(sh.now), half: 0 }),
	readout: () => []
};

const DEFS: Record<Kind, Def> = {
	hero: history((sh) => (sh.lite ? 9 : 13)),
	lattice,
	heat,
	inference,
	learning,
	control,
	path,
	works,
	contact: history((sh) => (sh.lite ? 6 : 8))
};
