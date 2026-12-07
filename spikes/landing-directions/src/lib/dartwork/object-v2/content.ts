// Copy and facts for the landing. Facts (the open-source tools) come from the company's own site
// content.

import type { PlateId } from './world.js';

export const EMAIL = 'contact@dartwork.io';

export const NAV = [
	{ label: 'Fields', href: '#fields' },
	{ label: 'About', href: '#path' }
] as const;

export const FIELDS: { plate: PlateId; name: string; line: string; alt: string }[] = [
	{
		plate: 'bayes',
		name: 'Bayesian inference',
		line: 'Estimating what cannot be measured directly, and knowing how far to trust the estimate.',
		alt: 'A block of clear glass on a dark studio floor. Inside it float three clouds of nested contour rings along the beam of light: the first wide and faint, the last narrow and bright.'
	},
	{
		plate: 'ml',
		name: 'Machine learning',
		line: 'Prediction where data is scarce, private, or borrowed from elsewhere.',
		alt: 'Five thin panes of glass standing in a row on a metal rail. Between each pair of panes the beam of light fans out into fine rays that cross and meet again at the next pane.'
	},
	{
		plate: 'mol',
		name: 'Molecular chemistry',
		line: 'Computation at the scale of molecules: structures, bonds, and the properties that follow from them.',
		alt: 'A ball-and-stick molecular model built from glass spheres joined by thin metal rods. The beam of light passes through the spheres and leaves small spectra on the floor.'
	},
	{
		plate: 'energy',
		name: 'Energy systems',
		line: 'Heat and flow in buildings, plants, and the ground beneath them.',
		alt: 'A long slab of glass with a metal pipe set through its middle. Fine streamlines inside the glass bend around the pipe, and the light turns from cool blue on one side to amber on the other.'
	},
	{
		plate: 'sim',
		name: 'Numerical simulation',
		line: 'Numerical algorithms and programs tailored to the problem, when no standard code fits.',
		alt: 'A tapering piece of glass cut into triangular facets, coarse at its wide end and finer and finer toward the point, where the beam of light leaves it.'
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

export const ALT = {
	hero: 'A glass rod lying on a dark studio floor: rough cast glass full of bubbles at one end, polished optical glass along its length, a machined titanium collar at the other end. A thin beam of white light enters the rough end, splits into a spectrum inside the glass, and leaves the collar as a single white beam.',
	path: 'Three pieces of glass in a row along the beam of light: a rough cast lump, a lump half cut into a polished block, and a finished prism held in a titanium mount that throws a spectrum onto the floor.',
	end: 'A single lump of rough, uncut glass on the dark floor. The beam of light reaches it and ends inside it; beyond it the studio is dark.'
} as const;
