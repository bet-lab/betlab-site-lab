// Media lives beside the page folder; the address is relative to the page (…/ember/), so the
// study keeps working when its folder is moved.
export const MEDIA = '../media/ember';

// The three photographs the light passes through. `aspect` is width / height of the file.
export const PHOTOS = {
	crystal: { large: 'crystal-2720.webp', small: 'crystal-1360.webp', aspect: 2720 / 1536 },
	plume: { large: 'plume-2720.webp', small: 'plume-1360.webp', aspect: 2720 / 1536 },
	threads: { large: 'threads-2200.webp', small: 'threads-1100.webp', aspect: 2200 / 1536 }
} as const;

// One still per scene for the composition without motion (and for the first paint).
export const STILLS = ['crystal', 'leak', 'plume', 'threads', 'order', 'steady'] as const;
export type Still = (typeof STILLS)[number];
