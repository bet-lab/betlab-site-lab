// Copy and facts for the site. Facts (the open-source tools) come from the company's own site
// content. The five fields are named as the company names them.

import type { PlateId } from './world.js';

export const EMAIL = 'contact@dartwork.io';

export type FieldId = 'mol' | 'heat' | 'forecast' | 'ml' | 'mpc';

export type Field = {
	plate: FieldId;
	/** The field's address under fields/. */
	slug: string;
	name: string;
	line: string;
};

export const FIELDS: Field[] = [
	{
		plate: 'mol',
		slug: 'molecular-chemistry',
		name: 'Molecular chemistry',
		line: 'Simulate how molecules meet a material, and find the structure that holds the one you want.'
	},
	{
		plate: 'heat',
		slug: 'thermodynamics-heat-transfer',
		name: 'Thermodynamics · Heat transfer',
		line: 'Heat followed through a system: where it enters, where it is handed over, and what leaves unused.'
	},
	{
		plate: 'forecast',
		slug: 'probabilistic-forecasting',
		name: 'Probabilistic forecasting',
		line: 'Bayesian forecasts that carry their uncertainty, and tighten as new data arrives.'
	},
	{
		plate: 'ml',
		slug: 'machine-learning-ai',
		name: 'Machine learning · AI',
		line: 'Models that learn where the data is, and carry what they learned to where there is none.'
	},
	{
		plate: 'mpc',
		slug: 'model-predictive-control',
		name: 'Model predictive control',
		line: 'Control that looks ahead: plan the coming hours, act, measure, and plan again.'
	}
];

export const STEPS = [
	{ x: 0.23, title: 'Define the question', line: 'We start by deciding what to solve.' },
	{
		x: 0.5,
		title: 'Experiment and compute',
		line: 'Hypothesis, experiment, computation, through to a conclusion.'
	},
	{
		x: 0.77,
		title: 'Run in the field',
		line: 'Delivered as software and systems that run in the field.'
	}
] as const;

export const TOOLS = [
	{ name: 'dartwork-mpl', license: 'MIT', href: 'https://mpl.dartwork.io/' },
	{ name: 'Limn', license: 'AGPL-3.0', href: 'https://github.com/dartworklabs/limn' }
] as const;

/** What each picture shows, keyed by the picture (a place on the wall can hold another one). */
export const PICTURE_ALT: Record<string, string> = {
	'object-v2/hero':
		'A glass rod lying on a dark studio floor: rough cast glass full of bubbles at one end, polished optical glass along its length, a machined titanium collar at the other end. A thin beam of white light enters the rough end, splits into a spectrum inside the glass, and leaves the collar as a single white beam.',
	'object-v2/mol':
		'A ball-and-stick molecular model built from glass spheres joined by thin metal rods. The beam of light passes through the spheres and leaves small spectra on the floor.',
	'object-site/heat':
		'A shell-and-tube heat exchanger of clear glass on a dark studio floor, two nozzles on its shell and a bundle of thin tubes inside. Along the tubes the light runs cool blue at one end and warm amber at the other.',
	'object-site/forecast':
		'Three model wind turbines of clear glass standing in a row on a dark studio floor. The beam of light passes through their towers.',
	'object-v2/ml':
		'Five thin panes of glass standing in a row on a metal rail. Between each pair of panes the beam of light fans out into fine rays that cross and meet again at the next pane.',
	'object-site/mpc':
		'A horizontal storage tank of clear glass resting on two glass saddles, a small valve at one end. Warm amber light lies along the lower part of the tank.',
	'object-v2/path':
		'Three pieces of glass in a row along the beam of light: a rough cast lump, a lump half cut into a polished block, and a finished prism held in a titanium mount that throws a spectrum onto the floor.',
	'object-v2/end':
		'A single lump of rough, uncut glass on the dark floor. The beam of light reaches it and ends inside it; beyond it the studio is dark.'
};

export const fieldOf = (id: PlateId) => FIELDS.find((f) => f.plate === id);
