// Direction B — the hero film and the HUD labels that ride on it.
//
// The loop is cut from "Can Berkeley go geothermal? – UC Berkeley drills 400-foot borehole to
// explore geothermal heating on campus" (UC Berkeley, CC BY 3.0, Wikimedia Commons). See
// static/b-cinematic/MEDIA.md for the exact source seconds, grade and crops.
//
// Loop timeline (seconds of the encoded file, 12.1 s total):
//   A2 rig wide, holding      0.00 – 3.50   (dissolve 3.50 – 4.00)
//   D  rig close, tilt        4.00 – 8.20   (dissolve 8.20 – 8.70)
//   B  cuttings into a bag    8.70 – 9.55   (dissolve 9.55 – 10.05)
//   A1 rig wide, tilt down   10.05 – 12.10  → continues straight into A2 at 0.00
// First play starts at A1 so the page opens on the tilt-down reveal of the rig.
// No shot shows a face close up (B is cut before the worker's head enters the frame).

export type Variant = 'desktop' | 'mobile';

export const film = {
	duration: 12.1,
	/** Where the first play starts: the tilt-down at the head of shot A. */
	startAt: 10.05,
	/** Slightly slower than real time: calmer, and the establishing shot holds longer. */
	playbackRate: 0.9,
	/** Frame aspect ratio of each encode (width / height). */
	aspect: { desktop: 1920 / 1080, mobile: 608 / 1080 } satisfies Record<Variant, number>,
	/** Focal point used when the cover crop cuts the frame (fractions of the frame). */
	focus: { desktop: [0.56, 0.5], mobile: [0.5, 0.5] } satisfies Record<Variant, [number, number]>,
	/**
	 * Paths are relative to the page (/b-cinematic/), so the build also works under a sub-path.
	 * `start` is the first frame the video plays (seamless handoff under the white veil);
	 * `poster` is the settled establishing frame used as the reduced-motion still.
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
		title: 'Can Berkeley go “geothermal”? – UC Berkeley drills 400-foot borehole to explore geothermal heating on campus',
		author: 'UC Berkeley',
		license: 'CC BY 3.0',
		page: 'https://commons.wikimedia.org/wiki/File:Can_Berkeley_go_%22geothermal%22_%E2%80%93_UC_Berkeley_drills_400-foot_borehole_to_explore_geothermal_heating_on_campus.webm'
	}
} as const;

/** Media query that selects the portrait (mobile) cut. Kept in one place for CSS-free JS checks. */
export const portraitQuery = '(max-aspect-ratio: 4/5)';

/** [loop time s, x, y] — x/y are fractions of the encoded frame. */
export type Key = readonly [number, number, number];

export type HudLabel = {
	id: string;
	/** Windows of loop time in which the label is on screen. */
	windows: readonly (readonly [number, number])[];
	/** Anchor track per variant; `null` hides the label on that variant. */
	keys: Record<Variant, readonly Key[] | null>;
	/** Which way the leader runs from the anchor: text sits at the end of it. */
	dir: Record<Variant, 'up-left' | 'up-right'>;
	/** Leader length in px: horizontal run and vertical rise. */
	run: number;
	rise: number;
	name: string;
	/** Value line; `p` is progress 0..1 through the current window (for counters). */
	value: (p: number) => string;
};

// Mobile anchors are the desktop ones mapped into the 608 px portrait crop (x offset 800 for
// shots A and D): x' = (x * 1920 - offset) / 608.
const toMobile = (offset: number) => (k: Key): Key => [k[0], (k[1] * 1920 - offset) / 608, k[2]];

// Shot A tilts down from ~10.8 s until ~1.0 s (across the seam). The mast is vertical, so an
// anchor on it at a fixed point stays on the steel throughout the tilt; the ground anchor only
// appears once the frame has settled.
const mastA: Key[] = [
	[10.05, 0.591, 0.3],
	[12.1, 0.591, 0.3],
	[0, 0.591, 0.3],
	[3.5, 0.591, 0.3]
];
// Ground at the foot of the mast, just right of the steel box in front of the rig.
const groundA: Key[] = [
	[0.5, 0.545, 0.865],
	[1.0, 0.545, 0.845],
	[3.5, 0.545, 0.84]
];
const rodD: Key[] = [
	[4.0, 0.566, 0.46],
	[8.2, 0.566, 0.46]
];
export const hud: HudLabel[] = [
	{
		id: 'mast',
		windows: [
			[11.0, 12.1],
			[0, 3.3]
		],
		keys: { desktop: mastA, mobile: mastA.map(toMobile(800)) },
		dir: { desktop: 'up-right', mobile: 'up-right' },
		run: 48,
		rise: 48,
		name: 'Drill mast',
		value: () => 'Target 150 m'
	},
	{
		id: 'ground',
		windows: [[0.55, 3.3]],
		keys: { desktop: groundA, mobile: null },
		dir: { desktop: 'up-left', mobile: 'up-left' },
		run: 44,
		rise: 64,
		name: 'Undisturbed ground',
		value: () => '16.2 °C'
	},
	{
		id: 'rod',
		windows: [[4.4, 8.05]],
		keys: { desktop: rodD, mobile: rodD.map(toMobile(800)) },
		dir: { desktop: 'up-right', mobile: 'up-right' },
		run: 64,
		rise: 40,
		name: 'Drill rod',
		value: (p) => `Depth ${(36 + p * 1.8).toFixed(1)} m`
	}
	// Shot B (cuttings poured into a sample bag) runs under a second and carries no label.
];

/** Linear interpolation along a key track at loop time t (keys are in play order). */
export function anchorAt(keys: readonly Key[], t: number): [number, number] | null {
	// Keys can wrap the loop seam (e.g. 11.95 → 13.95 → 0 → 3.5); unwrap them first.
	const unwrapped: Key[] = [];
	let offset = 0;
	for (let i = 0; i < keys.length; i++) {
		const k = keys[i];
		if (i > 0 && k[0] + offset < unwrapped[i - 1][0]) offset += film.duration;
		unwrapped.push([k[0] + offset, k[1], k[2]]);
	}
	const first = unwrapped[0][0];
	const last = unwrapped[unwrapped.length - 1][0];
	let tt = t;
	if (tt < first && tt + film.duration <= last) tt += film.duration;
	if (tt < first || tt > last) return null;
	for (let i = 1; i < unwrapped.length; i++) {
		const a = unwrapped[i - 1];
		const b = unwrapped[i];
		if (tt <= b[0]) {
			const f = b[0] === a[0] ? 0 : (tt - a[0]) / (b[0] - a[0]);
			return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
		}
	}
	return [unwrapped[unwrapped.length - 1][1], unwrapped[unwrapped.length - 1][2]];
}

/**
 * Time since the label's current window opened, and progress through it; null when the label
 * is off. Windows that touch across the loop seam ([.., 13.95] then [0, ..]) count as one.
 */
export function windowAt(label: HudLabel, t: number): { age: number; p: number; left: number } | null {
	const w = label.windows;
	for (let i = 0; i < w.length; i++) {
		const [from, to] = w[i];
		if (t < from || t > to) continue;
		// Joined across the seam: this window starts at 0 and the previous one ends at the loop end.
		const prev = w[(i - 1 + w.length) % w.length];
		const joined = from === 0 && w.length > 1 && prev[1] >= film.duration - 1e-6;
		const start = joined ? prev[0] - film.duration : from;
		const end = to;
		const total = end - start;
		const age = t - start;
		return { age, p: total > 0 ? age / total : 0, left: end - t };
	}
	return null;
}
