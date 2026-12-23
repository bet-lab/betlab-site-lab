// The landing's ground as one building cut open (`?geo=z1`, scenes.ts `trialPhoto`): a plain office block on its
// lawn, and then a vertical cut passes through it from the right and takes its front away, and the lawn before it.
// What it leaves is the same building in section: rooms with their desks, a plant room in the basement, and beside
// it boreholes going down into the ground. Then it runs. In winter warmth comes up the boreholes, through the heat
// pump, and floor by floor into the rooms, while the ground round the boreholes cools and frost lies on the lawn; in
// summer the frost goes, the rooms are cooled from the top down and their heat goes back into the ground, which
// warms slowly.
//
// Nothing here is drawn over the photograph. The stage's own picture is the closed building; the plates hold the same
// picture cut open, with its warm season and with its cool one (each equal to the others, px for px, where nothing
// changes), and, clear elsewhere, its pipes warm and its lawn and trees in winter. This file decides where and when
// each of them shows: the cut's edge from the camera the pictures were made to, the rooms and pipes from their places
// in the building, and the ground's temperature from the heat its boreholes give and take (a line source each, summed).
// The year begins only when all of its plates are in: one missing would leave the others telling another season.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { claimAI, leaveAI, ownsAI } from './ai-owner.js';
import { makePlate, scaleOf, stagePhoto } from './ai-plate.js';

type Pair = readonly [number, number];
type Vec = readonly [number, number, number];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => {
	const t = clamp(v);
	return t * t * (3 - 2 * t);
};
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

// ---- the camera: level, its lens shifted, so that every upright stands straight. Metres: x along the section, z
// toward the viewer (the section is z = 0), y up. It gives px of the wide picture; the tall one is another window
// of the same picture plane, at the same scale.
const PHI = (25 * Math.PI) / 180;
const [C, S] = [Math.cos(PHI), Math.sin(PHI)];
const F = 2920;
const EYE: Vec = [-12.2, 9, 38.4];
const [PX, PY] = [1168, 505];
const WIN: Record<FrameId, readonly [x: number, y: number, w: number, h: number]> = { L: [0, 0, 2336, 1752], V: [310, -250, 1817, 2272] };

const seen = (x: number, y: number, z: number): Pair => {
	const [dx, dy, dz] = [x - EYE[0], y - EYE[1], z - EYE[2]];
	const d = dx * S - dz * C;
	return [PX + (F * (dx * C + dz * S)) / d, PY - (F * dy) / d];
};
/** the place along the section (z = 0) that stands at a column of the picture */
const along = (px: number) => {
	const q = (px - PX) / F;
	return EYE[0] + (EYE[2] * (S + q * C)) / (C - q * S);
};

// ---- the building and its pipes
const FLOOR = 3.6;
const FLOORS = [0, 1, 2] as const;
const BASE = -4.3;
/** the front that is taken away stands this far before the section */
const FRONT = 4.5;
const HOLES = [-1.9, -3.9, -5.9, -7.9, -9.9] as const;
/** the two shallow pipes that gather the boreholes */
const [H1, H2] = [-1.25, -1.6];
const [R1, R2] = [7.65, 8.0];
/** where the branches run, under each floor's ceiling */
const branch = (k: number) => FLOOR * k + 2.96;

const quad = (x0: number, x1: number, y0: number, y1: number): Pair[] => [seen(x0, y0, 0), seen(x1, y0, 0), seen(x1, y1, 0), seen(x0, y1, 0)];
/** each floor: the rooms on the left, with the side windows, and on the right, and the stair between them */
const ROOMS = FLOORS.map((k) => {
	const [a, b] = [FLOOR * k, FLOOR * k + 3.26];
	return {
		left: [quad(0.34, 7.1, a, b), [seen(0, a + 0.76, -12.05), seen(0, a + 0.76, -0.62), seen(0, a + 3.04, -0.62), seen(0, a + 3.04, -12.05)]],
		stair: [quad(7.3, 11.3, a, b)],
		right: [quad(11.5, 18.66, a, b)]
	};
});
const PLANT = quad(0.34, 11.28, BASE, -0.34);
const STORE = quad(11.52, 18.66, BASE, -0.34);
/** the ground's cut face, round the basement; it is lit no further right than the plates are made for */
const SOIL: readonly Pair[] = [seen(-34, -0.12, 0), seen(-0.04, -0.12, 0), seen(-0.04, BASE + 0.02, 0), seen(-0.37, BASE + 0.02, 0), seen(-0.37, BASE - 0.42, 0), seen(3.1, BASE - 0.42, 0), seen(3.1, -26, 0), seen(-34, -26, 0)];

/** a run of pipe in the picture, and how far along it each of its points lies (0–1) */
type Run = { p: readonly Pair[]; len: number };
const run = (pts: readonly Vec[]): Run => {
	const p = pts.map((q) => seen(...q));
	return { p, len: p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0) };
};
const PUMP = BASE + 2;
const HEADERS = [
	run([[-10.6, H1, 0], [2.75, H1, 0], [2.75, H1, -1.8], [2.75, PUMP, -1.8]]),
	run([[-10.6, H2, 0], [2.4, H2, 0], [2.4, H2, -1.8], [2.4, PUMP, -1.8]])
];
/** what the header holds beyond the last borehole, off the picture's left side */
const BEYOND = [run([[-10.6, H1, 0], [-18, H1, 0]]), run([[-10.6, H2, 0], [-18, H2, 0]])];
const TANK = [
	run([[3.5, PUMP, -1.8], [3.5, -0.68, -1.8], [6.1, -0.71, -1.8], [6.1, BASE + 2.95, -1.8]]),
	run([[3.85, PUMP, -1.8], [3.85, -1.05, -1.8], [5.2, -1.05, -1.8], [5.2, BASE + 0.7, -1.8], [5.5, BASE + 0.7, -1.8]])
];
const TO_RISER = [
	run([[6.5, BASE + 2.5, -1.8], [R1, BASE + 2.5, -1.8], [R1, BASE + 2.5, -0.5], [R1, -0.34, -0.5]]),
	run([[6.35, BASE + 0.7, -1.5], [R2, BASE + 0.7, -1.5], [R2, BASE + 0.7, -0.5], [R2, -0.34, -0.5]])
];
const RISER = [run([[R1, 0, -0.5], [R1, 10.16, -0.5]]), run([[R2, 0, -0.5], [R2, 10.03, -0.5]])];
const BRANCHES = FLOORS.map((k) =>
	[branch(k), branch(k) - 0.13].flatMap((y) => [run([[R1, y, -0.5], [4.9, y, -0.5]]), run([[R1, y, -0.5], [14.2, y, -0.5]])])
);
/** the two pipes of each borehole, from just below the picture up to their header */
const boresTo = (y: number) => HOLES.map((x) => [run([[x - 0.09, y, 0.03], [x - 0.09, H1, 0.03]]), run([[x + 0.09, y, 0.03], [x + 0.09, H2, 0.03]])]);
const BORES: Record<FrameId, Run[][]> = { L: boresTo(-8.8), V: boresTo(-12.5) };
/** what is seen of the section: the building and the ground beside it (the shade of what stands falls on nothing else) */
const SECTION: readonly (readonly Pair[])[] = [quad(0, 19, -0.1, 10.9), [seen(-34, -0.1, 0), seen(80, -0.1, 0), seen(80, -30, 0), seen(-34, -30, 0)]];

// ---- the cut
/** after the picture has come in whole, a moment of the plain building; then the cut passes; then a moment again */
const WAIT = 0.8;
const OPEN = 3.6;
const REST = 0.4;
/** the cut is not quite square to the section, so that it leaves the building's side a strip at a time */
const SKEW = 0.3;
/** the plates and the photograph are the same picture above this row */
const TOP = 256;
/** the row the highest thing on the building's roof reaches */
const ROOF = 296;

/** 0–1: how the turf tears along the cut (z), slowly another way as the cut moves on (x) */
const hash = (i: number, j: number) => {
	const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
	return v - Math.floor(v);
};
const grain = (x: number, z: number) => {
	const [i, j] = [Math.floor(x), Math.floor(z)];
	const [a, b] = [ease(x - i), ease(z - j)];
	const at = (n: number) => hash(i, j + n) + (hash(i + 1, j + n) - hash(i, j + n)) * a;
	return at(0) + (at(1) - at(0)) * b;
};
/** a line across the lawn, torn by a few cm */
const turf = (x0: number, z0: number, x1: number, z1: number): Pair[] => {
	const [p, q] = [seen(x0, 0, z0), seen(x1, 0, z1)];
	const n = clamp(Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6), 1, 240);
	return Array.from({ length: n + 1 }, (_, i) => {
		const z = z0 + ((z1 - z0) * i) / n;
		const x = x0 + ((x1 - x0) * i) / n;
		return seen(x + (0.62 * grain(x * 0.45, z * 6) + 0.38 * grain(40 + x * 0.6, z * 17) - 0.5) * 0.085, 0, z);
	});
};

/** the column of the building's far front corner */
const SIDE = seen(19, 0, FRONT)[0];
/** the cut across the lawn from the building's front to the viewer, down to well below the picture */
const toViewer = (x: number) => turf(x, FRONT, x, EYE[2] - ((F * EYE[1]) / 2400 - (x - EYE[0]) * S) / C);

/** The edge of what still stands, in the picture, when the cut has come to `u` along the section: down the front of
 *  the building (then down its side), out along the lawn to the viewer. Right of it the section shows. */
const edgeAt = (u: number): Pair[] => {
	const lean = SKEW * FRONT;
	if (u - lean > 19) {
		// before it reaches the building: only the lawn is cut, where the building does not hide it
		const cut = turf(u, 0, u - lean, FRONT);
		const i = Math.max(0, cut.findIndex(([x]) => x >= SIDE));
		const top: Pair = i ? [SIDE, cut[i][1]] : seen(u, 0.16, 0);
		return [[top[0], TOP], top, ...cut.slice(i), ...toViewer(u - lean)];
	}
	const [x, z] = u >= lean ? [u - lean, FRONT] : [0, clamp(u / SKEW, -1.6, FRONT)];
	const foot = seen(x, 0, z);
	const near = u - lean;
	return [
		[foot[0], TOP],
		foot,
		...(u < 0 ? [seen(u, 0.16, 0)] : []),
		...(u < lean ? turf(Math.min(u, 0), Math.max(z, 0), near, FRONT) : []),
		...toViewer(near)
	];
};

// ---- a year: its winter and its summer, HALF s each. Seconds into each.
const HALF = 10.2;
const WARMED = [3.35, 4.05, 4.75] as const;
const COOLED = [1.7, 1.0, 0.3] as const;
const ON = 0.9;
/** the still (reduced motion): the middle of the first winter, every room warm */
const STILL_T = 8.1;
/** the water from the ground is only mild; what leaves the heat pump is warm: how much of the warm pipe shows */
const MILD = 0.5;
/** the heat drawn from the ground (winter) and put into it (summer): from … to. For the same load the ground takes
 *  more than it gives, as the heat pump's own work goes in with it: (1 + 1/4) to (1 − 1/4) at a COP of 4 */
const TAKE = [0.8, 9.6] as const;
const GIVE = [4.3, 9.9] as const;

type Fill = { run: Run; a: number; b: number; k: number };
type State = {
	/** 0–1: the warm light of each floor's rooms (left with the stair, right), the plant room, the store */
	left: number[];
	right: number[];
	plant: number;
	store: number;
	/** the rooms have been cooled (it lies under the warm light) */
	cool: number;
	/** the stretches of pipe that are warm */
	warm: Fill[];
	/** the winter outside: frost on the lawn, the trees bare */
	frost: number;
};

/** the year at t s after the building has opened */
const yearAt = (t: number, bores: readonly Run[][]): State => {
	const n = Math.floor(t / HALF);
	const a = t - n * HALF;
	const warm: Fill[] = [];
	const add = (runs: readonly Run[], from: number, to: number, k = 1) => {
		if (to - from > 0.001 && k > 0.004) for (const r of runs) warm.push({ run: r, a: from, b: to, k });
	};
	if (n % 2 === 0) {
		const out = MILD * (1 - ease(span(a, 9.4, 10.2)));
		// up the boreholes, all at nearly the same time, along to the heat pump, to the tank, up the riser
		bores.forEach((b, i) => add(b, 0, ease(span(a, 0.05 * (4 - i), 1.2 + 0.05 * (4 - i))), out));
		add(HEADERS, 0, ease(span(a, 1.0, 2.0)), out);
		add(BEYOND, 0, 1, out * ease(span(a, 0.9, 1.3)));
		add(TANK, 0, span(a, 1.9, 2.6));
		add(TO_RISER, 0, span(a, 2.4, 2.9));
		add(RISER, 0, span(a, 2.8, 4.6));
		FLOORS.forEach((k) => add(BRANCHES[k], 0, ease(span(a, WARMED[k] - 0.5, WARMED[k] + 0.15))));
		const on = (k: number, late: number) => ease(span(a, WARMED[k] + late, WARMED[k] + late + ON));
		return { left: FLOORS.map((k) => on(k, 0)), right: FLOORS.map((k) => on(k, 0.12)), plant: ease(span(a, 1.7, 2.6)), store: ease(span(a, 2.1, 3.0)), cool: n > 0 || a > 8 ? 1 : 0, warm, frost: ease(span(a, 0, 2.2)) };
	}
	// the other way round: the rooms from the top down, then out along the header and down the boreholes
	const out = 1 - ease(span(a, 9.4, 10.2));
	const down = (k: number, late: number) => 1 - ease(span(a, COOLED[k] + late, COOLED[k] + late + 1.1));
	FLOORS.forEach((k) => add(BRANCHES[k], 0, 1 - ease(span(a, COOLED[k], COOLED[k] + 0.6))));
	add(RISER, 0, 1 - span(a, 0.4, 2.5));
	add(TO_RISER, 0, 1 - span(a, 2.3, 2.8));
	add(TANK, 0, 1 - span(a, 2.6, 3.2));
	add(HEADERS, 1 - ease(span(a, 3.0, 4.2)), 1, out);
	add(BEYOND, 0, 1, out * ease(span(a, 4.1, 4.6)));
	bores.forEach((b, i) => add(b, 1 - ease(span(a, 3.6 + 0.16 * i, 5.4 + 0.16 * i)), 1, out));
	return { left: FLOORS.map((k) => down(k, 0)), right: FLOORS.map((k) => down(k, 0.12)), plant: 1 - ease(span(a, 2.5, 3.5)), store: 1 - ease(span(a, 2.2, 3.2)), cool: 1, warm, frost: 1 - ease(span(a, 0, 2.4)) };
};

// ---- the ground: the temperature round a line that gives or takes heat, q/4πk · E1(r²/4αt), for each borehole and
// each time the heat was switched, summed. α in m² a second of the scene (a season is some eight of them).
const ALPHA = 0.32;
const e1 = (z: number) =>
	z < 1
		? -Math.log(z) - 0.57721566 + z * (0.99999193 + z * (-0.24991055 + z * (0.05519968 + z * (-0.00976004 + z * 0.00107857))))
		: (Math.exp(-z) / z) * ((z * (z + 2.334733) + 0.250621) / (z * (z + 3.330657) + 1.681534));
/** the switchings so far: when, and by how much the heat into the ground changed. The last six seasons; what the
 *  oldest of them left has spread out, and is let go little by little, so that nothing jumps when it drops out */
const switched = (t: number) => {
	const n = Math.floor(t / HALF);
	const out: Pair[] = [];
	for (let k = Math.max(0, n - 5); k <= n; k++) {
		const [[a, b], full] = k % 2 ? [GIVE, 1.25 / 0.75] : [TAKE, -1];
		const q = n - k === 5 ? full * (1 - (t / HALF - n)) : full;
		if (t > k * HALF + a) out.push([k * HALF + a, q]);
		if (t > k * HALF + b) out.push([k * HALF + b, -q]);
	}
	return out;
};
const GX = 96;
const GY = 40;
/** the part of the wide picture the ground's field is worked out over */
const FIELD = { x: 0, y: 1190, w: 1000, h: 860 };
const COLS = Array.from({ length: GX }, (_, i) => along(FIELD.x + ((i + 0.5) / GX) * FIELD.w));
/** how much of it a place takes: none at the lawn, all from some 3 m down; and none far under the basement */
const DEPTH = Array.from({ length: GY }, (_, j) =>
	COLS.map((x) => {
		const d = (x - EYE[0]) * S + EYE[2] * C;
		const y = EYE[1] - ((FIELD.y + ((j + 0.5) / GY) * FIELD.h - PY) * d) / F;
		return ease((-0.5 - y) / 2.6) * ease((2.9 - x) / 2.6);
	})
);
/** a temperature → how much of the season's plate shows */
const shade = (q: number) => 0.95 * (1 - Math.exp(-Math.max(0, q - 0.12) / 2.4));

/** the scene goes on where it was when the stage makes a new painter on the same canvas (a turn of the screen) */
const CLOCKS = new WeakMap<HTMLCanvasElement, number>();
/** the frames stopped for longer than this, s: the scene was left, and opens again when it is next seen */
const GAP = 0.7;

/** a canvas to work on, with its context; none, where the browser has no more to give */
type Sheet = { c: HTMLCanvasElement; x: CanvasRenderingContext2D };
const sheetOf = (w: number, h: number): Sheet | undefined => {
	if (typeof document === 'undefined') return;
	const c = document.createElement('canvas');
	[c.width, c.height] = [w, h];
	const x = c.getContext('2d');
	return x ? { c, x } : undefined;
};
/** their memory given back, at once rather than when they are collected */
const drop = (list: readonly Sheet[]) => {
	for (const s of list) s.c.width = s.c.height = 1;
};

export const makeRenewOne: MakePainter = ({ front: ctx, frame }) => {
	const me = claimAI(ctx.canvas);
	const active = () => ownsAI(ctx.canvas, me);
	const [wx, wy, ww] = WIN[frame];
	let view: View | undefined;
	/** s since the scene came in whole */
	let clock = CLOCKS.get(ctx.canvas) ?? 0;
	let last = -1;
	let calm = false;
	let drawn = '';
	/** 0–1: a painter that takes the scene over on its way (a turn of the screen) lets its pictures in over a moment */
	let glow = clock > WAIT ? 0 : 1;
	const again = () => {
		drawn = '';
		draw();
	};
	const open = makePlate(frame, 'renew-one', 'open', active, again);
	const warm = makePlate(frame, 'renew-one', 'warm', active, again);
	const cool = makePlate(frame, 'renew-one', 'cool', active, again);
	const pipes = makePlate(frame, 'renew-one', 'pipe', active, again);
	const frost = makePlate(frame, 'renew-one', 'frost', active, again);
	const photo = stagePhoto(ctx.canvas, frame, 'renew-one', active, again);

	/** the canvases it works on: each plate at the size it is drawn at, so that a frame only copies it; the two seasons'
	 *  masks; and the ground's field */
	let work: { cuts: Sheet[]; masks: Sheet[]; ground: Sheet; field: ImageData } | undefined;
	/** the browser had none to give: the photograph stands alone, and they are asked for again when the box changes */
	let short = false;
	const from: (HTMLImageElement | undefined)[] = [];
	/** canvas px to a px of the wide picture, and where its corner lies */
	let k = 1;
	let ox = 0;
	let oy = 0;
	/** the part of the canvas each plate is needed in: under TOP (open), the building and the ground beside it (seasons,
	 *  pipes), the lawn and what stands on it (frost) */
	let whole = { x: 0, y: 0, w: 0, h: 0 };
	let part = whole;
	let lawn = whole;

	const place = (v: View) => {
		const dpr = scaleOf(ctx.canvas, v);
		k = (v.dw / ww) * dpr;
		ox = v.ox * dpr - wx * k;
		oy = v.oy * dpr - wy * k;
		const [W, H] = [ctx.canvas.width, ctx.canvas.height];
		const box = (x0: number, y0: number, x1: number, y1: number) => {
			const [a, b] = [clamp(Math.floor(ox + x0 * k), 0, W), clamp(Math.floor(oy + y0 * k), 0, H)];
			return { x: a, y: b, w: Math.max(0, clamp(Math.ceil(ox + x1 * k), 0, W) - a), h: Math.max(0, clamp(Math.ceil(oy + y1 * k), 0, H) - b) };
		};
		whole = box(-9999, TOP, 9999, 9999);
		part = box(-9999, 380, 1920, 9999);
		lawn = box(-9999, 380, 9999, 1300);
		free();
		short = false;
	};

	const free = () => {
		if (work) drop([...work.cuts, ...work.masks, work.ground]);
		work = undefined;
		from.length = 0;
	};
	const sheets = () => {
		if (work || short) return work;
		const all = [whole, part, part, part, lawn, part, part, { w: GX, h: GY }].map((b) => sheetOf(Math.max(1, b.w), Math.max(1, b.h)));
		const got = all.filter((s) => s !== undefined);
		if (got.length < all.length) {
			drop(got);
			short = true;
			return;
		}
		return (work = { cuts: got.slice(0, 5), masks: got.slice(5, 7), ground: got[7], field: got[7].x.createImageData(GX, GY) });
	};
	/** what the building opens on is there; and what its year is made of */
	const opens = () => !!(open.img() && photo() && sheets());
	const turns = () => [warm, cool, pipes, frost].every((p) => p.img());

	/** a plate at the canvas's size: cut once, and again when a larger file comes */
	const cutOf = (i: number, img: HTMLImageElement | undefined, b: typeof whole) => {
		const v = view;
		const cut = sheets()?.cuts[i];
		if (!cut || !img || !v || b.w < 1 || b.h < 1) return;
		const { c, x: to } = cut;
		if (from[i] !== img) {
			const dpr = scaleOf(ctx.canvas, v);
			to.imageSmoothingQuality = 'high';
			to.clearRect(0, 0, b.w, b.h);
			to.drawImage(img, v.ox * dpr - b.x, v.oy * dpr - b.y, v.dw * dpr, v.dh * dpr);
			from[i] = img;
		}
		return c;
	};

	const trace = (to: CanvasRenderingContext2D, p: readonly Pair[]) => p.forEach(([x, y], i) => to[i ? 'lineTo' : 'moveTo'](x, y));
	const fill = (to: CanvasRenderingContext2D, shapes: readonly (readonly Pair[])[], a: number) => {
		if (a < 0.004) return;
		to.globalAlpha = a;
		to.beginPath();
		for (const p of shapes) {
			trace(to, p);
			to.closePath();
		}
		to.fill();
	};
	/** a stretch of pipe; where it ends on the way, it thins out over a few px instead of stopping dead */
	const pipe = (to: CanvasRenderingContext2D, { run: r, a, b, k: s }: Fill) => {
		const whole = a <= 0 && b >= 1;
		// four strokes, each a little shorter: together the pipe's own light where all of them lie
		to.globalAlpha = whole ? s : 1 - (1 - Math.min(s, 0.985)) ** 0.25;
		to.lineWidth = 12.5;
		for (const q of whole ? [0] : [60, 40, 20, 0]) {
			const p0 = a > 0 ? Math.max(0, a * (r.len + 60) - q) : 0;
			const p1 = b < 1 ? Math.min(r.len, b * (r.len + 60) - 60 + q) : r.len;
			if (p1 - p0 < 1) continue;
			to.setLineDash([p1 - p0, 99999]);
			to.lineDashOffset = -p0;
			to.beginPath();
			trace(to, r.p);
			to.stroke();
		}
		to.setLineDash([]);
	};

	/** the ground's field at t, as the warm plate's share or the cool one's; whether any of it shows */
	const heat = (t: number, sign: 1 | -1) => {
		const past = switched(t);
		if (!work || !past.length) return false;
		const { ground, field } = work;
		let most = 0;
		const line = COLS.map((x) => {
			let q = 0;
			for (const h of HOLES) {
				const r2 = Math.max(0.14, Math.abs(x - h)) ** 2;
				for (const [at, dq] of past) q += dq * e1(r2 / (4 * ALPHA * Math.max(1e-3, t - at)));
			}
			const s = shade(sign * q);
			most = Math.max(most, s);
			return s;
		});
		if (most < 0.004) return false;
		for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) field.data[(j * GX + i) * 4 + 3] = 255 * line[i] * DEPTH[j][i];
		ground.x.putImageData(field, 0, 0);
		return true;
	};

	/** a plate, only where `paint` has painted (px of the wide picture) */
	const through = (i: 0 | 1, plate: HTMLCanvasElement | undefined, paint: (to: CanvasRenderingContext2D) => void) => {
		if (!plate || !work) return;
		const { c, x: to } = work.masks[i];
		to.setTransform(1, 0, 0, 1, 0, 0);
		to.globalCompositeOperation = 'source-over';
		to.globalAlpha = 1;
		to.clearRect(0, 0, part.w, part.h);
		to.setTransform(k, 0, 0, k, ox - part.x, oy - part.y);
		to.fillStyle = to.strokeStyle = '#000';
		to.lineJoin = 'round';
		paint(to);
		to.globalAlpha = 1;
		to.globalCompositeOperation = 'source-in';
		to.setTransform(1, 0, 0, 1, 0, 0);
		to.drawImage(plate, 0, 0);
		ctx.drawImage(c, part.x, part.y);
	};
	const soil = (to: CanvasRenderingContext2D) => {
		if (!work) return;
		to.save();
		to.beginPath();
		trace(to, SOIL);
		to.closePath();
		to.clip();
		// soft as it is, it needs no better than the plainest smoothing, and the best costs many times as much
		to.imageSmoothingQuality = 'low';
		to.drawImage(work.ground.c, FIELD.x, FIELD.y, FIELD.w, FIELD.h);
		to.restore();
	};

	/** the building as it is at t: the winter outside, the cooled rooms and ground, the warmed ones, the warm pipes */
	const year = (y: State, t: number) => {
		const winter = y.frost > 0.004 ? cutOf(4, frost.img(), lawn) : undefined;
		if (winter) {
			ctx.globalAlpha = glow * y.frost;
			ctx.drawImage(winter, lawn.x, lawn.y);
			ctx.globalAlpha = glow;
		}
		const cooled = heat(t, -1);
		if (cooled || y.cool)
			through(1, cutOf(2, cool.img(), part), (to) => {
				if (cooled) soil(to);
				for (const r of ROOMS) fill(to, [...r.left, ...r.stair, ...r.right], y.cool);
				fill(to, [PLANT, STORE], y.cool);
			});
		const warmed = heat(t, 1);
		if (warmed || y.plant || y.store || y.left.some(Boolean) || y.right.some(Boolean))
			through(0, cutOf(1, warm.img(), part), (to) => {
				if (warmed) soil(to);
				ROOMS.forEach((r, n) => {
					fill(to, r.left, y.left[n]);
					fill(to, r.stair, y.left[n]);
					fill(to, r.right, y.right[n]);
				});
				fill(to, [PLANT], y.plant);
				fill(to, [STORE], y.store);
			});
		if (y.warm.length)
			through(0, cutOf(3, pipes.img(), part), (to) => {
				for (const f of y.warm) pipe(to, f);
			});
	};

	const draw = () => {
		if (!active() || !view) return;
		const at = calm ? WAIT + OPEN + REST + STILL_T : clock;
		const p = span(at, WAIT, WAIT + OPEN);
		const t = at - WAIT - OPEN - REST;
		// the same picture as the one that is up: nothing to do. The ground, slow, is worked out a dozen times a second
		const y = p >= 1 && t > 0 && turns() ? yearAt(t, BORES[frame]) : undefined;
		const now = p <= 0 || !opens() ? 'closed' : p < 1 ? `cut ${p}` : y ? [Math.round(t * 12), ...y.left, ...y.right, y.plant, y.store, y.cool, y.frost, glow, ...y.warm.flatMap((f) => [f.a, f.b, f.k])].map((q) => q.toFixed(3)).join() : `open ${glow}`;
		if (now === drawn) return;
		drawn = now;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		const plate = now === 'closed' ? undefined : cutOf(0, open.img(), whole);
		if (!plate) {
			ctx.restore();
			return;
		}
		ctx.globalAlpha = glow;
		if (p < 1) {
			// from past the box's right side to past the foot of its left one
			const [xr, xl, yb] = [(ctx.canvas.width - ox) / k, -ox / k, (ctx.canvas.height - oy) / k];
			const far = PX - (F * S) / C;
			const end = Math.min(700, far + ((xl - far) * 735) / Math.max(735, yb - PY)) - 110;
			// nearly even, so that the building itself takes its time
			const go = p < 0.5 ? 0.5 * (2 * p) ** 1.25 : 1 - 0.5 * (2 - 2 * p) ** 1.25;
			const edge = edgeAt(along(xr + 40 + (end - xr - 40) * go));
			ctx.setTransform(k, 0, 0, k, ox, oy);
			ctx.beginPath();
			trace(ctx, [...edge, [9999, 9999], [9999, TOP]]);
			ctx.closePath();
			ctx.clip();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.drawImage(plate, whole.x, whole.y);
			// what still stands keeps the daylight off the section close behind it
			ctx.setTransform(k, 0, 0, k, ox, oy);
			ctx.beginPath();
			for (const q of SECTION) {
				trace(ctx, q);
				ctx.closePath();
			}
			ctx.clip();
			ctx.lineJoin = 'round';
			ctx.strokeStyle = '#14181c';
			const fade = 1 - ease(span(p, 0.86, 1));
			ctx.beginPath();
			trace(ctx, edge);
			ctx.globalAlpha = 0.05 * fade * glow;
			for (let i = 0; i < 16; i++) {
				ctx.lineWidth = 3 + 0.8 * i * i;
				ctx.stroke();
			}
		} else {
			ctx.drawImage(plate, whole.x, whole.y);
			if (y) year(y, t);
		}
		ctx.restore();
	};

	/** cutting a plate to size takes longer than a frame has: each is cut while the picture stands still */
	const prepare = () => {
		if (clock > 0 && clock < WAIT) cutOf(0, photo() ? open.img() : undefined, whole);
		else if (clock > WAIT + OPEN && clock < WAIT + OPEN + REST) {
			const next = ([[1, warm, part], [2, cool, part], [3, pipes, part], [4, frost, lawn]] as const).find(([i, p]) => p.img() && from[i] !== p.img());
			if (next) cutOf(next[0], next[1].img(), next[2]);
		}
	};

	/** on the landing the picture comes in band by band (Landing.svelte): 1 it is in whole, 0 none of it is, −1 on its
	 *  way; on an area's own page it is there from the start */
	const holder = ctx.canvas.closest?.('.frame') as HTMLElement | null;
	const shown = () => {
		const clip = holder?.style.clipPath;
		if (!clip || clip === 'none') return 1;
		return [...clip.matchAll(/(-?[\d.]+)% [\d.]+%/g)].some((m) => +m[1] < 99.9) ? -1 : 0;
	};

	return {
		/** going up, the stage takes the building's roof no further than its own edge */
		get room() {
			return view ? Math.max(0, view.oy + ((ROOF - wy) / ww) * view.dw - 4) : Infinity;
		},
		resize(v) {
			view = v;
			place(v);
			for (const p of [open, warm, cool, pipes, frost]) p.want(v, scaleOf(ctx.canvas, v));
			again();
		},
		frame(now, dt) {
			if (!view) return;
			calm = false;
			const s = shown();
			if (s === 0 || (last >= 0 && now - last > GAP)) [clock, glow] = [0, 1];
			last = now;
			// it waits closed until it is in whole and the picture it opens on has come, and open until its year's have
			if (clock > 0 || s === 1) {
				const next = clock + dt;
				if (next <= WAIT || (opens() && (next <= WAIT + OPEN + REST || turns()))) {
					clock = next;
					glow = Math.min(1, glow + dt / 0.5);
				}
			}
			CLOCKS.set(ctx.canvas, clock);
			prepare();
			draw();
		},
		still() {
			calm = true;
			clock = Math.max(clock, WAIT + OPEN + REST + STILL_T);
			glow = 1;
			CLOCKS.set(ctx.canvas, clock);
			draw();
		},
		dispose() {
			leaveAI(ctx.canvas, me);
			free();
		}
	};
};
