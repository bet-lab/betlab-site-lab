// The landing's AI scene in the axonometric versions (`?ai=i|j`, physics/iso.ts): an office campus of
// six buildings on a slab, seen along one axonometric camera, with machines on every roof. What is
// drawn stands in the campus's own space — on its axes, behind the buildings that stand in front of
// it — and tells one loop: the machines' readings are gathered, the model forecasts the load and how
// sure it is, and its decisions go back to the machines.
// - `i` the forecast wall: the campus's load stands as a glass wall along the slab's far edge, rising
//   behind the buildings, the measured past on its left and the forecast on its right, a band that
//   widens the farther ahead it looks. Fine strokes grow from each roof's machines straight up and over
//   to the present on the wall; the band unrolls ahead; strokes grow back down to the machines, each
//   taking a soft light; and the wall moves on by an hour
// - `j` forecast volumes: each building's own load as a glass column standing on its roof. Fine grain
//   rises from the machines and gathers at one point above the campus, the model; the columns rise or
//   fall to their forecast, each with fine rims for the range it may take; grain goes back down to the
//   machines, which take a soft light, and the columns settle lower as the decisions trim the peaks
//   (the top they were heading for stays a moment as a rim)
import type { MakePainter, View } from '../scenes.js';
import { clamp, ease, inPhoto, lerp, mapOf, mixXY, poly, rgb, soft, span, wipe, type Ctx, type Map, type Tall, type XY } from './iso.js';

/** the tall frame: the wide photograph's x 200.. across, scaled by k, its top at dy (scripts in the notes) */
export const TALL_AI: Tall = { x0: 200, k: 1817 / 1940, dy: 317 };

/** the slab's top: its left corner and its two edges (u along the long edge to the front, w along the short one to the back) */
const O: XY = [306, 1056];
const EU: XY = [1063, 535];
const EW: XY = [659, -333];
/** a point of the campus: u, w across the slab (0–1), z px up */
const at = (u: number, w: number, z: number): [number, number] => [O[0] + u * EU[0] + w * EW[0], O[1] + u * EU[1] + w * EW[1] - z];

type Building = {
	/** the roof's corners in the photograph: the near-left, the front, the near-right and the far one */
	roof: [XY, XY, XY, XY];
	/** the roof's height above the slab, px */
	z: number;
	/** the machine the readings come from and the decisions go to (a condenser bank or an air handler) */
	m: XY;
	/** the buildings that stand in front of this one where its drawing rises */
	hidBy: number[];
};

// back to front
const B: Building[] = [
	{ roof: [[736, 503], [1000, 630], [1232, 525], [968, 398]], z: 520, m: [1074, 486], hidBy: [1] },
	{ roof: [[1082, 560], [1380, 708], [1613, 594], [1308, 442]], z: 556, m: [1448, 556], hidBy: [] },
	{ roof: [[1468, 830], [1700, 945], [1912, 838], [1680, 723]], z: 420, m: [1735, 832], hidBy: [] },
	{ roof: [[439, 831], [700, 958], [868, 879], [614, 747]], z: 239, m: [758, 882], hidBy: [] },
	{ roof: [[838, 1082], [1100, 1183], [1272, 1096], [1010, 995]], z: 156, m: [985, 1060], hidBy: [5] },
	{ roof: [[1137, 1170], [1325, 1268], [1515, 1180], [1327, 1082]], z: 260, m: [1398, 1190], hidBy: [] }
];

/** a building's outline in the photograph: its roof and its walls down to the slab */
const outline = (b: Building): XY[] => {
	const [l, f, r, k] = b.roof;
	return [l, k, r, [r[0], r[1] + b.z], [f[0], f[1] + b.z], [l[0], l[1] + b.z]];
};

/** where the segment a→b lies inside a convex outline, as shares of it (Cyrus–Beck), or null */
const inside = (P: readonly XY[], a: XY, b: XY): [number, number] | null => {
	let area = 0;
	for (let k = 0; k < P.length; k++) {
		const p = P[k];
		const q = P[(k + 1) % P.length];
		area += p[0] * q[1] - q[0] * p[1];
	}
	const s = Math.sign(area);
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	let t0 = 0;
	let t1 = 1;
	for (let k = 0; k < P.length; k++) {
		const p = P[k];
		const q = P[(k + 1) % P.length];
		const ex = q[0] - p[0];
		const ey = q[1] - p[1];
		const num = s * (ex * (a[1] - p[1]) - ey * (a[0] - p[0]));
		const den = s * (ex * dy - ey * dx);
		if (den === 0) {
			if (num < 0) return null;
			continue;
		}
		const t = -num / den;
		if (den > 0) t0 = Math.max(t0, t);
		else t1 = Math.min(t1, t);
		if (t0 >= t1) return null;
	}
	return [t0, t1];
};

const INK = [52, 64, 82] as const;
const MIST = [80, 102, 128] as const;
const BLUE = [62, 118, 178] as const;
const GLASS = [214, 228, 242] as const;
const LIGHT = [120, 186, 236] as const;

/** a soft light round a machine, made once per size */
const glowOf = (ctx: Ctx, m: XY, r: number) => {
	const g = ctx.createRadialGradient(m[0], m[1], 0, m[0], m[1], r);
	for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `rgba(${LIGHT[0]},${LIGHT[1]},${LIGHT[2]},${(0.85 * Math.exp(-((i / 6) ** 2) * 3.2) * (1 - i / 6)).toFixed(4)})`);
	return g;
};

/** fixed noise for a whole number (the same reading for the same hour) */
const hash = (n: number) => {
	let a = (n * 2654435761) | 0;
	a = Math.imul(a ^ (a >>> 15), 2246822519);
	a = Math.imul(a ^ (a >>> 13), 3266489917);
	return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
};

/** the campus's load over the day (0–1): low at night, rising in the morning, highest after midday */
const day = (h: number) => {
	const k = ((h % 24) + 24) % 24;
	const open = ease((k - 6.5) / 3) * (1 - ease((k - 17.5) / 3));
	return 0.2 + 0.46 * open + 0.16 * Math.exp(-(((k - 14) / 2.6) ** 2)) * open;
};

export const makeAIIso: MakePainter = (setup) => (setup.trial === 'j' ? makeVolumes(setup) : makeWall(setup));

/* ------------------------------------------------------------------ i: the forecast wall */

/** the wall: along the slab's far edge (w = 1), from u0 to u1; the chart's floor and its height, px */
const WALL = { u0: 0.14, u1: 0.99, top: 700 };
const CHART = { u0: 0.18, u1: 0.97, z0: 470, dz: 170, past: 16, ahead: 22 };
/** one loop, s: the readings rise, the forecast unrolls, the decisions come down, the wall moves on */
const LOOP_I = 7.6;
/** the strokes' height before they turn to the present (above every roof) */
const OVER = 680;

const makeWall: MakePainter = ({ front, frame, dpr }) => {
	let view: View | undefined;
	let map: Map | undefined;
	let clock = 0;
	let glows: CanvasGradient[] = [];
	let shade: CanvasGradient | undefined;
	const n = CHART.past + CHART.ahead;
	const du = (CHART.u1 - CHART.u0) / n;
	const uNow = CHART.u0 + CHART.past * du;
	const wall = (u: number, z: number) => at(u, 1, z);
	const zOf = (v: number) => CHART.z0 + CHART.dz * v;
	/** the hour now is `hour0 + loops` */
	const hour0 = 9;
	const measured = (h: number) => clamp(day(h) + (hash(h) - 0.5) * 0.09 + 0.03 * Math.sin(h * 0.7), 0.05, 0.98);
	const INK1 = rgb(INK);
	const MIST1 = rgb(MIST);
	const BLUE1 = rgb(BLUE);
	const GLASS1 = rgb(GLASS);
	const outlines = B.map(outline);

	/** the way a reading goes up: from the machine straight up, then straight over to the present */
	const way = (b: Building, nowZ: number): [XY, XY, XY] => {
		const up: XY = [b.m[0], b.m[1] - (OVER - b.z)];
		return [b.m, up, wall(uNow, nowZ)];
	};
	/** a share k (0–1) of a way, from its start (or back from its end) */
	const stroke = (ctx: Ctx, w: [XY, XY, XY], from: number, to: number) => {
		const l1 = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]);
		const l2 = Math.hypot(w[2][0] - w[1][0], w[2][1] - w[1][1]);
		const L = l1 + l2;
		const pt = (s: number): [number, number] => (s * L <= l1 ? mixXY(w[0], w[1], (s * L) / l1) : mixXY(w[1], w[2], (s * L - l1) / l2));
		const a = clamp(from);
		const b = clamp(to);
		if (b <= a) return;
		const p = pt(a);
		ctx.moveTo(p[0], p[1]);
		if (a * L < l1 && b * L > l1) ctx.lineTo(w[1][0], w[1][1]);
		const q = pt(b);
		ctx.lineTo(q[0], q[1]);
	};
	/** where each building's way passes in front of the other buildings' walls (pairs of shares, merged):
	 *  drawn quieter there, so that a line rising from a low roof does not cut across the facades behind it.
	 *  The way's end moves with the hour, so this is worked out once an hour */
	let overHour = Number.NaN;
	let over: number[][] = [];
	const overOthers = (nowZ: number) => {
		over = B.map((b, i) => {
			const w = way(b, nowZ);
			const l1 = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]);
			const L = l1 + Math.hypot(w[2][0] - w[1][0], w[2][1] - w[1][1]);
			const iv: [number, number][] = [];
			outlines.forEach((o, j) => {
				if (j === i) return;
				const a = inside(o, w[0], w[1]);
				if (a) iv.push([(a[0] * l1) / L, (a[1] * l1) / L]);
				const c = inside(o, w[1], w[2]);
				if (c) iv.push([l1 / L + (c[0] * (L - l1)) / L, l1 / L + (c[1] * (L - l1)) / L]);
			});
			iv.sort((x, y) => x[0] - y[0]);
			const out: number[] = [];
			for (const [s0, s1] of iv) {
				if (out.length && s0 <= out[out.length - 1]) out[out.length - 1] = Math.max(out[out.length - 1], s1);
				else out.push(s0, s1);
			}
			return out;
		});
	};
	/** a share of a way, quieter (×QUIET) where it passes in front of another building */
	const QUIET = 0.26;
	const strokeOver = (ctx: Ctx, w: [XY, XY, XY], from: number, to: number, cuts: number[], alpha: number) => {
		let s = 0;
		for (let k = 0; k <= cuts.length; k += 2) {
			const c0 = k < cuts.length ? cuts[k] : 1;
			const c1 = k < cuts.length ? cuts[k + 1] : 1;
			// clear: s to c0; in front of a building: c0 to c1
			if (Math.min(to, c0) > Math.max(from, s)) {
				ctx.globalAlpha = alpha;
				ctx.beginPath();
				stroke(ctx, w, Math.max(from, s), Math.min(to, c0));
				ctx.stroke();
			}
			if (Math.min(to, c1) > Math.max(from, c0)) {
				ctx.globalAlpha = alpha * QUIET;
				ctx.beginPath();
				stroke(ctx, w, Math.max(from, c0), Math.min(to, c1));
				ctx.stroke();
			}
			s = c1;
		}
	};

	const draw = (t: number, calm = false) => {
		wipe(front);
		if (!view || !map) return;
		const ctx = front;
		const sc = map.sc;
		ctx.save();
		inPhoto(ctx, map, dpr.front);
		const loops = Math.floor(t / LOOP_I);
		const p = calm ? 0.62 : (t - loops * LOOP_I) / LOOP_I;
		const hour = hour0 + loops;
		// the phases of one loop
		const rise = calm ? 1 : clamp(p / 0.3);
		const unroll = calm ? 1 : ease((p - 0.32) / 0.28);
		const fall = calm ? 1 : clamp((p - 0.6) / 0.22);
		const move = calm ? 0 : ease((p - 0.84) / 0.16);
		const arrive = calm ? 1 : ease((p - 0.18) / 0.16);
		const nowV = measured(hour);
		const nowZ = zOf(nowV);
		if (hour !== overHour) {
			overOthers(nowZ);
			overHour = hour;
		}

		// the wall itself: a faint glass plane standing on the far edge, its foot behind the buildings
		ctx.beginPath();
		poly(ctx, [wall(WALL.u0, 0), wall(WALL.u1, 0), wall(WALL.u1, WALL.top), wall(WALL.u0, WALL.top)]);
		ctx.fillStyle = shade ?? GLASS1;
		ctx.globalAlpha = 1;
		ctx.fill();
		ctx.strokeStyle = MIST1;
		ctx.globalAlpha = 0.22;
		ctx.lineWidth = 1 / sc;
		ctx.beginPath();
		const e0 = wall(WALL.u0, 0);
		const e1 = wall(WALL.u0, WALL.top);
		const e2 = wall(WALL.u1, WALL.top);
		const e3 = wall(WALL.u1, 0);
		ctx.moveTo(e0[0], e0[1]);
		ctx.lineTo(e1[0], e1[1]);
		ctx.lineTo(e2[0], e2[1]);
		ctx.lineTo(e3[0], e3[1]);
		ctx.stroke();
		// the chart's floor and two faint levels above it, so that the line is read against the wall, not the page
		ctx.beginPath();
		for (const lv of [0, 0.5, 1]) {
			const f0 = wall(CHART.u0, CHART.z0 + CHART.dz * lv);
			const f1 = wall(CHART.u1, CHART.z0 + CHART.dz * lv);
			ctx.moveTo(f0[0], f0[1]);
			ctx.lineTo(f1[0], f1[1]);
		}
		ctx.globalAlpha = 0.2;
		ctx.stroke();

		// the chart, moving on by `move` of an hour
		ctx.save();
		ctx.beginPath();
		poly(ctx, [wall(CHART.u0, 0), wall(CHART.u1, 0), wall(CHART.u1, WALL.top), wall(CHART.u0, WALL.top)]);
		ctx.clip();
		const shift = -move * du;
		const uAt = (k: number) => uNow + k * du + shift;
		// the forecast: the median and two bands (half and nine in ten of the outcomes), wider the farther ahead
		const sig = (k: number) => 0.03 + 0.0105 * k;
		const med = (k: number) => clamp(day(hour + k) + (nowV - day(hour)) * Math.exp(-k / 4), 0.04, 0.98);
		const reach = 0.02 + unroll * CHART.ahead;
		const band = (z: number) => {
			ctx.beginPath();
			let first = true;
			for (let k = 0; k <= CHART.ahead; k++) {
				const kk = Math.min(k, reach);
				const q = wall(uAt(kk), zOf(clamp(med(kk) + z * sig(kk))));
				if (first) ctx.moveTo(q[0], q[1]);
				else ctx.lineTo(q[0], q[1]);
				first = false;
				if (kk >= reach) break;
			}
			for (let k = Math.min(CHART.ahead, Math.ceil(reach)); k >= 0; k--) {
				const kk = Math.min(k, reach);
				const q = wall(uAt(kk), zOf(clamp(med(kk) - z * sig(kk))));
				ctx.lineTo(q[0], q[1]);
			}
			ctx.closePath();
		};
		const fade = calm ? 1 : 1 - move;
		ctx.fillStyle = BLUE1;
		ctx.globalAlpha = 0.15 * fade;
		band(1.64);
		ctx.fill();
		ctx.globalAlpha = 0.2 * fade;
		band(0.67);
		ctx.fill();
		ctx.strokeStyle = BLUE1;
		ctx.globalAlpha = 0.9 * fade;
		ctx.lineWidth = 1.9 / sc;
		ctx.beginPath();
		for (let k = 0; k <= CHART.ahead; k++) {
			const kk = Math.min(k, reach);
			const q = wall(uAt(kk), zOf(med(kk)));
			if (k === 0) ctx.moveTo(q[0], q[1]);
			else ctx.lineTo(q[0], q[1]);
			if (kk >= reach) break;
		}
		ctx.stroke();
		// the measured past, up to now
		ctx.strokeStyle = INK1;
		ctx.globalAlpha = 0.72;
		ctx.lineWidth = 1.6 / sc;
		ctx.beginPath();
		for (let k = -CHART.past - 1; k <= -1; k++) {
			const q = wall(uAt(k), zOf(measured(hour + k)));
			if (k === -CHART.past - 1) ctx.moveTo(q[0], q[1]);
			else ctx.lineTo(q[0], q[1]);
		}
		// the newest hour is drawn in as its readings arrive
		const prev = wall(uAt(-1), zOf(measured(hour - 1)));
		const head = mixXY(prev, wall(uAt(0), nowZ), arrive);
		ctx.lineTo(head[0], head[1]);
		ctx.stroke();
		ctx.restore();

		// the buildings stand in front of the wall
		ctx.globalCompositeOperation = 'destination-out';
		ctx.globalAlpha = 1;
		ctx.fillStyle = '#000';
		for (const o of outlines) {
			ctx.beginPath();
			poly(ctx, o);
			ctx.fill();
		}
		ctx.globalCompositeOperation = 'source-over';

		// the present: a fine upright on the wall and the reading on it
		const n0 = wall(uNow, CHART.z0);
		const n1 = wall(uNow, CHART.z0 + CHART.dz);
		ctx.strokeStyle = INK1;
		ctx.globalAlpha = 0.32;
		ctx.lineWidth = 1 / sc;
		ctx.beginPath();
		ctx.moveTo(n0[0], n0[1]);
		ctx.lineTo(n1[0], n1[1]);
		ctx.stroke();

		// the readings: strokes growing from each machine up and over to the present, then letting go of the roof,
		// and quieter as soon as the forecast begins to unroll, so that the two do not knot at the present
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		const hush = calm ? 1 : 1 - 0.55 * ease((p - 0.31) / 0.1);
		B.forEach((b, i) => {
			const w = way(b, nowZ);
			const lag = i * 0.05;
			const head = calm ? 1 : soft((rise * 1.35 - lag) / 1);
			const tail = calm ? 0 : ease((p - 0.3 - lag * 0.5) / 0.22);
			if (head <= tail) return;
			ctx.strokeStyle = MIST1;
			ctx.lineWidth = 1.35 / sc;
			strokeOver(ctx, w, tail, head, over[i], (calm ? 0.42 : 0.62 * (1 - 0.6 * tail)) * hush);
		});
		// the decisions: strokes growing back down from the present to each machine
		B.forEach((b, i) => {
			const w = way(b, nowZ);
			const lag = i * 0.06;
			const head = calm ? 1 : soft((fall * 1.4 - lag) / 1);
			const gone = calm ? 0 : ease((p - 0.86) / 0.12);
			if (head <= 0) return;
			ctx.strokeStyle = BLUE1;
			ctx.lineWidth = 1.25 / sc;
			strokeOver(ctx, w, 1 - head, 1, over[i], (calm ? 0.6 : 0.78) * (1 - gone));
			// the machine takes the light as its decision reaches it
			const lit = calm ? 0.8 : clamp((head - 0.9) / 0.1) * (1 - gone);
			if (lit > 0 && glows[i]) {
				ctx.globalAlpha = lit;
				ctx.fillStyle = glows[i];
				ctx.beginPath();
				ctx.arc(b.m[0], b.m[1], 46, 0, Math.PI * 2);
				ctx.fill();
			}
		});
		// the present's reading, brightening as the readings arrive
		const got = calm ? 1 : span(p, 0.18, 0.32, 0.86, 1);
		const q = mixXY(wall(uNow - du + shift, zOf(measured(hour - 1))), wall(uNow + shift, nowZ), arrive);
		ctx.globalAlpha = 1;
		ctx.fillStyle = '#fff';
		ctx.beginPath();
		ctx.arc(q[0], q[1], (3.6 + 1.2 * got) / sc, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = lerp(0, 1, got) > 0.5 ? BLUE1 : INK1;
		ctx.beginPath();
		ctx.arc(q[0], q[1], (2.4 + 0.9 * got) / sc, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	};

	return {
		resize(v) {
			view = v;
			map = mapOf(v, frame, TALL_AI);
			const ctx = front;
			ctx.save();
			inPhoto(ctx, map, dpr.front);
			glows = B.map((b) => glowOf(ctx, b.m, 46));
			const top = wall(0.5, WALL.top);
			const foot = wall(0.5, 0);
			shade = ctx.createLinearGradient(0, top[1], 0, foot[1]);
			shade.addColorStop(0, `rgba(${GLASS[0]},${GLASS[1]},${GLASS[2]},0.34)`);
			shade.addColorStop(0.55, `rgba(${GLASS[0]},${GLASS[1]},${GLASS[2]},0.14)`);
			shade.addColorStop(1, `rgba(${GLASS[0]},${GLASS[1]},${GLASS[2]},0)`);
			ctx.restore();
			draw(clock);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			draw(clock);
		},
		still() {
			draw(clock, true);
		}
	};
};

/* ------------------------------------------------------------------ j: forecast volumes */

/** the model, above the campus */
const MODEL = { u: 0.47, w: 0.64, z: 820 };
/** one loop, s */
const LOOP_J = 8.4;
/** the volumes' footprint: the roof less this share at each side (a column, not a lid over the roof) */
const INSET = 0.29;
/** grain per machine */
const GRAIN = 9;

const makeVolumes: MakePainter = ({ front, frame, dpr }) => {
	let view: View | undefined;
	let map: Map | undefined;
	let clock = 0;
	let glows: CanvasGradient[] = [];
	const MIST1 = rgb(MIST);
	const BLUE1 = rgb(BLUE);
	const GLASS1 = rgb(GLASS);
	const model = at(MODEL.u, MODEL.w, MODEL.z);
	const outlines = B.map(outline);
	/** each roof's footprint for its volume: the inset parallelogram */
	const feet = B.map((b) => {
		const [l, f, , k] = b.roof;
		const a = (s: number, r: number): XY => [l[0] + s * (f[0] - l[0]) + r * (k[0] - l[0]), l[1] + s * (f[1] - l[1]) + r * (k[1] - l[1])];
		return [a(INSET, INSET), a(1 - INSET, INSET), a(1 - INSET, 1 - INSET), a(INSET, 1 - INSET)] as [XY, XY, XY, XY];
	});
	/** the grain's ways: a little apart at the machine, up and over to the model */
	const grain = B.flatMap((b, i) =>
		Array.from({ length: GRAIN }, (_, g) => {
			const r1 = hash(i * 97 + g * 13 + 1);
			const r2 = hash(i * 61 + g * 7 + 2);
			const r3 = hash(i * 31 + g * 19 + 3);
			return { i, from: [b.m[0] + (r1 - 0.5) * 34, b.m[1] + (r2 - 0.5) * 16] as XY, lag: r3 * 0.22, lift: 90 + r1 * 120, size: 2.1 + r2 * 1.5, hold: hash(i * 43 + g * 29 + 5) };
		})
	);
	/** the load each building is forecast to reach in a loop (share of its volume's full height), and how unsure:
	 *  two hours on each loop, each building with its own use, so that from one loop to the next some rise and some fall */
	const forecast = (i: number, loop: number) => {
		const h = 9 + 2 * loop + 1;
		const v = clamp(0.12 + 0.8 * day(h) * (0.65 + 0.55 * hash(i * 17 + 3)) + 0.34 * (hash(loop * 7 + i * 3 + 11) - 0.5), 0.12, 1);
		const s = 0.08 + 0.08 * hash(loop * 5 + i * 11 + 4);
		return { v, s };
	};
	/** the full height of a volume, px, and the share of the peak its decisions trim */
	const TALL_V = 250;
	const TRIM = 0.24;

	/** a glass volume on a footprint from h0 to h1 px up: the two near faces and the top, lit from the upper left as the render is */
	const prism = (ctx: Ctx, foot: [XY, XY, XY, XY], h0: number, h1: number, a: number, sc: number) => {
		const [l, f, r, k] = foot;
		const L0: XY = [l[0], l[1] - h0];
		const F0: XY = [f[0], f[1] - h0];
		const R0: XY = [r[0], r[1] - h0];
		const L1: XY = [l[0], l[1] - h1];
		const F1: XY = [f[0], f[1] - h1];
		const R1: XY = [r[0], r[1] - h1];
		const K1: XY = [k[0], k[1] - h1];
		ctx.fillStyle = BLUE1;
		ctx.globalAlpha = a * 0.11;
		ctx.beginPath();
		poly(ctx, [L0, F0, F1, L1]);
		ctx.fill();
		ctx.globalAlpha = a * 0.22;
		ctx.beginPath();
		poly(ctx, [F0, R0, R1, F1]);
		ctx.fill();
		ctx.fillStyle = GLASS1;
		ctx.globalAlpha = a * 0.75;
		ctx.beginPath();
		poly(ctx, [L1, F1, R1, K1]);
		ctx.fill();
		// the rims: light along the top, a fine blue down the near corners
		ctx.strokeStyle = '#fff';
		ctx.globalAlpha = a * 0.9;
		ctx.lineWidth = 1.2 / sc;
		ctx.beginPath();
		poly(ctx, [L1, F1, R1, K1]);
		ctx.stroke();
		ctx.strokeStyle = BLUE1;
		ctx.globalAlpha = a * 0.34;
		ctx.lineWidth = 0.9 / sc;
		ctx.beginPath();
		ctx.moveTo(L0[0], L0[1]);
		ctx.lineTo(L1[0], L1[1]);
		ctx.moveTo(F0[0], F0[1]);
		ctx.lineTo(F1[0], F1[1]);
		ctx.moveTo(R0[0], R0[1]);
		ctx.lineTo(R1[0], R1[1]);
		ctx.stroke();
	};
	/** the outline of a footprint raised by h, its near edges only (the far ones are behind the glass) */
	const rim = (ctx: Ctx, foot: [XY, XY, XY, XY], h: number, all: boolean) => {
		const [l, f, r, k] = foot;
		ctx.beginPath();
		if (all) {
			poly(ctx, [
				[l[0], l[1] - h],
				[f[0], f[1] - h],
				[r[0], r[1] - h],
				[k[0], k[1] - h]
			]);
		} else {
			ctx.moveTo(l[0], l[1] - h);
			ctx.lineTo(f[0], f[1] - h);
			ctx.lineTo(r[0], r[1] - h);
		}
		ctx.stroke();
	};
	/** a grain's place on its way between a machine and the model (k 0 at the machine, 1 at the model) */
	const on = (g: (typeof grain)[number], k: number): XY => {
		const c: XY = [g.from[0], g.from[1] - g.lift];
		const a = mixXY(g.from, c, k);
		const b = mixXY(c, model, k);
		return mixXY(a, b, k);
	};

	const draw = (t: number, calm = false) => {
		wipe(front);
		if (!view || !map) return;
		const ctx = front;
		const sc = map.sc;
		ctx.save();
		inPhoto(ctx, map, dpr.front);
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		const loop = Math.floor(t / LOOP_J);
		const p = calm ? 0.74 : (t - loop * LOOP_J) / LOOP_J;
		// the phases: the readings gather, the volumes rise, the decisions go back down, the volumes settle, all lets go
		const gather = calm ? 1 : clamp(p / 0.3);
		const grow = calm ? 1 : clamp((p - 0.26) / 0.26);
		const decide = calm ? 1 : clamp((p - 0.54) / 0.22);

		// the volumes, back to front, each behind the buildings that stand in front of it
		B.forEach((b, i) => {
			// last hour's volume, settled where its decisions left it, grows into this hour's forecast
			const was = loop > 0 ? forecast(i, loop - 1) : { v: 0, s: 0 };
			const { v, s } = forecast(i, loop);
			const g = soft((grow * 1.5 - i * 0.08) / 1);
			if (loop === 0 && g <= 0) return;
			// the decision reaches this building, and the peak it was heading for is trimmed (the last
			// building done as the phase ends, so the next hour starts where this one settled)
			const got = calm ? 1 : clamp((decide * (1.27 + 0.03 * (B.length - 1)) - 0.95 - i * 0.03) / 0.32);
			const hm = TALL_V * lerp(was.v * (1 - TRIM), v, g) * (1 - TRIM * ease(got));
			const spread = TALL_V * lerp(was.s * 0.5, s, g) * (1 - 0.5 * ease(got));
			const lo = Math.max(0, hm - spread);
			const hi = hm + spread;
			ctx.save();
			if (b.hidBy.length) {
				// what stands in front: everything but its outline (the outline cut out of a large frame)
				ctx.beginPath();
				ctx.rect(-4000, -4000, 12000, 12000);
				for (const j of b.hidBy) {
					const o = outlines[j];
					// drawn the other way round, so that the nonzero rule leaves it out
					ctx.moveTo(o[0][0], o[0][1]);
					for (let m = o.length - 1; m >= 1; m--) ctx.lineTo(o[m][0], o[m][1]);
					ctx.closePath();
				}
				ctx.clip();
			}
			// the forecast's body up to its middle
			prism(ctx, feet[i], 0, hm, 1, sc);
			// the range it may take: only a fine rim at its high and a fainter one at its low, and the near corner
			// between them, no glass of its own
			const [, f] = feet[i];
			ctx.strokeStyle = BLUE1;
			ctx.lineWidth = 0.85 / sc;
			ctx.globalAlpha = 0.5;
			rim(ctx, feet[i], hi, true);
			ctx.globalAlpha = 0.26;
			rim(ctx, feet[i], lo, false);
			ctx.globalAlpha = 0.34;
			ctx.beginPath();
			ctx.moveTo(f[0], f[1] - lo);
			ctx.lineTo(f[0], f[1] - hi);
			ctx.stroke();
			// as the decision trims it, the top it was heading for stays a moment as a fine rim and fades
			if (got > 0 && got < 1) {
				const top = TALL_V * lerp(was.v * (1 - TRIM), v, g);
				ctx.strokeStyle = BLUE1;
				ctx.globalAlpha = 0.55 * (1 - ease(got));
				ctx.lineWidth = 1 / sc;
				rim(ctx, feet[i], top, true);
			}
			ctx.restore();
		});

		// the readings: grain up from the machines and over to the model, gathering there (held, each grain stays
		// where it was on its way, so the still keeps the gathering)
		if (calm) {
			ctx.fillStyle = MIST1;
			for (const g of grain) {
				const k = 0.18 + 0.64 * g.hold;
				const q = on(g, k);
				ctx.globalAlpha = 0.55;
				ctx.beginPath();
				ctx.arc(q[0], q[1], (g.size * (1 - 0.5 * k)) / sc, 0, Math.PI * 2);
				ctx.fill();
			}
		} else {
			ctx.fillStyle = MIST1;
			for (const g of grain) {
				const k = soft((gather * 1.3 - g.lag) / 1);
				if (k <= 0 || k >= 1) continue;
				const q = on(g, k);
				ctx.globalAlpha = 0.9 * Math.min(1, k * 6) * Math.min(1, (1 - k) * 4);
				ctx.beginPath();
				ctx.arc(q[0], q[1], (g.size * (1 - 0.5 * k)) / sc, 0, Math.PI * 2);
				ctx.fill();
			}
			// the decisions: grain going back down from the model to the machines, scattering as it goes
			ctx.fillStyle = BLUE1;
			for (const g of grain) {
				const k = soft((decide * 1.3 - g.lag) / 1);
				if (k <= 0 || k >= 1) continue;
				const q = on(g, 1 - k);
				ctx.globalAlpha = 0.9 * Math.min(1, k * 5) * Math.min(1, (1 - k) * 5);
				ctx.beginPath();
				ctx.arc(q[0], q[1], (g.size * (0.5 + 0.5 * k)) / sc, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		// the model: a point above the campus, with a fine ring lying level in the campus's own plane
		const full = calm ? 1 : 0.5 + 0.5 * span(p, 0.12, 0.3, 0.8, 1);
		ctx.globalAlpha = 0.95 * full;
		ctx.fillStyle = '#fff';
		ctx.beginPath();
		ctx.arc(model[0], model[1], (3.4 + 1.6 * full) / sc, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = BLUE1;
		ctx.beginPath();
		ctx.arc(model[0], model[1], (2.1 + 1.4 * full) / sc, 0, Math.PI * 2);
		ctx.fill();
		ctx.strokeStyle = BLUE1;
		ctx.lineWidth = 0.9 / sc;
		const ring = 26 + 10 * full;
		ctx.globalAlpha = 0.4 * full;
		ctx.beginPath();
		ctx.ellipse(model[0], model[1], ring * 1.263, ring * 0.636, 0, 0, Math.PI * 2);
		ctx.stroke();
		// as the decisions leave, a second ring opens and lets go
		const send = calm ? 0 : clamp((p - 0.54) / 0.3);
		if (send > 0 && send < 1) {
			const r2 = ring + 90 * ease(send);
			ctx.globalAlpha = 0.34 * (1 - send);
			ctx.beginPath();
			ctx.ellipse(model[0], model[1], r2 * 1.263, r2 * 0.636, 0, 0, Math.PI * 2);
			ctx.stroke();
		}

		// the machines take a soft light as their decision reaches them
		B.forEach((b, i) => {
			const lit = calm ? 0.8 : clamp((decide * 1.3 - 0.98 - i * 0.03) / 0.22) * (1 - ease((p - 0.9) / 0.1));
			if (lit > 0 && glows[i]) {
				ctx.globalAlpha = lit;
				ctx.fillStyle = glows[i];
				ctx.beginPath();
				ctx.arc(b.m[0], b.m[1], 46, 0, Math.PI * 2);
				ctx.fill();
			}
		});
		ctx.globalAlpha = 1;
		ctx.restore();
	};

	return {
		resize(v) {
			view = v;
			map = mapOf(v, frame, TALL_AI);
			const ctx = front;
			ctx.save();
			inPhoto(ctx, map, dpr.front);
			glows = B.map((b) => glowOf(ctx, b.m, 46));
			ctx.restore();
			draw(clock);
		},
		frame(_t, dt) {
			if (!view) return;
			clock += dt;
			draw(clock);
		},
		still() {
			draw(clock, true);
		}
	};
};
