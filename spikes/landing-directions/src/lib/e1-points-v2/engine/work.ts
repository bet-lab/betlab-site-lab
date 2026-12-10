// The dots that work in each place. Each one runs along a lane (a cubic Bézier in the place's
// space) on the place's own clock: once and stay (a sample that falls and rests), again and again
// (a signal, heat, water, wind), or not at all (a dot that marks where something is).
import { EYE, mulberry32, type Cloud, type Win } from './cloud.js';
import type { FlowData } from './gl.js';

type V3 = [number, number, number];
type RGBA = [number, number, number, number];

/** A wave of signals starts every WAVE seconds, four waves make a cycle. The window program in
 *  shaders.ts counts with the same number. */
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

class Flow {
	private f: number[] = [];
	private c: number[] = [];
	count = 0;
	/** t: start, duration, period, kind (0 again and again · 1 once and stay) — k: random, size, wobble, colour curve */
	add(p0: V3, p1: V3, p2: V3, p3: V3, t: [number, number, number, number], k: [number, number, number, number], ca: RGBA, cb: RGBA) {
		this.f.push(...p0, ...p1, ...p2, ...p3, ...t, ...k);
		this.c.push(...ca, ...cb);
		this.count++;
	}
	line(a: V3, b: V3, t: [number, number, number, number], k: [number, number, number, number], ca: RGBA, cb: RGBA) {
		this.add(a, mix(a, b, 1 / 3), mix(a, b, 2 / 3), b, t, k, ca, cb);
	}
	still(p: V3, size: number, col: RGBA, wobble: number, r: number) {
		this.add(p, p, p, p, [0, 1, 1, 2], [r, size, wobble, 1], col, col);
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
export function samples(cloud: Cloud, wins: Win[], seed: number, o: { waterV: number; cols: number; peak: number }): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow();
	const zf = median(wins.map((w) => cloud.zAt((w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2)));
	const us = wins.map((w) => (w.u0 + w.u1) / 2);
	const left = cloud.at(Math.min(...us), 0.5, zf)[0], right = cloud.at(Math.max(...us), 0.5, zf)[0];
	const width = (right - left) * 1.1, cx = (left + right) / 2;
	const water = cloud.at(0.5, o.waterV, zf)[1];
	const pitch = width / o.cols;
	const sigma = o.cols * 0.15;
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
				[rand(), px(2.5, zf - 0.9), 0, 1],
				[255, 232, 190, 255],
				[240, 190, 124, 255]
			);
		}
	}
	return fl.data();
}

// ---- 2 · signals ----------------------------------------------------------------------------------

/** One hop of a signal: which two windows, in which wave, when (s after the wave starts), how long. */
export type Link = { from: number; to: number; wave: number; start: number; dur: number; arc: boolean };
export type Net = { links: Link[]; wires: [number, number][] };

const IN = 0.85, STEP = 0.34, OUT = 0.85;

/** The facade across the plaza is the net: each column of windows is a layer, each window a node
 *  wired to its neighbours in the next column. In every wave a few signals leave windows of the
 *  building on the left, thread their way through the net, and reach the building on the right,
 *  whose windows answer. Writes, for each window, when a wave reaches it (a) and which waves it
 *  takes part in (b). `wins` holds the net's windows first (row by row), then the others. */
export function wire(wins: Win[], cols: number, rows: number, seed: number): Net {
	const rand = mulberry32(seed);
	const node = (c: number, r: number) => r * cols + c;
	const sides = wins.map((w, i) => ({ i, u: (w.u0 + w.u1) / 2 })).filter((x) => x.i >= cols * rows);
	const left = sides.filter((x) => x.u < 0.33).sort((a, b) => b.u - a.u).slice(0, 9), right = sides.filter((x) => x.u > 0.67);
	wins.forEach((w, i) => {
		w.b = 0;
		w.a = i < cols * rows ? IN + (i % cols) * STEP : (w.u0 + w.u1) / 2 < 0.5 ? 0 : IN + (cols - 1) * STEP + OUT;
	});
	const wires: [number, number][] = [];
	for (let c = 0; c + 1 < cols; c++) for (let r = 0; r < rows; r++) for (let d = -1; d <= 1; d++) if (r + d >= 0 && r + d < rows) wires.push([node(c, r), node(c + 1, r + d)]);
	const links: Link[] = [];
	for (let k = 0; k < 4; k++) {
		for (let t = 0; t < 4; t++) {
			const src = left[Math.floor(rand() * left.length)].i;
			let r = Math.floor(rand() * rows);
			wins[src].b |= 1 << k;
			links.push({ from: src, to: node(0, r), wave: k, start: 0, dur: IN, arc: true });
			for (let c = 0; c + 1 < cols; c++) {
				wins[node(c, r)].b |= 1 << k;
				const step = Math.floor(rand() * 3) - 1;
				const next = Math.max(0, Math.min(rows - 1, r + step));
				links.push({ from: node(c, r), to: node(c + 1, next), wave: k, start: IN + c * STEP, dur: STEP, arc: false });
				r = next;
			}
			wins[node(cols - 1, r)].b |= 1 << k;
			const dst = right[Math.floor(rand() * right.length)].i;
			wins[dst].b |= 1 << k;
			links.push({ from: node(cols - 1, r), to: dst, wave: k, start: IN + (cols - 1) * STEP, dur: OUT, arc: true });
		}
		// the building on the right answers with a pattern of its own each time
		for (const x of right) if (rand() < 0.45) wins[x.i].b |= 1 << k;
	}
	return { links, wires };
}

/** The wires of the net as faint rows of dots, and the trains of dots that run along them. */
export function signals(cloud: Cloud, wins: Win[], net: Net, seed: number): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow();
	const centre = (w: Win) => cloud.at((w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2);
	const cycle = 4 * WAVE;
	for (const [i, j] of net.wires) {
		const a = plus(centre(wins[i]), 0, 0, -0.04), b = plus(centre(wins[j]), 0, 0, -0.04);
		for (let n = 1; n < 24; n++) {
			const p = mix(a, b, n / 24);
			fl.still(p, px(1.5, p[2]), [176, 206, 236, 150], 0, rand());
		}
	}
	for (const l of net.links) {
		const a = plus(centre(wins[l.from]), 0, 0, -0.04), b = plus(centre(wins[l.to]), 0, 0, -0.04);
		const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
		const lift = l.arc ? 0.16 * d + 0.1 : 0, out = l.arc ? -0.1 * d : 0;
		const p1 = plus(mix(a, b, 0.3), 0, lift, out), p2 = plus(mix(a, b, 0.7), 0, lift, out);
		const z = (a[2] + b[2]) / 2;
		if (l.arc) {
			for (let n = 1; n < 34; n++) {
				const e = n / 34, v = 1 - e;
				const p = [0, 1, 2].map((i) => v * v * v * a[i] + 3 * v * v * e * p1[i] + 3 * v * e * e * p2[i] + e * e * e * b[i]) as V3;
				fl.still(p, px(1.7, p[2]), [176, 206, 236, 150], 0, rand());
			}
		}
		// a signal is a small bright knot of dots with a short tail
		const n = l.arc ? 34 : 22;
		for (let j = 0; j < n; j++) {
			const lag = j < 8 ? 0 : (j - 8) / (n - 8);
			const fade = Math.round(255 * (1 - lag) * (1 - lag));
			fl.add(
				a,
				p1,
				p2,
				b,
				[l.wave * WAVE + l.start + lag * (l.arc ? 0.16 : 0.07), l.dur, cycle, 0],
				[rand(), px(j < 8 ? 3.0 : 2.3, z), j < 8 ? 0.005 * (z / 6) : 0, 1],
				[226, 240, 255, fade],
				[255, 236, 200, fade]
			);
		}
	}
	return fl.data();
}

// ---- 3 · heat -------------------------------------------------------------------------------------

/** Heat leaves the rooftop plant in three grades. Every dot that leaves keeps rising: the count
 *  stays, the red thins to grey. The hotter the source, the longer its red lasts. */
export function heat(cloud: Cloud, seed: number): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow();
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

/** Under the lawn, seen as a section: a warm main and a cold main link the buildings, short
 *  boreholes keep warmth in one part of the ground and coolness in another, a tank holds both in
 *  layers. `sx` tightens the layout for a phone view. */
export function ground(cloud: Cloud, seed: number, sx: number): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow();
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
		const n = 8;
		const a = warm ? WARM : COLD, b = warm ? COLD : WARM;
		for (let i = 0; i < n; i++) {
			const x = (x0 + ((x1 - x0) * i) / (n - 1)) * sx;
			const top = yC - 0.02, len = 0.34 + rand() * 0.1;
			const e = 0.008;
			for (let j = 0; j < 54; j++) {
				const ph = (j / 54) * 10;
				fl.add([x - e, top, z], [x - e, top - len / 0.75, z], [x + e, top - len / 0.75, z], [x + e, top, z], [ph, 10, 10, 0], [rand(), size * 0.86, 0, 0.7], a, tone(b, 0.9));
			}
		}
		// what the ground around them has taken up
		for (let j = 0; j < 2600; j++) {
			const cx = ((x0 + x1) / 2) * sx, wx = (Math.abs(x1 - x0) / 2 + 0.05) * sx;
			const gx = gauss(rand), gy = gauss(rand);
			if (Math.abs(gx) > 2.4 || Math.abs(gy) > 2.2) continue;
			fl.still([cx + gx * wx * 0.52, yC - 0.2 + gy * 0.12, z + gauss(rand) * 0.06], px(2.1, z), tone(a, 0.16 + 0.3 * rand() * Math.exp(-(gx * gx + gy * gy) / 3)), 0.004, rand());
		}
	};
	field(-1.0, -0.36, true);
	field(0.36, 1.0, false);
	// the tank: warm at the top, cool at the bottom
	const w = 0.2 * Math.min(1, sx * 1.4), top = G - 0.19, bottom = G - 0.5;
	const colsN = 26, rowsN = 21;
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

/** Wind crosses the street as streamlines that part around the crowns of the trees; inside the lit
 *  room warm air gathers under the ceiling and cool air settles on the floor. */
export function air(cloud: Cloud, seed: number): FlowData {
	const rand = mulberry32(seed);
	const fl = new Flow();
	const G = -EYE - 0.004;
	const Z = 1.3;
	const wind: RGBA = [200, 224, 246, 225];
	// the crowns, as round obstacles in the plane the wind is drawn in
	const crowns = [
		{ c: cloud.at(0.158, 0.47, Z), r: 0.125 },
		{ c: cloud.at(0.578, 0.405, Z), r: 0.14 }
	];
	/** how far a streamline that would pass at height y is pushed aside at x (flow around a cylinder) */
	const aside = (x: number, y: number, o: { c: V3; r: number }) => {
		const X = x - o.c[0], Y0 = y - o.c[1];
		const up = Y0 >= 0, t = Math.abs(Y0), R2 = o.r * o.r;
		let lo = Math.sqrt(Math.max(0, R2 - X * X)), hi = t + o.r;
		for (let i = 0; i < 26; i++) {
			const m = (lo + hi) / 2;
			if (m * (1 - R2 / (X * X + m * m)) < t) lo = m;
			else hi = m;
		}
		return (up ? 1 : -1) * (hi - t);
	};
	const x0 = cloud.at(-0.03, 0.5, Z)[0], x1 = cloud.at(0.672, 0.5, Z)[0];
	// each streamline is a fine row of dots that stays; brighter dots run along it
	const LINES = 25, SEG = 36, PER = 12, T = 0.42, GAP = 7;
	for (let l = 0; l < LINES; l++) {
		const y = G + 0.075 + ((l + (rand() - 0.5) * 0.24) / (LINES - 1)) * 0.46;
		const pts: V3[] = [];
		for (let i = 0; i <= SEG; i++) {
			const x = x0 + ((x1 - x0) * i) / SEG;
			let dy = 0;
			for (const o of crowns) dy += aside(x, y, o);
			pts.push([x, Math.max(G + 0.012, y + dy), Z]);
		}
		const phase = rand() * GAP * T;
		for (let i = 0; i < SEG; i++) {
			const e = (i + 0.5) / SEG;
			const fade = Math.min(1, e / 0.14) * Math.min(1, (1 - e) / 0.18);
			for (let j = 0; j < PER; j++) fl.still(mix(pts[i], pts[i + 1], (j + rand() * 0.4) / PER), px(1.25, Z), tone(wind, fade * 0.6), 0, rand());
			for (let k = 0; k < 2; k++) {
				for (let j = 0; j < 7; j++) {
					const c = tone(wind, fade * (1 - j / 7));
					fl.line(pts[i], pts[i + 1], [phase + (i + (k * GAP) / 2) * T + j * 0.035, T, GAP * T, 0], [rand(), px(j ? 1.7 : 2.3, Z), 0, 1], c, c);
				}
			}
		}
	}
	// the room, on the plane of its glass
	const at = (s: number, t: number): V3 => {
		const u = 0.692 + 0.232 * s;
		const top = 0.492 - 0.142 * s, bottom = 0.752 + 0.096 * s;
		return cloud.at(u, bottom + (top - bottom) * t, 2.0 - 0.76 * s);
	};
	const warm: RGBA = [255, 160, 62, 255], cool: RGBA = [96, 168, 250, 255];
	for (let i = 0; i < 1500; i++) {
		const s = rand(), t = 1 - Math.min(1, -Math.log(1 - rand() * 0.98) * 0.085);
		const p = at(s, t);
		fl.still(p, px(2.5, p[2]), tone(warm, 0.6 + 0.4 * rand()), 0.0022, rand());
	}
	for (let i = 0; i < 1200; i++) {
		const s = rand(), t = Math.min(1, -Math.log(1 - rand() * 0.98) * 0.07);
		const p = at(s, t);
		fl.still(p, px(2.5, p[2]), tone(cool, 0.6 + 0.4 * rand()), 0.0022, rand());
	}
	for (let l = 0; l < 22; l++) {
		const s = 0.05 + rand() * 0.9;
		const a = at(s, 0.22 + rand() * 0.1), b = at(s + (rand() - 0.5) * 0.08, 0.93);
		const dur = 5 + rand() * 2;
		for (let j = 0; j < 16; j++) fl.line(a, b, [((j + rand() * 0.4) / 16) * dur, dur, dur, 0], [rand(), px(2.2, a[2]), 0.004, 1], tone(warm, 0.9), warm);
	}
	for (let l = 0; l < 16; l++) {
		const s = 0.74 + (rand() - 0.5) * 0.14;
		const a = at(s, 0.9), b = at(Math.min(0.98, Math.max(0.02, s + (rand() - 0.5) * 0.7)), 0.05);
		const dur = 4.5 + rand() * 2;
		for (let j = 0; j < 16; j++) fl.add(a, plus(a, 0, -0.03, 0), plus(b, 0, 0.1, 0), b, [((j + rand() * 0.4) / 16) * dur, dur, dur, 0], [rand(), px(2.2, a[2]), 0.004, 1], tone(cool, 0.9), cool);
	}
	return fl.data();
}
