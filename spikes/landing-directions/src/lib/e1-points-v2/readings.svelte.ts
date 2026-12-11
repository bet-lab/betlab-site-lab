// Some places can be shown in more than one way, and the address picks one (…?prob=act).
// Without the key a place shows its first way. The pages are written out ahead of time, without a
// query, so they open on the first ways; in the browser the query is read after each navigation,
// and the stills, the links from page to page and the drawn places follow it.
import type { TopicId } from '#lib/site/topics.js';

export type Reading = {
	readonly key: string;
	readonly first: string;
	readonly all: readonly string[];
	/** the ways whose area page opens on a view of its own (places.ts `head`), with stills of its own */
	readonly heads?: readonly string[];
	/** the ways whose wide stills must keep their right end where a narrower frame crops them (the far end
	 *  of the chart over the roof stands near the right edge) */
	readonly right?: readonly string[];
};

export const READINGS: Partial<Record<TopicId, Reading>> = {
	probabilistic: { key: 'prob', first: 'b', all: ['b', 'forecast', 'act', 'branch'], heads: ['forecast', 'act', 'branch'], right: ['forecast', 'act', 'branch'] }
};

/** The query of the open address, as the browser last read it. */
export const asked = $state({ search: '' });

/** The way an area's place is shown (null: it has only the one). */
export function readingOf(id: TopicId, search: string = asked.search): string | null {
	const r = READINGS[id];
	if (!r) return null;
	const v = new URLSearchParams(search).get(r.key);
	return v && r.all.includes(v) ? v : r.first;
}

/** The part of the query that picks the ways of the places ('?prob=act', or ''), which links keep. */
export function keep(search: string = asked.search): string {
	const from = new URLSearchParams(search);
	const out = new URLSearchParams();
	for (const r of Object.values(READINGS)) {
		const v = from.get(r.key);
		if (v && v !== r.first && r.all.includes(v)) out.set(r.key, v);
	}
	const q = out.toString();
	return q ? `?${q}` : '';
}
