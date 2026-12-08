// The words written for this landing. What the lab says about itself, its research areas, its
// publications and its news come from src/lib/site/ (facts.ts, topics.ts).
import type { TopicId } from '#lib/site/topics.js';

export const page = {
	title: 'betlab, Building Energy Technology lab',
	description:
		'betlab studies how buildings use energy: models of real plant and rooms, forecasts with their uncertainty, and the control that follows from them. Chonnam National University.'
};

export const opening = {
	headline: 'We turn building energy systems into models they can run on.',
	/** the three states the opening plate goes through */
	steps: [
		{ id: 'plant', name: 'The plant', say: 'A solar panel, a heat pump and a storage tank, as they are built.' },
		{ id: 'model', name: 'Its model', say: 'The same plant, line for line, as something that can be computed.' },
		{
			id: 'operation',
			name: 'Its operation',
			say: 'A forecast for the panel, a schedule for the heat pump, and the heat held in the tank.'
		}
	],
	/** the names beside the three drawings of the last state */
	parts: { forecast: 'Forecast', schedule: 'Schedule', storage: 'Stored heat' }
} as const;

export const areas = {
	heading: 'Research areas',
	say: 'Each area starts from something real and ends in a model of it.',
	all: 'See all research areas',
	/** what the line half of each plate adds to the photograph */
	model: {
		probabilistic: 'In the model: the spread of lifetime cost for each size, and the one chosen.',
		ai: 'In the model: what was measured, the forecast with its band, and the next control moves.',
		exergy: 'In the model: the exergy share of the same heat, from tank to room, with outdoor air at 0 °C.',
		renewable: 'In the model: the sun over a day, and the ground, steadier the deeper it is.',
		environment: 'In the model: lines of equal temperature between a cold window and a seated person.'
	} satisfies Record<TopicId, string>
} as const;

export const lately = {
	heading: 'From the lab',
	papers: 'Recent publications',
	allPapers: 'Browse all publications',
	news: 'News',
	allNews: 'Read all news',
	detail: 'The circulation pump and a ball valve of the plant above, half as photographed and half as modelled.'
} as const;

export const doors = {
	heading: 'Where to go next'
} as const;
