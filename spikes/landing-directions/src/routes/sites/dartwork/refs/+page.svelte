<script lang="ts">
	// dartwork's 참고 page, one of the pages every project has (src/lib/hub/registry.ts). Its one
	// collection is the reference sites gathered as candidates for the direction (사이트).
	import AppWindow from '@lucide/svelte/icons/app-window';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import SiteCandidates from '#lib/dartwork/refs/SiteCandidates.svelte';
	import { candidates } from '#lib/dartwork/refs/candidates.js';

	let picks = $state<number[]>([]);
	const tabs: FrameTab[] = $derived([
		{
			id: 'sites',
			label: '사이트',
			icon: AppWindow,
			count: `${picks.length}/${candidates.length}`,
			countLabel: '고른 사이트',
			lead: 'Refero에서 모은 테크 회사·개발 도구·연구 조직의 사이트 스타일. 영상은 실제 사이트를 스크롤하며 녹화한 것이고 화면에 들어오면 재생된다. 고른 후보를 주 방향으로 삼아 시안을 짓는다. 지금 사이트의 방향(어두운 무대와 밝은 종이, 흑백)과 betlab 시안이 주 참고로 쓴 사이트는 뺐다.'
		}
	]);
</script>

<HubFrame base="../../../" title="dartwork · 참고" {tabs}>
	<SiteCandidates bind:picks />
</HubFrame>
