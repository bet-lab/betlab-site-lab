<script lang="ts">
	// betlab's 참고 page, one of the pages every project has (src/lib/hub/registry.ts): the reference
	// sites, by reader (사이트), and the effects recorded from other sites (효과). It was two pages, the
	// reference sites at /sites/betlab/refs-audience/ (that address forwards here) and the effects here.
	// What the owner discards on either tab (bucket 'drop' on the board state, as the board's 버림)
	// leaves it and is listed on the 「버린 것」 tab, to be brought back.
	import { onMount } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Discarded, { type DiscardedRow } from '#lib/hub/Discarded.svelte';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import AudienceRefs from '#lib/refs-audience/AudienceRefs.svelte';
	import EffectsRefs from '#lib/refs/EffectsRefs.svelte';
	import { lenses, posterOf, refs } from '#lib/refs-audience/refs.js';
	import { effectEntry, effects } from '#lib/refs/effects.js';
	import { BoardStore } from '#lib/board/store.svelte.js';

	const store = new BoardStore('../api/board');
	let tab = $state('sites');

	const isDropped = (id: string) => store.item(id).bucket === 'drop';
	const liveRefs = $derived(refs.filter((r) => !isDropped(r.id)));
	const judged = $derived(liveRefs.filter((r) => store.item(r.id).like === 1 || store.item(r.id).like === -1).length);
	const host = (url: string) => new URL(url).host.replace(/^www\./, '');
	/** What the 「버린 것」 tab lists, with the picture each row shows. */
	const droppedRows = $derived([
		...refs
			.filter((r) => isDropped(r.id))
			.map((r) => ({
				id: r.id,
				title: r.name,
				sub: `사이트 · ${lenses.find((l) => l.id === r.lens)?.name ?? ''} · ${host(r.url)}`,
				at: store.item(r.id).bt,
				poster: posterOf(r)
			})),
		...effects
			.filter((e) => isDropped(effectEntry(e.id)))
			.map((e) => ({
				id: effectEntry(e.id),
				title: `${e.n} ${e.title}`,
				sub: `효과 · ${e.site}`,
				at: store.item(effectEntry(e.id)).bt,
				poster: `./media/${e.id}.jpg`
			}))
	]);
	const posters = $derived(new Map(droppedRows.map((r) => [r.id, r.poster])));
	const tabs: FrameTab[] = $derived([
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${judged}/${liveRefs.length}`, countLabel: '판정한 사이트' },
		{
			id: 'effects',
			label: '효과',
			icon: Sparkles,
			lead: `다른 사이트가 스크롤할 때 실제로 무엇을 하는지 녹화한 ${effects.filter((e) => !isDropped(effectEntry(e.id))).length}가지. 모양이 아니라 효과의 종류를 고르는 자료다. 클립은 화면에 들어오면 재생되고, 링크로 실제 사이트를 열어 직접 스크롤해 볼 수 있다.`
		},
		{
			id: 'dropped',
			label: '버린 것',
			icon: Trash2,
			count: String(droppedRows.length),
			countLabel: '버린 사이트와 효과',
			lead: '버린 사이트와 효과는 목록과 에이전트의 참고에서 빠집니다. 녹화와 목록 항목은 대화에서 "버린 것 정리해"라고 하면 목록을 확인받고 지웁니다.'
		}
	]);

	function restore(id: string) {
		return store.send({ op: 'item', id, patch: { bucket: null } });
	}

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
	{:else if tab === 'effects'}
		<EffectsRefs {store} />
	{:else}
		<Discarded rows={droppedRows} ready={store.mode !== 'loading'} onrestore={restore}>
			{#snippet thumb(r: DiscardedRow)}
				<img src={posters.get(r.id)} alt="" loading="lazy" class="size-full object-cover" />
			{/snippet}
		</Discarded>
		{#if store.error}<p role="status" class="text-xs text-destructive">{store.error}</p>{/if}
	{/if}
</HubFrame>
