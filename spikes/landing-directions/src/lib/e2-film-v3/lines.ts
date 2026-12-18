// Where a line may break. A name breaks only between the parts of its meaning, and no block of text
// ends on a line of one word alone. Held.svelte sets the pieces these give; a held piece never
// breaks inside, not even at a hyphen.
import type { Topic, TopicId } from '#lib/site/topics.js';

/** A dot or dash between items stays at the end of its line rather than opening the next. */
const glueMarks = (text: string) => text.replace(/ +([·—–])/gu, ' $1');

/**
 * Running text as a free run and its last two words held together, so its last line never holds one
 * word alone. A hyphened word before the last may still break after its hyphen ("Building- |
 * simulation coupling"), which keeps a narrow column from running over.
 */
export const lastTwo = (text: string): [string, string] => {
	const words = glueMarks(text.trim()).split(/ +/u);
	if (words.length < 2) return ['', words.join(' ')];
	const head = words.slice(0, -2).map((w) => `${w} `).join('');
	const [before, last] = words.slice(-2);
	const cut = before.lastIndexOf('-') + 1;
	return cut > 1 && cut < before.length ? [head + before.slice(0, cut), `${before.slice(cut)} ${last}`] : [head, `${before} ${last}`];
};

/** The parts of each research area's name: "Indoor and | urban environment", never "… | environment". */
const names: Record<TopicId, readonly string[]> = {
	probabilistic: ['Probabilistic', 'decision making'],
	ai: ['AI-driven', 'forecasting', 'and control'],
	exergy: ['Exergy analysis'],
	renewable: ['Renewable', 'energy systems'],
	environment: ['Indoor and', 'urban environment']
};

/** A research area's name in its parts (word by word, the last two held, if the name ever changes). */
export const nameParts = (topic: Pick<Topic, 'id' | 'name'>): readonly string[] => {
	const parts = names[topic.id];
	if (parts.join(' ') === topic.name) return parts;
	const words = topic.name.trim().split(/ +/u);
	return words.length < 3 ? [words.join(' ')] : [...words.slice(0, -2), words.slice(-2).join(' ')];
};

/**
 * Where a publication appeared, as the record words it: the journal or meeting free to wrap, and the
 * year with what follows it ("2025 Jun;19(3):126–138.", "2018, HO-18-C027.") held as one piece, so
 * a line never ends on the pages or the paper's number alone.
 */
export const venueParts = (venue: string): [string, string] => {
	const m = /^(.*?[.:,]) +((?:19|20)\d{2}\b.*)$/u.exec(venue.trim());
	return m ? [`${m[1]} `, m[2]] : lastTwo(venue);
};
