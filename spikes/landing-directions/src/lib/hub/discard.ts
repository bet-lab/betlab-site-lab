// What a hub page needs for its 「버린 것」 tab (Discarded.svelte): whether an entry of the page's
// store is discarded (bucket 'drop', as the board's 버림), and the rows of the judged items (the
// sites and idea pages of RefsJudge.svelte) the owner discarded.
import { onMount } from 'svelte';
import type { BoardStore } from '#lib/board/store.svelte.js';
import type { JudgeGroup, JudgeSite } from '#lib/refs-audience/judge.js';
import type { DiscardedRow } from './Discarded.svelte';

/** A row of the 「버린 것」 tab with the picture it shows. */
export type DroppedRow = DiscardedRow & { poster?: string };

/** Whether the entry `id` of the store (`ref-<slug>`, `fx-<slug>`, `idea-<slug>`, `taste:…`) is discarded. */
export const isDropped = (store: BoardStore, id: string) => store.item(id).bucket === 'drop';

/**
 * For a view with a way of its own to discard (what opens next, the line with 되돌리기): 다시 저장 does those that were not
 * saved in that way too. `discard` does one, and says whether it is the view's. (Call it while the component is set up.)
 */
export function discardsAgain(store: BoardStore, discard: (id: string) => boolean) {
	onMount(() => {
		const again: BoardStore['again'] = (lost) => lost.filter((f) => f.op.patch.bucket !== 'drop' || !discard(f.id));
		store.again = again;
		return () => {
			// (the view that takes this one's place may have come first)
			if (store.again === again) store.again = undefined;
		};
	});
}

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
			by: store.hands(s.id).bucket,
			poster: s.poster
		}));
}
