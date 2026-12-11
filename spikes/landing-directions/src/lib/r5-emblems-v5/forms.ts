// The six forms the sculpture takes: the coil it opens as, then one per research area, in the
// order the site lists the areas. Each area's form is also its picture elsewhere on the page — in
// the menu's panel, on the row of doors, at the end.
import { topics, type Topic, type TopicId } from '#lib/site/topics.js';

/** Media sit beside the page: the address is read against the page's own (…/r5-emblems-v5/). */
export const media = (name: string) => `media/${name}`;

export type Form = { key: string; alt: string; topic?: Topic };
export type Emblem = Form & { topic: Topic };

const alts: Record<TopicId, string> = {
	probabilistic:
		'Two small glass houses, each in front of a bell-shaped glass slab edged in copper: a low wide one and a tall narrow one, the tall one lit.',
	ai: 'A cluster of small glass buildings, a copper node above each roof, joined by a web of fine wires; one unbroken line of light runs through the web from roof to roof, and the buildings along it are lit.',
	exergy: 'Five glass steps going down with one thing standing in the open on each: an electric arc between two copper posts, a flame, a steaming copper kettle, a basin of warm water and, on the lowest step, a small unlit house. The steps glow white at the top and the lowest is plain grey.',
	renewable:
		'A cluster of glass buildings with solar roofs on a clear base; a ring of warm and cool pipes joins them above a bundle of short copper loops, with a storage tank at the side.',
	environment:
		'Two glass buildings across a narrow street with a small tree: one open to show a figure seated in a room, the other shaded by louvres; streams of air curl down into the street under a sun on a copper arc.'
};

export const opening: Form = {
	key: 's0',
	alt: 'A fin-and-tube coil on a round plinth: a stack of thin aluminium fins around copper tubes that glow from inside.'
};

export const emblems: Emblem[] = topics.map((topic, i) => ({ key: `s${i + 1}`, alt: alts[topic.id], topic }));

export const forms: Form[] = [opening, ...emblems];

export const still = (form: Form, size: 1536 | 768 | 256) => media(`${form.key}-${size}.webp`);
