// The words of the inner pages. The names of the fields, their lines, the three steps, the tools
// and the address come from content.ts; what is here describes, in general terms, the kind of
// problem each field takes on and what a client receives. No client, project or number is named.
import type { FieldId } from '../content.js';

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
		title: 'One method, carried through many fields.',
		lede: 'These are the fields we take problems on in. Whatever the field, a problem is carried the same way, from the question to a system that runs.'
	},
	about: {
		title: 'Engineers|and researchers|who carry a problem|to the field.',
		lede: 'dartwork takes on engineering problems from many fields and works each one through to software and systems that run where they are needed.',
		body: [
			'The fields differ; the way of working does not. A problem is stated as a question, tested and computed until it has an answer, and then delivered in a form that keeps running after it is handed over.',
			'Along the way we build tools for our own work, and publish some of them as open source.'
		],
		place: 'Dartwork Co., Ltd. is based in Seoul, South Korea.'
	},
	works: {
		title: 'Tools we build and publish.',
		lede: 'Two of the tools we use in our own work are open source. Anyone can read the code, use it and build on it.'
	},
	contact: {
		lede: 'Write to us with the problem as it is: what you want to know, what is measured, and what the result has to work with.'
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

/** What each open-source tool is, in its own words, and the address shown for it. */
export const TOOL_DETAIL: Record<string, { what: string; shown: string }> = {
	'dartwork-mpl': { what: 'A design system for matplotlib.', shown: 'mpl.dartwork.io' },
	Limn: { what: 'A LaTeX revision tool for people and agents.', shown: 'github.com/dartworklabs/limn' }
};
