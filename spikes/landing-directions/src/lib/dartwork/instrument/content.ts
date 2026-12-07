// Every word of the page, and the list of topics. The stage (stage.ts) finds each topic's drawing
// by its `reading`, and the length of the page follows the length of this list.

export type Reading = 'lattice' | 'heat' | 'inference' | 'learning' | 'control';

export type Topic = {
	id: string;
	name: string;
	line: string;
	reading: Reading;
	/** What the drawing shows, for people who cannot see it. */
	alt: string;
};

export const topics: Topic[] = [
	{
		id: 'molecules',
		name: 'Molecules',
		line: 'Structures too small to see. Bonds, lattices and pores, worked out by computation.',
		reading: 'lattice',
		alt: 'A sheet of atoms joined in hexagons. A wave travels through it and lifts the atoms as it passes.'
	},
	{
		id: 'heat',
		name: 'Heat',
		line: 'Where heat goes and how fast, through equipment, buildings and the ground.',
		reading: 'heat',
		alt: 'Layers of a solid, one behind the other. The surface moves with the signal; each layer behind it moves less, and later.'
	},
	{
		id: 'inference',
		name: 'Inference',
		line: 'A firm answer from a few noisy measurements, with the remaining doubt stated.',
		reading: 'inference',
		alt: 'A few measured points and a bundle of lines that could pass through them. As points are added, the bundle closes into a single line.'
	},
	{
		id: 'learning',
		name: 'Learning',
		line: 'Models that pick up a pattern from data and carry it to where data is scarce.',
		reading: 'learning',
		alt: 'A recorded line that stops at the present. Beyond it, a line drawn in advance shows what is expected to come next.'
	},
	{
		id: 'control',
		name: 'Control',
		line: 'Systems that look ahead and hold their target while everything around them moves.',
		reading: 'control',
		alt: 'A wavering line, its mirror image applied against it, and between the two the result holding steady on its target.'
	}
];

export const site = {
	title: 'dartwork — Contract research for engineering and science',
	description:
		'Dartwork takes on engineering and science problems as contract research: molecules, heat, inference, learning and control. From an open question to a running system.'
};

export const nav = [
	{ name: 'Fields', href: '#fields' },
	{ name: 'About', href: '#about' },
	{ name: 'Works', href: '#works' }
];

export const hero = {
	title: 'An unsolved problem is a signal nobody has read yet.',
	line: 'Dartwork takes on engineering and science problems as contract research. We take the problem as it arrives and read it with whichever method fits.',
	primary: { name: 'Send us a problem', href: 'mailto:contact@dartwork.io' },
	secondary: { name: 'See what we work on', href: '#fields' },
	alt: 'A long record of one signal, row behind row, still being written at the front.'
};

export const path = {
	title: 'From an open question to a running system.',
	steps: [
		{
			name: 'Define the question',
			text: 'We take problems that are not yet defined and start by deciding what to solve.'
		},
		{
			name: 'Experiment and compute',
			text: 'From hypothesis through experiment and computation to a conclusion.'
		},
		{
			name: 'Run it in the field',
			text: 'The conclusion becomes software and systems that run in the field.'
		}
	],
	method: 'Research made faster by AI, delivered as verified results.'
};

export const works = {
	title: 'Methods we keep using become tools. Some are open source.',
	items: [
		{
			name: 'dartwork-mpl',
			what: 'A design system for matplotlib.',
			license: 'MIT',
			href: 'https://mpl.dartwork.io/'
		},
		{
			name: 'Limn',
			what: 'A LaTeX revision tool for people and agents.',
			license: 'AGPL-3.0',
			href: 'https://github.com/dartworklabs/limn'
		}
	]
};

export const contact = {
	title: 'The problem does not have to be defined yet.',
	line: 'We start with you, from defining it.',
	email: 'contact@dartwork.io',
	note: 'We typically respond within 2 business days.'
};

export const footer = {
	company: 'Dartwork Co., Ltd.',
	place: 'Seoul, South Korea'
};
