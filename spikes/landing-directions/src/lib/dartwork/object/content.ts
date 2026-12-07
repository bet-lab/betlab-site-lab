// Copy and facts for the landing. Everything here comes from the company's own site content.

export const EMAIL = 'contact@dartwork.io';

export const NAV = [
	{ label: 'About', href: '#about' },
	{ label: 'Products', href: '#products' }
] as const;

export const PHASES = [
	{
		id: 'research',
		title: 'Research',
		body: 'We take problems that are not yet defined and start by deciding what to solve. Then hypothesis, experiment and computation, through to a conclusion.'
	},
	{
		id: 'systems',
		title: 'Systems',
		body: 'A conclusion does not end as a report. We deliver it as software and systems that run in the field.'
	},
	{
		id: 'solutions',
		title: 'Solutions',
		body: 'Methods we have used across many projects become products. Some are open source.'
	}
] as const;

export const PRODUCTS = [
	{
		name: 'dartwork-mpl',
		body: 'A design system for matplotlib: tell your coding agent “draw it” and get a figure you can put straight into a report or paper.',
		license: 'MIT',
		links: [
			{ label: 'Open the docs', href: 'https://mpl.dartwork.io/' },
			{ label: 'View the source', href: 'https://github.com/dartworklabs/dartwork-mpl' }
		]
	},
	{
		name: 'Limn',
		body: 'A LaTeX revision tool for people and agents: point at a spot in the PDF to reach the corresponding source line.',
		license: 'AGPL-3.0',
		links: [{ label: 'View the source', href: 'https://github.com/dartworklabs/limn' }]
	}
] as const;
