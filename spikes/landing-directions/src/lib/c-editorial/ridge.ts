// Canvas2D renderer for the perspective ridgeline: 365 daily load curves seen from below, the
// nearest (oldest) day at the top running off the frame, the farthest (newest) narrowing toward
// a vanishing point above the caption. Hidden lines are removed with a floating horizon. The near
// rows are filled with ink so they read as the dark underside of an assembly (their curves become
// graphite highlights); the far rows stay ink lines on paper. Only the forecast band has colour.
import { DAYS, HOURS, NOW_HOUR, anchorBand, makeForecast, makeYear, type Year } from './load.js';

export const SAMPLES_PER_HOUR = 4;
const NS = HOURS * SAMPLES_PER_HOUR + 1;

export type Layout = {
	/** stage size in CSS px */
	w: number;
	h: number;
	/** half-width of the farthest observed row */
	farHalfW: number;
	/** baseline y of the farthest observed row */
	farBase: number;
	/** baseline y of the nearest row (usually above the frame) */
	nearBase: number;
	/** ratio of nearest to farthest perspective scale */
	depthRatio: number;
	/** curve amplitude as a fraction of the baseline step scale */
	ampRatio: number;
	/** stroke width of the nearest and farthest rows */
	nearStroke: number;
	farStroke: number;
	/** horizontal column step of the floating horizon */
	step: number;
	/** nearness range over which row fills go from paper to ink */
	darkFrom: number;
	darkTo: number;
	/** depth gap between consecutive forecast (future) rows, as a fraction of s */
	futureGap: number;
};

export function layoutFor(w: number, h: number): Layout {
	if (w < 700) {
		return {
			w,
			h,
			farHalfW: Math.min(122, w * 0.31),
			farBase: h * 0.74,
			nearBase: -h * 0.55,
			depthRatio: 6.4,
			ampRatio: 0.46,
			nearStroke: 0.8,
			farStroke: 0.42,
			step: 1,
			darkFrom: 0.175,
			darkTo: 0.19,
			futureGap: 0.05
		};
	}
	const k = h / 795;
	return {
		w,
		h,
		farHalfW: Math.min(280, w * 0.19),
		farBase: 640 * k,
		nearBase: -430 * k,
		depthRatio: 6,
		ampRatio: 0.45,
		nearStroke: 1,
		farStroke: 0.5,
		step: 1.5,
		darkFrom: 0.175,
		darkTo: 0.19,
		futureGap: 0.045
	};
}

/** Dense, smooth version of a 25-point hourly row (Catmull–Rom). */
function densify(row: ArrayLike<number>, out: Float32Array) {
	for (let i = 0; i < NS; i++) {
		const x = i / SAMPLES_PER_HOUR;
		const h1 = Math.min(HOURS - 1, Math.floor(x));
		const t = x - h1;
		const p0 = row[Math.max(0, h1 - 1)];
		const p1 = row[h1];
		const p2 = row[h1 + 1];
		const p3 = row[Math.min(HOURS, h1 + 2)];
		const t2 = t * t;
		const t3 = t2 * t;
		out[i] =
			0.5 *
			(2 * p1 +
				(-p0 + p2) * t +
				(2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
				(-p0 + 3 * p1 - 3 * p2 + p3) * t3);
	}
}

export type Drift = { dx: number; dy: number; persp: number };

/** Flange length at each end of a row, as a share of its 24-hour span. */
const FLANGE = 0.035;
const smoothstep = (t: number) => {
	const x = Math.min(1, Math.max(0, t));
	return x * x * (3 - 2 * x);
};

/** Forecast bands: on the last observed day(s) and on a few future days beyond the data. */
export const OVERLAY_OBSERVED = 1;
export const FUTURE_DAYS = 2;

type Band = { q: Float32Array[] };
type Fill = { top: Float32Array | null; bottom: Float32Array; style: string };

export class RidgeScene {
	year: Year;
	dense: Float32Array[];
	layout: Layout;
	horizon: Float32Array = new Float32Array(0);
	/** current, from and to forecast bands (dense) for each band row */
	bands: Band[] = [];
	from: Band[] = [];
	to: Band[] = [];
	issue = 0;

	constructor(layout: Layout, seed = 20261203) {
		this.year = makeYear(seed);
		this.dense = this.year.load.map((row) => {
			const out = new Float32Array(NS);
			densify(row, out);
			return out;
		});
		this.layout = layout;
		this.to = this.makeBands(0);
		this.from = this.to;
		this.bands = this.cloneBands(this.to);
	}

	setLayout(layout: Layout) {
		this.layout = layout;
	}

	private makeBands(issue: number): Band[] {
		const bands: Band[] = [];
		for (let d = DAYS - OVERLAY_OBSERVED; d < DAYS + FUTURE_DAYS; d++) {
			const lead = Math.max(0, d - (DAYS - 1));
			const f = makeForecast(this.year, d, lead, issue);
			const q = f.q.map((row) => {
				const out = new Float32Array(NS);
				densify(row, out);
				return out;
			});
			// the observed day: the band grows out of the observation over one hour after issue
			if (d <= DAYS - 1) {
				const now = NOW_HOUR * SAMPLES_PER_HOUR;
				anchorBand(q, this.dense[d][now], now, SAMPLES_PER_HOUR);
			}
			bands.push({ q });
		}
		return bands;
	}

	private cloneBands(b: Band[]): Band[] {
		return b.map((band) => ({ q: band.q.map((r) => new Float32Array(r)) }));
	}

	/** Issue a new forecast; the caller tweens with `blend`. */
	reissue() {
		this.issue += 1;
		this.from = this.cloneBands(this.bands);
		this.to = this.makeBands(this.issue);
	}

	blend(t: number) {
		const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
		for (let b = 0; b < this.bands.length; b++) {
			for (let k = 0; k < 5; k++) {
				const a = this.from[b].q[k];
				const z = this.to[b].q[k];
				const o = this.bands[b].q[k];
				for (let i = 0; i < NS; i++) o[i] = a[i] + (z[i] - a[i]) * e;
			}
		}
	}

	/** Perspective scale s for row index r (0 = nearest). Future rows (r ≥ DAYS) sit further apart. */
	scaleOf(r: number): number {
		const L = this.layout;
		if (r <= DAYS - 1) return Math.pow(L.depthRatio, 1 - r / (DAYS - 1));
		return 1 - L.futureGap * (r - (DAYS - 1));
	}

	geometry(r: number, drift: Drift) {
		const L = this.layout;
		const s = this.scaleOf(r);
		const ky = (L.farBase - L.nearBase) / (L.depthRatio - 1);
		const yv = L.farBase + ky + drift.dy;
		const kx = L.farHalfW * (1 + drift.persp);
		return {
			s,
			cx: L.w / 2 + drift.dx * (0.35 + 0.65 * Math.min(1, s / 2)),
			base: yv - ky * s,
			hw: kx * s,
			amp: L.ampRatio * ky * s
		};
	}

	/** Darkness of a row's fill (0 = paper, 1 = ink) from its nearness (0 far … 1 near). */
	darkness(near: number): number {
		const L = this.layout;
		const t = Math.min(1, Math.max(0, (near - L.darkFrom) / (L.darkTo - L.darkFrom)));
		return t * t * (3 - 2 * t);
	}

	/**
	 * Draw the scene. `reveal(r)` returns 0..1 for how far row r is assembled: the drawn share of
	 * its 24 hours (left to right), its fade-in and its settle into place.
	 */
	draw(
		ctx: CanvasRenderingContext2D,
		drift: Drift,
		reveal: (r: number) => number,
		bandAlpha: number
	) {
		const L = this.layout;
		const ncol = Math.ceil(L.w / L.step) + 1;
		if (this.horizon.length !== ncol) this.horizon = new Float32Array(ncol);
		const E = this.horizon;
		E.fill(-1e9);
		ctx.clearRect(0, 0, L.w, L.h);
		ctx.lineJoin = 'round';
		ctx.lineCap = 'butt';

		// Pass 1: floating horizon, near to far. Each row keeps only the part of its curve that
		// hangs below everything nearer. Fills: one polygon for the union of fully dark rows (top
		// of frame down to their envelope), one thin polygon per row in the paper/ink transition.
		const strokes: { path: Path2D; width: number; style: string }[] = [];
		const fills: Fill[] = [];
		let prev: Float32Array | null = null;
		let darkRevealMax = 0;
		let unionDone = false;
		for (let r = 0; r < DAYS; r++) {
			const rv = reveal(r);
			const g = this.geometry(r, drift);
			const near = Math.max(0, (g.s - 1) / (L.depthRatio - 1));
			const dark = this.darkness(near);
			if (!unionDone && dark < 0.999) {
				// first row that is no longer fully dark: close the dark union at the envelope so far
				unionDone = true;
				if (darkRevealMax > 0) fills.push({ top: null, bottom: new Float32Array(E), style: '#0b0b0b' });
			}
			const transitional = dark > 0.004 && dark < 0.999;
			if (transitional) prev = new Float32Array(E);
			if (rv > 0) {
				const settle = 1 - rv;
				const base = g.base - settle * settle * 26 * g.s;
				const dense = this.dense[r];
				const x0 = g.cx - g.hw;
				const span = 2 * g.hw;
				// short flanges before 00 h and after 24 h tie each curve back to its baseline, so
				// the row ends line up into one straight edge through the vanishing point
				const lead = span * FLANGE;
				const xa = x0 - lead;
				const xb = x0 + span + lead;
				const c0 = Math.max(0, Math.ceil(xa / L.step));
				const xEnd = xa + (xb - xa) * Math.min(1, rv * 1.15);
				const c1 = Math.min(ncol - 1, Math.floor(Math.min(xEnd, xb) / L.step));
				if (dark >= 0.999) darkRevealMax = Math.max(darkRevealMax, rv);
				if (c1 >= c0) {
					const path = new Path2D();
					let pen = false;
					for (let c = c0; c <= c1; c++) {
						const x = c * L.step;
						let p: number;
						if (x < x0) p = dense[0] * smoothstep((x - xa) / lead);
						else if (x > x0 + span) p = dense[NS - 1] * smoothstep((xb - x) / lead);
						else {
							const u = ((x - x0) / span) * (NS - 1);
							const i = Math.min(NS - 2, Math.max(0, Math.floor(u)));
							p = dense[i] + (dense[i + 1] - dense[i]) * (u - i);
						}
						const y = base + g.amp * p;
						if (y > E[c] + 0.15) {
							if (y > -4 && y < L.h + 4) {
								if (!pen) {
									path.moveTo(x, y);
									pen = true;
								} else path.lineTo(x, y);
							} else pen = false;
							E[c] = y;
						} else pen = false;
					}
					const a = Math.min(1, rv * 1.6);
					// ink lines on paper become graphite highlights on the dark near rows
					const lum = Math.round(dark < 0.5 ? 11 + 60 * dark : 41 + 96 * (dark - 0.5) * 2);
					strokes.push({
						path,
						width: L.farStroke + (L.nearStroke - L.farStroke) * Math.pow(near, 1.2),
						style: `rgba(${lum},${lum},${lum - 1},${(0.92 * a).toFixed(3)})`
					});
				}
			}
			if (transitional && rv > 0 && prev) {
				const v = Math.round(237 - 226 * dark);
				fills.push({
					top: prev,
					bottom: new Float32Array(E),
					style: `rgba(${v},${v + 1},${v - 1},${Math.min(1, rv * 1.6).toFixed(3)})`
				});
			}
		}

		// Pass 2: tones first, then all lines on top.
		for (const f of fills) this.fillBetween(ctx, f, ncol);
		for (const s of strokes) {
			ctx.lineWidth = s.width;
			ctx.strokeStyle = s.style;
			ctx.stroke(s.path);
		}

		if (bandAlpha > 0) {
			this.drawBands(ctx, drift, bandAlpha);
			this.drawAxis(ctx, drift, bandAlpha);
		}
	}

	/** Small hour axis under the farthest forecast row. */
	private drawAxis(ctx: CanvasRenderingContext2D, drift: Drift, alpha: number) {
		const r = DAYS + FUTURE_DAYS - 1;
		const g = this.geometry(r, drift);
		const q = this.bands[this.bands.length - 1].q[4];
		let low = 0;
		for (let i = 0; i < NS; i++) low = Math.max(low, q[i]);
		const y = Math.min(this.layout.h - 22, g.base + g.amp * low + 14);
		const x0 = g.cx - g.hw;
		ctx.save();
		ctx.globalAlpha = alpha;
		ctx.strokeStyle = 'rgba(11,11,11,0.55)';
		ctx.lineWidth = 0.5;
		ctx.beginPath();
		ctx.moveTo(x0, y + 0.25);
		ctx.lineTo(x0 + 2 * g.hw, y + 0.25);
		for (let h = 0; h <= 24; h += 6) {
			const x = Math.round(x0 + (h / 24) * 2 * g.hw) + 0.25;
			ctx.moveTo(x, y);
			ctx.lineTo(x, y + 4);
		}
		ctx.stroke();
		ctx.fillStyle = '#4a4a48';
		ctx.font = `400 ${this.layout.w < 700 ? 10 : 11}px "IBM Plex Mono", ui-monospace, monospace`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'top';
		for (let h = 0; h <= 24; h += 6) {
			const x = x0 + (h / 24) * 2 * g.hw;
			ctx.fillText(h === 24 ? '24 h' : String(h).padStart(2, '0'), h === 24 ? x + 8 : x, y + 7);
		}
		ctx.restore();
	}

	private fillBetween(ctx: CanvasRenderingContext2D, f: Fill, ncol: number) {
		const L = this.layout;
		const topAt = (c: number) => (f.top ? Math.max(-4, f.top[c]) : -4);
		ctx.beginPath();
		let runStart = -1;
		const closeRun = (end: number) => {
			for (let c = end; c >= runStart; c--) ctx.lineTo(c * L.step, topAt(c));
			ctx.closePath();
			runStart = -1;
		};
		for (let c = 0; c < ncol; c++) {
			const b = Math.min(L.h + 4, f.bottom[c]);
			if (b > topAt(c) + 0.05) {
				if (runStart < 0) {
					ctx.moveTo(c * L.step, b);
					runStart = c;
				} else ctx.lineTo(c * L.step, b);
			} else if (runStart >= 0) closeRun(c - 1);
		}
		if (runStart >= 0) closeRun(ncol - 1);
		ctx.fillStyle = f.style;
		ctx.fill();
	}

	private drawBands(ctx: CanvasRenderingContext2D, drift: Drift, alpha: number) {
		const FL = 8; // samples per flange
		for (let b = 0; b < this.bands.length; b++) {
			const r = DAYS - OVERLAY_OBSERVED + b;
			const observed = r <= DAYS - 1;
			const g = this.geometry(r, drift);
			const q = this.bands[b].q;
			const x0 = g.cx - g.hw;
			const span = 2 * g.hw;
			const lead = span * FLANGE;
			// Sample the band like the rows: the same flanges outside 00–24 h tie every quantile back
			// to the baseline, so the band ends sit on the object's perspective edge. On the observed
			// day the band starts at the issue hour (no left flange) and opens out of the observation.
			const xs: number[] = [];
			const ps: number[][] = [[], [], [], [], []];
			const push = (x: number, p: (k: number) => number) => {
				xs.push(x);
				for (let k = 0; k < 5; k++) ps[k].push(p(k));
			};
			if (!observed) {
				for (let j = 0; j < FL; j++) {
					const f = smoothstep(j / FL);
					push(x0 - lead + (j / FL) * lead, (k) => q[k][0] * f);
				}
			}
			const i0 = observed ? NOW_HOUR * SAMPLES_PER_HOUR : 0;
			for (let i = i0; i < NS; i++) push(x0 + (i / (NS - 1)) * span, (k) => q[k][i]);
			for (let j = 1; j <= FL; j++) {
				const f = smoothstep(1 - j / FL);
				push(x0 + span + (j / FL) * lead, (k) => q[k][NS - 1] * f);
			}
			const y = (k: number, i: number) => g.base + g.amp * ps[k][i];
			const n = xs.length;
			const fill = (lo: number, hi: number, a: number) => {
				ctx.beginPath();
				for (let i = 0; i < n; i++) ctx.lineTo(xs[i], y(lo, i));
				for (let i = n - 1; i >= 0; i--) ctx.lineTo(xs[i], y(hi, i));
				ctx.closePath();
				ctx.fillStyle = `rgba(180,96,47,${(a * alpha).toFixed(3)})`;
				ctx.fill();
			};
			fill(0, 4, 0.15);
			fill(1, 3, 0.3);
			ctx.beginPath();
			for (let i = 0; i < n; i++) ctx.lineTo(xs[i], y(2, i));
			ctx.lineWidth = 1;
			ctx.strokeStyle = `rgba(180,96,47,${(0.6 * alpha).toFixed(3)})`;
			ctx.stroke();
			if (observed) {
				// issue time: one ink hairline across the observed curve
				const xn = Math.round(xs[0]) + 0.25;
				const yn = y(2, 0);
				ctx.beginPath();
				ctx.moveTo(xn, yn - 9);
				ctx.lineTo(xn, yn + 9);
				ctx.lineWidth = 0.5;
				ctx.strokeStyle = `rgba(11,11,11,${(0.85 * alpha).toFixed(3)})`;
				ctx.stroke();
			}
		}
	}
}
