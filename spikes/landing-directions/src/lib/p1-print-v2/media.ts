// P1 v2 media: three grayscale photographs (ink, screen and paper are drawn by the shader) and one
// rooftop video. Nothing here is new: the files are P1's own, read from their original path
// (static/p1-print/media/, git-ignored; sources in static/p1-print/MEDIA.md). Paths are relative
// to the page (/p1-print-v2/).

const base = '../p1-print/media';

export type PlateId = 'a' | 'b' | 'c';
export type Rgb = readonly [number, number, number];

export type Photo = {
	src: string;
	w: number;
	h: number;
	/** What the photograph shows; the page adds which ink it is printed in. */
	subject: string;
};

export const PHOTOS: Record<PlateId, Photo> = {
	a: {
		src: `${base}/a-city.webp`,
		w: 1800,
		h: 1350,
		subject: 'Aerial view of long apartment slabs in Seoul casting diagonal shadows'
	},
	b: {
		src: `${base}/b-valves.webp`,
		w: 1800,
		h: 1201,
		subject: 'A manifold of pipes with large valve handwheels in a plant room'
	},
	c: {
		src: `${base}/c-glass.webp`,
		w: 1200,
		h: 1800,
		subject: 'Looking up a curved glass curtain wall against a pale sky'
	}
};

/** The big right-hand handwheel on photo B, in image fractions (centre x, centre y, rim radius / width). */
export const WHEEL = { x: 0.7595, y: 0.4513, r: 0.094 } as const;

export type Clip = {
	webm: string;
	mp4: string;
	poster: string;
	w: number;
	h: number;
	/** The right-hand cooling-tower fan, in frame fractions: centre and housing radius / width. */
	fan: { x: number; y: number; r: number };
};

export const VIDEO: { wide: Clip; tall: Clip; alt: string } = {
	wide: {
		webm: `${base}/fans-1920.webm`,
		mp4: `${base}/fans-1920.mp4`,
		poster: `${base}/fans-poster-1920.webp`,
		w: 1920,
		h: 1080,
		fan: { x: 0.7317, y: 0.5037, r: 0.0933 }
	},
	// cropped 998×2160 from the 4K source at x 2285, so the same fan sits in the middle
	tall: {
		webm: `${base}/fans-720p.webm`,
		mp4: `${base}/fans-720p.mp4`,
		poster: `${base}/fans-poster-720.webp`,
		w: 720,
		h: 1560,
		fan: { x: (0.7317 * 3840 - 2285) / 998, y: 0.5037, r: (0.0933 * 3840) / 998 }
	},
	alt: 'Looking straight down at a rooftop: two cooling-tower fans turn beside a glazed skylight, pipes and red air-handling units.'
};

// ---- inks ---------------------------------------------------------------------------------
//
// An ink set is designed as one piece: four inks and the colour each pair makes where two of
// them print over each other. The press does not multiply sheets together (that turned blue
// over red into a brown-black); it mixes the eight states a spot of paper can be in — bare,
// one ink, or two inks overprinted — by how much of each screen covers it. So the overprint
// is a chosen third colour at any dot size, the way a printer proofs a spot-colour pair.
//
// Every colour is a multiplier on the paper (what the ink lets through), as 0–1 RGB.

export type InkKey = 'a' | 'b' | 'c' | 'y';
export type PairKey = 'ab' | 'ac' | 'bc' | 'by';

export type InkSet = {
	id: 'a' | 'b' | 'c';
	/** ink of sheet A (and the window), sheet B, sheet C, and the small solid */
	ink: Record<InkKey, Rgb>;
	name: Record<InkKey, string>;
	/** the colour where two inks overprint */
	over: Record<PairKey, Rgb>;
};

const hex = (h: string): Rgb => [
	parseInt(h.slice(1, 3), 16) / 255,
	parseInt(h.slice(3, 5), 16) / 255,
	parseInt(h.slice(5, 7), 16) / 255
];

export const PAPER: Rgb = hex('#F3F1EC');

export const INK_SETS: Record<InkSet['id'], InkSet> = {
	// The chosen set. One cool ink, one warm ink, and the violet they make together; the small
	// solid is a tint of that violet, so the sheet reads as one family rather than three primaries.
	a: {
		id: 'a',
		ink: { a: hex('#2B40B4'), b: hex('#E5553F'), c: hex('#25262B'), y: hex('#AEA2EA') },
		name: { a: 'Ultramarine', b: 'Coral', c: 'Black', y: 'Lilac' },
		over: { ab: hex('#52278A'), ac: hex('#1B1D2C'), bc: hex('#2C1F20'), by: hex('#C43C62') }
	},
	// Not chosen: P1's own hues, slightly held back, with ochre for the yellow and a plum overprint.
	b: {
		id: 'b',
		ink: { a: hex('#2649BE'), b: hex('#E2502E'), c: hex('#25262B'), y: hex('#E8C255') },
		name: { a: 'Cobalt', b: 'Vermilion', c: 'Black', y: 'Ochre' },
		over: { ab: hex('#47287A'), ac: hex('#1A1D2E'), bc: hex('#2D1C17'), by: hex('#D8481C') }
	},
	// Not chosen: the quietest — indigo and clay with an aubergine overprint and an apricot solid.
	c: {
		id: 'c',
		ink: { a: hex('#2A3688'), b: hex('#D5603C'), c: hex('#2A2A2E'), y: hex('#F0C3A6') },
		name: { a: 'Indigo', b: 'Clay', c: 'Graphite', y: 'Apricot' },
		over: { ab: hex('#3A245F'), ac: hex('#191B2A'), bc: hex('#2E1E1A'), by: hex('#CC4D2B') }
	}
};

export const DEFAULT_INK: InkSet['id'] = 'a';

/** `?ink=b` / `?ink=c` open the two sets that were not chosen, for comparison. */
export function inkSetFromSearch(search: string): InkSet {
	const q = new URLSearchParams(search).get('ink');
	return q === 'a' || q === 'b' || q === 'c' ? INK_SETS[q] : INK_SETS[DEFAULT_INK];
}
