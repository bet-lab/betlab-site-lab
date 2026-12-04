// Copy and media for M1. The only facts on the page are the lab's name and affiliation
// (src/lib/content.ts); the lines below are proposed copy, and every image is generated.

export type Scene = {
	id: string;
	n: string;
	/** The small label is the real heading of the scene; the line under it is the visual one. */
	label: string;
	line: string;
	alt: string;
};

export const scenes: Scene[] = [
	{
		id: 'built',
		n: '01',
		label: 'As built',
		line: 'We read buildings as energy.',
		alt: 'Three stacked concrete slabs floating in soft studio light.'
	},
	{
		id: 'measured',
		n: '02',
		label: 'Measured',
		line: 'See what moves inside.',
		alt: 'The same form in clear glass, a warm lattice glowing inside it.'
	},
	{
		id: 'modeled',
		n: '03',
		label: 'Modeled',
		line: 'Keep only the structure that matters.',
		alt: 'The same form reduced to a fine lattice of thin metal rods.'
	},
	{
		id: 'predicted',
		n: '04',
		label: 'Predicted',
		line: 'Follow the energy before it arrives.',
		alt: 'The same form dissolved into flowing strands of warm light.'
	},
	{
		id: 'improved',
		n: '05',
		label: 'Improved',
		line: 'Then build it back, better.',
		alt: 'The same form solid again in pale plaster, light kept in the gaps between its slabs.'
	}
];

export const doors = [
	{ id: 'research', name: 'Research', note: 'What we study' },
	{ id: 'join', name: 'Join', note: 'Work with us' }
] as const;

/** The whole sequence in one sentence, for the first image's alt text. */
export const stageAlt =
	'An abstract mass of three stacked slabs floats in soft studio light. As the page scrolls its material changes: concrete, glass over a glowing lattice, a fine wire frame, strands of light, then a solid form with light kept inside.';

/** Media live in static/m1-material/media/ (ignored by git, see MEDIA.md). */
export const media = {
	/** `d` landscape plate 1912×1080, `m` portrait plate 720×1558 (same renders, re-cut). */
	still: (variant: 'd' | 'm', i: number) => `media/${variant}/s${i + 1}.webp`,
	frame: (variant: 'd' | 'm', segment: number, i: number) =>
		`media/${variant}/t${segment + 1}/${String(i).padStart(3, '0')}.webp`
};

export const words = (line: string) => line.split(' ');
