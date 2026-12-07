/** The words and links of the page, in one place so the moving scene and the still composition
 *  say exactly the same thing. */

export const site = {
	title: 'dartwork — From an open question to a running system',
	description:
		'Dartwork is an engineering and science research company in Seoul. We take a problem from an open question, through research, to software and systems that run in the field.',
	tagline: 'From an open question to a running system.',
	intro:
		'Your problem, turned into results that work in the field. From research to software, in the form you need.',
	modelAlt:
		'An architectural model cut through the ground: a test borehole in a survey field, a glass research pavilion, and an office building standing on a field of borehole heat exchangers.',
	email: 'contact@dartwork.io'
};

export const services = [
	{
		id: 'research',
		name: 'Research',
		lines: [
			'We take problems that are not yet defined and start by deciding what to solve.',
			'Then hypothesis, experiment and computation, through to a conclusion.'
		]
	},
	{
		id: 'systems',
		name: 'Systems',
		lines: [
			'A conclusion does not end as a report.',
			'We deliver it as software and systems that run in the field.'
		]
	},
	{
		id: 'solutions',
		name: 'Solutions',
		lines: ['Methods we have used across many projects become products.', 'Some are open source.']
	}
] as const;

/** The sections this page holds. */
export const nav = [
	{ label: 'About', href: '#about' },
	{ label: 'Products', href: '#products' }
] as const;

export const products = [
	{
		name: 'dartwork-mpl',
		what: 'A design system for matplotlib.',
		license: 'MIT',
		href: 'https://mpl.dartwork.io/',
		source: 'https://github.com/dartworklabs/dartwork-mpl'
	},
	{
		name: 'Limn',
		what: 'A LaTeX revision tool for people and agents.',
		license: 'AGPL-3.0',
		href: 'https://github.com/dartworklabs/limn',
		source: 'https://github.com/dartworklabs/limn'
	}
];
