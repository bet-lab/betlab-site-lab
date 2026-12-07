// Every word of the page, and the list of topics. The stage (stage.ts) finds each topic's drawing
// by its `picture`, and the length of the page follows the length of this list.

export type Picture = 'molecules' | 'heat' | 'inference' | 'learning' | 'control';

export type Topic = {
	id: string;
	name: string;
	line: string;
	picture: Picture;
	/** What the drawing shows, for people who cannot see it. */
	alt: string;
};

export const topics: Topic[] = [
	{
		id: 'molecules',
		name: 'Molecules',
		line: 'Structures too small to see. Bonds, lattices and pores, worked out by computation.',
		picture: 'molecules',
		alt: 'A sheet of atoms joined in hexagons, with one pore in it. A wave travels through the sheet, and a small molecule hovers over the pore.'
	},
	{
		id: 'heat',
		name: 'Heat',
		line: 'Where heat goes and how fast, through equipment, buildings and the ground.',
		picture: 'heat',
		alt: 'A heating coil glowing red. Thin lines rise from it, lean together into a column, then curl outward and back down at the top.'
	},
	{
		id: 'inference',
		name: 'Inference',
		line: 'A firm answer from a few noisy measurements, with the remaining doubt stated.',
		picture: 'inference',
		alt: 'Sightlines from a few points on a ring cross inside it. As more are added, the rings drawn around the crossing close in on a single point.'
	},
	{
		id: 'learning',
		name: 'Learning',
		line: 'Models that pick up a pattern from data and carry it to where data is scarce.',
		picture: 'learning',
		alt: 'A row of loops drawn one after another. Each is rounder than the one before; the last is a clean circle, and one more is drawn clean at the first try in a new place.'
	},
	{
		id: 'control',
		name: 'Control',
		line: 'Systems that look ahead and hold their target while everything around them moves.',
		picture: 'control',
		alt: 'A plate held level above a moving surface. Thin legs lengthen and shorten as the surface moves beneath it.'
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
	method: 'Research made faster by AI, delivered as verified results.',
	alt: 'A tangle of threads gathers into one cord, then opens into even, parallel lines.'
};

export const works = {
	title: 'Methods we keep using become tools. Some are open source.',
	items: [
		{
			name: 'dartwork-mpl',
			what: 'A design system for matplotlib.',
			license: 'MIT',
			href: 'https://mpl.dartwork.io/',
			glyph: 'styles'
		},
		{
			name: 'Limn',
			what: 'A LaTeX revision tool for people and agents.',
			license: 'AGPL-3.0',
			href: 'https://github.com/dartworklabs/limn',
			glyph: 'page'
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
