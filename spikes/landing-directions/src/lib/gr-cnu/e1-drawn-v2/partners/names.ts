// The organisations themselves: read at build time from files kept out of git (../private/partners.json, and their marks in
// ../private/logos). Everything in the first goes into the page's script, so it holds what the page shows and no more.
// Without them the page tells the four kinds alone, and the part that names anyone is left out.
import type { Who } from './space.js';

type Kept = {
	/** The one of the four in the picture it belongs to. */
	who: Who;
	name: string[];
	/** What it does with the students, in one line. */
	does: string[];
	href: string;
	/** Its own mark as it gives it out for a light ground: the file, the size of that, and how tall it is shown, in px. */
	logo: string;
	size: [number, number];
	tall: number;
};
export type Named = Kept & { mark: string };

const found = import.meta.glob<Kept[]>('../private/partners.json', { eager: true, import: 'default' });
// A drawn mark is a file of its own; a mark that is a small picture goes into the page, for the preview's deploy takes
// pictures out of static/ alone and would leave a built one behind.
const marks = {
	...import.meta.glob<string>('../private/logos/*.svg', { eager: true, query: '?url', import: 'default' }),
	...import.meta.glob<string>('../private/logos/*.webp', { eager: true, query: '?inline', import: 'default' })
};

export const NAMED: Named[] = (Object.values(found)[0] ?? []).map((n) => {
	const mark = marks[`../private/logos/${n.logo}`];
	if (!mark) throw new Error(`private/partners.json asks for a mark that is not in private/logos: ${n.logo}`);
	return { ...n, mark };
});
