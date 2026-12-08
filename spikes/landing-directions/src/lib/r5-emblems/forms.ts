// The six forms the sculpture takes: the coil it opens as, then one per research area, in the
// order the site lists the areas. Each area's form is also its picture elsewhere on the page — in
// the menu's panel, on the row of doors, at the end.
import { topics, type Topic, type TopicId } from '#lib/site/topics.js';

/** Media sit beside the page: the address is read against the page's own (…/r5-emblems/). */
export const media = (name: string) => `media/${name}`;

export type Form = { key: string; alt: string; topic?: Topic };
export type Emblem = Form & { topic: Topic };

const alts: Record<TopicId, string> = {
	probabilistic:
		'A copper pipe rises into a manifold and fans out into a row of glass tubes. One tube is filled with light.',
	ai: 'A ring marked like a dial, a ribbon passing through it and on ahead, and one lit bead resting on the ribbon.',
	exergy: 'A pack of heat-exchanger plates, red-hot at its core and cooling to grey toward the outer plates.',
	renewable: 'A round disc of photovoltaic cells on a stem, with a copper pipe coiling down around it.',
	environment: 'A room of frosted glass behind louvres. Inside, a warm layer of air rests on a cool one.'
};

export const opening: Form = {
	key: 's0',
	alt: 'A fin-and-tube coil on a round plinth: a stack of thin aluminium fins around copper tubes that glow from inside.'
};

export const emblems: Emblem[] = topics.map((topic, i) => ({ key: `s${i + 1}`, alt: alts[topic.id], topic }));

export const forms: Form[] = [opening, ...emblems];

export const still = (form: Form, size: 1536 | 768 | 256) => media(`${form.key}-${size}.webp`);
