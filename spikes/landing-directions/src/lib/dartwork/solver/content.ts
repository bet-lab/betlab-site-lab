// Everything the page says, and the list of fields. The fields are data: add, remove or reorder
// them here and the page, its length and the hand-over from one field to the next follow.
// `kind` names the problem the field on screen solves for that entry (see engine.ts).

import type { Kind } from './engine.js';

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
	alt: 'Glowing warm and cool regions on a dark ground, each ringed with fine lines of light, like heat spreading through a material.'
} as const;

export type Field = { id: string; name: string; line: string; kind: Kind; alt: string };

export const FIELDS: Field[] = [
	{
		id: 'molecules',
		name: 'Molecules',
		line: 'Structure at the smallest scale: how atoms bond, pack into lattices, and leave room between them.',
		kind: 'molecules',
		alt: 'Warm and cool glowing cells packed side by side in an alternating lattice.'
	},
	{
		id: 'heat',
		name: 'Heat',
		line: 'Heat and flow: where warmth spreads, how it circulates, and what carries it away.',
		kind: 'heat',
		alt: 'Warm and cool wakes streaming sideways from a cluster of round tubes.'
	},
	{
		id: 'inference',
		name: 'Inference',
		line: 'A clear answer from a few clues, with an honest sense of how far to trust it.',
		kind: 'inference',
		alt: 'Warm and cool regions drawn in fine lines of light, taking shape around a scatter of small bright points.'
	},
	{
		id: 'learning',
		name: 'Learning',
		line: 'Models that take shape through repetition, then carry what they learned somewhere new.',
		kind: 'learning',
		alt: 'Warm and cool regions with a dark seam winding between them, past a scatter of small bright points.'
	},
	{
		id: 'control',
		name: 'Control',
		line: 'Systems held on target while the world keeps pushing them off course.',
		kind: 'control',
		alt: 'Even bands of warm and cool light holding their line, with one bright dent where something pushes on them.'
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
