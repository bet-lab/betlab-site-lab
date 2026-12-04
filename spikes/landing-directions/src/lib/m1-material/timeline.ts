// Scroll → playhead for the pinned stage. Distances are in screens (stage heights).
// The playhead `p` runs 0…4: an integer is a material at rest, the fraction is the position inside
// the transition clip that leads to the next material.

export const COUNT = 5;
/** Scroll before the first clip starts to move. */
export const LEAD = 0.08;
/** Scroll one transition spans. */
export const SEGMENT = 0.82;
/** Scroll after the last material settles, while the two doors come in. */
export const TAIL = 0.32;
/** Total pinned scroll. */
export const LENGTH = LEAD + SEGMENT * (COUNT - 1) + TAIL;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// A little slower at both ends of a clip but never stopped (speed 0.5× there, 1.5× in the middle):
// the material keeps moving while a line of copy is on screen.
const K = 0.5;
const ease = (t: number) => t - (K * Math.sin(2 * Math.PI * t)) / (2 * Math.PI);

export function playhead(scroll: number): number {
	const u = clamp((scroll - LEAD) / SEGMENT, 0, COUNT - 1);
	const i = Math.min(COUNT - 2, Math.floor(u));
	return i + ease(u - i);
}

/** Scroll position (screens) where material `i` is at rest. */
export const scrollFor = (i: number) => (i === 0 ? 0 : LEAD + SEGMENT * i);

/** Scroll position (screens) from which the two doors are shown. */
export const DOORS_AT = LENGTH - TAIL - 0.1;

/** 0…1 from there to just before the stage lets go: draws the door rules. */
export const tailProgress = (scroll: number) =>
	clamp((scroll - DOORS_AT) / (LENGTH - 0.06 - DOORS_AT), 0, 1);
