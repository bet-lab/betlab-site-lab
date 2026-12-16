// What a hub page needs for its 「버린 것」 tab (Discarded.svelte): whether an entry of the page's
// store is discarded (bucket 'drop', as the board's 버림), and the rows of the judged items (the
// sites and idea pages of RefsJudge.svelte) the owner discarded.
import type { BoardStore } from '#lib/board/store.svelte.js';
import type { JudgeGroup, JudgeSite } from '#lib/refs-audience/judge.js';
import type { DiscardedRow } from './Discarded.svelte';

/** A row of the 「버린 것」 tab with the picture it shows. */
export type DroppedRow = DiscardedRow & { poster?: string };

/** Whether the entry `id` of the store (`ref-<slug>`, `fx-<slug>`, `idea-<slug>`, `taste:…`) is discarded. */
export const isDropped = (store: BoardStore, id: string) => store.item(id).bucket === 'drop';

/** A site's host, without `www.` (nothing for an address that is not a whole URL: a page of ours). */
function host(url: string) {
	try {
		return new URL(url).host.replace(/^www\./, '');
	} catch {
		return '';
	}
}

/** The judged items discarded, as rows: `kind` names them ('사이트', '구상'), then their group and site. */
export function droppedJudged(store: BoardStore, sites: JudgeSite[], groups: JudgeGroup[], kind: string): DroppedRow[] {
	return sites
		.filter((s) => isDropped(store, s.id))
		.map((s) => ({
			id: s.id,
			title: s.name,
			sub: [kind, groups.find((g) => g.id === s.group)?.name, s.linkText ? '' : host(s.url)].filter(Boolean).join(' · '),
			at: store.item(s.id).bt,
			poster: s.poster
		}));
}
