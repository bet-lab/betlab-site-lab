// The words of the page that are not read from the lab's record.
import { lab, type NewsItem } from '#lib/site/facts.js';
import { recent, topics, type TopicId } from '#lib/site/topics.js';
import type { Work } from '#lib/site/works.js';

export const site = {
	title: `${lab.name} — ${lab.fullName}`,
	description: lab.statement[0]
};

export const say = {
	line: 'A comfortable built environment, on less energy.',
	who: `${lab.fullName}, ${lab.university}`
};

export const menu = [
	{ path: 'research/', name: 'Research' },
	{ path: 'publications/', name: 'Publications' },
	{ path: 'software/', name: 'Software' },
	{ path: 'people/', name: 'People' },
	{ path: 'news/', name: 'News & Blog' }
] as const;

export const reach = [
	{ path: 'contact/students/', name: 'Prospective students' },
	{ path: 'contact/collaboration/', name: 'Collaboration' }
] as const;

/** The newest publication of each area; a paper that falls in two areas is shown under the
 *  first of them only. */
export const latest = (): Map<TopicId, Work> => {
	const seen: Work[] = [];
	const picked: [TopicId, Work][] = [];
	for (const t of topics) {
		const w = recent.find((x) => t.match.test(x.title) && !seen.includes(x));
		if (!w) continue;
		seen.push(w);
		picked.push([t.id, w]);
	}
	return new Map(picked);
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const parts = (iso: string) => {
	const [y, m, d] = iso.split('-').map(Number);
	return { y, m, d };
};

/** `29–30 Oct 2026`, `15 Jan – 2 Feb 2026`, `26 Jun 2026` */
export const when = (item: NewsItem) => {
	const a = parts(item.date);
	if (!item.until) return `${a.d} ${MONTHS[a.m - 1]} ${a.y}`;
	const b = parts(item.until);
	if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${MONTHS[a.m - 1]} ${a.y}`;
	if (a.y === b.y) return `${a.d} ${MONTHS[a.m - 1]} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
	return `${a.d} ${MONTHS[a.m - 1]} ${a.y} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
};
