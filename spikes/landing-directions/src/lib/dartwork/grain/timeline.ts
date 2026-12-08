// The score of the pinned stage, in screens of scroll. The page lays its scroll out from these
// numbers (see Stage.svelte) and the stage reads the scroll back through `beat`.
//
// The opening is the first entry: the footage of the first field alone, then its drawing gathering.
// Swap the opening for another one by changing what plays during `open` and `in`; the fields and
// the hand-overs between them do not depend on it.

/** Resting on a field, and going to the next one. */
export const HOLD = 0.9;
export const MOVE = 1.15;
/** The opening: the footage alone, then the first drawing gathering onto it. */
export const OPEN = { hold: 0.4, move: 0.9 };
/** The last drawing letting go, before the page runs on. */
export const CLOSE = 0.9;
/**
 * The scroll left under the stage after the last field's rest. The rest of the page rises over the
 * stage through its last screen, and its top edge comes into view as the last grains thin out.
 */
export const TAIL = 0.8 * CLOSE + 1;

export type Beat =
	| { kind: 'open' }
	| { kind: 'in'; t: number }
	| { kind: 'rest'; i: number }
	| { kind: 'across'; i: number; t: number }
	| { kind: 'out'; t: number }
	| { kind: 'done' };

/** What is on at `y` screens from the top of the stage, with `n` fields. */
export function beat(y: number, n: number): Beat {
	y = Math.max(0, y);
	if (y < OPEN.hold) return { kind: 'open' };
	y -= OPEN.hold;
	if (y < OPEN.move) return { kind: 'in', t: y / OPEN.move };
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
