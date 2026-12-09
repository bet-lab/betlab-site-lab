<script lang="ts">
	// dartwork's 참고 page, one of the pages every project has (src/lib/hub/registry.ts). Its one
	// collection is the reference sites (사이트): the first round gathered as candidates for the
	// direction, the second for how a landing carries one piece through the whole scroll. Marks are
	// saved on dartwork's board state (its API, one route up), as on betlab's 참고 page. A site the owner
	// discards there leaves its group and is listed on the 「버린 것」 tab, to be brought back.
	import { onMount, untrack } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Discarded, { type DiscardedRow } from '#lib/hub/Discarded.svelte';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import RefsJudge from '#lib/refs-audience/RefsJudge.svelte';
	import { allSites, groups } from '#lib/dartwork/refs/sites.js';
	import { movePicks } from '#lib/dartwork/refs/movePicks.js';
	import { BoardStore } from '#lib/board/store.svelte.js';

	// dartwork's board keeps its state under these (src/lib/board/projects/dartwork.ts): with no
	// preview server, the marks stay in the same browser storage as the board's.
	const store = new BoardStore('../api/board', { seed: {}, localKey: 'dartwork-board-v1' });

	let tab = $state('sites');
	const isDropped = (id: string) => store.item(id).bucket === 'drop';
	const liveSites = $derived(allSites.filter((s) => !isDropped(s.id)));
	const judged = $derived(liveSites.filter((s) => store.item(s.id).like === 1 || store.item(s.id).like === -1).length);
	const host = (url: string) => new URL(url).host.replace(/^www\./, '');
	/** What the 「버린 것」 tab lists, with the picture each row shows. */
	const droppedRows = $derived(
		allSites
			.filter((s) => isDropped(s.id))
			.map((s) => ({
				id: s.id,
				title: s.name,
				sub: `사이트 · ${groups.find((g) => g.id === s.group)?.name ?? ''} · ${host(s.url)}`,
				at: store.item(s.id).bt,
				poster: s.poster
			}))
	);
	const posters = $derived(new Map(droppedRows.map((r) => [r.id, r.poster])));
	const tabs: FrameTab[] = $derived([
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${judged}/${liveSites.length}`, countLabel: '판정한 사이트' },
		{
			id: 'dropped',
			label: '버린 것',
			icon: Trash2,
			count: String(droppedRows.length),
			countLabel: '버린 사이트',
			lead: '버린 사이트는 목록과 에이전트의 참고에서 빠집니다. 녹화와 목록 항목은 대화에서 "버린 것 정리해"라고 하면 목록을 확인받고 지웁니다.'
		}
	]);

	function restore(id: string) {
		return store.send({ op: 'item', id, patch: { bucket: null } });
	}

	onMount(() => {
		void store.start();
		return () => store.stop();
	});

	// The old picks of this browser go to the board once it has been read: on the first reading,
	// or later, when a server that did not answer at first comes back.
	let moving = false;
	$effect(() => {
		if (moving || store.mode === 'loading' || store.error) return;
		moving = true;
		untrack(() => void movePicks(store));
	});
</script>

<HubFrame base="../../../" title="dartwork · 참고" {tabs} bind:tab>
	{#if tab === 'sites'}
		<RefsJudge
			{store}
			{groups}
			sites={allSites}
			ratio="16/10"
			boundList
			hint="녹화와 스크롤 화면을 보고 좋아요·싫어요를 누르면, 다음 시안의 방향을 그쪽으로 잡습니다."
		/>
	{:else}
		<Discarded rows={droppedRows} ready={store.mode !== 'loading'} onrestore={restore}>
			{#snippet thumb(r: DiscardedRow)}
				<img src={posters.get(r.id)} alt="" loading="lazy" class="size-full object-cover" />
			{/snippet}
		</Discarded>
		{#if store.error}<p role="status" class="text-xs text-destructive">{store.error}</p>{/if}
	{/if}
</HubFrame>
