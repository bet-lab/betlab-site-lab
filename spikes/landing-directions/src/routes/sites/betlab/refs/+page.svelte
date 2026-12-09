<script lang="ts">
	// betlab's 참고 page, one of the pages every project has (src/lib/hub/registry.ts): the reference
	// sites, by reader (사이트), and the effects recorded from other sites (효과). It was two pages, the
	// reference sites at /sites/betlab/refs-audience/ (that address forwards here) and the effects here.
	import { onMount } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import AudienceRefs from '#lib/refs-audience/AudienceRefs.svelte';
	import EffectsRefs from '#lib/refs/EffectsRefs.svelte';
	import { refs } from '#lib/refs-audience/refs.js';
	import { effects } from '#lib/refs/effects.js';
	import { BoardStore } from '#lib/board/store.svelte.js';

	const store = new BoardStore('../api/board');
	let tab = $state('sites');

	const judged = $derived(refs.filter((r) => store.item(r.id).like === 1 || store.item(r.id).like === -1).length);
	const tabs: FrameTab[] = $derived([
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${judged}/${refs.length}`, countLabel: '판정한 사이트' },
		{
			id: 'effects',
			label: '효과',
			icon: Sparkles,
			lead: `다른 사이트가 스크롤할 때 실제로 무엇을 하는지 녹화한 ${effects.length}가지. 모양이 아니라 효과의 종류를 고르는 자료다. 클립은 화면에 들어오면 재생되고, 링크로 실제 사이트를 열어 직접 스크롤해 볼 수 있다.`
		}
	]);

	// An effect's old address (/sites/betlab/refs/#e13, from before the tabs) opens its tab at it.
	const fromHash = (hash: string) => (/^#e\d+$/.test(hash) ? 'effects' : undefined);

	onMount(() => {
		void store.start();
		return () => store.stop();
	});
</script>

<HubFrame base="../../../" title="betlab · 참고" {tabs} {fromHash} bind:tab>
	{#if tab === 'sites'}
		<AudienceRefs {store} />
	{:else}
		<EffectsRefs />
	{/if}
</HubFrame>
