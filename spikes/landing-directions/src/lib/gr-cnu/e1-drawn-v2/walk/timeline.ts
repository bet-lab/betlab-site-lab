// The walk's time. The stage is pinned while the page scrolls REEL screens under it, and that
// length is one unbroken shot: from the studio window with its tracing paper, through the paper and
// out over the neighbourhood, to five buildings, back over the whole neighbourhood as it stands once
// the work is done, and to the same window at dusk. Everything on the stage is a function of one
// number, 0 – 1.
//
// The shot is cut into pieces. Where the camera stops (a hold) the page shows one still; where it
// moves (a run) it shows that clip's frames. Five more kinds join two stills without a clip:
// - push: the window grows until the paper fills the screen (the still is enlarged, then its close
//   view takes over);
// - veil: the paper comes away from the glass (the two stills dissolve);
// - fix: at each building a roll of tracing paper is laid over the whole picture. The pencil marks
//   what comes away and draws what is new; then the paper is rolled up again, and behind the roll
//   the building stands as it was drawn;
// - turn: the five buildings stand mended among the houses that are not. House by house the pencil
//   draws the rest of the neighbourhood, and each stands mended once it is drawn;
// - pull: back from the hillside to the studio window, whose paper has come down.
//
// A line lies only on what is not mended yet, and what is mended stays so.

/** The stills, in the order the camera meets them. */
export const STILLS = [
	'k0', 'k0c', 'k1',
	'h1b', 'h1a', 'h2b', 'h2a', 'h3b', 'h3a', 'h4b', 'h4a', 'h5b', 'h5a',
	'k6', 'k6f', 'k0d'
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
	{ kind: 'hold', still: b, len: 0.28 },
	{ kind: 'fix', from: b, to: b + 1, len: 1.16 },
	{ kind: 'hold', still: b + 1, len: 0.3 },
	{ kind: 'run', run, len: run === 3 ? 0.62 : 0.7 }
];

/** The walk, piece by piece; `len` is in screens of scrolling. */
export const SEGS: Seg[] = [
	{ kind: 'hold', still: 0, len: 0.36 },
	{ kind: 'push', from: 0, to: 1, len: 0.5 },
	{ kind: 'veil', from: 1, to: 2, len: 0.34 },
	{ kind: 'run', run: 0, len: 0.7 },
	...field(3, 1),
	...field(5, 2),
	...field(7, 3),
	...field(9, 4),
	...field(11, 5),
	{ kind: 'hold', still: 13, len: 0.16 },
	{ kind: 'turn', from: 13, to: 14, len: 1.2 },
	{ kind: 'hold', still: 14, len: 0.56 },
	{ kind: 'pull', from: 14, to: 15, len: 0.66 },
	{ kind: 'hold', still: 15, len: 0.7 }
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
 * One sheet, `t` (0 – 1) of the way through its fix: how far across the roll has laid it, how far the broken
 * lines and the whole ones are, and how far across the roll has taken it up again.
 */
export function sheetAt(t: number) {
	return {
		laid: smooth(0, 0.2, t),
		gone: clamp((t - 0.13) / 0.16),
		new: clamp((t - 0.2) / 0.46),
		off: smooth(0.71, 0.98, t)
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
export const FX = [0, 0.5, 0.5, 0.7, 0.7, 0.2, 0.2, 1, 1, 0.5, 0.5, 0.3, 0.3, 0.5, 0.5, 0];

/** What each still is about, across (0 – 1): the upright cut is cut out of it round here. */
export const FOCUS = [0.53, 0.55, 0.55, 0.66, 0.66, 0.66, 0.66, 0.47, 0.47, 0.56, 0.56, 0.69, 0.69, 0.55, 0.55, 0.53];

/** Where the crop holds at this moment; `at` says where it holds at each still. */
export function fxAt(m: Moment, at: (still: number) => number) {
	const s = SEGS[m.seg];
	if (s.kind === 'hold') return at(s.still);
	const { from, to } = s.kind === 'run' ? RUNS[s.run] : s;
	return at(from) + (at(to) - at(from)) * (s.kind === 'run' ? m.t : smooth(0, 1, m.t));
}

/** Where along the stills the walk is: 0 at the first, 15 at the last. */
export function stillPlace(m: Moment) {
	const s = SEGS[m.seg];
	if (s.kind === 'hold') return s.still;
	if (s.kind === 'run') {
		const r = RUNS[s.run];
		return r.from + m.t;
	}
	return s.from + m.t;
}
