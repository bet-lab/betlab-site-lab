<script lang="ts">
	// dartwork's 참고 page, one of the pages every project has (src/lib/hub/registry.ts). Its one
	// collection is the reference sites (사이트): the first round gathered as candidates for the
	// direction, the second for how a landing carries one piece through the whole scroll. Marks are
	// saved on dartwork's board state (its API, one route up), as on betlab's 참고 page.
	import { onMount, untrack } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import RefsJudge from '#lib/refs-audience/RefsJudge.svelte';
	import { allSites, groups } from '#lib/dartwork/refs/sites.js';
	import { movePicks } from '#lib/dartwork/refs/movePicks.js';
	import { BoardStore } from '#lib/board/store.svelte.js';

	// dartwork's board keeps its state under these (src/lib/board/projects/dartwork.ts): with no
	// preview server, the marks stay in the same browser storage as the board's.
	const store = new BoardStore('../api/board', { seed: {}, localKey: 'dartwork-board-v1' });

	const judged = $derived(allSites.filter((s) => store.item(s.id).like === 1 || store.item(s.id).like === -1).length);
	const tabs: FrameTab[] = $derived([
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${judged}/${allSites.length}`, countLabel: '판정한 사이트' }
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

<HubFrame base="../../../" title="dartwork · 참고" {tabs}>
	<RefsJudge
		{store}
		{groups}
		sites={allSites}
		ratio="16/10"
		boundList
		hint="녹화와 스크롤 화면을 보고 좋아요·싫어요를 누르면, 다음 시안의 방향을 그쪽으로 잡습니다."
	/>
</HubFrame>
