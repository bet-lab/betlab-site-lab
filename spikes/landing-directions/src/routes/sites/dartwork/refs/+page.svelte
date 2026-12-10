<script lang="ts">
	// dartwork's 참고 page, one of the pages every project has (src/lib/hub/registry.ts): the reference
	// sites (사이트) — the first round gathered as candidates for the direction, the second for how a
	// landing carries one piece through the whole scroll — and our own landing ideas, each a page with
	// its recording (구상). Both are the items of the hub's one reference list (src/lib/library/)
	// tagged for dartwork. Marks are saved on dartwork's board state (its API, one route up), as on
	// betlab's 참고 page.
	import { onMount, untrack } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import Lightbulb from '@lucide/svelte/icons/lightbulb';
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

	const marked = (list: { id: string }[]) => list.filter((s) => store.item(s.id).like === 1 || store.item(s.id).like === -1).length;
	const tabs: FrameTab[] = $derived([
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${marked(sites)}/${sites.length}`, countLabel: '판정한 사이트' },
		{ id: 'ideas', label: '구상', icon: Lightbulb, count: `${marked(ideas)}/${ideas.length}`, countLabel: '판정한 구상' }
	]);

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

<HubFrame base={root} title="dartwork · 참고" {tabs} bind:tab>
	{#if tab === 'sites'}
		<RefsJudge
			{store}
			groups={siteGroups}
			{sites}
			ratio="16/10"
			boundList
			hint="녹화와 스크롤 화면을 보고 좋아요·싫어요를 누르면, 다음 시안의 방향을 그쪽으로 잡습니다."
		/>
	{:else}
		<RefsJudge
			{store}
			groups={ideaGroups}
			sites={ideas}
			boundList
			noun="구상"
			hint="녹화를 보고 좋아요·싫어요를 누르면, 다음 구상을 그쪽으로 잡습니다."
		/>
	{/if}
</HubFrame>
