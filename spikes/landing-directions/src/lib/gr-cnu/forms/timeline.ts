// The pinned stage's scroll script, in screens of scroll (1 = one height of the stage).
//
//   0 ─ OPEN ─┬─ CHANGE ─ HOLD ─┬─ … five times … ─┬─ LINE ─ REST ─┤
//   the old    it becomes the     the problem is      the five forms   unpins
//   building   next problem       named beside it     line up

/** The opening building at rest. */
export const OPEN = 0.45;
/** One change of form. */
export const CHANGE = 0.55;
/** A form at rest, its problem named beside it. */
export const HOLD = 0.45;
/** The forms go into a row under the revealing line. */
export const LINE = 0.6;
/** The row at rest before the stage lets go. */
export const REST = 0.4;

export const COUNT = 5;
const STEP = CHANGE + HOLD;
/** Where the line-up starts. */
export const LINE_AT = OPEN + COUNT * STEP;
/** Scroll spent pinned. */
export const TRACK = LINE_AT + LINE + REST;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export type Place = {
	/** 0…COUNT: which form, whole numbers at rest, fractions while one becomes the next. */
	pos: number;
	/** 0…1: how far the forms have gone into the row. */
	line: number;
};

/**
 * A change of form starts and settles slowly and turns over quickly in the middle. Scroll runs
 * through its slow ends faster and its middle slower, so that every stretch of scroll shows change,
 * and the melting middle frames are not where a reader stops.
 */
const pace = (s: number) => (s < 0.15 ? (s / 0.15) * 0.22 : s < 0.75 ? 0.22 + ((s - 0.15) / 0.6) * 0.4 : 0.62 + ((s - 0.75) / 0.25) * 0.38);

export function place(p: number): Place {
	const q = clamp(p, 0, TRACK) - OPEN;
	let pos = 0;
	if (q > 0) {
		const k = Math.floor(q / STEP);
		pos = k >= COUNT ? COUNT : k + pace(clamp((q - k * STEP) / CHANGE));
	}
	return { pos, line: clamp((p - LINE_AT) / LINE) };
}

/** The scroll position (in screens) at which form `k` rests, mid-hold (0 is the opening building). */
export const restAt = (k: number) => (k <= 0 ? 0 : OPEN + (k - 1) * STEP + CHANGE + HOLD / 2);
