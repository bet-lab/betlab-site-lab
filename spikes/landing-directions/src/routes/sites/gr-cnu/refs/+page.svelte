<script lang="ts">
	// gr-cnu's 참고 page, one of the pages every project has (src/lib/hub/registry.ts). Its first view
	// is the family candidates (계열): directions for the whole site, each built on a leading reference.
	// The second (사이트) is the references themselves, gathered one part of the site at a time — the
	// first scene, the programme pages, notices and news, the activity feed — and numbered; they are
	// the items of the hub's one reference list (src/lib/library/) tagged for gr-cnu. Marks are saved
	// on gr-cnu's board state (its API, one route up), as on the other projects' 참고 pages.
	import { onMount } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import Layers from '@lucide/svelte/icons/layers';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import RefsJudge from '#lib/refs-audience/RefsJudge.svelte';
	import Families from '#lib/gr-cnu/refs/Families.svelte';
	import { families } from '#lib/gr-cnu/families.js';
	import { judgeGroups, judgeSites } from '#lib/library/judge.js';
	import { BoardStore } from '#lib/board/store.svelte.js';

	const root = '../../../';
	// gr-cnu's board keeps its state under these (src/lib/board/projects/gr-cnu.ts): with no preview
	// server, the marks stay in the same browser storage as the board's.
	const store = new BoardStore('../api/board', { seed: {}, localKey: 'gr-cnu-board-v1' });
	let tab = $state('families');

	const groups = judgeGroups('gr-cnu', 'site');
	const sites = judgeSites('gr-cnu', 'site', root);

	const marked = $derived(sites.filter((s) => store.item(s.id).like === 1 || store.item(s.id).like === -1).length);
	const tabs: FrameTab[] = $derived([
		{
			id: 'families',
			label: '계열',
			icon: Layers,
			count: `${families.length}`,
			countLabel: '계열 후보',
			lead: '사이트 전체의 방향 후보. 추천 순서대로 놓았고, 계열마다 주 레퍼런스와 네 구역(첫 장면 · 과정 소개 · 공지·뉴스 · 활동)이 어떤 모습이 되는지 적었다. 번호로 고른다.'
		},
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${marked}/${sites.length}`, countLabel: '판정한 사이트' }
	]);

	onMount(() => {
		void store.start();
		return () => store.stop();
	});
</script>

<HubFrame base={root} title="GR 인재양성 · 참고" {tabs} bind:tab>
	{#if tab === 'families'}
		<Families {sites} />
	{:else}
		<RefsJudge
			{store}
			{groups}
			{sites}
			ratio="16/10"
			boundList
			hint="구역마다 모은 후보입니다. 화면을 넘겨 보고 좋아요·싫어요를 누르면, 시안이 그쪽에서 가져옵니다."
		/>
	{/if}
</HubFrame>
