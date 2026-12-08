// Copy and facts for the landing. The facts (the two open-source tools, the contact address)
// come from the company's own site content.
//
// The list of fields is the one place that decides how many field scenes the page has, what each
// is called and what the metal shows for it. Add, remove or reorder entries here and the page
// length, the hero sentence and the scene order follow.

/** What the metal can show. Each is one height field and one lighting set-up. */
export type SurfaceState =
	| 'open' // long waves from every direction
	| 'lattice' // beads of metal joined into a honeycomb lattice
	| 'molten' // a melt that glows where it wells up, spreading from one place
	| 'resolve' // a fogged mirror clearing, and the lights in it coming into focus
	| 'practice' // the same cut form made again and again, each time more exactly
	| 'steady' // a bead crossing rough water, its track swinging, then straight
	| 'align' // crossed waves turning into one even train
	| 'swell' // a low, slow swell
	| 'still'; // a mirror, one drop now and then

export const EMAIL = 'contact@dartwork.io';

export const NAV = [
	{ label: 'Fields', href: '#fields' },
	{ label: 'About', href: '#about' },
	{ label: 'Works', href: '#works' }
] as const;

export type Field = {
	id: string;
	name: string;
	/** The name as it reads in the middle of a sentence. */
	inline: string;
	line: string;
	surface: SurfaceState;
};

export const FIELDS: Field[] = [
	{
		id: 'molecules',
		name: 'Molecules',
		inline: 'molecules',
		line: 'Structures too small to see: bonds, lattices and pores, and the properties that follow from them.',
		surface: 'lattice'
	},
	{
		id: 'heat',
		name: 'Heat',
		inline: 'heat',
		line: 'Where warmth goes, how it spreads and circulates, and what it takes to move it.',
		surface: 'molten'
	},
	{
		id: 'inference',
		name: 'Inference',
		inline: 'inference',
		line: 'A clear answer from few clues: estimating what cannot be measured directly, and how far to trust it.',
		surface: 'resolve'
	},
	{
		id: 'learning',
		name: 'Learning',
		inline: 'learning',
		line: 'Models that take shape with every pass over the data, and carry what they learned to places where data is scarce.',
		surface: 'practice'
	},
	{
		id: 'control',
		name: 'Control',
		inline: 'control',
		line: 'Keeping a moving system on target: looking ahead, and acting before the disturbance arrives.',
		surface: 'steady'
	}
];

const list = (items: string[]) =>
	items.length < 2
		? items.join('')
		: `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

export const HERO = {
	title: 'From an open question to a running system.',
	lead: `We take on engineering problems across fields: ${list(FIELDS.map((f) => f.inline))}. Each one goes from research to software that runs in the field.`,
	primary: { label: 'Bring us a problem', href: '#contact' },
	secondary: { label: 'See the fields', href: '#fields' }
} as const;

export const ABOUT = {
	title: 'Research made faster by AI, delivered as verified results.',
	steps: [
		{ title: 'Define the question', line: 'We start by deciding what to solve.' },
		{
			title: 'Experiment and compute',
			line: 'Hypothesis, experiment and computation, through to a conclusion.'
		},
		{
			title: 'Run in the field',
			line: 'Delivered as software and systems that keep running.'
		}
	]
} as const;

export const WORKS = {
	title: 'The methods we use across projects become tools. Two of them are open source.',
	tools: [
		{
			name: 'dartwork-mpl',
			note: 'A design system for matplotlib figures. MIT.',
			href: 'https://mpl.dartwork.io/'
		},
		{
			name: 'Limn',
			note: 'LaTeX revision for people and agents. AGPL-3.0.',
			href: 'https://github.com/dartworklabs/limn'
		}
	]
} as const;

export const CONTACT = {
	title: 'The problem does not have to be defined yet.',
	line: 'We start with you, from defining it.',
	reply: 'We typically respond within 2 business days.'
} as const;
