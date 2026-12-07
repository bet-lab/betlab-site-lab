// What the page says, view by view. The opening, the way of working, the open-source tools and the
// contact lines are dartwork's own (the live site's messages and its Products entries). The one
// line under each field name says what kind of problem that field is; it names no project.

export const contact = {
	email: 'contact@dartwork.io',
	reply: 'We typically respond within 2 business days.',
	office: 'Seoul, South Korea'
};

export const opening = {
	title: 'From an open question to a running system.',
	body: 'Contract research in engineering and science. Your problem, turned into results that work in the field.',
	alt: 'A tall concrete hall in haze. One rough boulder rests on the floor in a column of daylight; a narrow doorway glows at the far end.'
};

export type Field = { name: string; line: string; alt: string };

export const fields: Field[] = [
	{
		name: 'Bayesian inference',
		line: 'Estimating what cannot be measured directly, and saying how certain the estimate is.',
		alt: 'The next hall. Nested shells of clear glass hang in the light around a small brass core, like the contours of a probability distribution; the same contours are inlaid in the floor.'
	},
	{
		name: 'Machine learning',
		line: 'Forecasting and prediction models that hold up when data is scarce.',
		alt: 'A row of square steel frames, one behind the other, joined by thousands of fine threads that sweep into curved surfaces from layer to layer.'
	},
	{
		name: 'Molecular chemistry',
		line: 'Structure and reactions, computed at the scale of molecules.',
		alt: 'A lattice of polished steel spheres joined by brass rods hangs in the hall, its rings of six opening a channel along the axis.'
	},
	{
		name: 'Energy systems',
		line: 'Heat and flow through buildings, equipment and the ground.',
		alt: 'A long bundle of copper tubes on a steel stand, seen end on, glowing inside; thin smoke rises from it into the light.'
	},
	{
		name: 'Numerical simulation',
		line: 'Physical behavior solved on a mesh, with programs written for the problem.',
		alt: 'The boulder of the first hall again, now as a fine wire mesh of triangles, denser where the surface turns; its shadow nets the floor.'
	}
];

export const how = {
	title: 'Research made faster by AI, delivered as verified results.',
	steps: [
		{ name: 'Decide what to solve', line: 'We take problems that are not yet defined.' },
		{ name: 'Experiment and compute', line: 'Hypothesis, experiment and computation, through to a conclusion.' },
		{ name: 'Deliver a running system', line: 'Software and systems that run in the field.' }
	],
	alt: 'A bright hall. A large steel rotor ring turns on a stone base, fed by thin lines of light set in the floor.'
};

export const tools = {
	title: 'Open source',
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
	],
	alt: 'The building opens to the sky. Small finished instruments stand on stone plinths along a sunlit colonnade.'
};

export const reach = {
	title: 'The problem does not have to be defined yet.',
	next: 'We start with you, from defining it.',
	alt: 'The open end of the terrace. The yellow line in the stone floor stops at a small brass disc; beyond it there is only clear morning sky.'
};
