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

/** Media. Paths are relative to the page (/m1-material-v2/). The landscape stills and clip
 *  frames are M1's own, read from where they are; the portrait plate and the breath overlays are
 *  new (static/m1-material-v2/media/, ignored by git — see MEDIA.md). */
const own = 'media/';
const m1 = '../m1-material/media/';
const at = (variant: 'd' | 'm') => (variant === 'd' ? m1 : own) + variant;
export const media = {
	/** `d` landscape plate 16:9, `m` portrait plate 645:1080 (same renders, re-cut for a phone). */
	still: (variant: 'd' | 'm', i: number) => `${at(variant)}/s${i + 1}.webp`,
	frame: (variant: 'd' | 'm', segment: number, i: number) =>
		`${at(variant)}/t${segment + 1}/${String(i).padStart(3, '0')}.webp`,
	/** What global frame `g` (clip × 61 + frame) changes in the still's light. */
	breath: (variant: 'd' | 'm', g: number) => `${own}${variant}/b/${String(g).padStart(3, '0')}.webp`
};

export const words = (line: string) => line.split(' ');
