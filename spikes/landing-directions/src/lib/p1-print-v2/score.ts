// The score of the print run: where every sheet sits and how the screen behaves at each moment
// of scroll. Pure functions of (s, viewport) so the WebGL press and the DOM marks read the same
// numbers. s is scroll through the pinned stage, in screens.

import { PHOTOS, VIDEO, WHEEL, type Clip, type PlateId } from './media.js';

export type Rect = { x: number; y: number; w: number; h: number };
export type SheetId = PlateId | 'y';

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Exponential settle: fast arrival, no overshoot — a sheet sliding to rest on the press bed. */
export const settle = (t: number) => (t >= 1 ? 1 : (1 - Math.pow(2, -10 * t)) / (1 - Math.pow(2, -10)));
const bump = (t: number) => Math.sin(Math.PI * clamp(t));

/** Choreography in screens of scroll. Each transition finishes within 0.3–0.5 screens. */
export const T = {
	heroOut: [0.02, 0.3],
	aMove: [0.04, 0.44],
	coarse: [0.0, 0.4],
	bIn: [0.28, 0.72],
	bWave: [0.6, 0.9],
	cIn: [0.72, 1.12],
	cWave: [1.02, 1.32],
	yIn: [0.84, 1.18],
	fine: [0.98, 1.38],
	guideDraw: [1.1, 1.28],
	guideFade: [1.3, 1.46],
	winOpen: [1.4, 1.62],
	winGrow: [1.66, 2.16],
	reveal: [1.84, 2.34],
	marksOut: [1.62, 1.76],
	end: 3.5
} as const;

/** Caption windows: [in from, fully in, out from, fully out]. */
export const CAPTIONS: { id: string; at: [number, number, number, number] }[] = [
	{ id: 'many', at: [0.56, 0.7, 1.0, 1.1] },
	{ id: 'register', at: [1.1, 1.24, 1.56, 1.68] },
	{ id: 'real', at: [2.2, 2.34, 99, 100] }
];

type Design = {
	mobile: boolean;
	dw: number;
	dh: number;
	heroA: Rect;
	sheets: Record<SheetId, Rect>;
	focal: Record<PlateId, [number, number]>;
	rest: number;
	guides: number[]; // design y of the horizontal register lines
};

const DESKTOP: Design = {
	mobile: false,
	dw: 1440,
	dh: 900,
	heroA: { x: 608, y: 136, w: 736, h: 552 },
	sheets: {
		a: { x: 96, y: 112, w: 520, h: 390 },
		c: { x: 940, y: 112, w: 380, h: 470 },
		b: { x: 500, y: 290, w: 480, h: 470 },
		y: { x: 300, y: 640, w: 280, h: 120 }
	},
	focal: { a: [0.5, 0.5], b: [0.75, 0.5], c: [0.5, 0.35] },
	rest: 4.6,
	guides: [112, 760]
};

const MOBILE: Design = {
	mobile: true,
	dw: 390,
	dh: 844,
	heroA: { x: 20, y: 344, w: 350, h: 262 },
	sheets: {
		a: { x: 20, y: 92, w: 236, h: 177 },
		c: { x: 214, y: 150, w: 156, h: 196 },
		b: { x: 56, y: 300, w: 270, h: 300 },
		y: { x: 20, y: 528, w: 150, h: 72 }
	},
	focal: { a: [0.5, 0.5], b: [0.75, 0.5], c: [0.5, 0.35] },
	rest: 3.6,
	guides: [300, 600]
};

export type Layout = {
	mobile: boolean;
	W: number;
	H: number;
	/** design → screen */
	map: (r: Rect) => Rect;
	mx: (x: number) => number;
	my: (y: number) => number;
	heroA: Rect;
	sheets: Record<SheetId, Rect>;
	focal: Record<PlateId, [number, number]>;
	rest: number;
	guides: number[];
	clip: Clip;
};

export function layout(W: number, H: number): Layout {
	const d = W < 760 ? MOBILE : DESKTOP;
	let kx: number, ky: number, ox: number, oy: number;
	if (d.mobile) {
		kx = W / d.dw;
		ky = H / d.dh;
		ox = 0;
		oy = 0;
	} else {
		const k = Math.min(W / d.dw, H / d.dh);
		kx = ky = k;
		ox = (W - d.dw * k) / 2;
		oy = Math.max(0, (H - d.dh * k) / 2);
	}
	const map = (r: Rect): Rect => ({ x: ox + r.x * kx, y: oy + r.y * ky, w: r.w * kx, h: r.h * ky });
	const sheets = {} as Record<SheetId, Rect>;
	for (const id of ['a', 'b', 'c', 'y'] as SheetId[]) sheets[id] = map(d.sheets[id]);
	return {
		mobile: d.mobile,
		W,
		H,
		map,
		mx: (x) => ox + x * kx,
		my: (y) => oy + y * ky,
		heroA: map(d.heroA),
		sheets,
		focal: d.focal,
		rest: d.rest,
		guides: d.guides.map((g) => oy + g * ky),
		clip: d.mobile ? VIDEO.tall : VIDEO.wide
	};
}

/** CSS object-fit: cover + object-position as fractions → the visible part of the image, in uv. */
export function coverCrop(rw: number, rh: number, iw: number, ih: number, fx: number, fy: number) {
	const s = Math.max(rw / iw, rh / ih);
	const vw = rw / s / iw;
	const vh = rh / s / ih;
	return { u: (1 - vw) * fx, v: (1 - vh) * fy, uw: vw, vh };
}

/** Where the big handwheel of sheet B sits on screen, for a given rect of B. */
export function wheelOn(r: Rect, focal: [number, number]) {
	const p = PHOTOS.b;
	const c = coverCrop(r.w, r.h, p.w, p.h, focal[0], focal[1]);
	return {
		x: r.x + ((WHEEL.x - c.u) / c.uw) * r.w,
		y: r.y + ((WHEEL.y * 1 - c.v) / c.vh) * r.h,
		r: (WHEEL.r / c.uw) * r.w
	};
}

export type SheetState = {
	rect: Rect;
	cell: number; // CSS px
	angle: number; // degrees
	wave: [number, number, number]; // position across the sheet, width, amplitude
	marks: number; // crop marks and slug 0..1
};

export type Frame = {
	s: number;
	hero: number;
	cell: number;
	sheets: Record<SheetId, SheetState>;
	captions: number[];
	guide: { draw: number; alpha: number };
	win: {
		on: boolean;
		cx: number;
		cy: number;
		r: number;
		ring: number;
		reveal: number;
		cell: number;
		video: Rect;
		grow: number;
	};
};

/** Global screen ruling (CSS px) through the scroll: rest → coarse → fine. */
export function ruling(s: number, rest: number) {
	const coarse = rest * 1.75;
	const fine = rest * 0.6;
	let c = lerp(rest, coarse, easeInOut(seg(T.coarse[0], T.coarse[1], s)));
	c = lerp(c, fine, easeInOut(seg(T.fine[0], T.fine[1], s)));
	return c;
}

export function frameAt(s: number, L: Layout): Frame {
	const { W, H } = L;
	const cell = ruling(s, L.rest);

	// window: opens on the handwheel, then grows to cover the viewport and lets the ink go
	const bHome = L.sheets.b;
	const wheel = wheelOn(bHome, L.focal.b);
	const open = easeOut(seg(T.winOpen[0], T.winOpen[1], s));
	const grow = easeInOut(seg(T.winGrow[0], T.winGrow[1], s));
	const reveal = seg(T.reveal[0], T.reveal[1], s);
	const cx = lerp(wheel.x, W / 2, grow);
	const cy = lerp(wheel.y, H / 2, grow);
	const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 2;
	const r = lerp(open * wheel.r, far, grow);

	// push sheets away from the opening window as it grows
	const push = (rect: Rect): Rect => {
		if (grow <= 0) return rect;
		const dx = rect.x + rect.w / 2 - wheel.x;
		const dy = rect.y + rect.h / 2 - wheel.y;
		const n = Math.hypot(dx, dy) || 1;
		const d = grow * Math.max(W, H) * 0.42;
		return { ...rect, x: rect.x + (dx / n) * d, y: rect.y + (dy / n) * d };
	};

	// A: hero → collage
	const aT = easeInOut(seg(T.aMove[0], T.aMove[1], s));
	const aRect = push(lerpRect(L.heroA, L.sheets.a, aT));

	// B: slides in from the right and settles
	const bT = settle(seg(T.bIn[0], T.bIn[1], s));
	const bRect = push({ ...bHome, x: lerp(W + 24, bHome.x, bT) });

	// C: slides in from the right
	const cHome = L.sheets.c;
	const cT = settle(seg(T.cIn[0], T.cIn[1], s));
	const cRect = push({ ...cHome, x: lerp(W + 24, cHome.x, cT) });

	// Y: rises from below. On a phone the way up runs under the caption, so there the solid comes
	// in from the left edge instead and no text ever sits on ink.
	const yHome = L.sheets.y;
	const yT = settle(seg(T.yIn[0], T.yIn[1], s));
	const yRect = push(
		L.mobile ? { ...yHome, x: lerp(-yHome.w - 24, yHome.x, yT) } : { ...yHome, y: lerp(H + 24, yHome.y, yT) }
	);

	const waveOf = (w: readonly [number, number], amp: number): [number, number, number] => {
		const t = seg(w[0], w[1], s);
		return [lerp(-0.35, 1.35, t), 0.16, amp * bump(t)];
	};
	const marksOut = 1 - seg(T.marksOut[0], T.marksOut[1], s);

	const sheets: Record<SheetId, SheetState> = {
		a: {
			rect: aRect,
			cell: cell,
			angle: 15,
			wave: [0, 1, 0],
			marks: marksOut
		},
		b: {
			rect: bRect,
			cell: cell * (1 + 0.55 * (1 - bT)),
			angle: 75 - 16 * (1 - bT),
			wave: waveOf(T.bWave, 0.24),
			marks: seg(0.7, 0.8, s) * marksOut
		},
		c: {
			rect: cRect,
			cell: cell * (1 + 0.55 * (1 - cT)),
			angle: 45 + 14 * (1 - cT),
			wave: waveOf(T.cWave, 0.22),
			marks: seg(1.1, 1.2, s) * marksOut
		},
		y: { rect: yRect, cell, angle: 0, wave: [0, 1, 0], marks: seg(1.14, 1.24, s) * marksOut }
	};

	// video rect: the fan housing sits exactly inside the window while it is small, then the
	// frame eases out to cover the viewport
	const clip = L.clip;
	const aspect = clip.w / clip.h;
	// the fan's white housing sits just inside the window's edge, where the wheel's rim was
	const vw0 = (wheel.r * 0.93) / clip.fan.r;
	const vw1 = Math.max(W, H * aspect) * lerp(1, 1.04, seg(T.winGrow[1], T.end, s));
	const fx1 = (W - vw1) / 2 + clip.fan.x * vw1;
	const fy1 = (H - vw1 / aspect) / 2 + clip.fan.y * (vw1 / aspect);
	const fanX = lerp(wheel.x, fx1, grow);
	const fanY = lerp(wheel.y, fy1, grow);
	// never let the visible part of the window run past the film's edge (that would smear it)
	const l = Math.max(0, cx - r), rt = Math.min(W, cx + r), t = Math.max(0, cy - r), bt = Math.min(H, cy + r);
	const { x: fx, y: fy } = clip.fan;
	const need = Math.max(
		(fanX - l) / fx,
		(rt - fanX) / (1 - fx),
		(aspect * (fanY - t)) / fy,
		(aspect * (bt - fanY)) / (1 - fy)
	);
	const vw = Math.max(Math.exp(lerp(Math.log(vw0), Math.log(vw1), grow)), r > 1 ? need : 0);
	const vh = vw / aspect;
	const video = { x: fanX - fx * vw, y: fanY - fy * vh, w: vw, h: vh };

	return {
		s,
		hero: 1 - seg(T.heroOut[0], T.heroOut[1], s),
		cell,
		sheets,
		captions: CAPTIONS.map(({ at }) => seg(at[0], at[1], s) * (1 - seg(at[2], at[3], s))),
		guide: {
			draw: easeInOut(seg(T.guideDraw[0], T.guideDraw[1], s)),
			alpha: 1 - seg(T.guideFade[0], T.guideFade[1], s)
		},
		win: {
			on: open > 0.001,
			cx,
			cy,
			r,
			ring: open * (1 - seg(0, 0.35, grow)),
			reveal,
			cell: lerp(cell, 1.6, reveal),
			video,
			grow
		}
	};
}

function lerpRect(a: Rect, b: Rect, t: number): Rect {
	return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) };
}
