// Where this page's pictures live, relative to the page address (…/journey/), so the folder can
// move without touching anything else. Every picture address is built here.
export const MEDIA = '../media/journey';

/** The four halls as stills: the first paint, the still layout, and the frames' stand-in. */
export const still = (hall: number, cut: 'wide' | 'wide-2x' | 'tall') =>
	`${MEDIA}/stills/hall-${hall + 1}-${cut === 'wide' ? '1600' : cut === 'wide-2x' ? '2560' : 'tall-1152'}.webp`;

/** The walk through the building as one row of frames. `wide` is 16:9, `tall` is 4:5. */
export const FRAMES = 181;
export const frame = (set: 'wide' | 'tall', i: number) =>
	`${MEDIA}/${set}/f${String(i).padStart(3, '0')}.webp`;

/** Frames per hall-to-hall walk: frame 0, 60, 120, 180 are the four halls seen from their doors. */
export const PER_WALK = 60;
