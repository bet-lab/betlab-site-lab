// The walk's time. The stage is pinned while the page scrolls REEL screens under it, and that
// length is one unbroken shot: the camera walks up an old lane, comes to a wall, passes through a
// misted window into a cold room, goes on to the boiler, climbs to the roof, looks over the
// parapet at the street and lifts its eyes to the whole neighbourhood at dusk. There it stays,
// and the same neighbourhood is renovated in front of it: the walls and roofs, the hill behind.
// Everything on the stage is a function of one number, 0 – 1.
//
// The shot is cut into pieces. Where the camera stops (a hold) the page shows one still; where it
// moves (a run) it shows that clip's frames; in one place — the window glass, seen from outside
// and then from inside — two stills dissolve into each other through a breath of mist (a blend).

/** The stills, in the order the camera meets them. */
export const STILLS = ['s0', 's1', 'b1', 'b2', 's2', 's3', 's4', 's5', 's6', 's7'] as const;

/** The clips: the still each starts on, the still it ends on, and how many frames it has. */
export const RUNS = [
	{ from: 0, to: 1, frames: 50 },
	{ from: 1, to: 2, frames: 40 },
	{ from: 3, to: 4, frames: 50 },
	{ from: 4, to: 5, frames: 50 },
	{ from: 5, to: 6, frames: 60 },
	{ from: 6, to: 7, frames: 60 },
	{ from: 7, to: 8, frames: 60 },
	{ from: 8, to: 9, frames: 60 }
] as const;

export type Seg =
	| { kind: 'hold'; still: number; len: number }
	| { kind: 'run'; run: number; len: number }
	| { kind: 'blend'; from: number; to: number; len: number };

/** The walk, piece by piece; `len` is in screens of scrolling. */
export const SEGS: Seg[] = [
	{ kind: 'hold', still: 0, len: 0.55 },
	{ kind: 'run', run: 0, len: 1.35 },
	{ kind: 'hold', still: 1, len: 0.85 },
	{ kind: 'run', run: 1, len: 0.8 },
	{ kind: 'blend', from: 2, to: 3, len: 0.45 },
	{ kind: 'run', run: 2, len: 1.1 },
	{ kind: 'hold', still: 4, len: 0.85 },
	{ kind: 'run', run: 3, len: 1.1 },
	{ kind: 'hold', still: 5, len: 0.85 },
	{ kind: 'run', run: 4, len: 1.35 },
	{ kind: 'hold', still: 6, len: 0.85 },
	{ kind: 'run', run: 5, len: 1.2 },
	{ kind: 'hold', still: 7, len: 0.85 },
	{ kind: 'run', run: 6, len: 1.35 },
	{ kind: 'hold', still: 8, len: 0.85 },
	{ kind: 'run', run: 7, len: 1.5 },
	{ kind: 'hold', still: 9, len: 0.85 },
	{ kind: 'hold', still: 9, len: 1.05 }
];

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

/**
 * The holds where something is said: the opening, the five problems, the five together, the same
 * neighbourhood renewed, and the reveal.
 */
export const SAY_AT = SEGS.map((s, i) => (s.kind === 'hold' ? i : -1)).filter((i) => i >= 0);

/**
 * How much of what is said at a hold is on the screen now, 0 – 1: it comes in as the camera
 * arrives (the end of the piece before), stays while the camera stands, and goes as it moves on.
 * Where one hold follows another on the same picture, the words before go first and the next come
 * in a little later in the second hold. The opening is there from the start; the reveal stays to
 * the end.
 */
export function said(hold: number, p: number) {
	const m = moment(p);
	const after = hold > 0 && SEGS[hold - 1].kind === 'hold';
	if (m.seg === hold) return after ? smooth(0.3, 0.55, m.t) : 1;
	if (m.seg === hold - 1) return after ? 0 : smooth(0.62, 0.94, m.t);
	if (m.seg === hold + 1) return 1 - smooth(0.04, 0.3, m.t);
	return 0;
}

/** The walk's time at which the camera stands at a hold (where a press on its name takes the page). */
export const holdTime = (hold: number) => START[hold] + 0.35 * (SEGS[hold].len / REEL);

/**
 * Where the wide cut's crop holds, across (0 – 1, as CSS object-position), at each still: on a
 * screen squarer than the film, the part of the picture each scene is about stays on the screen.
 */
const FOCUS = [0.64, 0.5, 0.5, 0.5, 0.38, 0.6, 0.36, 0.5, 0.42, 0.42];

export function focusAt(m: Moment) {
	const s = SEGS[m.seg];
	if (s.kind === 'hold') return FOCUS[s.still];
	if (s.kind === 'blend') return FOCUS[s.from] + (FOCUS[s.to] - FOCUS[s.from]) * m.t;
	const r = RUNS[s.run];
	return FOCUS[r.from] + (FOCUS[r.to] - FOCUS[r.from]) * m.t;
}

/** Where along the stills the walk is: 0 at the first, 9 at the last. */
export function stillPlace(m: Moment) {
	const s = SEGS[m.seg];
	if (s.kind === 'hold') return s.still;
	if (s.kind === 'blend') return s.from + m.t;
	const r = RUNS[s.run];
	return r.from + m.t;
}
