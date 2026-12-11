// The film's time. The stage is pinned while the page scrolls REEL screens under it. The film is a
// row of cuts: the old neighbourhood from a roof, then five places — a health centre's wall, a
// library's reading room, a senior centre's room, a community centre's roof, a side street — each
// shown three times in a row: as it is, as design answers it, as engineering answers it. Then the
// future: the renovated health centre at dusk, the camera pulling back, and the same neighbourhood
// from the same roof as the opening, renovated, the camera rising into the dusk sky. Last, the
// people who will make it, over that sky.
//
// Each cut starts on a still (a hold, where its words stand) and then plays its clip under the
// scroll (a run). Between two cuts there is no dissolve: the last frame of one clip and the first
// still of the next meet in the same place of the screen — the same wall and window, the same room,
// the same line of a duct, the same grid of modules, the same kerb — and the picture changes at once.
// Only the two clips of the future end on stills of their own, the same pictures as their ends, so
// the film holds sharp where it stands.
//
// Everything on the stage is a function of one number, 0 – 1.

/** The stills, in the order the film meets them. */
export const STILLS = [
	'o1',
	'f1a',
	'f1b',
	'f1c',
	'f2a',
	'f2b',
	'f2c',
	'f3a',
	'f3b',
	'f3c',
	'f4a',
	'f4b',
	'f4c',
	'f5a',
	'f5b',
	'f5c',
	'r1',
	'r1e',
	'o2',
	'o2e'
] as const;

/** The clips: the still each starts on, the still it ends on (−1: none, the next cut takes over) and its frames. */
export const RUNS: readonly { from: number; to: number; frames: number }[] = [
	...STILLS.slice(0, 17).map((_, i) => ({ from: i, to: i === 16 ? 17 : -1, frames: i === 3 ? 14 : 24 })),
	{ from: 18, to: 19, frames: 24 }
];

export type Seg = { kind: 'hold'; still: number; len: number } | { kind: 'run'; run: number; len: number };

/** The cuts of the five places start at these stills: the problem, design's answer, engineering's. */
export const FIELD_AT = [1, 4, 7, 10, 13] as const;

function build(): Seg[] {
	const segs: Seg[] = [
		{ kind: 'hold', still: 0, len: 0.6 },
		{ kind: 'run', run: 0, len: 0.75 }
	];
	for (const at of FIELD_AT) {
		for (let c = 0; c < 3; c++) {
			segs.push({ kind: 'hold', still: at + c, len: c === 0 ? 0.5 : 0.4 });
			segs.push({ kind: 'run', run: at + c, len: c === 2 ? 0.7 : 0.6 });
		}
	}
	// the future: the renovated health centre, then the whole neighbourhood from the opening's roof
	segs.push({ kind: 'hold', still: 16, len: 0.4 });
	segs.push({ kind: 'run', run: 16, len: 0.8 });
	segs.push({ kind: 'hold', still: 17, len: 0.35 });
	segs.push({ kind: 'hold', still: 18, len: 0.6 });
	segs.push({ kind: 'run', run: 17, len: 0.9 });
	segs.push({ kind: 'hold', still: 19, len: 1.0 });
	return segs;
}

/** The film, piece by piece; `len` is in screens of scrolling. */
export const SEGS: Seg[] = build();

/** How many screens of scrolling the film takes. */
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

/** The piece where the film stands on a still. */
export const holdOf = (still: number) => SEGS.findIndex((s) => s.kind === 'hold' && s.still === still);
/** The piece where the clip that starts on a still plays. */
const runOf = (still: number) => SEGS.findIndex((s) => s.kind === 'run' && RUNS[s.run].from === still);

/**
 * Words that come in as the film arrives at a hold and then stay. After a hard cut they come in just
 * after it, never over the cut before; after the one clip that ends on its own still, they come in
 * as that clip settles.
 */
function arrived(hold: number, m: Moment) {
	const before = SEGS[hold - 1];
	const settles = before?.kind === 'run' && RUNS[before.run].to >= 0;
	if (m.seg > hold) return 1;
	if (m.seg === hold) return settles ? 1 : smooth(0, 0.28, m.t);
	if (m.seg === hold - 1 && settles) return smooth(0.62, 0.94, m.t);
	return 0;
}

/**
 * The opening's words: there from the start, gone as the first clip moves. `late`: the words stand
 * beside the picture, not on it (a screen held upright), so they stay until the cut.
 */
export function opening(p: number, late = false) {
	const m = moment(p);
	if (m.seg === 0) return 1;
	if (m.seg === 1) return 1 - (late ? smooth(0.82, 0.98, m.t) : smooth(0.04, 0.3, m.t));
	return 0;
}

/**
 * One place's record (0 – 1): it comes in with the problem's cut and stays while design's and
 * engineering's cuts follow; it goes early in engineering's clip, so the clip plays clear and the
 * next place's record never stands on top of it. `late`: the record stands beside the picture (a
 * screen held upright), so it stays until the cut.
 */
export function record(field: number, p: number, late = false) {
	const m = moment(p);
	const at = FIELD_AT[field];
	const last = runOf(at + 2);
	const on = arrived(holdOf(at), m);
	if (m.seg < last) return on;
	if (m.seg === last) return on * (1 - (late ? smooth(0.82, 0.98, m.t) : smooth(0.12, 0.42, m.t)));
	return 0;
}

/** A line of a place's record (0 – 1): it comes in with its own cut. */
export const line = (field: number, cut: number, p: number) => arrived(holdOf(FIELD_AT[field] + cut), moment(p));

/**
 * The future's words: they come in with the renovated health centre's cut, stay over the cut to the
 * renovated neighbourhood, and go early as the camera rises from it (on a screen held upright, where
 * they stand beside the picture, just before the last words come).
 */
export function future(p: number, late = false) {
	const m = moment(p);
	const rise = runOf(18);
	const on = arrived(holdOf(16), m);
	if (m.seg < rise) return on;
	if (m.seg === rise) return on * (1 - (late ? smooth(0.4, 0.58, m.t) : smooth(0.12, 0.42, m.t)));
	return 0;
}

/** The last words — who will make that future, and the programme's name: they come in as the camera settles in the sky. */
export const reveal = (p: number) => arrived(holdOf(19), moment(p));

/** The film's time at which it stands at a hold (where a press on a place's name takes the page). */
export const holdTime = (hold: number) => START[hold] + 0.35 * (SEGS[hold].len / REEL);

/**
 * Where the wide cut's crop holds, across (0 – 1, as CSS object-position), at each still: on a screen
 * squarer than the film, the part each scene is about stays on the screen. Inside a place the three
 * cuts hold the same crop, so they still meet.
 */
const FOCUS = [0.5, 0.64, 0.64, 0.64, 0.45, 0.45, 0.45, 0.45, 0.45, 0.45, 0.46, 0.46, 0.46, 0.45, 0.45, 0.45, 0.5, 0.5, 0.5, 0.5];

export function focusAt(m: Moment) {
	const s = SEGS[m.seg];
	if (s.kind === 'hold') return FOCUS[s.still];
	const r = RUNS[s.run];
	return r.to >= 0 ? FOCUS[r.from] + (FOCUS[r.to] - FOCUS[r.from]) * m.t : FOCUS[r.from];
}

/** Where along the stills the film is. A clip that hands over to the next cut stays at its own still. */
export function stillPlace(m: Moment) {
	const s = SEGS[m.seg];
	if (s.kind === 'hold') return s.still;
	const r = RUNS[s.run];
	return r.to >= 0 ? r.from + (r.to - r.from) * m.t : r.from;
}
