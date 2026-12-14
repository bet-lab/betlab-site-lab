// The words of the inner pages. The names of the fields, their lines, the three steps, the tools
// and the address come from content.ts; what is here describes, in general terms, the kind of
// problem each field takes on and what a client receives. No client, project or number is named.
import type { FieldId } from '../content.js';
import type { GlassSet } from '../media.js';

export type FieldDetail = {
	/** Kinds of problem the field takes on. */
	takes: string[];
	/** What a client receives at the end. */
	gives: string[];
};

export const FIELD_DETAIL: Record<FieldId, FieldDetail> = {
	mol: {
		takes: [
			'How a molecule binds to a surface, or settles inside a porous material.',
			'Comparing candidate structures before any of them is made.',
			'Reading measured results against what a simulation says should happen.'
		],
		gives: [
			'The simulation setup and its inputs, so every run can be repeated.',
			'Candidate structures in order, with the reasons for that order.',
			'Code that runs the same screening on new candidates.'
		]
	},
	heat: {
		takes: [
			'Energy balances of buildings, plants and equipment.',
			'Where heat is lost or left unused, and what recovering it is worth.',
			'Models of heat exchangers, storage and the flows between them.'
		],
		gives: [
			'A model of the system that can be checked against measurements.',
			'A breakdown of where the heat goes, part by part.',
			'The calculations, packaged as software your team can run.'
		]
	},
	forecast: {
		takes: [
			'Demand, load or price forecasts where the spread matters as much as the mean.',
			'Combining sparse measurements with what is already known about a system.',
			'Forecasts that are revised each time new data comes in.'
		],
		gives: [
			'Forecasts given as ranges, not single numbers.',
			'A model whose assumptions are written down and can be questioned.',
			'A pipeline that refits the model as data arrives.'
		]
	},
	ml: {
		takes: [
			'Models trained where data exists and used where it does not.',
			'Fast surrogates that stand in for slow simulations.',
			'Finding where a model can be trusted, and where it cannot.'
		],
		gives: [
			'A trained model, with the code that trained and tested it.',
			'A record of the data it learned from and how it was evaluated.',
			'A service or library that runs it inside your system.'
		]
	},
	mpc: {
		takes: [
			'Heating, cooling and storage controlled by a plan for the coming hours.',
			'Plans that keep within limits on equipment, comfort and cost.',
			'Moving from fixed rules to control built on a model of the system.'
		],
		gives: [
			'A controller tested in simulation before it touches equipment.',
			'The model it plans with, and how that model was identified.',
			'Software that runs the control loop on site.'
		]
	}
};

/** The closing words, in phrases: "|" marks where a line may break (see Phrase.svelte). */
export const CLOSING = 'The problem|does not have|to be defined yet.|We start with you,|from defining it.';

export const PAGE = {
	fields: {
		lede: 'A few of the fields we take problems on in. Whatever the field, a problem is carried the same way, from the question to a system that runs.'
	},
	/** The company's own words, split into a title and the line under it. */
	about: { title: 'We research,|build, and deliver.', lede: 'Contract research in engineering and science.' },
	works: { title: 'Papers and projects.', lede: 'Our methods applied to real problems.' },
	products: { title: 'Software we build.', lede: 'Services, libraries, and tools.' },
	books: { title: 'Books by Dartwork.', lede: 'What we learned by building.' },
	blog: { title: 'Notes from the work.', lede: 'Engineering, research, and how we build.' },
	news: { title: 'News|from Dartwork.', lede: 'Announcements and milestones.' },
	careers: {
		title: 'We welcome people|who want|to work with us.',
		lede: 'There are currently no open positions.'
	},
	contact: { lede: 'Business inquiries. Projects, partnerships, investment.' }
} as const;

/** What the panel under a menu name says beside the five fields, and the ways into its page. */
export const PANEL = {
	about: {
		lead: 'We research, build, and deliver.',
		links: [
			{ label: 'About us', path: 'about/' },
			{ label: 'Leadership', path: 'about/#leadership' },
			{ label: 'History', path: 'about/#history' }
		]
	}
} as const;

/** What a client brings to each of the three steps, what we do, and what they receive. */
export const STEP_DETAIL = [
	{
		bring: 'The problem as you see it, and what has been tried so far.',
		do: 'Turn it into a question that can be answered, and agree on how an answer will be judged.',
		get: 'A written statement of the question, the approach and what will be delivered.'
	},
	{
		bring: 'Data, measurements and time with the people who know the system.',
		do: 'Build the models, run the experiments and computations, and check the results against what is measured.',
		get: 'Results you can inspect, with the code and data that produced them.'
	},
	{
		bring: 'The environment it has to run in, and the people who will run it.',
		do: 'Package the result as software or a system, test it in place, and hand it over.',
		get: 'Software and systems running in the field, with what your team needs to keep them running.'
	}
] as const;

/** What the glass of each work, product, book and post shows, for those who cannot see it. */
export const GLASS_ALT: Record<GlassSet, Record<string, string>> = {
	works: {
		'pptl-building-energy':
			'Glass models of office towers on a dark floor, some frosted so their insides are hidden, with a beam of light passing through them.',
		'ts2vec-similarity':
			'A row of glass panes, each engraved with a load curve of a similar shape, with a beam of light passing through them.',
		'ground-thermal-uncertainty': 'A column of glass ground with a U-shaped borehole pipe inside it, crossed by a beam of light.',
		'interpretable-forecasting':
			'A transparent glass building with every floor visible and two floors lit amber, crossed by a beam of light.',
		'backfill-thermal-estimation':
			'A glass cross-section of a cable trench, sand backfill around three conduits, crossed by a beam of light.',
		'dl-forecasting-benchmark':
			'Three glass sculptures side by side, a stack of plates, a ring and a lattice, crossed by a beam of light.'
	},
	products: {
		'dartwork-mpl':
			'A bar chart of clear glass bars on a dark floor, one bar near the middle tinted amber, with a beam of light passing through them.',
		limn: 'Two glass pages standing one behind the other, one engraved with rows like printed text and one with indented rows like source code; where a beam of light crosses them, a spot on the first and a line on the second glow amber.'
	},
	books: {
		'agentic-programming-patterns':
			'An open book of clear glass standing on a dark floor, its glass leaves in three bundles, one leaf lit amber where a beam of light crosses it.'
	},
	blog: {
		'agent-skills-mental-model':
			'A tall glass tablet engraved with lines of instructions, joined by thin glass rods to three smaller tablets fanned out in front of it, one of them lit amber by a beam of light.',
		'a-mental-model-for-clear-writing':
			'Seven glass plates standing one in front of another, from the largest at the back to the smallest at the front, the smallest lit amber by a beam of light.',
		'human-bottleneck-in-token-compounding':
			'A glass hourglass with its upper bulb full of tiny glass beads and only a thin trickle passing the narrow neck, one bead in the neck lit amber.'
	},
	pages: {
		careers:
			'A low round glass table with four glass chairs, three tucked in and one pulled out toward you, the pulled-out chair lit amber by a beam of light.'
	}
};
