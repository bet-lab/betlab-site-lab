// The dots that work in each place. Each one runs along a lane (a cubic Bézier in the place's
// space) on the place's own clock: once and stay (a sample that falls and rests), again and again
// (heat, water), or not at all (a dot that marks where something is, or a dot of a line that takes
// the light when a wave passes).
import { EYE, mulberry32, type Cloud, type Win } from './cloud.js';
import type { FlowData } from './gl.js';

type V3 = [number, number, number];
type RGBA = [number, number, number, number];

/** A wave of light crosses the net every WAVE seconds, four waves make a cycle. The window program
 *  in shaders.ts counts with the same number. */
export const WAVE = 2.6;
/** The focal length (CSS px) the sizes below were tuned at: a size of n / REF at distance 1 is n px. */
const REF = 1590;
const px = (n: number, z: number) => (n * z) / REF;

const AMBER: RGBA = [226, 176, 112, 235];
const COOL: RGBA = [140, 182, 214, 235];
const RED: [number, number, number] = [238, 64, 42];
const GREY: [number, number, number] = [136, 143, 152];

const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const plus = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];
const smoothstep = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const tone = (c: RGBA, a: number): RGBA => [c[0], c[1], c[2], Math.round(c[3] * a)];

/** How coarse the place around the working dots is: k is the plate's rows ÷ the rows of dots drawn,
 *  work the size of the working dots against the sizes written below (see grain.ts). */
export type Look = { k: number; work: number };

class Flow {
	private f: number[] = [];
	private c: number[] = [];
	count = 0;
	/** every size is multiplied by this */
	constructor(private scale = 1) {}
	/** t: start, duration, period, kind (see the flow program in shaders.ts) — k: random, size, wobble, colour curve */
	add(p0: V3, p1: V3, p2: V3, p3: V3, t: [number, number, number, number], k: [number, number, number, number], ca: RGBA, cb: RGBA) {
		this.f.push(...p0, ...p1, ...p2, ...p3, ...t, k[0], k[1] * this.scale, k[2], k[3]);
		this.c.push(...ca, ...cb);
		this.count++;
	}
	line(a: V3, b: V3, t: [number, number, number, number], k: [number, number, number, number], ca: RGBA, cb: RGBA) {
		this.add(a, mix(a, b, 1 / 3), mix(a, b, 2 / 3), b, t, k, ca, cb);
	}
	still(p: V3, size: number, col: RGBA, wobble: number, r: number) {
		this.add(p, p, p, p, [0, 1, 1, 2], [r, size, wobble, 1], col, col);
	}
	/** a dot that stays put and takes the light: `at` seconds into every `period`, for `hold` seconds, from `base` to `lit` */
	glow(p: V3, size: number, at: number, hold: number, period: number, base: RGBA, lit: RGBA) {
		this.add(p, p, p, p, [at, hold, period, 4], [0, size, 0, 1], base, lit);
	}
	data(): FlowData {
		return { count: this.count, f: Float32Array.from(this.f), c: Uint8Array.from(this.c) };
	}
}

const gauss = (rand: () => number) => {
	const u = Math.max(rand(), 1e-9);
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
};
/** The value below which a share p of a standard normal falls (Acklam's approximation). */
const probit = (p: number): number => {
	const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
	const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
	const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
	const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
	const lo = 0.02425;
	if (p < lo) {
		const q = Math.sqrt(-2 * Math.log(p));
		return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
	}
	if (p > 1 - lo) return -probit(1 - p);
	const q = p - 0.5, r = q * q;
	return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
};
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

// ---- 1 · samples ----------------------------------------------------------------------------------

/** How long the distribution takes to fill (s). */
export const FILL = 15;

/** Each time a window changes, a few samples leave it and fall into the water under the facade,
 *  where they stack by value: the reflection of the building becomes a distribution. */
export function samples(cloud: Cloud, wins: Win[], seed: number, o: { waterV: number; cols: number; peak: number }, look: Look): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow();
	// a coarser place gets a coarser pile: fewer columns of larger dots
	const coarse = Math.pow(look.k, 0.6);
	const cols = Math.round(o.cols / coarse);
	const zf = median(wins.map((w) => cloud.zAt((w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2)));
	const us = wins.map((w) => (w.u0 + w.u1) / 2);
	const left = cloud.at(Math.min(...us), 0.5, zf)[0], right = cloud.at(Math.max(...us), 0.5, zf)[0];
	const width = (right - left) * 1.1, cx = (left + right) / 2;
	const water = cloud.at(0.5, o.waterV, zf)[1];
	const pitch = width / cols;
	const sigma = cols * 0.15;
	const rows = (o.peak * width) / pitch;
	const total = Math.round(rows * sigma * 2.5066);

	// the values: an even spread through the bell, met in a random order (so the pile fills as a
	// distribution does, without the raggedness of a small sample)
	const values: number[] = [];
	for (let i = 0; i < total; i++) values.push(probit((i + 0.5) / total));
	for (let i = total - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[values[i], values[j]] = [values[j], values[i]];
	}
	const events: { t: number; win: Win }[] = [];
	for (const win of wins) for (let t = win.a; t < FILL - 2.4; t += win.b) events.push({ t, win });
	events.sort((a, b) => a.t - b.t);
	const each = total / events.length;
	const stack = new Map<number, number>();
	let owed = 0, next = 0;
	for (const e of events) {
		owed += each;
		const n = Math.floor(owed);
		owed -= n;
		for (let j = 0; j < n && next < total; j++) {
			const g = Math.max(-3.1, Math.min(3.1, values[next++]));
			const col = Math.round(g * sigma);
			const row = stack.get(col) ?? 0;
			stack.set(col, row + 1);
			const slot: V3 = [cx + (col + (rand() - 0.5) * 0.16) * pitch, water - (row + 0.9 + (rand() - 0.5) * 0.16) * pitch, zf];
			const from = cloud.at(e.win.u0 + rand() * (e.win.u1 - e.win.u0), e.win.v0 + rand() * (e.win.v1 - e.win.v0), zf - 0.02);
			const drop = from[1] - water;
			fl.add(
				from,
				plus(from, 0, -drop * 0.3, -0.05),
				[slot[0], water + drop * 0.22, zf - 0.05],
				slot,
				[e.t + j * 0.075 + rand() * 0.06, 1.5 + rand() * 0.8, 1, 1],
				[rand(), px(2.5 * coarse, zf - 0.9), 0, 1],
				[255, 232, 190, 255],
				[240, 190, 124, 255]
			);
		}
	}
	return fl.data();
}

// ---- 2 · the net ----------------------------------------------------------------------------------

/** A line of the net, in the plate's own coordinates: where it runs, when the light reaches its
 *  start (s after a wave begins) and how long the light takes to run its length. An arc crosses the
 *  air between two buildings; a straight line lies on the facade across the plaza. */
export type Line = { from: [number, number]; to: [number, number]; start: number; dur: number; arc: boolean };
export type Net = { lines: Line[] };

/** an arc from the building on the left · one floor to the next · the length of a floor · an arc to the right */
const IN = 0.9, FLOOR = 0.17, ALONG = 0.95, OUT = 0.9;

/** The buildings round the plaza are the nodes of one net. Its lines glow evenly: arcs join building
 *  to building, and on the facade across the plaza a line runs along every floor with risers between
 *  them. In every wave the light leaves the building on the left, comes down the facade floor by
 *  floor and along each floor, and goes on to the building on the right; the rooms it passes take a
 *  new state, and the windows on the right answer. Writes, for each window, when a wave reaches it
 *  (a) and in which of the four waves it is lit (b). `wins` holds the facade's windows first (row by
 *  row), then the others. */
export function wire(wins: Win[], l: { cols: number; rows: number; x0: number; dx: number; y0: number; dy: number }, seed: number): Net {
	const rand = mulberry32(seed);
	const { cols, rows } = l;
	const sides = wins.map((w, i) => ({ i, u: (w.u0 + w.u1) / 2, v: (w.v0 + w.v1) / 2 })).filter((x) => x.i >= cols * rows);
	const left = sides.filter((x) => x.u < 0.33).sort((a, b) => b.u - a.u), right = sides.filter((x) => x.u > 0.67).sort((a, b) => a.u - b.u);
	// the facade's grid: a line under the roof and under every floor, a riser at each end and in the middle
	const xl = l.x0 - l.dx / 2, xr = l.x0 + (cols - 0.5) * l.dx;
	const floor = (r: number) => l.y0 + (r - 0.5) * l.dy;
	const lines: Line[] = [];
	for (let r = 0; r <= rows; r++) lines.push({ from: [xl, floor(r)], to: [xr, floor(r)], start: IN + r * FLOOR, dur: ALONG, arc: false });
	for (const k of [0, 0.5, 1]) {
		const u = xl + (xr - xl) * k;
		lines.push({ from: [u, floor(0)], to: [u, floor(rows)], start: IN + k * ALONG, dur: rows * FLOOR, arc: false });
	}
	// arcs: three from windows of the building on the left to the near riser, three from the far riser
	// to windows of the building on the right, each meeting the riser at a floor of about its own height
	const pick = <T,>(xs: T[], n: number) => Array.from({ length: n }, (_, i) => xs[Math.min(xs.length - 1, Math.round((i * (xs.length - 1)) / Math.max(1, n - 1)))]);
	const srcs = left.filter((x) => x.u > 0.14 && x.v > 0.25 && x.v < 0.55).slice(0, 3).sort((a, b) => a.v - b.v);
	const dsts = pick(right.filter((x) => x.u < 0.84), 3).sort((a, b) => a.v - b.v);
	srcs.forEach((x, i) => lines.push({ from: [x.u, x.v], to: [xl, floor(2 * i)], start: 0, dur: IN + 2 * i * FLOOR, arc: true }));
	const leave = [2, 3, 4].map((r) => Math.min(rows, r));
	dsts.forEach((x, i) => lines.push({ from: [xr, floor(leave[i])], to: [x.u, x.v], start: IN + leave[i] * FLOOR + ALONG, dur: OUT, arc: true }));

	const end = IN + 3 * FLOOR + ALONG + OUT;
	wins.forEach((w, i) => {
		w.b = 0;
		if (i < cols * rows) {
			const c = i % cols, r = Math.floor(i / cols);
			w.a = IN + (r + 0.5) * FLOOR + ((c + 0.5) / cols) * ALONG;
		} else w.a = (w.u0 + w.u1) / 2 < 0.5 ? 0 : end;
	});
	for (let k = 0; k < 4; k++) {
		// the rooms of the facade take a new pattern with each wave, as do the windows that answer
		for (let i = 0; i < cols * rows; i++) if (rand() < 0.5) wins[i].b |= 1 << k;
		for (const x of right) if (rand() < 0.5) wins[x.i].b |= 1 << k;
		for (const x of left) if (rand() < 0.4) wins[x.i].b |= 1 << k;
		for (const x of srcs) wins[x.i].b |= 1 << k;
		for (const x of dsts) wins[x.i].b |= 1 << k;
	}
	return { lines };
}

/** The lines of the net as even rows of dots: each dot takes the light when the wave passes it and
 *  holds it for a while, so that a line lights along its length and then glows as a whole. A small
 *  view draws its working dots larger than their place (see `sizeK` in engine.ts): `small` says by
 *  how much, so that the rows stay rows of dots there. */
export function signals(cloud: Cloud, wins: Win[], net: Net, cells: number, look: Look, small = 1): FlowData {
	const fl = new Flow(look.work);
	// the facade is flat: its lines lie on one plane, a little in front of the glass
	const zf = median(wins.slice(0, cells).map((w) => cloud.zAt((w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2))) - 0.04;
	const BASE: RGBA = [150, 188, 228, 112], LIT: RGBA = [230, 242, 255, 255];
	/** the diameter of a dot of the net, and how far forward the camera stands when the net is at work */
	const DOT = 2.5 / Math.sqrt(small), CAM = 1.2;
	for (const l of net.lines) {
		let a: V3, b: V3, p1: V3, p2: V3;
		if (l.arc) {
			const onFacade = (u: number) => u > 0.335 && u < 0.665;
			a = onFacade(l.from[0]) ? cloud.at(l.from[0], l.from[1], zf) : plus(cloud.at(l.from[0], l.from[1]), 0, 0, -0.04);
			b = onFacade(l.to[0]) ? cloud.at(l.to[0], l.to[1], zf) : plus(cloud.at(l.to[0], l.to[1]), 0, 0, -0.04);
			// a low arc: it rises with the distance it crosses
			const lift = 0.2 * Math.abs(b[0] - a[0]) + 0.03;
			p1 = plus(mix(a, b, 0.3), 0, lift, 0);
			p2 = plus(mix(a, b, 0.7), 0, lift, 0);
		} else {
			a = cloud.at(l.from[0], l.from[1], zf);
			b = cloud.at(l.to[0], l.to[1], zf);
			p1 = mix(a, b, 1 / 3);
			p2 = mix(a, b, 2 / 3);
		}
		const at = (e: number): V3 => {
			const v = 1 - e;
			return [0, 1, 2].map((i) => v * v * v * a[i] + 3 * v * v * e * p1[i] + 3 * v * e * e * p2[i] + e * e * e * b[i]) as V3;
		};
		// dots of one size at one pitch as the camera sees them, whatever the line's length and depth
		const seen = (p: V3): [number, number] => [p[0] / (p[2] - CAM), p[1] / (p[2] - CAM)];
		let len = 0, prev = seen(a);
		const cum = [0];
		for (let i = 1; i <= 64; i++) {
			const q = seen(at(i / 64));
			len += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
			cum.push(len);
			prev = q;
		}
		const n = Math.max(2, Math.round((len * REF) / (DOT * look.work * 1.9 * small)));
		let seg = 0;
		for (let i = 0; i <= n; i++) {
			const want = (i / n) * len;
			while (seg < 63 && cum[seg + 1] < want) seg++;
			const e = (seg + (want - cum[seg]) / Math.max(1e-9, cum[seg + 1] - cum[seg])) / 64;
			const p = at(e);
			fl.glow(p, px(DOT, p[2] - CAM), l.start + e * l.dur, 0.75, WAVE, BASE, LIT);
		}
	}
	return fl.data();
}

// ---- 3 · heat -------------------------------------------------------------------------------------

/** Heat leaves the rooftop plant in three grades. Every dot that leaves keeps rising: the count
 *  stays, the red thins to grey. The hotter the source, the longer its red lasts. */
export function heat(cloud: Cloud, seed: number, look: Look): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow(look.work);
	const plume = (src: () => V3, n: number, grade: number, curve: number, reach: [number, number], spread: number, bend?: V3) => {
		const from: RGBA = [
			Math.round(GREY[0] + (RED[0] - GREY[0]) * grade),
			Math.round(GREY[1] + (RED[1] - GREY[1]) * grade),
			Math.round(GREY[2] + (RED[2] - GREY[2]) * grade),
			255
		];
		for (let i = 0; i < n; i++) {
			const p0 = src();
			const k = 0.75 + rand() * 0.5;
			const end = plus(p0, reach[0] * k + gauss(rand) * spread, reach[1] * k + gauss(rand) * spread * 0.55, gauss(rand) * spread);
			const p1 = bend ? plus(p0, bend[0], bend[1], bend[2]) : plus(p0, 0.01, reach[1] * 0.42, 0);
			const p2 = mix(plus(p0, reach[0] * 0.3, reach[1] * 0.85, 0), end, 0.4);
			const dur = 5.2 + rand() * 2.6;
			fl.add(p0, p1, p2, end, [rand() * dur, dur, dur, 3], [rand(), px(2.4, p0[2]), 0.011, curve], from, [GREY[0], GREY[1], GREY[2], 52]);
		}
	};
	// the boiler flue: the hottest, a thin column the wind bends
	const cap = cloud.at(0.5, 0.262, 1.9);
	plume(() => plus(cap, gauss(rand) * 0.012, rand() * 0.01, gauss(rand) * 0.012), 3000, 1, 1.5, [0.62, 0.3], 0.07);
	// the heat pumps' fans
	const fans: [number, number, number][] = [
		[0.168, 0.5, 1.35],
		[0.216, 0.498, 1.42],
		[0.258, 0.514, 1.6],
		[0.288, 0.517, 1.74],
		[0.313, 0.526, 1.9],
		[0.333, 0.53, 2.0]
	];
	for (const [u, v, z] of fans) {
		const c = cloud.at(u, v, z);
		plume(() => plus(c, gauss(rand) * 0.016, 0, gauss(rand) * 0.016), 900, 0.7, 0.9, [0.3, 0.26], 0.035);
	}
	// the air handler's exhaust: lukewarm, grey almost at once
	plume(() => cloud.at(0.66 + rand() * 0.036, 0.645 + rand() * 0.11, 1.72), 3200, 0.46, 0.5, [0.26, 0.4], 0.045, [-0.1, 0.03, 0]);
	return fl.data();
}

// ---- 4 · ground -----------------------------------------------------------------------------------

/** Under the lawn, seen as a section: a warm main and a cold main link the buildings, many short,
 *  fine boreholes keep warmth in one part of the ground and coolness in another, a tank holds both
 *  in layers. `sx` tightens the layout for a phone view. */
export function ground(cloud: Cloud, seed: number, sx: number, look: Look): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow(look.work);
	const WARM: RGBA = [255, 170, 74, 255], COLD: RGBA = [92, 170, 255, 255];
	const z = 3.3, G = -EYE - 0.012;
	const yW = G - 0.075, yC = G - 0.125;
	const size = px(2.6, z - 0.25);
	const X = 1.52 * sx;
	// the soil itself, thinning with depth
	for (let j = 0; j < 9000; j++) {
		const d = Math.pow(rand(), 1.4);
		fl.still([(rand() * 2 - 1) * 1.8, yC - 0.035 - d * 0.84, z + gauss(rand) * 0.05], px(1.6, z), [120, 136, 158, Math.round(120 - 92 * d)], 0.0015, rand());
	}
	// the two mains, two rows of dots each
	for (let i = 0; i < 560; i++) {
		const ph = (i + rand() * 0.3) / 560, dy = (i % 2 ? 1 : -1) * 0.0045;
		fl.line([-X, yW + dy, z], [X, yW + dy, z], [ph * 18, 18, 18, 0], [rand(), size, 0, 1], WARM, WARM);
		fl.line([X, yC + dy, z], [-X, yC + dy, z], [ph * 18, 18, 18, 0], [rand(), size, 0, 1], COLD, COLD);
	}
	// risers under each building: warm water goes up, cool water comes back down
	for (const xb of [-1.46, -0.6, 0.62, 1.46]) {
		const x = xb * sx;
		for (let i = 0; i < 18; i++) {
			const ph = (i / 18) * 3.2;
			fl.line([x - 0.016, yW, z], [x - 0.016, G + 0.07, z], [ph, 3.2, 3.2, 0], [rand(), size, 0, 1], WARM, tone(WARM, 0));
			fl.line([x + 0.016, G + 0.07, z], [x + 0.016, yC, z], [ph, 3.2, 3.2, 0], [rand(), size, 0, 1], tone(COLD, 0), COLD);
		}
	}
	// two fields of short boreholes: one keeps warmth, one keeps coolness
	const field = (x0: number, x1: number, warm: boolean) => {
		const n = 14;
		const a = warm ? WARM : COLD, b = warm ? COLD : WARM;
		for (let i = 0; i < n; i++) {
			const x = (x0 + ((x1 - x0) * i) / (n - 1)) * sx;
			const top = yC - 0.02, len = 0.17 + rand() * 0.06;
			const e = 0.006;
			for (let j = 0; j < 34; j++) {
				const ph = (j / 34) * 8;
				fl.add([x - e, top, z], [x - e, top - len / 0.75, z], [x + e, top - len / 0.75, z], [x + e, top, z], [ph, 8, 8, 0], [rand(), size * 0.68, 0, 0.7], a, tone(b, 0.9));
			}
		}
		// what the ground around them has taken up
		for (let j = 0; j < (sx < 1 ? 1000 : 2600); j++) {
			const cx = ((x0 + x1) / 2) * sx, wx = (Math.abs(x1 - x0) / 2 + 0.05) * sx;
			const gx = gauss(rand), gy = gauss(rand);
			if (Math.abs(gx) > 2.4 || Math.abs(gy) > 2.2) continue;
			fl.still([cx + gx * wx * 0.52, yC - 0.13 + gy * 0.08, z + gauss(rand) * 0.06], px(2.1, z), tone(a, 0.16 + 0.3 * rand() * Math.exp(-(gx * gx + gy * gy) / 3)), 0.004, rand());
		}
	};
	field(-1.0, -0.36, true);
	field(0.36, 1.0, false);
	// the tank: warm at the top, cool at the bottom
	const w = 0.2 * Math.min(1, sx * 1.4), top = G - 0.19, bottom = G - 0.42;
	const colsN = 26, rowsN = 16;
	for (let r = 0; r < rowsN; r++) {
		const t = r / (rowsN - 1), k = smoothstep(0.3, 0.7, t);
		const col: RGBA = [Math.round(WARM[0] + (COLD[0] - WARM[0]) * k), Math.round(WARM[1] + (COLD[1] - WARM[1]) * k), Math.round(WARM[2] + (COLD[2] - WARM[2]) * k), 235];
		for (let c = 0; c < colsN; c++) {
			const x = -w + (2 * w * (c + 0.5)) / colsN;
			fl.still([x + (rand() - 0.5) * 0.003, top + (bottom - top) * t + (rand() - 0.5) * 0.003, z], px(2.3, z), col, 0.0014, rand());
		}
	}
	for (let i = 0; i < 14; i++) {
		const ph = (i / 14) * 3;
		fl.line([-w * 0.5, yW, z], [-w * 0.5, top, z], [ph, 3, 3, 0], [rand(), size, 0, 1], WARM, WARM);
		fl.line([w * 0.5, bottom, z], [w * 0.5, yC, z], [ph, 3, 3, 0], [rand(), size, 0, 1], COLD, COLD);
	}
	return fl.data();
}

// ---- 5 · air --------------------------------------------------------------------------------------

/** The air of the fifth place is not drawn here: its dots follow a computed field (see air.ts). */
export const none = (): FlowData => ({ count: 0, f: new Float32Array(0), c: new Uint8Array(0) });
