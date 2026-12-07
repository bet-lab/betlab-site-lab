// How far the camera has walked for a given scroll. Scroll is measured in screens from the top of
// the pinned stage; the walk is measured in halls (0 = the first hall's door, 3 = the last hall).
// Inside a hall the camera moves slowly and the words stand; between halls it moves fast and the
// words are gone, so no line ever sits on a doorway rushing past.

/** Screens of scroll the stage stays pinned for. */
export const LENGTH = 4.3;

/** Where the picture starts turning into the page's light ground, and where it has. */
export const LIGHT_FROM = 3.75;
export const LIGHT_TO = 4.3;

// (scroll, walk) pairs. The slow stretches are the halls.
const KEYS: [number, number][] = [
	[0, 0.045],
	[0.5, 0.13],
	[1.0, 0.72],
	[1.65, 1.1],
	[2.15, 1.8],
	[2.8, 2.14],
	[3.3, 2.78],
	[4.0, 3]
];

// Monotone cubic through the pairs (Fritsch–Carlson), so the speed changes without a corner and
// the camera never steps back.
const n = KEYS.length;
const dx: number[] = [];
const slope: number[] = [];
for (let i = 0; i < n - 1; i++) {
	dx.push(KEYS[i + 1][0] - KEYS[i][0]);
	slope.push((KEYS[i + 1][1] - KEYS[i][1]) / dx[i]);
}
const tan: number[] = [slope[0]];
for (let i = 1; i < n - 1; i++) {
	tan.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2);
}
tan.push(slope[n - 2]);
for (let i = 0; i < n - 1; i++) {
	if (slope[i] === 0) {
		tan[i] = 0;
		tan[i + 1] = 0;
		continue;
	}
	const a = tan[i] / slope[i];
	const b = tan[i + 1] / slope[i];
	const s = a * a + b * b;
	if (s > 9) {
		const k = 3 / Math.sqrt(s);
		tan[i] = k * a * slope[i];
		tan[i + 1] = k * b * slope[i];
	}
}

export function walkAt(scroll: number): number {
	if (scroll <= KEYS[0][0]) return KEYS[0][1];
	if (scroll >= KEYS[n - 1][0]) return KEYS[n - 1][1];
	let i = 0;
	while (scroll > KEYS[i + 1][0]) i++;
	const h = dx[i];
	const t = (scroll - KEYS[i][0]) / h;
	const t2 = t * t;
	const t3 = t2 * t;
	return (
		(2 * t3 - 3 * t2 + 1) * KEYS[i][1] +
		(t3 - 2 * t2 + t) * h * tan[i] +
		(-2 * t3 + 3 * t2) * KEYS[i + 1][1] +
		(t3 - t2) * h * tan[i + 1]
	);
}

/** When each hall's words are on screen: fade in over [a, b], fade out over [c, d] (screens). */
export const WORDS: [number, number, number, number][] = [
	[-1, -1, 0.4, 0.56],
	[0.93, 1.1, 1.58, 1.75],
	[2.08, 2.25, 2.73, 2.9],
	[3.23, 3.4, 99, 99]
];

/** Where a hall's words are fully on screen: the scroll a rail button goes to. */
export const STOPS = [0, 1.33, 2.48, 3.6];

// Stretches of the walk (in halls) where the picture is dark and the type on it is pale: the first
// hall up to its doorway, and the dim end of the corridor after the second hall.
const NIGHT: [number, number][] = [
	[-1, 0.635],
	[1.53, 1.69]
];
export const isNight = (walk: number) => NIGHT.some(([a, b]) => walk >= a && walk < b);

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const smooth = (v: number, a: number, b: number) => {
	const t = clamp((v - a) / (b - a), 0, 1);
	return t * t * (3 - 2 * t);
};
