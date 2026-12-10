// Wording written for this page. Facts (the lab's statement, publications, news, contact details)
// are read from #lib/site/facts.js and #lib/site/topics.js, not restated here.
import { addressOf } from '#lib/site/context.js';
import { topics } from '#lib/site/topics.js';

export const site = {
	title: 'betlab: Building Energy Technology lab',
	description:
		'Building Energy Technology lab at Chonnam National University: building physics and data science for comfortable buildings that use less energy.'
};

export const menu = [
	{ name: 'Research', path: 'research/' },
	{ name: 'Publications', path: 'publications/' },
	{ name: 'Software', path: 'software/' },
	{ name: 'People', path: 'people/' },
	{ name: 'News & Blog', path: 'news/' }
] as const;

export const ways = [
	{ name: 'Prospective students', note: 'Studying and working in the lab', path: 'contact/students/' },
	{ name: 'Collaboration', note: 'Research and industry projects', path: 'contact/collaboration/' }
] as const;

export const to = (path = '') => addressOf('en', path);

// the heading over the row of doors counts the areas the site lists
const counted = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][topics.length];

export const say = {
	open: 'Comfortable buildings, on less energy.',
	openNote: 'Building physics and data science for the way buildings are heated, cooled, ventilated, and powered.',
	explore: 'Explore this area',
	lineHead: counted ? `${counted} research areas` : 'Research areas',
	allResearch: 'See all research',
	aboutHead: 'Engineering for the built environment',
	people: 'Meet the people',
	software: 'See the software',
	pubsHead: 'Recent publications',
	allPubs: 'Browse all publications',
	newsHead: 'News',
	allNews: 'Read all news',
	endHead: 'Start with a research area',
	email: 'Email the lab',
	contact: 'Contact'
};
