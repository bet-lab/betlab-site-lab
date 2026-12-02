// Direction B2 — the hero film and the HUD labels that ride on it.
//
// One static timelapse shot: a city at dusk, its windows and bridges coming on as the sky goes
// from blue hour to night. Source: Pexels video 31964942 by Liuuu _61 (Pexels License); see
// static/b2-cinematic/MEDIA.md for the segment, grade and crops. The location is not claimed on
// screen (Pexels titles it Seoul; the creator is based in Chongqing — unverified).
//
// Loop (seconds of the encoded file, 8.1 s total, played at 0.7x ≈ 11.6 s):
//   0.0 – 6.9  blue hour → lights come on (source 22.2 – 29.1 s)
//   6.9 – 8.1  dissolve back into the head (source 21.0 – 22.2 s), so the loop has no seam
// The camera is locked off, so HUD anchors are fixed points on the frame.

export type Variant = 'desktop' | 'mobile';

export const film = {
	duration: 8.1,
	/** First play starts at the head: the page opens on blue hour, then the lights come on. */
	startAt: 0,
	/** Slower than the source timelapse: calmer, and the lights come on over ~10 s. */
	playbackRate: 0.7,
	/** Loop time the HUD settles on when there is no moving picture (matches the still poster). */
	holdAt: 6.5,
	/**
	 * Paths are relative to the page (/b2-cinematic/), so the build also works under a sub-path.
	 * `start` is the first frame the video plays (seamless handoff under the white veil);
	 * `poster` is the lights-on frame used as the reduced-motion still.
	 */
	src: {
		desktop: {
			webm: 'media/hero-desktop.webm',
			mp4: 'media/hero-desktop.mp4',
			start: 'media/hero-desktop-start.webp',
			poster: 'media/hero-desktop-poster.webp'
		},
		mobile: {
			webm: 'media/hero-mobile.webm',
			mp4: 'media/hero-mobile.mp4',
			start: 'media/hero-mobile-start.webp',
			poster: 'media/hero-mobile-poster.webp'
		}
	} satisfies Record<Variant, { webm: string; mp4: string; start: string; poster: string }>,
	credit: {
		title: 'Breathtaking Seoul Skyline at Sunset (Pexels title; location unverified)',
		author: 'Liuuu _61 / Pexels',
		license: 'Pexels License',
		page: 'https://www.pexels.com/video/breathtaking-seoul-skyline-at-sunset-31964942/'
	}
} as const;

/** Media query that selects the portrait (mobile) cut. */
export const portraitQuery = '(max-aspect-ratio: 4/5)';

/** Normalised forecast trace for a HUD sparkline (all values 0..1, top = 1). */
export type Trace = {
	/** Observed points, drawn solid. */
	past: number[];
	/** Forecast median, continuing from the last observed point. */
	mean: number[];
	/** Half-width of the prediction band at each forecast point. */
	spread: number[];
};

export type HudLabel = {
	id: string;
	/** Windows of loop time in which the label is on screen. */
	windows: readonly (readonly [number, number])[];
	/** Fixed anchor per variant (fractions of the encoded frame); `null` hides it there. */
	anchor: Record<Variant, readonly [number, number] | null>;
	dir: Record<Variant, 'up-left' | 'up-right'>;
	run: number;
	rise: number;
	name: string;
	value: string;
	trace: Trace;
};

// Deterministic, smooth, load-like traces (illustrative — not data).
function trace(kind: 'office' | 'homes'): Trace {
	const past: number[] = [];
	const mean: number[] = [];
	const spread: number[] = [];
	for (let i = 0; i < 18; i++) {
		const x = i / 17;
		const v =
			kind === 'office'
				? 0.35 + 0.42 * Math.sin(Math.PI * Math.min(1, x * 1.15)) + 0.04 * Math.sin(x * 23)
				: 0.22 + 0.18 * x + 0.05 * Math.sin(x * 19) + 0.32 * Math.max(0, x - 0.6) * 2.2;
		past.push(Math.min(0.95, Math.max(0.05, v)));
	}
	const last = past[past.length - 1];
	for (let j = 1; j <= 9; j++) {
		const x = j / 9;
		const v =
			kind === 'office'
				? last - 0.32 * Math.sin((Math.PI / 2) * x)
				: last + 0.16 * Math.sin(Math.PI * x * 0.9) - 0.18 * x * x;
		mean.push(Math.min(0.95, Math.max(0.05, v)));
		spread.push(0.03 + 0.17 * x);
	}
	return { past, mean, spread };
}

export const hud: HudLabel[] = [
	{
		id: 'tower',
		windows: [[0.8, 6.75]],
		// On the tower's shaft; the text sits over the dark cloud bank to its left.
		anchor: { desktop: [0.343, 0.5], mobile: [(0.343 * 1920 - 520) / 608, 0.5] },
		dir: { desktop: 'up-left', mobile: 'up-right' },
		run: 48,
		rise: 40,
		name: 'Bldg 01 · office tower',
		value: 'Next 6 h · 412 ± 38 kW',
		trace: trace('office')
	},
	{
		id: 'homes',
		windows: [[1.6, 6.75]],
		// Lit housing blocks across the river; the text sits over the dark ridge line.
		anchor: { desktop: [0.72, 0.6], mobile: null },
		dir: { desktop: 'up-right', mobile: 'up-right' },
		run: 44,
		rise: 70,
		name: 'District 14 · homes',
		value: 'Evening peak · 1.8 ± 0.3 MW',
		trace: trace('homes')
	}
];

/**
 * Time since the label's current window opened, and time left; null when the label is off.
 */
export function windowAt(label: HudLabel, t: number): { age: number; left: number } | null {
	for (const [from, to] of label.windows) {
		if (t >= from && t <= to) return { age: t - from, left: to - t };
	}
	return null;
}
