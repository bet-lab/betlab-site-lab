// Scroll → playhead for the pinned stage. Distances are in screens (stage heights).
//
// The playhead `p` runs 0…4: an integer is a state of light at rest, the fraction is the position
// inside the transition that leads to the next state. The first transition (dark → edges lit) is
// not on the scroll: it plays by itself once the page has loaded (see Stage.svelte), so the first
// screen already shows the district switching on. Scroll then carries a sweep of light up every
// edge ("we measure"), and the three remaining transitions. Each state rests for a short stretch
// where its line of copy is read and the running light keeps it alive.

/** Scroll stretch over which a front of light climbs every edge once (code only, no clip). */
export const SWEEP: [number, number] = [0.06, 0.36];
/** [start, end] of transitions 1, 2 and 3 (edges → links → rise → settle), in screens. */
export const TRANSITIONS: [number, number][] = [
	[0.52, 0.96],
	[1.2, 1.76],
	[2.02, 2.44]
];
/** Total pinned scroll: the last state rests here while the doors come in. */
export const LENGTH = 2.84;
/** Seconds the opening transition takes when it plays by itself. */
export const INTRO_SECONDS = 2.8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const easeInOut = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));

/** Playhead from scroll alone (1…4: the opening transition is not on the scroll). */
export function playhead(scroll: number): number {
	for (let k = TRANSITIONS.length - 1; k >= 0; k--) {
		const [a, b] = TRANSITIONS[k];
		if (scroll >= b) return k + 2;
		if (scroll > a) return k + 1 + easeInOut((scroll - a) / (b - a));
	}
	return 1;
}

/** 0…1: how far the measuring sweep has climbed. */
export const sweep = (scroll: number) => clamp((scroll - SWEEP[0]) / (SWEEP[1] - SWEEP[0]), 0, 1);

/** When each line of copy is on screen, in screens of scroll: [in from, in to, out from, out to].
 *  A line arrives once the light it speaks of has settled and leaves as the next change starts, so
 *  it never sits on a picture that is still changing under it. */
const WINDOWS: [number, number, number, number][] = [
	[-1, -1, 0.05, 0.15],
	[0.17, 0.29, 0.52, 0.6],
	[0.84, 0.96, 1.21, 1.29],
	[1.6, 1.76, 2.03, 2.11],
	[2.3, 2.44, 99, 99]
];
/** On the phone plate the last line shares the sky with the fading fan: it waits for it to go. */
const LATE_LAST: [number, number, number, number] = [2.39, 2.46, 99, 99];

export function copyOpacity(i: number, scroll: number, late = false): number {
	const [a, b, c, d] = late && i === WINDOWS.length - 1 ? LATE_LAST : WINDOWS[i];
	const inn = a < 0 ? 1 : clamp((scroll - a) / (b - a), 0, 1);
	const out = clamp(1 - (scroll - c) / (d - c), 0, 1);
	return Math.min(inn, out);
}

/** 0…1 from where the doors start to the end of the pinned scroll. */
export const DOORS_AT = TRANSITIONS[2][1] - 0.04;
export const doorProgress = (scroll: number) => clamp((scroll - DOORS_AT) / 0.32, 0, 1);

/** Transition fraction → time in its clip (0…1), so the clip's change is spread evenly over the
 *  scroll instead of bunching where the light happens to move fastest. Measured from the baked
 *  frames (mean frame-to-frame change), mixed 60/40 with linear. */
const CLIP_TIME: number[][] = [
	[0, 0.135, 0.251, 0.331, 0.403, 0.469, 0.555, 0.638, 0.722, 0.829, 1],
	[0, 0.108, 0.217, 0.313, 0.406, 0.507, 0.614, 0.716, 0.818, 0.905, 1],
	[0, 0.15, 0.231, 0.303, 0.375, 0.449, 0.528, 0.611, 0.703, 0.822, 1],
	[0, 0.09, 0.188, 0.284, 0.374, 0.454, 0.535, 0.63, 0.724, 0.832, 1]
];
export function clipTime(segment: number, t: number): number {
	const tab = CLIP_TIME[segment];
	const x = clamp(t, 0, 1) * 10;
	const i = Math.min(9, Math.floor(x));
	return tab[i] + (tab[i + 1] - tab[i]) * (x - i);
}
