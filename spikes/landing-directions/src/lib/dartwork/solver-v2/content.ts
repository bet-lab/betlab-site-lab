// Everything the page says, and the list of fields. The fields are data: add, remove or reorder
// them here and the page, its length and the hand-over from one field to the next follow.
// `kind` names the problem the field on screen solves for that entry (see engine.ts).

import type { Kind } from './scenes.js';

export const EMAIL = 'contact@dartwork.io';

export const NAV = [
	{ label: 'Fields', href: '#fields' },
	{ label: 'About', href: '#about' },
	{ label: 'Works', href: '#works' }
] as const;

export const HERO = {
	title: 'We solve engineering problems, whatever field they come from.',
	lead: 'Contract research in engineering and science, from an open question to a running system.',
	primary: 'Bring us a problem',
	secondary: 'See the fields',
	alt: 'Rounded warm and cool forms glowing on a dark ground, their sides cut into fine terraces that catch the light.'
} as const;

export type Field = { id: string; name: string; line: string; kind: Kind; alt: string };

export const FIELDS: Field[] = [
	{
		id: 'molecules',
		name: 'Molecules',
		line: 'Structure at the smallest scale: how atoms bond, pack into lattices, and leave room between them.',
		kind: 'molecules',
		alt: 'A honeycomb of violet and teal atoms joined by fine bonds, glowing on a dark ground.'
	},
	{
		id: 'heat',
		name: 'Heat',
		line: 'Heat and flow: where warmth spreads, how it circulates, and what carries it away.',
		kind: 'heat',
		alt: 'A row of glowing rods near the floor, with plumes of red and gold heat rising and curling above them.'
	},
	{
		id: 'inference',
		name: 'Inference',
		line: 'A clear answer from a few clues, with an honest sense of how far to trust it.',
		kind: 'inference',
		alt: 'A pale ring coming into focus out of a blue haze: sharp around a scatter of small bright points, soft where there are none.'
	},
	{
		id: 'learning',
		name: 'Learning',
		line: 'Models that take shape through repetition, then carry what they learned somewhere new.',
		kind: 'learning',
		alt: 'A rose and gold spiral, with three smaller, rougher versions of the same form in a row above it.'
	},
	{
		id: 'control',
		name: 'Control',
		line: 'Systems held on target while the world keeps pushing them off course.',
		kind: 'control',
		alt: 'A band of teal light winding between pairs of small posts while dark blue gusts press against it.'
	}
];

export const PATH = {
	title: 'From an open question to a running system.',
	method: 'Research made faster by AI, delivered as verified results.',
	steps: [
		{
			title: 'Define the question',
			line: 'We take problems that are not yet defined and start by deciding what to solve.'
		},
		{
			title: 'Experiment and compute',
			line: 'Hypothesis, experiment and computation, through to a conclusion.'
		},
		{
			title: 'Run in the field',
			line: 'A conclusion does not end as a report. We deliver it as software and systems that run in the field.'
		}
	]
} as const;

export const WORKS = {
	title: 'Methods we use across projects become tools. Some are open source.',
	tools: [
		{
			name: 'dartwork-mpl',
			line: 'A design system for matplotlib.',
			license: 'MIT',
			href: 'https://mpl.dartwork.io/'
		},
		{
			name: 'Limn',
			line: 'A LaTeX revision tool for people and agents.',
			license: 'AGPL-3.0',
			href: 'https://github.com/dartworklabs/limn'
		}
	]
} as const;

export const CONTACT = {
	lead: 'The problem does not have to be defined yet.',
	rest: 'We start with you, from defining it.',
	note: 'We typically respond within 2 business days.',
	company: 'Dartwork Co., Ltd.',
	place: 'Seoul, South Korea'
} as const;
