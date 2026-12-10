// The six pictures of the stage and the places in them where the symptoms show. Every coordinate is
// in the picture (0–1 across, 0–1 down) and was measured on the photographs themselves; the same
// numbers hold for the wide (`d`, 2048 px) and the phone (`p`, 1440 px) files, which are the same
// frame at two sizes.
//
//   0  the facade at a winter dusk: frost (t0), the same wall without frost (t1), the melt map (t2)
//   1  a room in winter: the window clear and dry (t0), fogged with dew and mould in the corners (t1),
//      the map of where the dew forms and where the mould spreads (t2)
//   2  the side wall with outdoor units and boiler flues (t0)
//   3  the flat roofs in the morning (t0), at noon (t1), late in the afternoon (t2)
//   4  the alley on a summer afternoon (t0) and after sunset (t1)
//   5  the neighbourhood on a clear morning: the reveal (t0)

export type Cut = 'd' | 'p';

export type Pic = {
	/** the files, under media/<cut>/ (photographs) or media/map/ (maps, same for both cuts) */
	tex: string[];
	/** width over height */
	ratio: number;
	/** where the crop holds on a wide plate and on a phone plate */
	focus: { d: [number, number]; p: [number, number] };
};

export const PICS: Pic[] = [
	{ tex: ['s1-frost', 's1-snow', 'map:s1'], ratio: 4 / 3, focus: { d: [0.5, 0.52], p: [0.56, 0.5] } },
	{ tex: ['s2-clean', 's2-wet', 'map:s2'], ratio: 4 / 3, focus: { d: [0.58, 0.42], p: [0.62, 0.42] } },
	{ tex: ['s3-plant'], ratio: 4 / 3, focus: { d: [0.5, 0.45], p: [0.48, 0.45] } },
	{ tex: ['s4-morning', 's4-noon', 's4-evening'], ratio: 4 / 3, focus: { d: [0.5, 0.55], p: [0.55, 0.55] } },
	{ tex: ['s5-day', 's5-dusk'], ratio: 4 / 3, focus: { d: [0.5, 0.55], p: [0.5, 0.55] } },
	{ tex: ['s0-clear'], ratio: 16 / 9, focus: { d: [0.42, 0.2], p: [0.36, 0.55] } }
];

/** The file of one texture of a picture. */
export const file = (name: string, cut: Cut) => (name.startsWith('map:') ? `map/${name.slice(4)}.png` : `${cut}/${name}.webp`);

/**
 * Boiler flue ends on the side wall: where the pipe ends, the way it points (in the picture), and how
 * much steam it gives. Measured on s3-plant.
 */
export const FLUES: [number, number, number, number, number][] = [
	// x, y, dir x, dir y, strength
	[0.351, 0.068, -0.95, 0.3, 1.0],
	[0.341, 0.362, -0.95, 0.28, 0.95],
	[0.332, 0.759, -0.95, 0.25, 0.85],
	[0.511, 0.271, -0.2, 0.9, 0.55],
	[0.514, 0.514, -0.2, 0.9, 0.5],
	[0.661, 0.273, -0.9, 0.35, 0.5],
	[0.684, 0.644, -0.9, 0.35, 0.42]
];

/** Outdoor units: the fan's centre and the unit's half size (in picture heights). s3-plant. */
export const UNITS_PLANT: [number, number, number][] = [
	[0.464, 0.035, 0.05],
	[0.446, 0.267, 0.05],
	[0.441, 0.562, 0.052],
	[0.526, 0.876, 0.04],
	[0.704, 0.4, 0.026],
	[0.721, 0.565, 0.026],
	[0.732, 0.77, 0.03],
	[0.771, 0.94, 0.022]
];

/** The alley: where the paving meets the far end (the vanishing point), and the units on its walls. */
export const ALLEY = { vp: [0.49, 0.575] as [number, number] };
export const UNITS_ALLEY: [number, number, number][] = [
	[0.235, 0.165, 0.05],
	[0.316, 0.305, 0.035],
	[0.8, 0.145, 0.055],
	[0.684, 0.297, 0.035]
];
