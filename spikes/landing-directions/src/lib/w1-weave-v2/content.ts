// W1 — facade to fabric. Copy, photographs, window markers and thread colours.
// Facts are only the lab name and affiliation (`#lib/content.js`). The woven pattern is a synthetic
// series and is labelled `illustrative` on screen. See notes/w1-weave-v2.md (and notes/w1-weave.md).

export type PhotoId = 'facade' | 'interior' | 'plant' | 'street';

/** One encoded file of a photograph, with the crop it was cut from (original pixels). */
export type PhotoFile = {
	avif: string;
	webp: string;
	w: number;
	h: number;
	/** Crop of the original the file was made from, in original pixels. */
	crop: { x: number; y: number; w: number; h: number };
};

export type Photo = {
	id: PhotoId;
	alt: string;
	/** Landscape (or only) file. */
	wide: PhotoFile;
	/** Portrait file for phones (the opening photograph only). */
	tall?: PhotoFile;
	/** Window markers in original pixels. */
	markers: [number, number][];
	/** Band of the fabric each marker's thread weaves, in marker order. */
	bands: number[];
};

// The photographs are W1's own, read from their original paths (this page lives at /w1-weave-v2/).
const media = (n: string) => ({ avif: `../w1-weave/media/${n}.avif`, webp: `../w1-weave/media/${n}.webp` });

export const photos: Photo[] = [
	{
		id: 'facade',
		alt: 'Sunlit stone facade with rows of arched windows and carved columns.',
		wide: { ...media('facade-wide'), w: 2880, h: 1800, crop: { x: 0, y: 579, w: 7560, h: 4725 } },
		tall: { ...media('facade-tall'), w: 1900, h: 2534, crop: { x: 1300, y: 0, w: 3978, h: 5304 } },
		// Ten window panes, picked by hand on the original (7952×5304).
		markers: [
			[2005, 1708],
			[2814, 1582],
			[3759, 1330],
			[4714, 1025],
			[2725, 3383],
			[3707, 3183],
			[4783, 2905],
			// v2: W1 had [2573, 4994] here, a bottom-row window squeezed just under the opening title
			// card. This pane of the middle row stays clear of the card and inside the phone crop.
			[1774, 3440],
			[3586, 4895],
			[4730, 4748]
		],
		// Mostly top-to-bottom, with a few swaps so the threads cross on their way over.
		bands: [4, 1, 0, 2, 5, 6, 3, 9, 7, 8]
	},
	{
		id: 'interior',
		alt: 'Low sun through a tall mullioned window across a wooden floor.',
		wide: { ...media('interior'), w: 900, h: 675, crop: { x: 0, y: 0, w: 900, h: 675 } },
		markers: [
			[500, 169],
			[729, 117]
		],
		// v2 (W1: 10, 13): each room feeds two neighbouring bands, so on phones the threads reach the
		// lane without crossing (see layout.ts, salon).
		bands: [11, 10]
	},
	{
		id: 'plant',
		alt: 'Rows of copper pipes, valves and bolts in a plant room.',
		wide: { ...media('plant'), w: 900, h: 600, crop: { x: 0, y: 0, w: 900, h: 600 } },
		markers: [
			[242, 252],
			[670, 377]
		],
		bands: [13, 12]
	},
	{
		id: 'street',
		alt: 'A narrow street between ochre facades with balconies, half in shadow.',
		wide: { ...media('street'), w: 720, h: 900, crop: { x: 0, y: 0, w: 720, h: 900 } },
		markers: [
			[173, 234],
			[421, 423]
		],
		bands: [15, 14]
	}
];

export const BANDS = 16;
export const FACADE_BANDS = 10;

/** Thread colours (rust, indigo, ochre and a second shade of each), one per band. */
const rust = [0.639, 0.275, 0.173];
const rust2 = [0.537, 0.22, 0.145];
const indigo = [0.173, 0.243, 0.4];
const indigo2 = [0.224, 0.322, 0.502];
const ochre = [0.776, 0.573, 0.227];
const ochre2 = [0.69, 0.49, 0.18];
export const bandColors: number[][] = [
	rust,
	indigo,
	ochre,
	indigo2,
	rust2,
	ochre2,
	indigo,
	rust,
	ochre,
	indigo2,
	rust2,
	ochre,
	indigo,
	rust,
	ochre2,
	indigo2
];
export const warpColor = [0.85, 0.8, 0.7];

export const copy = {
	headline: ['We read the energy of buildings,', 'one thread at a time.'],
	lines: [
		{ id: 'threads', n: '01', text: 'Every window keeps a record.' },
		{ id: 'weave', n: '02', text: 'Woven together, records become forecasts.' },
		{ id: 'merge', n: '03', text: 'Rooms, plant and streets join the same cloth.' }
	],
	doors: [
		{ id: 'research', n: '01', name: 'Research', line: 'What we study, and how we work' },
		{ id: 'join', n: '02', name: 'Join', line: 'Study or work with us' }
	]
} as const;
