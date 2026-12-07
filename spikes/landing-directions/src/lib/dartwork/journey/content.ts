// What the page says. Every sentence and number is dartwork's own (the live site's messages and
// its Products entries); nothing here is invented.

export const contact = {
	email: 'contact@dartwork.io',
	reply: 'We typically respond within 2 business days.',
	office: 'Seoul, South Korea'
};

export type Hall = {
	/** Short name on the rail. */
	name: string;
	title: string;
	body: string;
	/** What the still shows, for people who cannot see it. */
	alt: string;
};

export const halls: Hall[] = [
	{
		name: 'Open question',
		title: 'From an open question to a running system.',
		body: 'Your problem, turned into results that work in the field. From research to software, in the form you need.',
		alt: 'A tall concrete hall in haze. One rough boulder rests on the floor under a shaft of daylight; a narrow doorway glows at the far end.'
	},
	{
		name: 'Research',
		title: 'Research',
		body: 'We take problems that are not yet defined and start by deciding what to solve. Then hypothesis, experiment and computation, through to a conclusion.',
		alt: 'The next hall, under rows of skylights. The boulder stands inside a measuring frame, half of it cut into flat facets, with surveying instruments beside it.'
	},
	{
		name: 'Systems',
		title: 'Systems',
		body: 'A conclusion does not end as a report. We deliver it as software and systems that run in the field: a predictive model, an AI agent or a numerical program, depending on the problem.',
		alt: 'A brighter hall. The cut stone has become a large rotor ring turning on its base, fed by thin lines of light set in the floor.'
	},
	{
		name: 'Solutions',
		title: 'Solutions',
		body: 'Methods we have used across many projects become products. Some are open source.',
		alt: 'The building opens to the sky. Small finished instruments stand on stone plinths along a sunlit colonnade.'
	}
];

export const products = [
	{
		name: 'dartwork-mpl',
		what: 'A design system for matplotlib.',
		license: 'MIT',
		href: 'https://mpl.dartwork.io/',
		action: 'See dartwork-mpl'
	},
	{
		name: 'Limn',
		what: 'A LaTeX revision tool for people and agents.',
		license: 'AGPL-3.0',
		href: 'https://github.com/dartworklabs/limn',
		action: 'See Limn'
	}
];
