/** The two photographs of the model and where things are on them.
 *
 *  All coordinates are pixels of the plate as it was composed (the `w` × `h` below), whatever
 *  size the file on disk has. `land` is the board lying across a wide screen, `port` the same
 *  board standing up for a tall one. Each plate exists twice, pixel for pixel: once with every
 *  light on and once with every light off. */

/** x0, y0, x1, y1 */
export type Box = readonly [number, number, number, number];

export interface Plate {
	key: 'land' | 'port';
	w: number;
	h: number;
	lit: string;
	unlit: string;
	/** small unlit copy, painted before anything else */
	first: string;
	firstSize: readonly [number, number];
	/** lit and unlit copies for the still composition */
	still: string;
	stillUnlit?: string;
	/** the model without its paper */
	model: Box;
	/** unit normal of the line the lights switch on along, and how soft that line is (plate px) */
	axis: readonly [number, number];
	soft: number;
	/** positions of that line: nothing lit, the test borehole lit, the pavilion too, everything */
	front: { none: number; a: number; b: number; all: number };
	/** top edge of the cut ground: corner x, corner y, slope left of it, slope right of it */
	surface: readonly [number, number, number, number];
	/** what the camera holds at each stop */
	stops: { a: Box; b: Box; c: Box };
}

export const LAND: Plate = {
	key: 'land',
	w: 4096,
	h: 2560,
	lit: 'land-lit.webp',
	unlit: 'land-unlit.webp',
	first: 'land-first.webp',
	firstSize: [1600, 1000],
	still: 'land-still.webp',
	stillUnlit: 'land-still-unlit.webp',
	model: [183, 85, 3920, 2175],
	axis: [0.9439, -0.3304],
	soft: 78,
	front: { none: -700, a: 760, b: 2110, all: 3950 },
	surface: [512, 1735, 0.568, -0.2435],
	stops: {
		a: [120, 1060, 1720, 2200],
		b: [1380, 640, 2640, 1660],
		c: [2560, 60, 3940, 1640]
	}
};

export const PORT: Plate = {
	key: 'port',
	w: 2560,
	h: 4268,
	lit: 'port-lit.webp',
	unlit: 'port-unlit.webp',
	first: 'port-first.webp',
	firstSize: [840, 1401],
	still: 'port-still.webp',
	model: [219, 131, 2349, 3855],
	axis: [0.776, -0.63],
	soft: 46,
	front: { none: -2450, a: -1260, b: -125, all: 1900 },
	surface: [770, 3200, -0.263, -1.392],
	stops: {
		a: [150, 2500, 1300, 3900],
		b: [560, 1700, 1560, 2950],
		c: [1150, 80, 2400, 2400]
	}
};

/** paper: the colour both plates are composed on */
export const PAPER: readonly [number, number, number] = [200, 201, 210];
