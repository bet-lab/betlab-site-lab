// Media lives beside the page folder; the address is relative to the page (…/ember-v2/), so the
// study keeps working when its folder is moved.
export const MEDIA = '../media/ember-v2';

// The five subjects, in the order of the page. `aspect` is width / height of the file. Two of
// them also move: a short loop whose first frame is the photograph.
export const PHOTOS = [
	{ large: 'crystal-2720.webp', small: 'crystal-1360.webp', aspect: 2720 / 1536, film: null },
	{ large: 'plume-2720.webp', small: 'plume-1360.webp', aspect: 2720 / 1536, film: null },
	{ large: 'threads-2200.webp', small: 'threads-1100.webp', aspect: 2200 / 1536, film: null },
	{ large: 'learning-1916.webp', small: 'learning-1360.webp', aspect: 1916 / 1080, film: 'learning' },
	{ large: 'control-1916.webp', small: 'control-1360.webp', aspect: 1916 / 1080, film: 'control' }
] as const;

// One still per scene for the composition without motion.
export const STILLS = ['opening', 'molecules', 'heat', 'inference', 'learning', 'control'] as const;
export type Still = (typeof STILLS)[number];
