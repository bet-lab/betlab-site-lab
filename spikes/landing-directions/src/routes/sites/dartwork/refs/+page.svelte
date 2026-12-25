<script lang="ts">
	// dartwork's 참고 page, one of the pages every project has (src/lib/hub/registry.ts): the reference
	// sites (사이트) — the first round gathered as candidates for the direction, the second for how a
	// landing carries one piece through the whole scroll — and our own landing ideas, each a page with
	// its recording (구상). Both are the items of the hub's one reference list (src/lib/library/)
	// tagged for dartwork. Marks are saved on dartwork's board state (its API, one route up), as on
	// betlab's 참고 page. What the owner discards on either tab leaves its group and is listed on the
	// 「버린 것」 tab, to be brought back.
	import { onMount, untrack } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import Lightbulb from '@lucide/svelte/icons/lightbulb';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Discarded, { type DiscardedRow } from '#lib/hub/Discarded.svelte';
	import { droppedJudged, isDropped } from '#lib/hub/discard.js';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import RefsJudge from '#lib/refs-audience/RefsJudge.svelte';
	import { judgeGroups, judgeSites } from '#lib/library/judge.js';
	import { movePicks } from '#lib/dartwork/refs/movePicks.js';
	import { BoardStore } from '#lib/board/store.svelte.js';

	const root = '../../../';
	// dartwork's board keeps its state under these (src/lib/board/projects/dartwork.ts): with no
	// preview server, the marks stay in the same browser storage as the board's.
	const store = new BoardStore('../api/board', { seed: {}, localKey: 'dartwork-board-v1' });
	let tab = $state('sites');

	const siteGroups = judgeGroups('dartwork', 'site');
	const sites = judgeSites('dartwork', 'site', root);
	const ideaGroups = judgeGroups('dartwork', 'idea');
	const ideas = judgeSites('dartwork', 'idea', root);

	const live = (list: { id: string }[]) => list.filter((s) => !isDropped(store, s.id));
	const marked = (list: { id: string }[]) => list.filter((s) => store.item(s.id).like === 1 || store.item(s.id).like === -1).length;
	/** What the 「버린 것」 tab lists, with the picture each row shows. */
	const droppedRows = $derived([...droppedJudged(store, sites, siteGroups, '사이트'), ...droppedJudged(store, ideas, ideaGroups, '구상')]);
	const posters = $derived(new Map(droppedRows.map((r) => [r.id, r.poster])));
	const names = new Map([...sites, ...ideas].map((s) => [s.id, s.name]));
	const tabs: FrameTab[] = $derived([
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${marked(live(sites))}/${live(sites).length}`, countLabel: '판정한 사이트' },
		{ id: 'ideas', label: '구상', icon: Lightbulb, count: `${marked(live(ideas))}/${live(ideas).length}`, countLabel: '판정한 구상' },
		{
			id: 'dropped',
			label: '버린 것',
			icon: Trash2,
			count: String(droppedRows.length),
			countLabel: '버린 사이트와 구상',
			lead: '버린 사이트와 구상은 목록과 에이전트의 참고에서 빠집니다. 녹화와 목록 항목은 대화에서 "버린 것 정리해"라고 하면 목록을 확인받고 지웁니다.'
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

<HubFrame base={root} title="dartwork · 참고" {tabs} {store} nameOf={(id) => names.get(id)} bind:tab>
	{#if tab === 'sites'}
		<RefsJudge
			{store}
			groups={siteGroups}
			{sites}
			ratio="16/10"
			boundList
			hint="녹화와 스크롤 화면을 보고 좋아요·싫어요를 누르면, 다음 시안의 방향을 그쪽으로 잡습니다."
		/>
	{:else if tab === 'ideas'}
		<RefsJudge
			{store}
			groups={ideaGroups}
			sites={ideas}
			boundList
			noun="구상"
			hint="녹화를 보고 좋아요·싫어요를 누르면, 다음 구상을 그쪽으로 잡습니다."
		/>
	{:else}
		<Discarded rows={droppedRows} ready={store.known} onrestore={restore}>
			{#snippet thumb(r: DiscardedRow)}
				<img src={posters.get(r.id)} alt="" loading="lazy" class="size-full object-cover" />
			{/snippet}
		</Discarded>
	{/if}
</HubFrame>
