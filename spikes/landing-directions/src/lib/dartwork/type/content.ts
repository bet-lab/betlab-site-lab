// Everything the page says, in one place. The stage, the row of fields along the bottom, the
// anchors and the length of the scroll are all computed from THEMES, so a field can be added,
// removed or renamed here without touching anything else.
//
// A sentence is written with the letters of its hidden word in square brackets, in reading order:
// `W[h]er[e] …` hides "he…". A line break is a newline.
import type { ActId } from './acts.js';

export type Glyph = { ch: string; t: number };
export type Word = Glyph[];
export type Line = Word[];
export type Sentence = { text: string; lines: Line[]; hidden: string };

export function sentence(markup: string, expect?: string): Sentence {
	const lines: Line[] = [];
	let hidden = '';
	let text = '';
	for (const row of markup.split('\n')) {
		const line: Line = [];
		for (const chunk of row.split(' ')) {
			if (!chunk) continue;
			const word: Word = [];
			let take = false;
			for (const ch of chunk) {
				if (ch === '[') take = true;
				else if (ch === ']') take = false;
				else {
					word.push({ ch, t: take ? hidden.length : -1 });
					if (take) hidden += ch;
				}
			}
			line.push(word);
		}
		lines.push(line);
		text += (text ? ' ' : '') + line.map((w) => w.map((g) => g.ch).join('')).join(' ');
	}
	if (expect !== undefined && hidden !== expect) {
		throw new Error(`"${text}" hides "${hidden}", not "${expect}"`);
	}
	return { text, lines, hidden };
}

export type Theme = {
	id: string;
	name: string;
	/** What kind of problem this is, in one line. */
	line: string;
	/** The word the question hides, set large. */
	word: string;
	question: Sentence;
	/** What the large word does while it is on screen. */
	act: ActId;
};

const theme = (
	id: string,
	name: string,
	act: ActId,
	line: string,
	question: string
): Theme => {
	const word = name.toLowerCase();
	return { id, name, line, word, act, question: sentence(question, word) };
};

export const THEMES: Theme[] = [
	theme(
		'molecules',
		'Molecules',
		'lattice',
		'Structure at the smallest scale: bonds, lattices and pores.',
		'What [m]akes [o]ne [l]attic[e] let [c]ertain g[u]ests in, and [l]eav[e] other[s] out?'
	),
	theme(
		'heat',
		'Heat',
		'warm',
		'Heat and flow: how warmth spreads, circulates and escapes.',
		'W[h]ere do[e]s the w[a]rm[t]h go when a wall meets winter?'
	),
	theme(
		'inference',
		'Inference',
		'focus',
		'Narrowing down an answer from a few uncertain clues.',
		'What [i]s hidde[n] inside a [f][e]w [r][e]adi[n]gs, and how [c][e]rtain can we be?'
	),
	theme(
		'learning',
		'Learning',
		'shape',
		'Models that take shape by repetition, and carry what they learn somewhere new.',
		'Wi[l]l a l[e]sson le[a][r]ned i[n] one sett[i][n][g] carry over to the next?'
	),
	theme(
		'control',
		'Control',
		'settle',
		'Holding a moving system to its target by looking ahead.',
		'How [c]an a system stay [o][n] [t]a[r]get thr[o]ugh a rest[l]ess day?'
	)
];

export const BRAND = 'dartwork';

export const HERO = {
	headline: sentence(
		'Han[d] us [a] ha[r]d ques[t]ion.\nWe return a [w][o][r][k]ing answer.',
		BRAND
	),
	lead: `Dartwork is a contract research and AI software company. We take on engineering problems across ${list(
		THEMES.map((t) => t.word)
	)}.`,
	primary: { name: 'Bring us a problem', href: 'mailto:contact@dartwork.io' },
	secondary: { name: 'See the fields', href: '#fields' }
};

export const ABOUT = {
	headline: sentence('From an open question\nto a running system.'),
	lead: 'Research made faster by AI, delivered as verified results.',
	steps: [
		{
			name: 'Define the question',
			text: 'We take problems that are not yet defined and start by deciding what to solve.'
		},
		{
			name: 'Experiment and compute',
			text: 'Then hypothesis, experiment and computation, through to a conclusion.'
		},
		{
			name: 'Run it in the field',
			text: 'A conclusion does not end as a report. We deliver it as software and systems that run in the field.'
		}
	]
};

export const WORKS = {
	headline: 'Methods we have used across many projects become products. Some are open source.',
	items: [
		{
			name: 'dartwork-mpl',
			text: 'A design system for matplotlib.',
			license: 'MIT',
			href: 'https://mpl.dartwork.io/'
		},
		{
			name: 'Limn',
			text: 'A LaTeX revision tool for people and agents.',
			license: 'AGPL-3.0',
			href: 'https://github.com/dartworklabs/limn'
		}
	]
};

export const CONTACT = {
	headline: sentence(
		'The problem doe[s] no[t] h[a]ve to be defined yet.\nWe sta[r][t] with you, from defining it.',
		'start'
	),
	email: 'contact@dartwork.io',
	note: 'We typically respond within 2 business days.',
	place: 'Seoul, South Korea'
};

export const LINKS = [
	{ name: 'Fields', href: '#fields' },
	{ name: 'About', href: '#about' },
	{ name: 'Works', href: '#works' }
];

function list(words: string[]): string {
	if (words.length < 2) return words.join('');
	return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}
