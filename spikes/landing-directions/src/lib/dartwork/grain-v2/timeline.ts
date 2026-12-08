// The score of the pinned stage, in screens of scroll. The page lays its scroll out from these
// numbers (see Stage.svelte) and the stage reads the scroll back through `beat`.
//
// The opening is the first entry: the fields take the screen in turn, by the clock, for as long as
// the page is at the top. Scrolling hands the screen over to the first field. The fields and the
// hand-overs between them do not depend on it.

/** Resting on a field, and going to the next one. */
export const HOLD = 0.9;
export const MOVE = 1.15;
/** The opening: the top of the page, where the reel runs, then its hand-over to the first field. */
export const OPEN = { hold: 0.12, move: 1.15 };
/** The last drawing letting go. */
export const CLOSE = 1;
/** How far into that the sheet of text comes up from the foot of the screen. */
export const SHEET = 0.85;
/** The scroll left under the stage after the last field's rest: up to the sheet's top edge. */
export const TAIL = SHEET * CLOSE + 1;

/** The reel of the opening, in seconds: a field stays, then hands over to the next. */
export const SHOW = 3.4;
export const TURN = 1.4;

/** Screens of scroll the stage takes, with `n` fields. */
export const length = (n: number) => OPEN.hold + OPEN.move + n * HOLD + (n - 1) * MOVE + TAIL;

export type Beat =
	/** `t` is 0 at the top of the page, then the hand-over to the first field. */
	| { kind: 'open'; t: number }
	| { kind: 'rest'; i: number }
	| { kind: 'across'; i: number; t: number }
	| { kind: 'out'; t: number }
	| { kind: 'done' };

/** What is on at `y` screens from the top of the stage, with `n` fields. */
export function beat(y: number, n: number): Beat {
	y = Math.max(0, y);
	if (y < OPEN.hold) return { kind: 'open', t: 0 };
	y -= OPEN.hold;
	if (y < OPEN.move) return { kind: 'open', t: y / OPEN.move };
	y -= OPEN.move;
	for (let i = 0; i < n; i++) {
		if (y < HOLD) return { kind: 'rest', i };
		y -= HOLD;
		if (i === n - 1) break;
		if (y < MOVE) return { kind: 'across', i, t: y / MOVE };
		y -= MOVE;
	}
	if (y < CLOSE) return { kind: 'out', t: y / CLOSE };
	return { kind: 'done' };
}

/** Screens of scroll a field takes: arriving, then resting. */
export const lead = (i: number) => (i === 0 ? OPEN.move : MOVE);

export type Reel = {
	/** The field on show and the one after it. */
	k: number;
	next: number;
	/** Seconds into this field's turn. */
	v: number;
	/** How far the hand-over to the next has gone: 0 while the field stays. */
	t: number;
};

/** Where the reel stands `seconds` in, going round `n` fields. */
export function reel(seconds: number, n: number): Reel {
	const lap = SHOW + TURN;
	const k = Math.floor(seconds / lap) % n,
		v = seconds % lap;
	return { k, next: (k + 1) % n, v, t: v < SHOW ? 0 : (v - SHOW) / TURN };
}
