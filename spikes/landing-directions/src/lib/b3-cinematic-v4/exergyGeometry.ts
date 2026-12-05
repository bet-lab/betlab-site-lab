// Direction B3 v4 — geometry of the exergy band as one bundle of strands (no Svelte, so the same
// code draws the page and can be measured offline over every footage frame).
//
// The band leaves the stack's mouth as a bundle 40 px wide (the bore). Side by side inside it run
// the shares that will leave later and the share that stays to the top. At a station the outermost
// strand on one side peels away: below the station it is part of the bundle (its outer edge is the
// bundle's edge), at the station it leaves along the bundle's own direction, so the crotch opens
// from an angle of zero, and it turns out and up to a fixed heading, rising all the way. The rest
// of the bundle keeps its width (bundle before = bundle after + strand) and eases back onto the
// plume's centreline a little higher up. Everything is one outline: one fill, no seams, no overlap.
// Values (shares) are illustrative.
import { FPS, FRAMES, HC, off as offAA } from './steamTrack.js';
import { offAB, offBA, offBB } from './steamTrackVariants.js';
import { rim } from './steamRim.js';

export type P = readonly [number, number];

/** Display options (read from the page address; unknown values fall back to the defaults). */
export type Variant = {
	/** Branch layout: a — all three rise to the right; b — split to both sides, all rising. */
	fan: 'a' | 'b';
	/** A hairline on the outer silhouette only. */
	edge: boolean;
	/** The remaining share beside the bundle after each station (66 · 44 · 26 · 10 %). */
	ticks: boolean;
	/** Colour: a — amber ladder; b — hotter, near-white core with a strong glow. */
	heat: 'a' | 'b';
	/** Foot: a — straight out of the bore, easing into the plume over 80 px; b — follows the plume from the rim. */
	mouth: 'a' | 'b';
	/** Following: a — smoothed with a speed limit; b — closer to the steam, no limit. */
	track: 'a' | 'b';
};

export const DEFAULT: Variant = { fan: 'b', edge: false, ticks: false, heat: 'a', mouth: 'a', track: 'a' };

export function parseVariant(search: string): Variant {
	const q = new URLSearchParams(search);
	const ab = (k: string, d: 'a' | 'b') => (q.get(k) === 'a' ? 'a' : q.get(k) === 'b' ? 'b' : d);
	const bit = (k: string, d: boolean) => (q.get(k) === '1' ? true : q.get(k) === '0' ? false : d);
	return {
		fan: ab('fan', DEFAULT.fan),
		edge: bit('edge', DEFAULT.edge),
		ticks: bit('ticks', DEFAULT.ticks),
		heat: ab('heat', DEFAULT.heat),
		mouth: ab('mouth', DEFAULT.mouth),
		track: ab('track', DEFAULT.track)
	};
}

export type Station = {
	/** Height of the crotch above the rim, as a fraction of the band's height. */
	s: number;
	side: 1 | -1;
	/** Share of the outlet exergy this strand carries away. */
	drop: number;
	/** Final heading, degrees above the horizontal (away from the bundle). */
	rise: number;
	/** Where the strand ends, relative to its crotch (clip px, x to the right, y down). */
	end: readonly [number, number];
	label: string;
	pct: string;
};

export type Layout = { top: number; stations: readonly Station[] };

const ST = {
	mix: { drop: 0.34, label: 'Mixing with air', pct: '−34 %' },
	dil: { drop: 0.22, label: 'Dilution', pct: '−22 %' },
	cool: { drop: 0.18, label: 'Cooling to ambient', pct: '−18 %' }
} as const;

/** Where the strands go, per layout and screen (phones show a narrower slice of the clip). */
export function layoutFor(fan: Variant['fan'], phone: boolean): Layout {
	if (fan === 'a')
		return phone
			? {
					top: 370,
					stations: [
						{ ...ST.mix, s: 0.16, side: 1, rise: 40, end: [56, -60] },
						{ ...ST.dil, s: 0.42, side: 1, rise: 50, end: [36, -62] },
						{ ...ST.cool, s: 0.66, side: 1, rise: 56, end: [22, -63] }
					]
				}
			: {
					top: 440,
					stations: [
						{ ...ST.mix, s: 0.14, side: 1, rise: 30, end: [143, -98] },
						{ ...ST.dil, s: 0.3, side: 1, rise: 28, end: [90, -76] },
						{ ...ST.cool, s: 0.6, side: 1, rise: 42, end: [61, -79] }
					]
				};
	return phone
		? {
				top: 370,
				stations: [
					{ ...ST.mix, s: 0.2, side: 1, rise: 36, end: [62, -52] },
					{ ...ST.dil, s: 0.46, side: -1, rise: 34, end: [-58, -78] },
					{ ...ST.cool, s: 0.72, side: -1, rise: 40, end: [-55, -67] }
				]
			}
		: {
				top: 440,
				stations: [
					{ ...ST.mix, s: 0.2, side: 1, rise: 30, end: [135, -108] },
					{ ...ST.dil, s: 0.46, side: -1, rise: 30, end: [-97, -115] },
					{ ...ST.cool, s: 0.72, side: -1, rise: 36, end: [-117, -112] }
				]
			};
}

/** Bore at the mouth: the stack measures 41.5 px; the band sits just inside its walls. */
export const W0 = 40;
/** The last 16 % of the outlet thins away over the top of the band (it ends at 10 %). */
const TAPER = { from: 0.86, drop: 0.16 };
/** After a strand leaves, the rest of the bundle waits this long, then eases back to the centreline. */
const RECENTRE = { wait: 40, over: 110 };

const OFFS = { aa: offAA, ab: offAB, ba: offBA, bb: offBB } as const;

export type TrackState = {
	mx: number;
	my: number;
	off: readonly number[];
	free: boolean;
	/** Extra rounding of the centreline along height (Gaussian sigma, px). */
	round: number;
};

/** Track state at footage time t: rim (x, y) and the centreline offsets, linearly between frames. */
export function trackAt(t: number, v: Pick<Variant, 'mouth' | 'track'>): TrackState {
	const o = OFFS[`${v.track}${v.mouth}`];
	const x = (((t * FPS) % FRAMES) + FRAMES) % FRAMES;
	const i = Math.floor(x);
	const j = (i + 1) % FRAMES;
	const k = x - i;
	const lerp = (a: number, b: number) => a + (b - a) * k;
	return {
		// The rim as it shows in the picture (steamRim.ts), not the body-matched estimate.
		mx: lerp(rim[i][0], rim[j][0]),
		my: lerp(rim[i][1], rim[j][1]),
		off: HC.map((_, n) => lerp(o[i][n], o[j][n])),
		free: v.mouth === 'b',
		round: (v.track === 'a' ? 10 : 6) + (v.mouth === 'b' ? 6 : 0)
	};
}

/** Centreline x offset and slope at height hh (cubic Hermite through the samples, Catmull–Rom slopes). */
export function xAt(o: readonly number[], hh: number, free: boolean): [number, number] {
	const n = HC.length - 1;
	if (hh <= 0) {
		const m = free ? (o[1] - o[0]) / (HC[1] - HC[0]) : 0;
		return [o[0] + m * hh, m];
	}
	let i = 0;
	while (i < n - 1 && hh > HC[i + 1]) i++;
	const h0 = HC[i];
	const h1 = HC[i + 1];
	const d = h1 - h0;
	const slope = (k: number) =>
		k <= 0
			? free
				? (o[1] - o[0]) / (HC[1] - HC[0])
				: 0 // the band leaves the mouth straight up
			: k >= n
				? (o[n] - o[n - 1]) / (HC[n] - HC[n - 1])
				: (o[k + 1] - o[k - 1]) / (HC[k + 1] - HC[k - 1]);
	const m0 = slope(i) * d;
	const m1 = slope(i + 1) * d;
	const u = Math.min(1, Math.max(0, (hh - h0) / d));
	const u2 = u * u;
	const u3 = u2 * u;
	const x = (2 * u3 - 3 * u2 + 1) * o[i] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * o[i + 1] + (u3 - u2) * m1;
	const dx = ((6 * u2 - 6 * u) * o[i] + (3 * u2 - 4 * u + 1) * m0 + (-6 * u2 + 6 * u) * o[i + 1] + (3 * u2 - 2 * u) * m1) / d;
	return [x, dx];
}

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export type Sample = {
	/** Height above the rim. */
	h: number;
	/** Centreline point and unit normal (pointing right). */
	p: P;
	n: P;
	/** Heading of the centreline, radians above the +x axis (π/2 = straight up). */
	phi: number;
	/** Bundle edges as offsets along the normal (left, right). */
	lo: number;
	hi: number;
};

export type Strand = {
	station: Station;
	/** Crotch height and the centreline of the strand (start = crotch), its headings and arc lengths. */
	hb: number;
	width: number;
	c: P[];
	phi: number[];
	s: number[];
	/** Outer and inner edges, same indexing as c. */
	outer: P[];
	inner: P[];
	/** Where the full strand ends, and its heading there. */
	end: P;
	endPhi: number;
	/** Length from the crotch over which the gap to the bundle is still under 2 px. */
	cusp: number;
};

export type Fade = {
	/** Region of the strand to fade, and the gradient's line (transparent at `to`). */
	poly: P[];
	from: P;
	to: P;
};

export type Geometry = {
	top: number;
	/** Bundle samples (full height, for labels and measurements). */
	samples: Sample[];
	strands: Strand[];
	/** The whole silhouette as one open polyline: up the left side, across the top, down the right side. */
	outline: P[];
	/** The silhouette for the optional hairline, broken where a crotch is still narrower than 2 px. */
	edge: P[][];
	/** Fades multiplied into the fill: each strand's end, and the growing front. */
	fades: Fade[];
	/** The lower bundle (below the first station): centre strip and a wider halo, as polygons. */
	core: P[];
	glow: P[];
	coreTop: number;
};

const add = (p: P, n: P, k: number): P => [p[0] + n[0] * k, p[1] + n[1] * k];

/** Remaining width of the bundle at height h, as offsets (lo, hi) from the centreline. */
function edgesAt(h: number, top: number, st: readonly { hb: number; side: 1 | -1; w: number }[]): [number, number] {
	let lo = -W0 / 2;
	let hi = W0 / 2;
	for (const x of st) {
		if (h < x.hb) continue;
		if (x.side > 0) hi -= x.w;
		else lo += x.w;
		const e = smooth((h - x.hb - RECENTRE.wait) / RECENTRE.over) * (x.w / 2) * x.side;
		lo += e;
		hi += e;
	}
	const t = smooth((h / top - TAPER.from) / (1 - TAPER.from)) * TAPER.drop * W0;
	return [lo + t / 2, hi - t / 2];
}

/**
 * The band at one footage state. `grow` is how far the flow has advanced from the mouth (clip px
 * along the flow; Infinity = complete). Every strand is cut at that distance.
 */
export function build(state: TrackState, layout: Layout, grow = Infinity, coreW = 0.34, glowW = 1.5): Geometry {
	const { mx, my, off: o, free } = state;
	const top = layout.top;
	const st = layout.stations.map((x) => ({ hb: x.s * top, side: x.side, w: W0 * x.drop, x }));

	// The centreline, rounded once more along height (Gaussian, sigma `round` px) so the bundle
	// never bends tighter than its own width can follow. Mirrored below the rim: evenly when the band
	// leaves straight up (keeps the zero slope), oddly when it follows the plume from the rim.
	const STEP = 2;
	const H0 = -48;
	const n = Math.ceil((top + 96) / STEP);
	const raw = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		const h = H0 + i * STEP;
		raw[i] = h >= 0 ? xAt(o, h, free)[0] : free ? 2 * o[0] - xAt(o, -h, free)[0] : xAt(o, -h, free)[0];
	}
	const r = Math.ceil((3 * state.round) / STEP);
	const ker = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-(((i - r) * STEP) ** 2) / (2 * state.round ** 2)));
	const kSum = ker.reduce((a, b) => a + b, 0);
	const X = new Float64Array(n);
	for (let i = 0; i < n; i++) {
		let a = 0;
		for (let j = -r; j <= r; j++) a += raw[Math.min(n - 1, Math.max(0, i + j))] * ker[j + r];
		X[i] = a / kSum;
	}
	const base = X[-H0 / STEP];
	const lineAt = (h: number): [number, number] => {
		const u = Math.min(n - 2, Math.max(0, (h - H0) / STEP));
		const i = Math.floor(u);
		const k = u - i;
		// The rim stays on the mouth: the rounding's pull on it is taken out over the first 3 sigma.
		const pin = 1 - smooth(h / (3 * state.round));
		const x = X[i] + (X[i + 1] - X[i]) * k - base * pin;
		const d0 = (X[Math.min(n - 1, i + 1)] - X[Math.max(0, i - 1)]) / (2 * STEP);
		const d1 = (X[Math.min(n - 1, i + 2)] - X[i]) / (2 * STEP);
		return [x, d0 + (d1 - d0) * k];
	};

	const sampleAt = (h: number, before = false): Sample => {
		const [x, dx] = lineAt(h);
		// Where the band follows the plume from the rim it leaves the mouth at a slant. Its sections are
		// then level at the rim (the foot spans the bore, not more) and turn square to the flow over the
		// first 48 px; a section square to a slanted flow would reach past the stack's walls.
		const u = Math.min(1, Math.max(0, h / 48));
		const dn = free ? dx * u * u * (3 - 2 * u) : dx;
		const len = Math.hypot(1, dn);
		const [lo, hi] = edgesAt(before ? h - 1e-6 : h, top, st);
		return { h, p: [mx + x, my - h], n: [1 / len, dn / len], phi: Math.atan2(1, dx), lo, hi };
	};

	// Bundle samples every 4 px from just under the rim (hidden by the stack's wall) to the top.
	const grid: number[] = [];
	for (let h = -10; h < top; h += 4) grid.push(h);
	// Around each crotch the bundle is sampled every 2 px over the strand's leaving stretch.
	const dense = st.flatMap((x) => Array.from({ length: 27 }, (_, i) => x.hb + 2 * i));
	const hs = [...grid.filter((h) => !st.some((x) => h > x.hb - 2 && h < x.hb + 54)), ...dense, top]
		.filter((h) => h <= top)
		.sort((a, b) => a - b);
	const samples = hs.map((h) => sampleAt(h));

	// Strands, in two parts. Leaving: for the first stretch the strand is placed against what remains
	// of the bundle — its inner edge on the bundle's edge plus a gap that grows from zero with zero
	// slope (gap = G·(a/A)², a measured up the bundle), so the crotch opens from an angle of zero and
	// can never close again however the bundle bends. Away: from there it turns (ease-out) to its own
	// heading in the frame and runs straight, rising, to its end.
	const strands: Strand[] = st.map(({ hb, side, w, x }) => {
		const A = Math.min(40, Math.max(26, 0.23 * Math.hypot(x.end[0], x.end[1])));
		const G = 0.4 * A;
		const target = side > 0 ? (x.rise * Math.PI) / 180 : Math.PI - (x.rise * Math.PI) / 180;
		const c: P[] = [];
		for (let a = 0; a <= A + 1e-6; a += 2) {
			const sm = sampleAt(hb + a);
			const e = side > 0 ? sm.hi : sm.lo;
			c.push(add(sm.p, sm.n, e + side * (w / 2 + G * (a / A) ** 2)));
		}
		const s = [0];
		for (let i = 1; i < c.length; i++) s.push(s[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
		const head = (i: number) => {
			const j = Math.min(c.length - 1, Math.max(1, i));
			return Math.atan2(-(c[j][1] - c[j - 1][1]), c[j][0] - c[j - 1][0]);
		};
		const phi = c.map((_, i) => (i === 0 ? sampleAt(hb).phi : (head(i) + head(i + 1)) / 2));
		phi[phi.length - 1] = head(c.length - 1);
		// Away: a cubic from where the leaving stretch ends (its heading) to the strand's end, which sits
		// at a fixed offset from the crotch (so the end travels with the crotch and does not swing on
		// the bundle's small turns), arriving at its own rising heading.
		const f1 = phi[phi.length - 1];
		const P1 = c[c.length - 1];
		const E: P = [c[0][0] + x.end[0], c[0][1] + x.end[1]];
		const dist = Math.hypot(E[0] - P1[0], E[1] - P1[1]);
		const C1: P = [P1[0] + 0.42 * dist * Math.cos(f1), P1[1] - 0.42 * dist * Math.sin(f1)];
		const C2: P = [E[0] - 0.42 * dist * Math.cos(target), E[1] + 0.42 * dist * Math.sin(target)];
		const N = Math.max(12, Math.ceil(dist / 3));
		for (let i = 1; i <= N; i++) {
			const u = i / N;
			const v = 1 - u;
			const q: P = [
				v * v * v * P1[0] + 3 * v * v * u * C1[0] + 3 * v * u * u * C2[0] + u * u * u * E[0],
				v * v * v * P1[1] + 3 * v * v * u * C1[1] + 3 * v * u * u * C2[1] + u * u * u * E[1]
			];
			const dx = 3 * v * v * (C1[0] - P1[0]) + 6 * v * u * (C2[0] - C1[0]) + 3 * u * u * (E[0] - C2[0]);
			const dy = 3 * v * v * (C1[1] - P1[1]) + 6 * v * u * (C2[1] - C1[1]) + 3 * u * u * (E[1] - C2[1]);
			s.push(s[s.length - 1] + Math.hypot(q[0] - c[c.length - 1][0], q[1] - c[c.length - 1][1]));
			c.push(q);
			phi.push(Math.atan2(-dy, dx));
		}
		// Right of travel is (sin φ, cos φ) on screen; the outer edge is on the strand's own side.
		const nr = phi.map((f): P => [Math.sin(f), Math.cos(f)]);
		const outer = c.map((q, i) => add(q, nr[i], (side * w) / 2));
		const inner = c.map((q, i) => add(q, nr[i], (-side * w) / 2));
		const cusp = A * Math.sqrt(2 / G);
		return { station: x, hb, width: w, c, phi, s, outer, inner, end: c[c.length - 1], endPhi: phi[phi.length - 1], cusp };
	});

	// Cut a strand's polyline at arc length L (interpolating the last point).
	const cutAt = (pts: readonly P[], s: readonly number[], L: number): P[] => {
		if (L >= s[s.length - 1]) return [...pts];
		const out: P[] = [];
		for (let i = 0; i < pts.length; i++) {
			if (s[i] <= L) out.push(pts[i]);
			else {
				const k = (L - s[i - 1]) / (s[i] - s[i - 1]);
				out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]);
				break;
			}
		}
		return out;
	};

	// The silhouette. Each side is walked upward the same way: the bundle's edge up to a crotch on
	// that side, out along the strand's outer edge, across its end, back down its inner edge to the
	// crotch, and on up the edge of what remains. The right side is then reversed.
	const hTop = Math.min(top, grow);
	// `ink` marks the points the optional hairline follows: not where a strand's inner edge and the
	// bundle's edge are still closer than 2 px (the line would run into the crotch as a seam).
	const walk = (side: 1 | -1): { out: P[]; ink: boolean[] } => {
		const out: P[] = [];
		const ink: boolean[] = [];
		const edge = (sm: Sample) => add(sm.p, sm.n, side > 0 ? sm.hi : sm.lo);
		const push = (e: P, on = true) => {
			out.push(e);
			ink.push(on);
		};
		// On the inside of a bend tighter than the half width the offset edge would loop back on
		// itself; a point that steps backwards along the bundle is dropped (the edge creases instead).
		let last: P | null = null;
		let quiet = -Infinity;
		const keep = (sm: Sample, e: P) => {
			if (last && (e[0] - last[0]) * sm.n[1] - (e[1] - last[1]) * sm.n[0] < 0.25) return;
			push(e, sm.h > quiet);
			last = e;
		};
		for (const sm of samples) {
			if (sm.h > hTop) break;
			const k = strands.findIndex((q) => q.station.side === side && Math.abs(q.hb - sm.h) < 1e-9);
			if (k >= 0) {
				const q = strands[k];
				const L = grow - q.hb;
				const cusp = q.cusp;
				push(add(sm.p, sm.n, side > 0 ? sm.hi + q.width : sm.lo - q.width));
				if (L > 0) {
					for (const e of cutAt(q.outer, q.s, L).slice(1)) push(e);
					const inner = cutAt(q.inner, q.s, L);
					for (let i = inner.length - 1; i > 0; i--) push(inner[i], q.s[i] > cusp);
				}
				const e = edge(sm);
				push(e, false);
				last = e;
				quiet = sm.h + cusp;
				continue;
			}
			keep(sm, edge(sm));
		}
		if (hTop < top && hTop > samples[0].h) {
			const sm = sampleAt(hTop);
			push(edge(sm));
		}
		return { out, ink };
	};
	const L1 = walk(-1);
	const R1 = walk(1);
	const outline = [...L1.out, ...R1.out.reverse()];
	const inkAll = [...L1.ink, ...R1.ink.reverse()];
	const edgeRuns: P[][] = [];
	let run: P[] = [];
	outline.forEach((q, i) => {
		if (inkAll[i]) run.push(q);
		else if (run.length) {
			if (run.length > 1) edgeRuns.push(run);
			run = [];
		}
	});
	if (run.length > 1) edgeRuns.push(run);

	// Fades: each strand's end dissolves into the air (from 55 % of its length), the bundle's top over
	// its last 80 px, and whatever is still growing over its last 26 px.
	const fades: Fade[] = [];
	const FEATHER = 26;
	const ribbon = (pts: readonly P[], half: readonly number[], nrm: readonly P[]): P[] => [
		...pts.map((q, i) => add(q, nrm[i], -half[i])),
		...pts.map((q, i) => add(q, nrm[i], half[i])).reverse()
	];
	/** Fade the bundle from h0 (untouched) to hTo (gone); the region drawn reaches hPoly. */
	const bundleFade = (h0: number, hTo: number, hPoly: number) => {
		const sm = samples.filter((q) => q.h >= h0 && q.h <= hPoly + 4);
		if (sm.length < 2) return;
		const mid = sm.map((q) => add(q.p, q.n, (q.lo + q.hi) / 2));
		fades.push({
			poly: ribbon(mid, sm.map((q) => (q.hi - q.lo) / 2 + 1.5), sm.map((q) => q.n)),
			from: sampleAt(h0).p,
			to: sampleAt(hTo).p
		});
	};
	if (hTop > top - 80) bundleFade(top - 80, top, hTop);
	if (hTop < top) bundleFade(Math.max(-10, hTop - FEATHER), hTop, hTop);
	for (const q of strands) {
		const L = grow - q.hb;
		if (L <= 0) continue;
		const nr = q.phi.map((f): P => [Math.sin(f), Math.cos(f)]);
		const at = (L2: number): P => cutAt(q.c, q.s, L2).at(-1)!;
		/** Fade from s0 (untouched) to sTo (gone); the region drawn reaches sPoly. */
		const seg = (s0: number, sTo: number, sPoly: number) => {
			const idx = q.s.map((v, i) => (v >= s0 - 3 && v <= sPoly + 3 ? i : -1)).filter((i) => i >= 0);
			if (idx.length < 2) return;
			fades.push({
				poly: ribbon(idx.map((i) => q.c[i]), idx.map(() => q.width / 2 + 1.5), idx.map((i) => nr[i])),
				from: at(s0),
				to: at(sTo)
			});
		};
		const len = q.s.at(-1)!;
		if (L > 0.55 * len) seg(0.55 * len, len, Math.min(len, L));
		if (L < len) seg(Math.max(0, L - FEATHER), L, L);
	}

	// Core and halo: the lower bundle only, ending before the first station (so nothing glows
	// across a crotch).
	const coreTop = Math.max(0, Math.min(...st.map((x) => x.hb)) - 6);
	const low = samples.filter((q) => q.h <= coreTop);
	const strip = (k: number): P[] => [
		...low.map((q) => add(q.p, q.n, -k * (W0 / 2))),
		...low.map((q) => add(q.p, q.n, k * (W0 / 2))).reverse()
	];
	return { top, samples, strands, outline, edge: edgeRuns, fades, core: strip(coreW), glow: strip(glowW), coreTop };
}

/** Polyline → SVG path data (open). */
export const pathOf = (pts: readonly P[]) =>
	pts.length ? 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') : '';
/** Polygon → SVG points. */
export const pointsOf = (pts: readonly P[]) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
