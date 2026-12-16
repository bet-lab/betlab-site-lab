<script lang="ts">
	// gr-cnu's 참고 page, one of the pages every project has (src/lib/hub/registry.ts). Its first view
	// is the family candidates (계열): directions for the whole site, each built on a leading reference.
	// The second (사이트) is the references themselves, gathered one part of the site at a time — the
	// first scene, the programme pages, notices and news, the activity feed — and numbered; they are
	// the items of the hub's one reference list (src/lib/library/) tagged for gr-cnu. Marks are saved
	// on gr-cnu's board state (its API, one route up), as on the other projects' 참고 pages. A site the
	// owner discards leaves its group and is listed on the 「버린 것」 tab, to be brought back (the
	// family candidates still name it, marked so: they were written with it).
	import { onMount } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import Layers from '@lucide/svelte/icons/layers';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Discarded, { type DiscardedRow } from '#lib/hub/Discarded.svelte';
	import { droppedJudged, isDropped } from '#lib/hub/discard.js';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import RefsJudge from '#lib/refs-audience/RefsJudge.svelte';
	import Families from '#lib/gr-cnu/refs/Families.svelte';
	import { families } from '#lib/gr-cnu/families.js';
	import { judgeGroups, judgeSites } from '#lib/library/judge.js';
	import { BoardStore, BROKEN } from '#lib/board/store.svelte.js';

	const root = '../../../';
	// gr-cnu's board keeps its state under these (src/lib/board/projects/gr-cnu.ts): with no preview
	// server, the marks stay in the same browser storage as the board's.
	const store = new BoardStore('../api/board', { seed: {}, localKey: 'gr-cnu-board-v1' });
	let tab = $state('families');

	const groups = judgeGroups('gr-cnu', 'site');
	const sites = judgeSites('gr-cnu', 'site', root);

	const liveSites = $derived(sites.filter((s) => !isDropped(store, s.id)));
	const marked = $derived(liveSites.filter((s) => store.item(s.id).like === 1 || store.item(s.id).like === -1).length);
	/** What the 「버린 것」 tab lists, with the picture each row shows. */
	const droppedRows = $derived(droppedJudged(store, sites, groups, '사이트'));
	const posters = $derived(new Map(droppedRows.map((r) => [r.id, r.poster])));
	/** The saved marks have been read: not while the first reading is under way, nor while a server that could not give
	 * its state says so. */
	const read = $derived(store.mode !== 'loading' && !(store.mode === 'server' && store.error === BROKEN));
	const droppedSlugs = $derived(read ? new Set(sites.filter((s) => isDropped(store, s.id)).map((s) => s.slug)) : undefined);
	const tabs: FrameTab[] = $derived([
		{
			id: 'families',
			label: '계열',
			icon: Layers,
			count: `${families.length}`,
			countLabel: '계열 후보',
			lead: '사이트 전체의 방향 후보. 추천 순서대로 놓았고, 계열마다 주 레퍼런스와 네 구역(첫 장면 · 과정 소개 · 공지·뉴스 · 활동)이 어떤 모습이 되는지 적었다. 번호로 고른다.'
		},
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${marked}/${liveSites.length}`, countLabel: '판정한 사이트' },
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
</script>

<HubFrame base={root} title="GR 인재양성 · 참고" {tabs} bind:tab>
	{#if tab === 'families'}
		<Families {sites} dropped={droppedSlugs} />
	{:else if tab === 'sites'}
		<RefsJudge
			{store}
			{groups}
			{sites}
			ratio="16/10"
			boundList
			hint="구역마다 모은 후보입니다. 화면을 넘겨 보고 좋아요·싫어요를 누르면, 시안이 그쪽에서 가져옵니다."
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
