// The walk's time. The stage is pinned while the page scrolls REEL screens under it, and that
// length is one unbroken shot: from the studio window with its tracing paper, through the paper and
// out over the neighbourhood, to five buildings, back over the whole neighbourhood as it stands once
// the work is done, and to the same window at dusk. Everything on the stage is a function of one
// number, 0 – 1.
//
// The shot is cut into pieces. Where the camera stops (a hold) the page shows one still; where it
// moves (a run) it shows that clip's frames. Four more kinds join two stills without a clip:
// - push: the window grows until the paper fills the screen (the still is enlarged, then its close
//   view takes over);
// - pull: the same, backwards, at dusk;
// - veil: the paper comes away from the glass, or comes back to it (the two stills dissolve);
// - fix: at each building a sheet of tracing paper is laid over the picture. The pencil marks what
//   comes away and draws what is new; then the mended building comes up under the lines, inside the
//   paper only, so the new stands beside the old it takes the place of; then the paper comes off and
//   the whole picture is the building after the work;
// - turn: the window's drawing over the whole neighbourhood, and the neighbourhood as it stands
//   after the work sweeps in under it from one side.

/** The stills, in the order the camera meets them. */
export const STILLS = [
	'k0', 'k0c', 'k1',
	'h1b', 'h1a', 'h2b', 'h2a', 'h3b', 'h3a', 'h4b', 'h4a', 'h5b', 'h5a',
	'k6', 'k6f', 'k0cd', 'k0d'
] as const;

/** The clips: the still each starts on, the still it ends on, and how many frames it has. */
export const RUNS = [
	{ from: 2, to: 3, frames: 50 },
	{ from: 4, to: 5, frames: 60 },
	{ from: 6, to: 7, frames: 60 },
	{ from: 8, to: 9, frames: 50 },
	{ from: 10, to: 11, frames: 60 },
	{ from: 12, to: 13, frames: 60 }
] as const;

export type Join = 'push' | 'pull' | 'veil' | 'fix' | 'turn';

export type Seg =
	| { kind: 'hold'; still: number; len: number }
	| { kind: 'run'; run: number; len: number }
	| { kind: Join; from: number; to: number; len: number };

/** Keep the drawing legible. Spend less distance on the approach and the two stationary views. */
const field = (b: number, run: number): Seg[] => [
	{ kind: 'hold', still: b, len: 0.32 },
	{ kind: 'fix', from: b, to: b + 1, len: 0.96 },
	{ kind: 'hold', still: b + 1, len: 0.34 },
	{ kind: 'run', run, len: run === 3 ? 0.66 : 0.76 }
];

/** The walk, piece by piece; `len` is in screens of scrolling. */
export const SEGS: Seg[] = [
	{ kind: 'hold', still: 0, len: 0.36 },
	{ kind: 'push', from: 0, to: 1, len: 0.5 },
	{ kind: 'veil', from: 1, to: 2, len: 0.34 },
	{ kind: 'run', run: 0, len: 0.76 },
	...field(3, 1),
	...field(5, 2),
	...field(7, 3),
	...field(9, 4),
	...field(11, 5),
	{ kind: 'hold', still: 13, len: 0.2 },
	{ kind: 'turn', from: 13, to: 14, len: 0.86 },
	{ kind: 'hold', still: 14, len: 0.63 },
	{ kind: 'veil', from: 14, to: 15, len: 0.4 },
	{ kind: 'pull', from: 15, to: 16, len: 0.5 },
	{ kind: 'hold', still: 16, len: 0.7 }
];

/** The piece where the camera stands before the neighbourhood after the work. */
export const AFTER_AT = SEGS.findIndex((s, i) => i > 0 && SEGS[i - 1].kind === 'turn');

/** How many screens of scrolling the walk takes. */
export const REEL = SEGS.reduce((a, s) => a + s.len, 0);

/** Where each piece starts, 0 – 1. */
const START = SEGS.map((_, i) => SEGS.slice(0, i).reduce((a, s) => a + s.len, 0) / REEL);

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (a: number, b: number, v: number) => {
	const t = clamp((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};

export type Moment = { seg: number; t: number };

export function moment(p: number): Moment {
	let seg = 0;
	for (let i = 0; i < SEGS.length; i++) if (p >= START[i]) seg = i;
	const end = seg + 1 < SEGS.length ? START[seg + 1] : 1;
	return { seg, t: clamp((p - START[seg]) / (end - START[seg])) };
}

/** The fix pieces, one for each building, in order. */
export const FIX_AT = SEGS.map((s, i) => (s.kind === 'fix' ? i : -1)).filter((i) => i >= 0);

/** How far the fix at building k has come, 0 – 1 (0 before it, 1 after it). */
export function fixed(k: number, p: number) {
	const i = FIX_AT[k];
	const m = moment(p);
	if (m.seg < i) return 0;
	if (m.seg > i) return 1;
	return m.t;
}

/**
 * One sheet, from the moment it is laid to the moment it is off, `t` (0 – 1) of the way through its fix:
 * how much of it is there, how thick the paper lies (it thins once there is something to see under it), how
 * far the broken lines and the whole ones are, and how far the mended building has come — inside the paper,
 * then round it.
 */
export function sheetAt(t: number) {
	const inside = smooth(0.5, 0.67, t);
	return {
		on: smooth(0, 0.13, t) * (1 - smooth(0.85, 0.97, t)),
		veil: 0.64 - 0.42 * inside,
		gone: clamp((t - 0.08) / 0.16),
		new: clamp((t - 0.17) / 0.37),
		inside,
		outside: smooth(0.77, 0.94, t)
	};
}

/**
 * The things said on the stage: the opening, the five buildings, the neighbourhood after the work and
 * the reveal. Each is on the screen across a span of pieces: it comes in as the camera arrives (the
 * end of the piece before the span), stays across the span, and goes as the camera moves on. The
 * opening is there from the start; the reveal stays to the end.
 */
export const SAY_SPANS: [number, number][] = [
	[0, 0],
	...FIX_AT.map((i) => [i - 1, i + 1] as [number, number]),
	[AFTER_AT, AFTER_AT],
	[SEGS.length - 1, SEGS.length - 1]
];

// Below an upright picture, hand the panel directly to the next caption halfway through
// its approach. A reader who stops on any frame always has one complete title.
const PANEL_START = SAY_SPANS.map(([a]) => (a ? (START[a - 1] + START[a]) / 2 : 0));

/** Opacity at normalized scroll time. Only captions over the image fade with the scenery. */
export function said(k: number, p: number, panel = false) {
	if (panel) return p >= PANEL_START[k] && (k === PANEL_START.length - 1 || p < PANEL_START[k + 1]) ? 1 : 0;
	const [a, b] = SAY_SPANS[k];
	const m = moment(p);
	if (m.seg >= a && m.seg <= b) return 1;
	if (m.seg === a - 1) return smooth(0.62, 0.94, m.t);
	if (m.seg === b + 1) return 1 - smooth(0.04, 0.3, m.t);
	return 0;
}

/** The walk's time at which the camera stands before building k (1 – 5): where a press on it goes. */
export const holdTime = (k: number) => {
	const i = FIX_AT[k - 1] + 1;
	return START[i] + 0.4 * (SEGS[i].len / REEL);
};

/**
 * Where the wide cut's crop holds, across (0 – 1, as CSS object-position), at each still: on a
 * screen squarer than the film, the part of the picture each scene is about stays on the screen and
 * the words keep the empty part.
 */
export const FX = [0, 0.5, 0.5, 0.7, 0.7, 0.6, 0.6, 1, 1, 0.5, 0.5, 0.3, 0.3, 0.5, 0.5, 0.5, 0.3];
/** The same on a screen near a square, which shows a narrower part: at the lane, the house with the flue. */
const FX_NEAR = FX.map((v, i) => (i === 7 || i === 8 ? 0.95 : i === 11 || i === 12 ? 0.68 : v));
/** How near a square a box is that shows `w` units of the picture across: 0 from 1000 up, 1 at 820. */
export const squarish = (w: number) => clamp((1000 - w) / 180);

/** Where the upright cut is cut out of each still, across (its centre, 0 – 1). */
export const FOCUS = [0.53, 0.55, 0.55, 0.66, 0.66, 0.66, 0.66, 0.47, 0.47, 0.56, 0.56, 0.69, 0.69, 0.55, 0.55, 0.55, 0.53];

/** Where the crop holds at still i on a box this near a square. */
export const fxOf = (i: number, near: number) => FX[i] + (FX_NEAR[i] - FX[i]) * near;

export function fxAt(m: Moment, near = 0) {
	const s = SEGS[m.seg];
	if (s.kind === 'hold') return fxOf(s.still, near);
	if (s.kind === 'run') {
		const r = RUNS[s.run];
		return fxOf(r.from, near) + (fxOf(r.to, near) - fxOf(r.from, near)) * m.t;
	}
	return fxOf(s.from, near) + (fxOf(s.to, near) - fxOf(s.from, near)) * smooth(0, 1, m.t);
}

/** Where along the stills the walk is: 0 at the first, 16 at the last. */
export function stillPlace(m: Moment) {
	const s = SEGS[m.seg];
	if (s.kind === 'hold') return s.still;
	if (s.kind === 'run') {
		const r = RUNS[s.run];
		return r.from + m.t;
	}
	return s.from + m.t;
}
