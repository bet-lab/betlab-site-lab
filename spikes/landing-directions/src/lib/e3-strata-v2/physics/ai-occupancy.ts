// The landing's AI scene as occupancy-predictive control (`?ai=u`, scenes.ts `trialPhoto`): a five-storey
// office building seen straight on across its forecourt, from eye height, in the neighbouring scenes' light.
// The photograph has no one in it; the people are drawn only by what they leave on the ground.
//
// People cross the square to the entrance and later come out again. What the building's sensors see is
// drawn in ink: each walker's steps, laid on the paving in its perspective and fading behind them (the
// newest, darkest, is where the walker is). What the model makes of it is drawn in the one accent:
// - a moment after a walker's steps come into the box (timed from where the box's crop lets them in), the
//   model guesses where they are going: a line of fine dots on the ground from the walker to the door, then
//   on from the door up the pier beside the entrance and along a floor to under one room (the route behind
//   the facade, at the floors' own levels), held a moment and let go;
// - that room is made ready before the walker reaches the door: its glass takes a soft warm light,
//   brightest under the ceiling, screened over the photograph's own glass (the photograph is drawn under it
//   here, as the canvas cannot blend with the picture beneath it);
// - the guess on the ground is used up as the walker walks it (the dots behind them go);
// - when someone comes out of the door, the room they were in cools back to clear glass.
// Everything is laid in the photograph's own space: the ground through the camera the photograph was
// measured for (its horizon, the vanishing point of the paving's joints, the tree pits' squares), the
// building on its facade plane (its window grid and floor heights); the trees' trunks stand in front of
// the ground's marks. The day runs as a loop of PERIOD seconds: four people come in and four go out.
import type { FrameId, MakePainter, View } from '../scenes.js';
import { ownMedia } from '../scenes.js';
import { claimAI, ownsAI } from './ai-owner.js';

/**
 * Each frame's photograph and its camera, measured on it (px of the frame's photograph): the vanishing
 * point of the paving's joints (cx, horizon hy), the focal length f (the tree pits taken as squares), the
 * camera's height H (m) from the floor heights (3.7 m), and the distance D (m) to the facade.
 */
type Cam = { w: number; h: number; cx: number; hy: number; f: number; H: number; D: number };
const CAMS: Record<FrameId, Cam> = {
	L: { w: 2336, h: 1752, cx: 1168, hy: 1366.5, f: 1700, H: 1.7, D: 33 },
	V: { w: 1817, h: 2272, cx: 906, hy: 1514.3, f: 1600, H: 1.77, D: 37.3 }
};

/**
 * The facade, px of the frame's photograph: the five bays' glass (x), the upper floors' glass (y, top and
 * bottom), and where each floor's slab meets the facade (its walking level, under the sill). The trunks
 * (x0, x1, top, foot) stand in front of the paving behind them. The frames (x0, x1) are the window's own
 * upright members across the glass of the rooms' bays, alike on every floor: never warmed.
 */
type Floor = 2 | 3 | 4 | 5;
type Face = {
	bays: readonly (readonly [number, number])[];
	glass: Record<Floor, readonly [number, number]>;
	level: Record<Floor, number>;
	trunks: readonly (readonly [number, number, number, number])[];
	frames: Record<number, readonly (readonly [number, number])[]>;
};
const FACES: Record<FrameId, Face> = {
	L: {
		bays: [
			[265, 512],
			[665, 910],
			[1058, 1278],
			[1437, 1682],
			[1822, 2069]
		],
		glass: { 2: [1107, 1226], 3: [916, 1035], 4: [727, 845], 5: [539, 657] },
		level: { 2: 1272, 3: 1081, 4: 891, 5: 703 },
		trunks: [
			[11, 26, 1380, 1494],
			[57, 78, 1380, 1558],
			[426, 437, 1380, 1494],
			[1897, 1909, 1380, 1494],
			[2263, 2285, 1380, 1558],
			[2310, 2326, 1380, 1494]
		],
		frames: {
			1: [
				[665, 674],
				[693, 707],
				[868, 883],
				[901, 910]
			],
			3: [
				[1437, 1446],
				[1465, 1479],
				[1641, 1655],
				[1673, 1682]
			]
		}
	},
	V: {
		bays: [
			[211, 398],
			[517, 685],
			[823, 994],
			[1140, 1309],
			[1438, 1610]
		],
		glass: { 2: [1299, 1404], 3: [1139, 1245], 4: [980, 1086], 5: [821, 926] },
		level: { 2: 1443, 3: 1284, 4: 1125, 5: 965 },
		trunks: [
			[7, 21, 1500, 1634],
			[43, 61, 1500, 1678],
			[331, 341, 1500, 1627],
			[1475, 1487, 1500, 1627],
			[1759, 1778, 1500, 1678],
			[1796, 1811, 1500, 1634]
		],
		frames: {
			1: [
				[517, 525],
				[541, 551],
				[677, 685]
			],
			3: [
				[1140, 1149],
				[1275, 1286],
				[1301, 1309]
			]
		}
	}
};

/** the rooms made ready: floor and bay (counted from the left), in the inner bays (a near-square box cuts the
 * outer ones). A box too low for a room's floor brings the room down its bay to the highest floor in view. */
const ROOMS: readonly (readonly [Floor, number])[] = [
	[5, 1],
	[4, 3],
	[3, 1],
	[5, 3]
];

type W2 = readonly [number, number];
/** the ways across the square, m: across (right +) and out from the facade, through the door at (0, 0.3) */
const DOOR: W2 = [0, 0.3];
const WAYS: readonly (readonly W2[])[] = [
	// in: from the near left, the far right, the near right, the far left
	[[-10, 25], [-6.5, 18], [-3, 10], [-0.8, 4], DOOR],
	[[24, 12], [15, 9], [7, 5.5], [2, 2.5], DOOR],
	[[8, 27], [5.5, 19], [2.6, 11], [0.6, 4], DOOR],
	[[-24, 14], [-15, 10.5], [-7, 6], [-2, 2.6], DOOR],
	// out: to the near right, the far left, the near left, the far right
	[DOOR, [0.8, 4], [3.5, 11], [7, 19], [10.5, 27]],
	[DOOR, [-2.2, 3], [-8, 7], [-16, 11], [-25, 15]],
	[DOOR, [-0.5, 4], [-2, 11], [-4.5, 19], [-6.5, 28]],
	[DOOR, [2.4, 2.8], [8.5, 6.5], [16, 9], [25, 11]]
];

/** one loop of the day, s */
const PERIOD = 32;
/** who comes and goes: when, along which way, to or from which room */
// one comes in every 8 s and stays a while, so that at most two rooms are warm at once: the one being made
// ready and the one its walker has just reached
const MOVES: readonly { at: number; way: number; room: number; out: boolean }[] = [
	{ at: 0, way: 0, room: 0, out: false },
	{ at: 7, way: 5, room: 3, out: true },
	{ at: 8, way: 1, room: 1, out: false },
	{ at: 15, way: 7, room: 0, out: true },
	{ at: 16, way: 2, room: 2, out: false },
	{ at: 23, way: 6, room: 1, out: true },
	{ at: 24, way: 3, room: 3, out: false },
	{ at: 31, way: 4, room: 2, out: true }
];
/** each room's walker coming in and the time its walker comes out */
const ROOM_IN = ROOMS.map((_, r) => MOVES.findIndex((m) => !m.out && m.room === r));
const ROOM_OUT = ROOMS.map((_, r) => MOVES.find((m) => m.out && m.room === r)!.at);
/** walking pace, m/s (the day runs faster than the clock) */
const PACE = 2.6;
/** the model's guess comes LEAD s after a walker's first step in the box (not before GUESS s into the walk,
 * and at least AHEAD s before they reach the door): the ground's dots, then the route, then the room */
const GUESS = 1.6;
const LEAD = 1.2;
const AHEAD = 3.2;
const SWEEP_GROUND = 0.8;
const SWEEP_ROUTE = 1.2;
/** the least time (s) by which the room starts to warm before its walker reaches the door */
const BEFORE = 0.5;
/** the route up the building stays HOLD s once drawn, then fades over FADE s */
const HOLD = 3;
const FADE = 1.6;
/** a room warms over RISE s once its route is drawn, and cools over FALL s once its walker comes out */
const RISE = 4.2;
const FALL = 3.2;
/** a step on the ground fades over TRAIL s */
const TRAIL = 5;
/** the still (reduced motion): this walker on their way, its route drawn and its room warming; the room the
 * one before has just reached; and someone going out, whose room has cooled */
const STILL_MOVE = 4;

/** steps, m: their spacing, length, width, offset to either side; the guess's dot spacing and radius */
const STEP = 0.72;
const STEP_LEN = 0.22;
const STEP_W = 0.06;
const STEP_SIDE = 0.12;
const DOT = 0.9;
const DOT_R = 0.075;
/** the route's dots on the facade, m: spacing and radius */
const ROUTE_DOT = 0.75;
const ROUTE_R = 0.07;

const INK = (a: number) => `rgba(58,72,86,${a.toFixed(3)})`;
const ACC = (a: number) => `rgba(206,118,62,${a.toFixed(3)})`;
/** a room's warmth (0–1 a channel), screened over its glass: its strength under the ceiling and at the sill */
const WARM = [250 / 255, 182 / 255, 72 / 255] as const;
const WARM_TOP = 1;
const WARM_FOOT = 0.5;

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x: number) => {
	const k = clamp(x);
	return k * k * (3 - 2 * k);
};
const mod = (x: number, m: number) => ((x % m) + m) % m;

/** a smooth path through the points (Catmull-Rom), as a polyline with its arc lengths */
type Line = { p: W2[]; s: number[]; len: number };
const smooth = (P: readonly W2[], n = 16): Line => {
	const p: W2[] = [];
	for (let i = 0; i < P.length - 1; i++) {
		const a = P[Math.max(0, i - 1)];
		const b = P[i];
		const c = P[i + 1];
		const d = P[Math.min(P.length - 1, i + 2)];
		for (let k = 0; k < n; k++) {
			const t = k / n;
			const t2 = t * t;
			const t3 = t2 * t;
			const f = (q: number, r: number, u: number, v: number) => 0.5 * (2 * r + (u - q) * t + (2 * q - 5 * r + 4 * u - v) * t2 + (3 * r - q - 3 * u + v) * t3);
			p.push([f(a[0], b[0], c[0], d[0]), f(a[1], b[1], c[1], d[1])]);
		}
	}
	p.push(P[P.length - 1]);
	const s = [0];
	for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
	return { p, s, len: s[s.length - 1] };
};
/** the point at arc length `at` along a line, and the direction there */
const along = (L: Line, at: number): [number, number, number, number] => {
	const x = clamp(at, 0, L.len);
	let i = 1;
	while (i < L.s.length - 1 && L.s[i] < x) i++;
	const a = L.p[i - 1];
	const b = L.p[i];
	const seg = L.s[i] - L.s[i - 1] || 1;
	const t = (x - L.s[i - 1]) / seg;
	return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / seg, (b[1] - a[1]) / seg];
};

/**
 * The ways are laid out on the wide frame's square. The tall frame sees much more of the square in front
 * (to 34 m out, the wide one to 25 m), so a way is walked in it where it falls in the picture: at the same
 * share of the way from the facade's foot down to the picture's foot, and of the way out from the middle to
 * the side. Each way keeps its time, walked at the pace its length in that frame asks.
 */
const toFrame = (cam: Cam, [u, d]: W2): W2 => {
	const W = CAMS.L;
	const Z = Math.max(0.6, W.D - d);
	const footW = W.hy + (W.f * W.H) / W.D;
	const t = (W.hy + (W.f * W.H) / Z - footW) / (W.h - footW);
	const side = (W.f * u) / Z / W.cx;
	const foot = cam.hy + (cam.f * cam.H) / cam.D;
	const z = (cam.f * cam.H) / (foot + t * (cam.h - foot) - cam.hy);
	return [(side * cam.cx * z) / cam.f, cam.D - z];
};
const WALK = WAYS.map((w) => smooth(w).len / PACE);

/** the day's clock, kept when the stage makes this version anew on the same canvas (the phone turned, the
 * language changed) */
const CLOCKS = new WeakMap<HTMLCanvasElement, { clock: number }>();

export const makeAIOccupancy: MakePainter = ({ front, frame, dpr }) => {
	const me = claimAI(front.canvas);
	const cam = CAMS[frame];
	const face = FACES[frame];
	// the frame's ways, and the pace each is walked at
	const lines = WAYS.map((w) => smooth(w.map((p) => toFrame(cam, p))));
	const paces = lines.map((L, i) => L.len / WALK[i]);
	let view: View | undefined;
	const st = CLOCKS.get(front.canvas) ?? { clock: 0 };
	CLOCKS.set(front.canvas, st);
	/** box px per photograph px */
	let k = 1;
	/** the photograph's px → the box */
	const bx = (x: number) => (view ? view.ox + (x / cam.w) * view.dw : 0);
	const by = (y: number) => (view ? view.oy + (y / cam.h) * view.dh : 0);
	/** a point on the ground (m across, m out from the facade) → the box, and the box px per metre there */
	const g = (u: number, d: number): [number, number, number] => {
		const Z = Math.max(0.6, cam.D - d);
		return [bx(cam.cx + (cam.f * u) / Z), by(cam.hy + (cam.f * cam.H) / Z), (cam.f / Z) * k];
	};
	/** px per metre on the facade (photograph px) */
	const pxm = cam.f / cam.D;

	/** a room's route from the door, up the pier beside the entrance on its side, and along its floor to
	 * under its window (photograph px) */
	const piers = [(face.bays[1][1] + face.bays[2][0]) / 2, (face.bays[2][1] + face.bays[3][0]) / 2];
	const routeOf = (floor: Floor, bay: number) => {
		const [x0, x1] = face.bays[bay];
		const mid = (x0 + x1) / 2;
		const pier = piers[bay < 2 ? 0 : 1];
		const foot = cam.hy + (cam.f * cam.H) / cam.D - 0.25 * pxm;
		const lv = face.level[floor];
		const pts: W2[] = [
			[cam.cx, foot],
			[pier, foot],
			[pier, lv],
			[mid, lv]
		];
		// dots every ROUTE_DOT m along it
		const dots: W2[] = [];
		for (let i = 0; i < pts.length - 1; i++) {
			const [ax, ay] = pts[i];
			const [cx, cy] = pts[i + 1];
			const n = Math.max(1, Math.round(Math.hypot(cx - ax, cy - ay) / (ROUTE_DOT * pxm)));
			for (let j = i === 0 ? 1 : 0; j < n; j++) dots.push([ax + ((cx - ax) * j) / n, ay + ((cy - ay) * j) / n]);
		}
		dots.push(pts[pts.length - 1]);
		return dots;
	};
	/** the floor each room is on in this box, and its route (none when no floor of its bay is in the box) */
	let floors: (Floor | null)[] = ROOMS.map(([f]) => f);
	let routes: (W2[] | null)[] = ROOMS.map(([f, bay]) => routeOf(f, bay));
	/** when, into each walk coming in, the model guesses (s): set for the box, from where the walker comes in
	 * (never, for one whose steps never come into the box) */
	let go = MOVES.map(() => GUESS);
	/** how long each guess takes to draw out, as a share of SWEEP_GROUND and SWEEP_ROUTE: less for a walk that
	 * is short in the box, so its room still starts to warm before its walker is at the door */
	let span = MOVES.map(() => 1);
	let stillT = 22;

	/** the two ends, in the box, of the i-th step of a walk, made s m along it (left and right feet in turn) */
	const footprint = (L: (typeof lines)[number], i: number, s: number) => {
		const [u, d, du, dd] = along(L, s);
		const side = (i % 2 ? 1 : -1) * STEP_SIDE;
		const pu = u - dd * side;
		const pd = d + du * side;
		return [
			g(pu - (du * STEP_LEN) / 2, pd - (dd * STEP_LEN) / 2),
			g(pu + (du * STEP_LEN) / 2, pd + (dd * STEP_LEN) / 2)
		];
	};
	/** whether a room's glass and the floor under it are in the box: whole, or (for a box too small for any whole
	 * floor of that bay) with the glass cut at the box's edge but most of its width and height in */
	const seen = (v: View, floor: Floor, bay: number, whole: boolean) => {
		const [x0, x1] = face.bays[bay].map(bx);
		const [g0, g1] = face.glass[floor].map(by);
		if (by(face.level[floor]) > v.H - 2) return false;
		if (whole) return x0 >= 2 && x1 <= v.W - 2 && g0 >= 2;
		const part = (a: number, b: number, n: number) => (Math.min(n, b) - Math.max(0, a)) / (b - a);
		return part(x0, x1, v.W) >= 0.55 && part(g0, g1, v.H) >= 0.55;
	};
	/** the time into a walk at which the model guesses, in this box: LEAD s after the first step in it, earlier
	 * (to AHEAD s before the door) if the walk in the box is short, but never before that first step */
	const guessAt = (v: View, way: number) => {
		const L = lines[way];
		const inBox = ([x, y]: number[]) => x >= 2 && x <= v.W - 2 && y >= 2 && y <= v.H - 2;
		let s = STEP * 0.5;
		for (let i = 0; s < L.len; i++, s += STEP) {
			const [p, q] = footprint(L, i, s);
			if (inBox(p) && inBox(q)) break;
		}
		if (s >= L.len) return Infinity;
		const enter = s / paces[way];
		return Math.max(GUESS, Math.min(enter + LEAD, Math.max(enter + 0.3, WALK[way] - AHEAD)));
	};

	/** how warm each room is (0–1) at a time of the loop: from its walker's guess until its walker comes out */
	const warm = (room: number, t: number) => {
		const i = ROOM_IN[room];
		if (!Number.isFinite(go[i])) return 0;
		const start = MOVES[i].at + go[i] + (SWEEP_GROUND + SWEEP_ROUTE * 0.6) * span[i];
		const hold = mod(ROOM_OUT[room] - start, PERIOD);
		const tau = mod(t - start, PERIOD);
		if (tau < hold) return ease(tau / RISE);
		return 1 - ease((tau - hold) / FALL);
	};

	const clipGround = (ctx: CanvasRenderingContext2D) => {
		if (!view) return;
		ctx.beginPath();
		ctx.rect(0, 0, view.W, view.H);
		for (const [x0, x1, top, foot] of face.trunks) ctx.rect(bx(x0), by(top), bx(x1) - bx(x0), by(foot) - by(top));
		ctx.clip('evenodd');
	};

	// the warmed glass. The canvas lies over the picture and cannot blend with it, so each room's glass is drawn
	// here from the same photograph, with the warmth screened over its panes only (not their dark frames, the
	// shaded head of the opening or the stone), brightest under the ceiling; that is laid over the picture at
	// the warmth's strength w, which gives the picture screened with w of the warmth. Made once for the box.
	const doc = typeof document !== 'undefined';
	let photo: HTMLImageElement | null = null;
	/** the moment last drawn, drawn again when the photograph comes (the still is drawn only once) */
	let last = -1;
	if (doc) {
		const img = new Image();
		img.decoding = 'async';
		img.onload = () => {
			photo = img;
			if (view && last >= 0 && front.canvas.isConnected && ownsAI(front.canvas, me)) draw(last);
		};
		img.src = ownMedia(frame === 'L' ? 'ai-occupancy-fg-2336.webp' : 'ai-occupancy-v-fg-1080.webp');
	}
	type Glow = { X0: number; Y0: number; X1: number; Y1: number; c: HTMLCanvasElement } | null;
	let glows: Glow[] = [];
	let glowsMade = false;
	const makeGlow = (bay: number, x0: number, y0: number, x1: number, y1: number): Glow => {
		if (!photo || !view) return null;
		// the canvas's scale now (the stage keeps the painter when only the pixel ratio changes)
		const d = front.getTransform().a || dpr.front;
		// on the canvas's own pixels, inside the box
		const X0 = Math.floor(Math.max(0, x0) * d) / d;
		const Y0 = Math.floor(Math.max(0, y0) * d) / d;
		const X1 = Math.ceil(Math.min(view.W, x1) * d) / d;
		const Y1 = Math.ceil(Math.min(view.H, y1) * d) / d;
		const pw = Math.round((X1 - X0) * d);
		const ph = Math.round((Y1 - Y0) * d);
		if (pw < 1 || ph < 1) return null;
		const c = document.createElement('canvas');
		c.width = pw;
		c.height = ph;
		const cx = c.getContext('2d', { willReadFrequently: true });
		if (!cx) return null;
		cx.imageSmoothingEnabled = true;
		cx.imageSmoothingQuality = 'high';
		const nw = photo.naturalWidth;
		const nh = photo.naturalHeight;
		cx.drawImage(photo, ((X0 - view.ox) / view.dw) * nw, ((Y0 - view.oy) / view.dh) * nh, ((X1 - X0) / view.dw) * nw, ((Y1 - Y0) / view.dh) * nh, 0, 0, pw, ph);
		const px = cx.getImageData(0, 0, pw, ph);
		const q = px.data;
		const lum = new Float32Array(pw * ph);
		const hist = new Uint32Array(64);
		for (let o = 0, n = 0; n < lum.length; n++, o += 4) {
			lum[n] = (0.2126 * q[o] + 0.7152 * q[o + 1] + 0.0722 * q[o + 2]) / 255;
			hist[Math.min(63, Math.floor(lum[n] * 64))]++;
		}
		// the panes are most of the opening: its middle brightness is theirs (each floor's glass reflects
		// differently, the lowest darkest). Warmed: about that brightness, not the darker frames or the lighter
		// stone; and by as much on a dark pane as on a light one (a screen lifts a dark one further)
		let m = 0;
		for (let b = 0, n = 0; b < 64; b++) {
			n += hist[b];
			if (n >= lum.length / 2) {
				m = (b + 0.5) / 64;
				break;
			}
		}
		const lift = Math.min(1, 0.4 / Math.max(0.05, 1 - m));
		const band = (e0: number, e1: number, x: number) => ease((x - e0) / (e1 - e0));
		// not the window's upright frames (a dark pane's frames are as light as it, and the mask lets them in)
		const open = new Float32Array(pw);
		for (let xx = 0; xx < pw; xx++) {
			const fx = (X0 + (xx + 0.5) / d - view.ox) / k;
			let o = 1;
			for (const [a0, a1] of face.frames[bay] ?? []) o *= 1 - band(a0 - 2, a0 + 1, fx) * (1 - band(a1 - 1, a1 + 2, fx));
			open[xx] = o;
		}
		for (let yy = 0; yy < ph; yy++) {
			const v = clamp((Y0 + (yy + 0.5) / d - y0) / (y1 - y0));
			const top = lift * (WARM_TOP + (WARM_FOOT - WARM_TOP) * v);
			for (let xx = 0; xx < pw; xx++) {
				const o = (yy * pw + xx) * 4;
				const r = q[o] / 255;
				const gg = q[o + 1] / 255;
				const b = q[o + 2] / 255;
				const l = lum[yy * pw + xx];
				const a = top * open[xx] * band(m - 0.17, m - 0.08, l) * (1 - band(m + 0.08, m + 0.16, l));
				q[o] = 255 * (r + a * WARM[0] * (1 - r));
				q[o + 1] = 255 * (gg + a * WARM[1] * (1 - gg));
				q[o + 2] = 255 * (b + a * WARM[2] * (1 - b));
			}
		}
		cx.putImageData(px, 0, 0);
		return { X0, Y0, X1, Y1, c };
	};
	const makeGlows = () => {
		glows = ROOMS.map(([, bay], r) => {
			const f = floors[r];
			if (f === null) return null;
			const [gx0, gx1] = face.bays[bay];
			const [gy0, gy1] = face.glass[f];
			return makeGlow(bay, bx(gx0), by(gy0), bx(gx1), by(gy1));
		});
		glowsMade = true;
	};

	const draw = (t: number) => {
		last = t;
		const ctx = front;
		ctx.save();
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
		ctx.restore();
		if (!view || view.W < 2 || view.H < 2) return;
		ctx.save();
		ctx.lineCap = 'round';

		// the rooms: warmth over the glass as a soft light, brightest under the ceiling, no edge of its own
		if (!glowsMade && photo) makeGlows();
		glows.forEach((gl, r) => {
			const w = warm(r, t);
			if (!gl || w <= 0.002) return;
			ctx.globalAlpha = w;
			ctx.drawImage(gl.c, gl.X0, gl.Y0, gl.X1 - gl.X0, gl.Y1 - gl.Y0);
		});
		ctx.globalAlpha = 1;

		// the guess's route up the building, for those coming in: drawn from the door to the room, held, gone
		MOVES.forEach((m, mi) => {
			if (m.out) return;
			const tau = mod(t - m.at, PERIOD);
			const sweep = SWEEP_ROUTE * span[mi];
			const t0 = go[mi] + SWEEP_GROUND * span[mi];
			if (tau < t0 || tau > t0 + sweep + HOLD + FADE) return;
			const dots = routes[m.room];
			if (!dots) return;
			const n = dots.length;
			const shown = clamp((tau - t0) / sweep) * n;
			const a = 0.8 * (1 - ease((tau - t0 - sweep - HOLD) / FADE));
			if (a <= 0.01) return;
			const r = Math.max(1, ROUTE_R * pxm * k);
			ctx.fillStyle = ACC(a);
			ctx.beginPath();
			for (let i = 0; i < n; i++) {
				const f = clamp(shown - i);
				if (f <= 0) break;
				const x = bx(dots[i][0]);
				const y = by(dots[i][1]);
				ctx.moveTo(x + r * f, y);
				ctx.arc(x, y, r * f, 0, Math.PI * 2);
			}
			ctx.fill();
		});

		// the ground: steps and the guess, behind the trunks
		ctx.save();
		clipGround(ctx);
		MOVES.forEach((m, mi) => {
			const L = lines[m.way];
			const pace = paces[m.way];
			const walk = WALK[m.way];
			const tau = mod(t - m.at, PERIOD);
			if (tau > walk + TRAIL) return;
			const now = Math.min(tau, walk) * pace;
			// the steps, each fading from when it was made
			ctx.strokeStyle = INK(1);
			for (let i = 0, s = STEP * 0.5; s < now; i++, s += STEP) {
				const age = tau - s / pace;
				const a = 0.36 * (1 - clamp(age / TRAIL)) ** 1.6;
				if (a < 0.02) continue;
				const [p, q] = footprint(L, i, s);
				ctx.globalAlpha = a;
				ctx.lineWidth = Math.max(0.6, STEP_W * p[2]);
				ctx.beginPath();
				ctx.moveTo(p[0], p[1]);
				ctx.lineTo(q[0], q[1]);
				ctx.stroke();
			}
			ctx.globalAlpha = 1;
			// the guess: dots from just ahead of the walker to the door, drawn out once, used up as they walk
			const at = go[mi];
			if (!m.out && tau > at && tau < walk) {
				const reach = clamp((tau - at) / (SWEEP_GROUND * span[mi]));
				const from = now + DOT;
				const to = from + (L.len - 0.2 - from) * reach;
				ctx.fillStyle = ACC(0.75 * ease((tau - at) / 0.5));
				ctx.beginPath();
				for (let s = Math.ceil(from / DOT) * DOT; s <= to; s += DOT) {
					const [u, d] = along(L, s);
					const [x, y, sc] = g(u, d);
					const rx = Math.max(0.9, DOT_R * sc);
					// toward the door the dots close up in depth until they run into a line: there keep every 2nd, 4th…
					// dot, counted along the way (not from the walker), so the dots kept stay put as the walker uses them
					const [nu, nd] = along(L, Math.min(L.len, s + DOT));
					const [nx, ny] = g(nu, nd);
					const gap = Math.hypot(nx - x, ny - y);
					let stride = 1;
					while (stride < 16 && gap * stride < Math.max(3.5, 3.2 * rx)) stride *= 2;
					if (Math.round(s / DOT) % stride) continue;
					const ry = Math.max(0.55, rx * Math.min(1, (cam.H / Math.max(0.6, cam.D - d)) * 2.2));
					ctx.moveTo(x + rx, y);
					ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
				}
				ctx.fill();
			}
		});
		ctx.restore();
		ctx.restore();
	};

	return {
		resize(v) {
			view = v;
			k = v.dw / cam.w;
			floors = ROOMS.map(([floor, bay]) => {
				for (const whole of [true, false])
					for (let f = floor; f >= 2; f--) if (seen(v, f as Floor, bay, whole)) return f as Floor;
				return null;
			});
			routes = ROOMS.map(([, bay], r) => {
				const f = floors[r];
				return f === null ? null : routeOf(f, bay);
			});
			glowsMade = false;
			if (photo) makeGlows();
			go = MOVES.map((m) => (m.out ? GUESS : guessAt(v, m.way)));
			// a guess left too little of its walk to warm the room before the door is drawn out quicker, down to a
			// third of its time; one that cannot be even so is not made
			const need = SWEEP_GROUND + SWEEP_ROUTE * 0.6;
			span = MOVES.map((m, i) => {
				if (m.out || !Number.isFinite(go[i])) return 1;
				const left = WALK[m.way] - go[i] - BEFORE;
				return left >= need ? 1 : left >= need / 3 ? left / need : 0;
			});
			go = go.map((x, i) => (span[i] ? x : Infinity));
			span = span.map((p) => p || 1);
			// the still: its walker's route drawn and held, its room warming, the walker not yet at the door (another
			// walker's, when this box does not show that one's guess or room)
			const shows = (i: number) => !MOVES[i].out && Number.isFinite(go[i]) && routes[MOVES[i].room] !== null;
			const si = [STILL_MOVE, ...MOVES.keys()].find(shows);
			if (si === undefined) stillT = 22;
			else {
				const m = MOVES[si];
				const done = go[si] + (SWEEP_GROUND + SWEEP_ROUTE) * span[si];
				stillT = m.at + done + clamp(WALK[m.way] - done - 0.6, 0.4, 2.4);
			}
		},
		frame(_t, dt) {
			if (!view) return;
			st.clock = mod(st.clock + dt, PERIOD);
			draw(st.clock);
		},
		still() {
			draw(stillT);
		}
	};
};
