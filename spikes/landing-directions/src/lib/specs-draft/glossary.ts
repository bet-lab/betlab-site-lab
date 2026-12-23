// The glossary as the board looks a word up in it (the line over the 요소 grid). The board loads this only once something
// is being looked for.
import { ask, entryOf, finds, type Entry } from '../board-v6/find.js';
import { terms } from './terms.js';
import { proposedTerms } from './terms-proposed.js';
import type { Term } from './types.js';

/** What a term is found by: its names, and what is said of it. */
export const termEntry = (t: Term): Entry => entryOf({ names: [t.ko, t.en, ...(t.aka ?? [])], text: t.def });

const all = [...terms, ...proposedTerms].map((term) => ({ term, entry: termEntry(term) }));
const none = { text: '', letters: new Set<string>() };

/** The terms named so; with `anywhere`, also those only spoken of so. */
export function termsFor(q: string, anywhere = false): Term[] {
	const asked = ask(q);
	if (!asked.length) return [];
	const named = all.filter((x) => finds(asked, { ...none, names: x.entry.names }));
	const spoken = anywhere ? all.filter((x) => !named.includes(x) && finds(asked, x.entry)) : [];
	return [...named, ...spoken].map((x) => x.term);
}
