// The film's time. The stage is pinned while the page scrolls REEL screens under it, and that
// length is the film: five scenes that stand still, and between them four runs in which the
// building is worked on. Everything on the stage is a function of the one number, 0 – 1.

/** How many screens of scrolling the film takes. */
export const REEL = 5;

/** The four runs, as [from, to] of the film's time. Between them the building stands still. */
export const RUNS: [number, number][] = [
	[0.05, 0.25],
	[0.29, 0.49],
	[0.53, 0.73],
	[0.77, 0.95]
];

/** Where each field of the course begins in the film: the still building, then the four runs. */
export const FIELD_AT = [0, RUNS[0][0], RUNS[1][0], RUNS[2][0], RUNS[3][0]];

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (a: number, b: number, v: number) => {
	const t = clamp((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};

export type Moment = {
	/** the run that is playing or has last played, -1 before the first */
	run: number;
	/** how far through that run, 0 – 1 (1 while the building stands after it) */
	t: number;
	/** the field of the course the film is in, 0 – 4 */
	field: number;
	/** how much of the line under the film is filled, 0 – 1: a fifth for each field */
	fill: number;
};

export function moment(p: number): Moment {
	let run = -1;
	let t = 0;
	for (let i = 0; i < RUNS.length; i++) {
		if (p >= RUNS[i][0]) {
			run = i;
			t = clamp((p - RUNS[i][0]) / (RUNS[i][1] - RUNS[i][0]));
		}
	}
	const field = run + 1;
	const from = FIELD_AT[field];
	const to = field < 4 ? FIELD_AT[field + 1] : 1;
	return { run, t, field, fill: (field + clamp((p - from) / (to - from))) / 5 };
}

/** The film's time at which a field's scene begins (where a press on its name takes the film). */
export const fieldTime = (field: number) => (field === 0 ? 0 : FIELD_AT[field] + 0.004);
