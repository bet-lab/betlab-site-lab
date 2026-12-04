// H1 v2 "one world in the haze" — scene data.
// Four generated plates in one fog tone (see static/h1-haze/MEDIA.md) plus a last scene with no
// plate where the haze lifts. Coordinates are in the full 2:1 plate, u to the right and v down,
// both 0..1. The phone plate is a 2:3 vertical cut of the same picture (`cut`); v2 recuts it at
// the full resolution of the 4k original (static/h1-haze-v2/MEDIA.md).

export const PLATE_ASPECT = 2;
export const MOBILE_ASPECT = 2 / 3;

/**
 * Phone cut of the 2:1 plate: starts at `x0`, is `w` plate-widths wide, and may have empty fog
 * added above it (`pad`, in plate heights) so the opening line has room over the subject.
 */
export type Cut = { x0: number; w: number; pad: number };

export type Anchor = {
	u: number;
	v: number;
	/** Draw a small light where the thread touches the object. */
	node?: boolean;
};

export type CamSpec = {
	/** Sideways travel over the part of the plate the zoom leaves out of frame: 0 left end, 1 right end. */
	pan: [number, number];
	zoom: [number, number];
	/** Depth parallax in plate widths per unit of depth across the scene. */
	par: number;
	/** Scene time at which the parallax is zero (0 for the opening, so it matches its poster). */
	ref: number;
	/** How much nearer things grow as the camera moves forward. */
	dolly: number;
	/** Extra ground fog at the bottom of the frame, 0..1. */
	bank: number;
};

export type SceneDef = {
	id: string;
	plate: string;
	depth: string;
	alt: string;
	kicker: string;
	line: string;
	side: 'left' | 'right';
	/** Text island above or below the level line; phones may differ. */
	place: 'above' | 'below';
	placeMobile: 'above' | 'below';
	/** Fog colour of the plate (linear 0..1 of the sRGB value), used for the code-drawn fog. */
	fog: [number, number, number];
	gain: number;
	cut: Cut;
	desktop: CamSpec;
	mobile: CamSpec;
	thread: Anchor[];
};

const rgb = (hex: string): [number, number, number] => [
	parseInt(hex.slice(1, 3), 16) / 255,
	parseInt(hex.slice(3, 5), 16) / 255,
	parseInt(hex.slice(5, 7), 16) / 255
];

export const scenes: SceneDef[] = [
	{
		id: 'roof',
		plate: 's1-roof',
		depth: 'd1-roof',
		alt: 'The roof of an office tower rising out of fog: two cooling towers, insulated pipes and louvres, with warm lit windows below.',
		kicker: 'Building Energy Technology lab',
		line: 'We make the energy of buildings visible.',
		side: 'left',
		place: 'above',
		placeMobile: 'above',
		fog: rgb('#e6e9f1'),
		gain: 1,
		cut: { x0: 0.54, w: 1600 / 3840, pad: 0.25 },
		desktop: { pan: [0.44, 1.0], zoom: [1.16, 1.3], par: 0.022, ref: 0, dolly: 0.03, bank: 0.26 },
		mobile: { pan: [0.02, 0.98], zoom: [1.05, 1.15], par: 0.03, ref: 0, dolly: 0.03, bank: 0.3 },
		thread: [
			{ u: 0.105, v: 0.468, node: true },
			{ u: 0.385, v: 0.455, node: true },
			{ u: 0.568, v: 0.506, node: true },
			{ u: 0.718, v: 0.263, node: true },
			{ u: 0.832, v: 0.26, node: true }
		]
	},
	{
		id: 'facade',
		plate: 's2-facade',
		depth: 'd2-facade',
		alt: 'A glass curtain wall seen at an angle, a third of its windows lit warm, fading into fog.',
		kicker: 'Read',
		line: 'Every lit window is a signal.',
		side: 'right',
		place: 'below',
		placeMobile: 'below',
		fog: rgb('#d6dae5'),
		gain: 1.045,
		cut: { x0: 0.22, w: 1 / 3, pad: 0 },
		desktop: { pan: [0.1, 0.98], zoom: [1.2, 1.32], par: 0.06, ref: 0.5, dolly: 0.06, bank: 0.3 },
		mobile: { pan: [0.0, 0.97], zoom: [1.05, 1.15], par: 0.07, ref: 0.5, dolly: 0.05, bank: 0.55 },
		thread: [
			{ u: 0.068, v: 0.345, node: true },
			{ u: 0.152, v: 0.725, node: true },
			{ u: 0.272, v: 0.45, node: true },
			{ u: 0.347, v: 0.175, node: true },
			{ u: 0.432, v: 0.3, node: true },
			{ u: 0.883, v: 0.338, node: true }
		]
	},
	{
		id: 'street',
		plate: 's3-street',
		depth: 'd3-street',
		alt: 'An empty street in fog: a row of street lamps receding into the haze beside a bare tree, wet pavement below.',
		kicker: 'Forecast',
		line: 'Know what the street will need before it asks.',
		side: 'left',
		place: 'above',
		placeMobile: 'below',
		fog: rgb('#d2d6e0'),
		gain: 1.055,
		cut: { x0: 0.5, w: 1 / 3, pad: 0 },
		desktop: { pan: [0.3, 1.0], zoom: [1.14, 1.34], par: 0.045, ref: 0.5, dolly: 0.12, bank: 0.2 },
		// v2: the zoom ends at 1.17 (H1 1.2), so the nearest lamp is never drawn larger than 1.1×
		// the plate's own pixels on a phone canvas (780×1688).
		mobile: { pan: [0.05, 0.98], zoom: [1.05, 1.17], par: 0.06, ref: 0.5, dolly: 0.1, bank: 0.5 },
		thread: [
			{ u: 0.192, v: 0.535, node: true },
			{ u: 0.553, v: 0.592 },
			{ u: 0.575, v: 0.544, node: true },
			{ u: 0.598, v: 0.497, node: true },
			{ u: 0.64, v: 0.408, node: true },
			{ u: 0.743, v: 0.172, node: true }
		]
	},
	{
		id: 'pipes',
		plate: 's4-pipes',
		depth: 'd4-pipes',
		alt: 'Insulated pipes with two orange hand-wheel valves under a small lamp, running off into fog.',
		kicker: 'Improve',
		line: 'Then tune the machines that carry the heat.',
		side: 'right',
		place: 'above',
		placeMobile: 'below',
		fog: rgb('#d5d9e5'),
		gain: 1.045,
		cut: { x0: 0.08, w: 1 / 3, pad: 0 },
		desktop: { pan: [0.0, 0.85], zoom: [1.2, 1.32], par: 0.05, ref: 0.5, dolly: 0.06, bank: 0.25 },
		mobile: { pan: [0.0, 0.94], zoom: [1.05, 1.15], par: 0.06, ref: 0.5, dolly: 0.05, bank: 0.6 },
		thread: [
			{ u: 0.148, v: 0.172, node: true },
			{ u: 0.23, v: 0.214, node: true },
			{ u: 0.31, v: 0.38 },
			{ u: 0.42, v: 0.428 },
			{ u: 0.52, v: 0.468 },
			{ u: 0.62, v: 0.515 }
		]
	}
];

/** The last scene has no plate: the haze lifts to this tone and the thread settles under the doors. */
export const BRIGHT: [number, number, number] = rgb('#f3f4f5');

export const doors = [
	{ id: 'research', label: 'Research', note: 'What we study, and why' },
	{ id: 'join', label: 'Join', note: 'Students and collaborators welcome' }
] as const;

export const closing = { kicker: 'Come in', line: 'The rest is inside.' } as const;

export const opening = {
	sub: 'Reading, forecasting and improving how buildings and cities use energy.'
} as const;

/** Width of the 4k original the plates were cut from, in pixels (its height is half of it). */
const ORIGINAL_W = 3840;

/** Pixel size of a phone plate: the cut at the original's resolution, fog added on top included. */
export const phoneSize = (cut: Cut) => ({
	w: Math.round(cut.w * ORIGINAL_W),
	h: Math.round((ORIGINAL_W / 2) * (1 + cut.pad))
});

/**
 * Media are read where H1 keeps them (paths relative to /h1-haze-v2/), except the phone plates,
 * which v2 recut at full resolution. The depth maps are H1's: the cuts are the same, so they still
 * line up with the new plates.
 */
export const mediaUrl = (name: string, mobile: boolean, kind: 'plate' | 'depth' = 'plate') =>
	mobile && kind === 'plate' ? `media/${name}-m.webp` : `../h1-haze/media/${name}-${mobile ? 'm' : 'd'}.webp`;

/** Same query the `<picture>` sources use, so the texture and the poster are the same file. */
export const MOBILE_QUERY = '(max-width: 700px) and (orientation: portrait)';
