// Where this page's pictures live, relative to the page address (…/journey-v2/), so the folder can
// move without touching anything else. Every picture address is built here.
export const MEDIA = '../media/journey-v2';

/** The nine views as stills: what the camera rests on, and what stands in until frames arrive. */
export const still = (view: number, cut: 'wide' | 'wide-2x' | 'tall') =>
	`${MEDIA}/stills/v${view}-${cut === 'wide' ? '1600' : cut === 'wide-2x' ? '2560' : 'tall'}.webp`;

/** Frames in each walk. Walk k leads from view k to view k + 1. */
export const CLIPS = [40, 40, 40, 40, 40, 40, 61, 40];

/** One frame of a walk. `wide` is 16:9, `tall` is 4:5. */
export const frame = (set: 'wide' | 'tall', clip: number, i: number) =>
	`${MEDIA}/${set}/c${clip}/f${String(i).padStart(2, '0')}.webp`;
