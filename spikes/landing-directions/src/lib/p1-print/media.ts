// P1 media: three grayscale photographs (ink, screen and paper are drawn by the shader) and one
// rooftop video. Files live in static/p1-print/media/ (git-ignored); sources in static/p1-print/MEDIA.md.

const base = '/sites/betlab/p1-print/media';

export type PlateId = 'a' | 'b' | 'c';

export type Photo = {
	src: string;
	w: number;
	h: number;
	alt: string;
};

export const PHOTOS: Record<PlateId, Photo> = {
	a: {
		src: `${base}/a-city.webp`,
		w: 1800,
		h: 1350,
		alt: 'Aerial view of long apartment slabs in Seoul casting diagonal shadows, printed in cobalt ink as a halftone.'
	},
	b: {
		src: `${base}/b-valves.webp`,
		w: 1800,
		h: 1201,
		alt: 'A manifold of pipes with large valve handwheels in a plant room, printed in vermilion ink as a halftone.'
	},
	c: {
		src: `${base}/c-glass.webp`,
		w: 1200,
		h: 1800,
		alt: 'Looking up a curved glass curtain wall against a pale sky, printed in black ink as a halftone.'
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

/** Inks, as 0–1 RGB. Screen angles follow four-colour printing (C 15°, M 75°, K 45°, Y 0°). */
export const INK = {
	cobalt: [0x23 / 255, 0x48 / 255, 0xc6 / 255],
	vermilion: [0xea / 255, 0x4a / 255, 0x24 / 255],
	black: [0x24 / 255, 0x25 / 255, 0x2a / 255],
	yellow: [0xf2 / 255, 0xcb / 255, 0x2c / 255],
	paper: [0xf3 / 255, 0xf1 / 255, 0xec / 255]
} as const satisfies Record<string, readonly [number, number, number]>;

export type Rgb = readonly [number, number, number];
