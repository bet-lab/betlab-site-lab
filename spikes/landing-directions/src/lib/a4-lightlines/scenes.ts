// Copy and media for A4. The only facts on the page are the lab's name, affiliation and research
// themes (src/lib/content.ts: energy networks, probabilistic and machine-learning forecasting,
// control, exergy; papers on thermal comfort, heat pumps and predictive control of storage). The
// sentences are proposed copy; every picture is generated (sources in static/a4-lightlines/MEDIA.md,
// nothing about that is shown on the page).

export type Scene = {
	id: string;
	/** What the picture shows in this state (screen readers, the still list). */
	alt: string;
	/** The one line of copy that belongs to this state (the first is the page heading). */
	line: string;
};

export const scenes: Scene[] = [
	{
		id: 'dark',
		line: 'Every building runs on energy no one sees.',
		alt: 'A small district of glass buildings on a plinth in the dark, barely visible by a faint rim light.'
	},
	{
		id: 'edges',
		line: 'We measure how each one gains and loses heat, and how it feels inside.',
		alt: 'Thin lines of warm amber and cool blue light now trace every edge of every building, reflected in the floor.'
	},
	{
		id: 'links',
		line: 'Then we model the heat and power they trade with each other and the grid.',
		alt: 'Fine arcs of light link the roofs of neighbouring buildings, each landing on a small point of light.'
	},
	{
		id: 'rise',
		line: 'We forecast demand, and how far it may stray, so control can act ahead.',
		alt: 'From the roof of the slender centre tower a fan of hairline strands rises and spreads across the dark.'
	},
	{
		id: 'settle',
		line: 'So heating, cooling and power can run on less.',
		alt: 'The fan is gone; every edge and arc remains as a calm, dim line of light, and one line leads out of the district.'
	}
];

/** The one way on from the last scene. The light of the district gathers into it. */
export const door = {
	name: 'Read the research',
	note: 'Energy networks, forecasting, control and exergy'
} as const;

/** The whole sequence in one sentence, for the first image's alt text. */
export const stageAlt =
	'A small district of glass buildings in the dark. As the page scrolls, light draws their edges, runs between their roofs, rises from one tower in a fan of fine strands, then settles into quiet lines.';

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
