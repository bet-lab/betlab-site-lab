// The words of this landing. The lab's name, affiliation, address, publications and news come
// from the site's facts; what is written here was written for this page (see notes/r3-ensemble.md).
import { lab } from '#lib/site/facts.js';
import type { TopicId } from '#lib/site/topics.js';

export const site = {
	title: `${lab.name} — ${lab.fullName}, ${lab.university}`,
	description:
		'betlab studies energy and comfort in buildings with building physics and data science: probabilistic decision making, AI-driven forecasting and control, exergy analysis, renewable energy systems, and the indoor and urban environment.'
};

export const opening = {
	say: 'Every building has many possible futures. We study how to choose among them.',
	who: `${lab.fullName}, ${lab.university}`
};

/** One sentence for each research area, beside its shape. */
export const lines: Record<TopicId, string> = {
	probabilistic: 'Design, control, and retrofit decisions, made with the uncertainty kept in.',
	ai: 'Models that look ahead at how a building will use energy, and controllers that act on what they see.',
	exergy: 'Energy is conserved; its usefulness is not. We trace where a system uses it up.',
	renewable: 'Ground, air, and sun as sources of heat, designed to cover for one another.',
	environment: 'How heat, air, and wind reach the people in a room and on the street.'
};

/** What each shape shows, for those who cannot see it. */
export const drawn: Record<TopicId, string> = {
	probabilistic: 'One line opens into hundreds of branching lines; one branch stays dark while the others fade.',
	ai: 'A path advances in steps into an empty band between two walls of lines, opening into a fan ahead at each step and drawing tight behind.',
	exergy: 'Lines climb a stack and rise from it like steam, red at the mouth and fading to grey as they spread.',
	renewable: 'Arcs of lines cross the sky over a row of houses, one inside another, while others loop down into the ground beneath each house.',
	environment: 'Lines flow over a row of buildings and dip into the gaps between them; some pass through a room, in at one window and out at the other.'
};

export const openingDrawn = 'A loose skein of several hundred fine lines in five inks, twisted together.';

/** "Explore exergy analysis": the area's name in running text. */
export const explore = (name: string) => `Explore ${/^[A-Z]{2}/.test(name) ? name : name[0].toLowerCase() + name.slice(1)}`;

export const menu = [
	{ name: 'Publications', path: 'publications/' },
	{ name: 'Software', path: 'software/' },
	{ name: 'People', path: 'people/' },
	{ name: 'News & Blog', path: 'news/' }
] as const;

export const ways = [
	{ name: 'Prospective students', about: 'Questions about graduate study in the lab', path: 'contact/students/' },
	{ name: 'Collaboration', about: 'Joint research, data, and field studies', path: 'contact/collaboration/' }
] as const;

export const words = {
	skip: 'Skip to the research areas',
	areasPanel: 'One question runs through the research here: how should buildings use energy?',
	allAreas: 'See all research areas',
	publications: 'Recent publications',
	allPublications: 'Read all publications',
	news: 'News',
	allNews: 'Read all news',
	areas: 'Research areas'
};
