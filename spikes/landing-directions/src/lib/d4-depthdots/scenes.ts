// D4 "depth dots" — scene data.
//
// Four generated night photographs in one tone (static/d4-depthdots/MEDIA.md). Each becomes a cloud
// of dots: one dot per cell of a colour grid, pushed to the depth of its depth-map pixel. Clouds stand
// side by side in one space; the camera moves right and forward at one height and reaches each
// cloud's own viewpoint, where it reads as the photograph again. A thick band of flowing dots carries
// the light from one cloud to the next.
//
// Coordinates: u to the right, v down, both 0..1 of the full photograph. World: x right, y up, z
// forward (away from the camera). A cloud's points are in its own camera space; `origin` places that
// camera in the world.

export type Vec3 = [number, number, number];
export type View = 'd' | 'm';

/** Portrait phones (and narrow portrait windows) get the vertical plates and framing. */
export const MOBILE_QUERY = '(orientation: portrait) and (max-width: 820px)';

/**
 * Narrow portrait screens frame the closing photograph from its top when the screen is squatter than
 * the plate (only then is the plate cropped top and bottom): the sky the closing sentence sits on
 * stays, the near street is cropped. Stage.svelte sets the same for the <img>; the engine shifts the
 * cloud by the same amount so dots and photograph still meet.
 */
export const TOP_ANCHOR_QUERY = '(orientation: portrait) and (max-width: 520px)';

/** 2·tan(vfov/2) of every plate, relative to its height: the lens all four were "shot" with. */
export const LENS_K = 0.62;

/** Scroll length of the pinned stage, in screen heights. */
export const END = 5.3;

export type CloudDef = {
	id: 'water' | 'facade' | 'roof' | 'street';
	/** Colour grid (one dot per pixel) and depth grid (√depth, 0 = near) per view. */
	grid: Record<View, string>;
	depth: Record<View, string>;
	/** Width ÷ height of the plate the grid was taken from. */
	aspect: Record<View, number>;
	/** Part of the grid (u range) that becomes dots; phones only need the slice the camera crosses. */
	crop: Record<View, [number, number]>;
	/** Depth-map value 0..1 → camera distance: near + (far − near)·d^gamma. */
	z: { near: number; far: number; gamma: number };
	/** Where this cloud's camera stands in the world. */
	origin: Record<View, Vec3>;
	/** Band anchors (uv): where light leaves this cloud and where it lands in it. */
	src: [number, number];
	dst: [number, number];
	/** Focus distance while the camera is in this cloud. */
	focus: number;
};


export const clouds: CloudDef[] = [
	{
		id: 'water',
		grid: { d: 'g1-water-d.webp', m: 'g1-water-m.webp' },
		depth: { d: 'z1-water-d.png', m: 'z1-water-m.png' },
		aspect: { d: 16 / 9, m: 1520 / 2688 },
		crop: { d: [0, 1], m: [0, 1] },
		z: { near: 1.6, far: 15, gamma: 1 },
		origin: { d: [0, 0, 0], m: [0, 0, 0] },
		src: [0.55, 0.44],
		dst: [0.5, 0.5],
		focus: 6.5
	},
	{
		id: 'facade',
		grid: { d: 'g2-facade-d.webp', m: 'g2-facade-d.webp' },
		depth: { d: 'z2-facade-d.png', m: 'z2-facade-d.png' },
		aspect: { d: 16 / 9, m: 16 / 9 },
		crop: { d: [0, 1], m: [0.06, 0.82] },
		z: { near: 2.3, far: 15, gamma: 1 },
		origin: { d: [11, 0, 5], m: [6.5, 0, 4] },
		src: [0.72, 0.36],
		dst: [0.4, 0.5],
		focus: 4.6
	},
	{
		id: 'roof',
		grid: { d: 'g3-roof-d.webp', m: 'g3-roof-d.webp' },
		depth: { d: 'z3-roof-d.png', m: 'z3-roof-d.png' },
		aspect: { d: 16 / 9, m: 16 / 9 },
		crop: { d: [0, 1], m: [0.12, 0.9] },
		z: { near: 2.1, far: 15, gamma: 1 },
		origin: { d: [22, 0, 10], m: [13, 0, 8] },
		src: [0.72, 0.5],
		dst: [0.3, 0.5],
		focus: 3.9
	},
	{
		id: 'street',
		grid: { d: 'g4-street-d.webp', m: 'g4-street-m.webp' },
		depth: { d: 'z4-street-d.png', m: 'z4-street-m.png' },
		aspect: { d: 16 / 9, m: 1520 / 2688 },
		crop: { d: [0, 1], m: [0, 1] },
		z: { near: 1.8, far: 15, gamma: 1 },
		origin: { d: [33, 0, 15], m: [19.5, 0, 12] },
		src: [0.5, 0.6],
		dst: [0.42, 0.8],
		focus: 6
	}
];

/** Photographs shown as plain images (the opening, the close, and every scene of the still page). */
export type PhotoDef = { d: string; m: string | null; alt: string };

export const photos: PhotoDef[] = [
	{
		d: 's1-water-d.webp',
		m: 's1-water-m.webp',
		alt: 'A curved waterfront promenade after sunset: small trees wrapped in lights, glass towers with lit windows, their reflections in a calm bay.'
	},
	{
		d: 's2-facade-d.webp',
		m: null,
		alt: 'The glass facade of an office building at night, seen at a steep angle from a wet plaza; a third of the windows are lit.'
	},
	{
		d: 's3-roof-d.webp',
		m: null,
		alt: 'A wet rooftop at night with two rows of heat pump units, silver insulated pipes and small lamps, lit towers behind.'
	},
	{
		d: 's4-street-d.webp',
		m: 's4-street-m.webp',
		alt: 'A quiet street just after rain, warm windows on both sides reflected as long streaks in the wet asphalt.'
	}
];

export const mediaUrl = (name: string) => `media/${name}`;

export const copy = {
	opening: 'Buildings and cities, read one point of light at a time.',
	sub: 'betlab models, forecasts and improves how buildings, cities and their energy systems use energy.',
	lines: [
		'',
		'Behind every lit window is a load we can learn to forecast.',
		'On the roof, heat pumps answer to controllers that learn.',
		''
	],
	closing: 'Better energy for the buildings and streets we live in.'
} as const;

/** The one way out of the stage. */
export const door = { label: 'Read the research' } as const;
