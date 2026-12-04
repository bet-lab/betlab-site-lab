// Copy and media for A4. The only facts on the page are the lab's name, affiliation and research
// themes (src/lib/content.ts); the sentences are proposed copy, and every picture is generated.

export type Scene = {
	id: string;
	/** What the light does in this state (screen readers, the still list). */
	alt: string;
	/** The one line of copy that belongs to this state (the first is the page heading). */
	line: string;
};

export const scenes: Scene[] = [
	{
		id: 'dark',
		line: 'Every building runs on energy no one sees.',
		alt: 'A small district of nine glass volumes on a plinth in a dark studio, barely visible by a faint rim light.'
	},
	{
		id: 'edges',
		line: 'We measure how each one gains, stores and loses heat.',
		alt: 'Thin lines of warm amber and pale blue light now trace every edge of every volume, reflected in the floor.'
	},
	{
		id: 'links',
		line: 'Then we model the energy buildings pass between them.',
		alt: 'Fine arcs of light connect the roofs of neighbouring volumes, each landing on a small point of light.'
	},
	{
		id: 'rise',
		line: 'We forecast where demand will rise, and how far it may stray.',
		alt: 'From the roof of the slender centre tower a fan of hairline strands rises and spreads across the dark.'
	},
	{
		id: 'settle',
		line: 'So a whole district can run on less.',
		alt: 'The fan is gone; every edge and arc remains as a calm, dim line of light.'
	}
];

export const doors = [
	{ id: 'research', name: 'Read the research', note: 'Energy networks, forecasting, control and exergy' },
	{ id: 'join', name: 'Join the lab', note: 'Study and build with us in Gwangju' }
] as const;

/** The whole sequence in one sentence, for the first image's alt text. */
export const stageAlt =
	'A small district of glass volumes in a dark studio. As the page scrolls, light draws its edges, runs between its roofs, rises from one tower in a fan of fine strands, then settles into quiet lines.';

export type Variant = 'd' | 'm';

/** Frames kept from each desktop transition clip (every 2nd frame of its active span). */
export const CLIP_FRAMES = [43, 59, 51, 61] as const;

/** Media live in static/a4-lightlines/media/ (ignored by git, see MEDIA.md). */
export const media = {
	/** `d` landscape plate 2688×1520, `m` portrait plate 1520×2688 (separate renders). */
	still: (variant: Variant, i: number) => `media/${variant}/s${i + 1}.webp`,
	/** Desktop transition clips only (1912×1080 frames). */
	frame: (segment: number, i: number) => `media/d/t${segment + 1}/${String(i).padStart(3, '0')}.webp`
};
