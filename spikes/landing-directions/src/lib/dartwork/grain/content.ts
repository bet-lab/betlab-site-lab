// Everything the page says, and the list of fields. The fields are data: reorder them here and the
// page, its length and the hand-over from one field to the next follow. A field's `id` names its
// drawing (see engine.ts); its footage and the cut of it shown on a narrow screen are in scenes.ts.

import type { Topic } from './engine.js';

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
	secondary: 'See the fields'
} as const;

export type Field = {
	id: Topic;
	name: string;
	line: string;
	/** What the picture shows: the subject and what is drawn over it. */
	picture: string;
	/** What the footage alone shows. */
	alt: string;
};

export const FIELDS: Field[] = [
	{
		id: 'mol',
		name: 'Molecular chemistry',
		line: 'Simulate how molecules meet a material, and find the structure that holds the one you want.',
		picture:
			'Gas streams into a porous metal framework from the left. The amber three-part molecules are caught and held in its pores; the pale two-part molecules pass through.',
		alt: 'A cubic framework of metal rods and spheres against a dark ground.'
	},
	{
		id: 'heat',
		name: 'Thermodynamics · Heat transfer',
		line: 'Heat followed through a system: where it enters, where it is handed over, and what leaves unused.',
		picture:
			'A shell-and-tube heat exchanger at dusk, its metal tinted orange where it is hot. A hot stream comes in and leaves cooler, a cold stream comes in at 18 degrees and leaves warm, and the temperature is marked at each of the four ports.',
		alt: 'A shell-and-tube heat exchanger and its pipework on a gravel plain at dusk.'
	},
	{
		id: 'forecast',
		name: 'Bayesian statistics · Probabilistic forecasting',
		line: 'Forecasts that carry their own uncertainty, and tighten every time new data arrives.',
		picture:
			'An offshore wind farm at dusk. A white line of measurements runs up to now; ahead of it an amber band shows the forecast and its likely range, anchored again on each new measurement.',
		alt: 'A row of offshore wind turbines receding to the horizon at dusk.'
	},
	{
		id: 'ml',
		name: 'Machine learning · AI',
		line: 'Models that learn where the data is, and carry what they learned to where there is none.',
		picture:
			'A group of buildings at dusk. Three of them carry a white trace of measured history; amber arcs carry what was learned from them to the other buildings, where a predicted trace settles after a few readings.',
		alt: 'Office and laboratory buildings among trees at dusk, seen from above.'
	},
	{
		id: 'mpc',
		name: 'Model predictive control',
		line: 'Control that looks ahead: plan the coming hours, act, measure, and plan again.',
		picture:
			'A plant with two storage tanks at dusk. The level is drawn on one tank; to its right, an amber dashed path and a row of bars show the path and the moves planned for the hours ahead, kept between two dotted limits under the expected demand.',
		alt: 'Two storage tanks and a low plant building on a plain at dusk.'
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
