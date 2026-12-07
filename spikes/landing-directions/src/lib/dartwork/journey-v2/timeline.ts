// Where the camera is for a given scroll. Scroll is measured in screens from the top of the pinned
// stage. The walk is a row of rests and walks: at a rest the camera stands in front of one view
// and pushes in slowly; between two rests it walks through a doorway to the next view.

/** Scroll stretch (in screens) each view is rested on. The gaps between them are the walks. */
export const DWELL: [number, number][] = [
	[0, 0.3], // the open question
	[0.64, 0.94], // Bayesian inference
	[1.28, 1.58], // machine learning
	[1.92, 2.22], // molecular chemistry
	[2.56, 2.86], // energy systems
	[3.2, 3.5], // numerical simulation
	[3.86, 4.24], // the running system
	[4.64, 5.12], // the finished instruments
	[5.46, 5.8] // the open end
];

export const VIEWS = DWELL.length;

/** Screens of scroll the stage stays pinned for. */
export const LENGTH = DWELL[VIEWS - 1][1];

export type Place = {
	/** The walk under way, or -1 while the camera rests. */
	clip: number;
	/** The view rested on, or the nearer end of the walk. */
	view: number;
	/** 0 to 1 through the rest or the walk. */
	t: number;
};

export function placeAt(scroll: number): Place {
	const s = clamp(scroll, 0, LENGTH);
	for (let i = 0; i < VIEWS; i++) {
		const [a, b] = DWELL[i];
		if (s <= b) {
			if (s >= a) return { clip: -1, view: i, t: b > a ? (s - a) / (b - a) : 0 };
			const from = DWELL[i - 1][1];
			const t = (s - from) / (a - from);
			return { clip: i - 1, view: t < 0.5 ? i - 1 : i, t };
		}
	}
	return { clip: -1, view: VIEWS - 1, t: 1 };
}

/**
 * When each view's words are on screen: fade in over [a, b], fade out over [c, d] (screens).
 * Words leave early in the walk out and return late in the walk in, so no line ever sits on a
 * doorway going past.
 */
export const WORDS: [number, number, number, number][] = DWELL.map(([a, b], i) => {
	const before = i > 0 ? DWELL[i - 1][1] : a;
	const after = i < VIEWS - 1 ? DWELL[i + 1][0] : b;
	const inLen = a - before;
	const outLen = after - b;
	return [
		i === 0 ? -1 : before + inLen * 0.66,
		i === 0 ? -1 : before + inLen * 0.94,
		i === VIEWS - 1 ? 99 : b + outLen * 0.06,
		i === VIEWS - 1 ? 99 : b + outLen * 0.3
	];
});

/** The scroll a link to a view goes to: a little way into its rest. */
export const STOPS = DWELL.map(([a, b], i) => (i === 0 ? 0 : a + (b - a) * 0.3));

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const smooth = (v: number, a: number, b: number) => {
	const t = clamp((v - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
