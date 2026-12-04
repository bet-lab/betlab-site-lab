// Choreography of the specimen room, as pure functions of (viewport, scroll progress, time, pointer).
// One call returns where every specimen sits and what the measuring marks point at; the WebGL stage
// and the DOM overlay both read the same result, so marks stay locked to the objects.
//
// Progress `p` is in screens scrolled inside the pinned stage:
//   0 – 0.5     float     specimens drift in depth, the camera travels through them
//   0.5 – 2.1   measure   four are called forward one after another (settled at 0.5, 1, 1.5, 2)
//   2.1 – 2.8   collect   the camera pulls back, all fifteen stand in one grid, then the grid sorts
//                         itself by family: specimens are lifted, slide to their shelf and settle
//   2.8 – 4     open      the heat pump comes forward and its parts slide apart

import { FILL, explode, inspected, opened, openedFrame, sortedSlots, specimens } from './specimens.js';

export type View = { w: number; h: number; phone: boolean };
export type Rect = { x: number; y: number; w: number; h: number };

export type SpriteState = {
	x: number;
	y: number;
	size: number;
	/** 0 sharp, 1 soft, 2 very soft. */
	blur: number;
	alpha: number;
	/** Mix towards the stage colour (atmosphere). */
	fog: number;
	z: number;
	/** Scan line position on the sprite (0..1), or -1. */
	scan: number;
	shadow: number;
	/** Slow rocking of a floating specimen (radians). */
	rot: number;
	/** How far the specimen hangs above its resting place (px): the ground shadow stays behind. */
	lift: number;
};

export type Mark = { x: number; y: number; alpha: number };

export type Frame = {
	sprites: SpriteState[];
	heroAlpha: number;
	heroShift: number;
	/** How settled each of the four measured specimens is (0..1). */
	focus: number[];
	/** Visibility of the name card of each measured specimen. */
	cards: number[];
	reticle: { rect: Rect; alpha: number; gap: number };
	/** Leader anchors per measured specimen. */
	tags: Mark[][];
	/**
	 * `cam` maps grid layout coordinates to the screen: screen = (x, y) + layout * k.
	 * `at[i]` is where the label cell of specimen `i` stands (layout coordinates, top-left of its cell)
	 * and `up[i]` how far it is lifted while it travels; `shelves` fades the family names in.
	 */
	grid: {
		alpha: number;
		cell: number;
		cells: Rect[];
		cam: { k: number; x: number; y: number };
		at: { x: number; y: number }[];
		up: number[];
		shelves: number;
	};
	/** `alpha`: how far the closed render has dissolved into its parts. `q` is the opening, 0 closed ..
	 * 1 apart; each part eases over its own share of it. */
	open: { plane: Rect; alpha: number; q: number; parts: (Mark & { ex: number; ey: number })[] };
	lines: [number, number, number];
	scene: 0 | 1 | 2 | 3;
};

export const T = {
	swap: 0.13,
	first: 0.5,
	step: 0.4,
	grid: 2.1,
	gridIn: 0.34,
	sort: 2.46,
	sortEnd: 2.78,
	open: 2.8,
	openIn: 0.3,
	scrub: 3.1,
	scrubEnd: 3.72,
	end: 4
} as const;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
	const t = clamp((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
/** Quintic ease: zero velocity and acceleration at both ends. */
const ease = (t: number) => {
	const x = clamp(t);
	return x * x * x * (x * (x * 6 - 15) + 10);
};
const mod = (x: number, m: number) => ((x % m) + m) % m;

const NEAR = 0.2;
const RANGE = 2.9;
const FOCUS_DEPTH = 0.95;

/** Size of the object's bounding box inside a sprite of `size`. */
export function objectBox(i: number, size: number) {
	const a = specimens[i].aspect;
	return { w: size * FILL * (a >= 1 ? 1 : a), h: size * FILL * (a >= 1 ? 1 / a : 1) };
}

function gridGeometry(v: View) {
	const cols = v.phone ? 3 : 5;
	const rows = v.phone ? 5 : 3;
	const side = v.phone ? 14 : 72;
	const top = v.phone ? 132 : 148;
	const bottom = v.phone ? 52 : 60;
	// never less than a pixel: a window shorter than the margins would give a cell of zero or less,
	// and every position derived from it would stop being a number
	const cell = Math.max(1, Math.floor(Math.min((v.w - side * 2) / cols, (v.h - top - bottom) / rows)));
	const x0 = (v.w - cell * cols) / 2;
	const y0 = top + (v.h - top - bottom - cell * rows) / 2;
	const cells: Rect[] = specimens.map((_, i) => ({
		x: x0 + (i % cols) * cell,
		y: y0 + Math.floor(i / cols) * cell,
		w: cell,
		h: cell
	}));
	return { cell, cells, cols, rows, plan: cols === 5 ? planWide : planPhone };
}

/**
 * Sorting plan for a grid of `cols` columns. Sorting is a permutation of the cells, so it falls into
 * rings: A goes to B's place, B to C's, ... and the last one to A's. Along a ring the specimens leave
 * one after another, each a moment before the one that is heading for its place arrives, so nothing
 * is ever set down on an occupied cell and only two or three are in the air at once.
 * `from`/`to` are shares (0..1) of the sort.
 */
function sortPlan(cols: number) {
	const slots = sortedSlots(cols);
	const n = slots.length;
	const seen = new Array<boolean>(n).fill(false);
	const order: number[] = [];
	for (let i = 0; i < n; i++) {
		if (seen[i] || slots[i] === i) continue;
		for (let j = i; !seen[j]; j = slots[j]) {
			seen[j] = true;
			order.push(j);
		}
	}
	const step = 1 / (order.length + 2.6);
	const flight = step * 3.6;
	const from = new Array<number>(n).fill(0);
	const to = new Array<number>(n).fill(0);
	order.forEach((i, k) => {
		from[i] = k * step;
		to[i] = k * step + flight;
	});
	return { slots, from, to };
}
const planWide = sortPlan(5);
const planPhone = sortPlan(3);

function focusPlace(v: View) {
	return v.phone
		? { x: v.w * 0.5, y: v.h * 0.385, size: Math.min(v.w * 0.86, v.h * 0.42) }
		: { x: v.w * 0.64, y: v.h * 0.505, size: Math.min(v.h * 0.66, v.w * 0.44) };
}

function openPlace(v: View) {
	const side = v.phone ? Math.min(v.w * 1.06, v.h * 0.56) : Math.min(v.h * 0.98, v.w * 0.62);
	const cx = v.phone ? v.w * 0.5 : v.w * 0.61;
	const cy = v.phone ? v.h * 0.4 : v.h * 0.515;
	return { x: cx - side / 2, y: cy - side / 2, w: side, h: side };
}

/** Camera travel through the floating field: fast in the opening, slow afterwards. */
function camera(p: number) {
	const a = 1.25;
	return p < T.first ? a * p : a * T.first + (p - T.first) * 0.3;
}

export type Options = {
	/** No idle motion (poster, reduced motion). */
	still?: boolean;
	/** Extra camera offset for the entrance: negative = further back. */
	intro?: number;
};

export function compute(v: View, p: number, t: number, px: number, py: number, opt: Options = {}): Frame {
	const still = opt.still ?? false;
	// Idle motion eases in, so the first live frame equals the poster image under the canvas.
	const idle = still ? 0 : sstep(0, 2.4, t);
	const cx = v.w / 2;
	const cy = v.h / 2;
	const base = v.phone ? v.w * 0.58 : Math.min(v.w * 0.27, v.h * 0.43);
	const cam = camera(p) + (opt.intro ?? 0);
	const { cell, cells, plan } = gridGeometry(v);
	const slots = plan.slots;
	const focusAt = focusPlace(v);
	const plane = openPlace(v);

	// How settled each measured specimen is.
	const focus = inspected.map((_, j) => {
		const a = T.first + j * T.step;
		const b = j === inspected.length - 1 ? T.grid : a + T.step;
		const out = j === inspected.length - 1 ? 0 : sstep(b - T.swap, b, p);
		return ease(sstep(a - T.swap, a, p)) * (1 - ease(out));
	});
	// Once the first specimen is called forward the rest of the field stays back (the grid takes over later).
	const inMeasure = sstep(T.first - T.swap, T.first, p);

	// Collect: the camera pulls back from the last measured specimen until the whole grid is in view.
	const G = ease((p - T.grid) / T.gridIn);
	const last = inspected[inspected.length - 1];
	const { fill, rise } = gridFit(v, cell);
	const gridSprite = cell * fill;
	const k0 = focusAt.size / gridSprite;
	const kG = Math.exp(Math.log(k0) * (1 - G));
	const lastCell = cells[last];
	const pivot = { x: lastCell.x + cell / 2, y: lastCell.y + cell / 2 - rise };
	const anchorG = { x: lerp(focusAt.x, pivot.x, G), y: lerp(focusAt.y, pivot.y, G) };

	// Sort: the grid rearranges itself by family (see `sortPlan`). A specimen is lifted off its place,
	// slides in a straight line to the place that was just freed and is set down; those that already
	// stand where they belong stay put. `sorting[i]` is how far specimen `i` has travelled.
	const S = clamp((p - T.sort) / (T.sortEnd - T.sort));
	const sorting = specimens.map((_, i) => (slots[i] === i ? 0 : clamp((S - plan.from[i]) / (plan.to[i] - plan.from[i]))));
	const sortedAll = sstep(0.93, 1, S);
	const places = specimens.map((_, i) => {
		const a = cells[i];
		const b = cells[slots[i]];
		const w = sorting[i];
		// lifted quickly, carried, set down quickly
		const up = sstep(0, 0.22, w) * (1 - sstep(0.78, 1, w));
		const go = ease((w - 0.1) / 0.8);
		return { x: lerp(a.x, b.x, go), y: lerp(a.y, b.y, go), up };
	});
	// The measuring frame lets go of the last measured specimen and locks onto the one to be opened.
	const lock = ease((S - 0.04) / 0.4);

	// Open: push in on the heat pump's cell until its sprite sits where its parts are drawn, closed.
	const E = ease((p - T.open) / T.openIn);
	const openSprite = {
		x: plane.x + (openedFrame.x + openedFrame.s / 2) * plane.w,
		y: plane.y + (openedFrame.y + openedFrame.s / 2) * plane.h,
		size: openedFrame.s * plane.w
	};
	const openCell = cells[slots[opened]];
	const pivotE = { x: openCell.x + cell / 2, y: openCell.y + cell / 2 - rise };
	const kE = Math.exp(Math.log(openSprite.size / gridSprite) * E);
	const anchorE = { x: lerp(pivotE.x, openSprite.x, E), y: lerp(pivotE.y, openSprite.y, E) };
	// Half-way in, the closed render dissolves into its parts (closed, in the same place).
	const handOver = sstep(0.3, 0.62, E);

	const sprites: SpriteState[] = specimens.map((s, i) => {
		// 1. Floating field.
		const f = v.phone ? s.floatPhone : s.float;
		const ph = i * 2.399;
		const swayX = Math.sin(t * 0.43 + ph) * 0.012 * idle;
		const swayY = Math.cos(t * 0.57 + ph * 1.3) * 0.02 * idle;
		const swayD = Math.sin(t * 0.36 + ph * 0.7) * 0.028 * idle;
		const d0 = NEAR + mod(f[2] + swayD - cam - NEAR, RANGE);
		const dim = inMeasure;
		// While one specimen is measured the rest of the field stands back (nothing near the lens).
		const d = lerp(d0, 1.55 + (d0 - NEAR) * 0.52, dim);
		const sc = 1 / d;
		const off = Math.abs(d - FOCUS_DEPTH) - 0.1;
		let fx = cx + (f[0] + swayX) * (v.w / 2) * sc - px * 16 * sc;
		let fy = cy + (f[1] + swayY) * (v.h / 2) * sc - py * 10 * sc;
		if (dim > 0) {
			// While one specimen is being measured the others keep clear of it.
			const dx = fx - focusAt.x;
			const dy = fy - focusAt.y;
			const dist = Math.hypot(dx, dy) || 1;
			const push = dim * clamp(1 - dist / (focusAt.size * 1.15)) * focusAt.size * 0.55;
			fx += (dx / dist) * push;
			fy += (dy / dist) * push;
		}
		let st: SpriteState = {
			x: fx,
			y: fy,
			size: base * sc,
			blur: clamp(off / (d > FOCUS_DEPTH ? 0.8 : 0.2) + dim * 0.55, 0, 2),
			alpha: sstep(NEAR, NEAR + 0.22, d0) * (1 - sstep(NEAR + RANGE - 0.4, NEAR + RANGE - 0.05, d0)) * (1 - dim * 0.3),
			fog: clamp((d - 1.1) / 2.4, 0, 0.5) + dim * 0.3,
			z: -d,
			scan: -1,
			shadow: 0.55,
			rot: Math.sin(t * 0.31 + ph * 1.7) * 0.02 * idle,
			lift: 0
		};

		// 2. Called forward and measured.
		const j = inspected.indexOf(i);
		if (j >= 0 && focus[j] > 0) {
			const w = focus[j];
			const phase = mod(t * 0.2 + j * 0.31, 1);
			st = {
				x: lerp(st.x, focusAt.x - px * 5, w),
				y: lerp(st.y, focusAt.y - py * 4 + Math.sin(t * 0.6 + j) * 3 * idle, w),
				size: Math.exp(lerp(Math.log(st.size), Math.log(focusAt.size), w)),
				blur: lerp(st.blur, 0, w),
				alpha: lerp(st.alpha, 1, w),
				fog: lerp(st.fog, 0, w),
				z: lerp(st.z, 5, w),
				scan: w > 0.92 && !still && phase < 0.42 ? phase / 0.42 : -1,
				shadow: lerp(st.shadow, 0.9, w),
				rot: st.rot * (1 - w),
				lift: 0
			};
		}

		// 3. The grid, seen through a camera that pulls back. Once it stands, every specimen keeps
		// hanging a little above its place (a slow wave runs across the wall), and the sort lifts the
		// ones that travel.
		if (G > 0) {
			const c = places[i];
			const gx = anchorG.x + (c.x + cell / 2 - pivot.x) * kG;
			const gy = anchorG.y + (c.y + cell / 2 - rise - pivot.y) * kG;
			const loose = i === last ? 1 - G : 0;
			const col = i % (v.phone ? 3 : 5);
			const row = Math.floor(i / (v.phone ? 3 : 5));
			const settled = sstep(0.3, 0.85, G);
			const hover = (0.5 + 0.5 * Math.sin(t * 0.9 - col * 0.8 - row * 0.5)) * cell * 0.026 * idle * settled;
			const carried = c.up * cell * 0.09;
			const scanning = i === opened && sortedAll > 0.5 && !still;
			const phase = mod(t * 0.25, 1);
			const gs: SpriteState = {
				x: gx - px * 5 * loose,
				y: gy - (hover + carried) * kG + (Math.sin(t * 0.6 + inspected.length - 1) * 3 * idle - py * 4) * loose,
				size: gridSprite * kG * (1 + c.up * 0.08),
				blur: 0,
				alpha: 1,
				fog: 0,
				z: i === last && G < 1 ? 5 : c.up * 3,
				scan: scanning && phase < 0.5 ? phase / 0.5 : -1,
				shadow: 0.8,
				rot: 0,
				lift: (hover + carried) * kG
			};
			if (i === last) {
				st = gs;
			} else if (G < 0.24) {
				st = { ...st, alpha: st.alpha * (1 - sstep(0, 0.24, G)), blur: Math.min(2, st.blur + G * 3) };
			} else {
				const a = sstep(0.24, 0.62, G);
				st = { ...gs, alpha: a, blur: (1 - a) * 1.4 };
			}
		}

		// 4. Push in on the opened one; the rest slide out of the frame.
		if (E > 0) {
			const c = cells[slots[i]];
			const ox = anchorE.x + (c.x + cell / 2 - pivotE.x) * kE;
			const oy = anchorE.y + (c.y + cell / 2 - rise - pivotE.y) * kE;
			const lift = st.lift * (1 - E);
			if (i === opened) {
				st = { ...st, x: ox, y: oy - lift, size: gridSprite * kE, z: 9, lift, scan: -1, alpha: 1 - handOver };
			} else {
				st = { ...st, x: ox, y: oy - lift, size: gridSprite * kE, lift, alpha: 1 - sstep(0.05, 0.6, E), blur: Math.min(2, E * 2.4) };
			}
		}
		return st;
	});

	// Measuring frame: stays where the measured specimen stands, then follows the grid.
	const fsum = focus.reduce((a, b) => a + b, 0);
	let rw = 0;
	let rh = 0;
	inspected.forEach((i, j) => {
		const b = objectBox(i, focusAt.size);
		rw += b.w * focus[j];
		rh += b.h * focus[j];
	});
	const pad = v.phone ? 10 : 16;
	let rect: Rect;
	let retAlpha: number;
	let gap = 0;
	const boxOf = (i: number): Rect => {
		const b = objectBox(i, sprites[i].size);
		return { x: sprites[i].x - b.w / 2, y: sprites[i].y - b.h / 2, w: b.w, h: b.h };
	};
	if (p < T.grid) {
		const w = fsum > 0 ? rw / fsum : 0;
		const h = fsum > 0 ? rh / fsum : 0;
		const settled = Math.max(...focus);
		gap = (1 - settled) * 14;
		rect = { x: focusAt.x - w / 2, y: focusAt.y - h / 2, w, h };
		retAlpha = sstep(0.25, 0.9, fsum);
	} else {
		const a = boxOf(last);
		const b = boxOf(opened);
		rect = { x: lerp(a.x, b.x, lock), y: lerp(a.y, b.y, lock), w: lerp(a.w, b.w, lock), h: lerp(a.h, b.h, lock) };
		gap = Math.sin(lock * Math.PI) * 8;
		retAlpha = 1 - sstep(0.35, 0.8, E);
	}
	const rp = pad * clamp(rect.w / 240, 0.45, 1);
	rect = { x: rect.x - rp, y: rect.y - rp, w: rect.w + rp * 2, h: rect.h + rp * 2 };

	const tags = inspected.map((i, j) => {
		const st = sprites[i];
		const a = p < T.grid ? sstep(0.88, 1, focus[j]) : 0;
		return (specimens[i].tags ?? []).map((tg) => ({
			x: st.x + (tg.u - 0.5) * st.size,
			y: st.y + (tg.v - 0.5) * st.size,
			alpha: a
		}));
	});

	// The parts' plane rides with the cut-out until the push-in has landed, so the hand-over never jumps.
	const os = sprites[opened];
	const side = os.size / openedFrame.s;
	const ride: Rect =
		E < 1
			? { x: os.x - (openedFrame.x + openedFrame.s / 2) * side, y: os.y - (openedFrame.y + openedFrame.s / 2) * side, w: side, h: side }
			: plane;
	const q = clamp((p - T.scrub) / (T.scrubEnd - T.scrub));
	// The names are drawn one after another once every part has come to rest, and keep the scroll
	// busy until just before the stage lets go.
	const partsIn = (k: number) => sstep(T.scrubEnd + k * 0.065, T.scrubEnd + 0.07 + k * 0.065, p);

	return {
		sprites,
		heroAlpha: 1 - sstep(0.04, 0.26, p),
		heroShift: -p * 90,
		focus,
		cards: focus.map((w) => w * w * w * (1 - sstep(T.grid - 0.03, T.grid + 0.07, p))),
		reticle: { rect, alpha: retAlpha, gap },
		tags,
		grid: {
			alpha: sstep(0.42, 0.85, G) * (1 - sstep(0.05, 0.45, E)),
			cell,
			cells,
			cam:
				E > 0
					? { k: kE, x: anchorE.x - pivotE.x * kE, y: anchorE.y - pivotE.y * kE }
					: { k: kG, x: anchorG.x - pivot.x * kG, y: anchorG.y - pivot.y * kG },
			at: places.map((c) => ({ x: c.x, y: c.y })),
			up: places.map((c) => c.up),
			shelves: sortedAll
		},
		open: {
			plane: ride,
			alpha: handOver,
			q,
			parts: explode.parts.map((pt, k) => ({
				x: plane.x + pt.u * plane.w,
				y: plane.y + pt.v * plane.h,
				ex: plane.x + (v.phone && pt.drop ? pt.u : pt.lu) * plane.w,
				ey: plane.y + (v.phone && pt.drop ? pt.drop : pt.lv) * plane.h,
				alpha: partsIn(k)
			}))
		},
		lines: [
			sstep(T.first - 0.1, T.first + 0.04, p) * (1 - sstep(T.grid - 0.04, T.grid + 0.08, p)),
			sstep(T.grid + 0.2, T.grid + 0.36, p) * (1 - sstep(T.open, T.open + 0.1, p)),
			sstep(T.open + 0.16, T.open + 0.3, p)
		],
		scene: p < T.first - 0.08 ? 0 : p < T.grid + 0.1 ? 1 : p < T.open + 0.1 ? 2 : 3
	};
}

/** Cell rectangles for a viewport (labels of the grid are laid out once per resize). */
export const gridCells = (v: View) => gridGeometry(v);

/**
 * How a model sits in its grid cell: its share of the cell and how far its centre is raised above the
 * cell centre. Upright phones narrower than 360 px (cells of 56-88 px) draw the models smaller and
 * higher, so a name broken onto two lines fits under them without touching. A phone held sideways
 * keeps the usual fit: its cells carry no names.
 */
export const narrowCell = (v: View, cell: number) => v.phone && v.h >= v.w && cell >= 56 && cell < 88;
export function gridFit(v: View, cell: number) {
	return narrowCell(v, cell) ? { fill: 0.7, rise: cell * 0.1 } : { fill: 0.86, rise: 6 };
}
