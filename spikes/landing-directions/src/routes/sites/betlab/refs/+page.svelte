<script lang="ts">
	// betlab's 참고 page, one of the pages every project has (src/lib/hub/registry.ts): the reference
	// sites (사이트), the effects recorded from other sites (효과) and our own scenes for a landing, each a
	// page with its recording (구상): all of them items of the hub's one reference list (src/lib/library/)
	// tagged for betlab. The first two were pages of their own, the reference sites at
	// /sites/betlab/refs-audience/ (that address forwards here) and the effects here.
	// What the owner discards on any tab (bucket 'drop' on the board state, as the board's 버림)
	// leaves it and is listed on the 「버린 것」 tab, to be brought back.
	import { onMount } from 'svelte';
	import AppWindow from '@lucide/svelte/icons/app-window';
	import Lightbulb from '@lucide/svelte/icons/lightbulb';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Discarded, { type DiscardedRow } from '#lib/hub/Discarded.svelte';
	import { droppedJudged, isDropped, type DroppedRow } from '#lib/hub/discard.js';
	import HubFrame, { type FrameTab } from '#lib/hub/HubFrame.svelte';
	import RefsJudge from '#lib/refs-audience/RefsJudge.svelte';
	import EffectsRefs from '#lib/refs/EffectsRefs.svelte';
	import { itemsOf, markKey, mediaUrl, setsOf } from '#lib/library/index.js';
	import { judgeGroups, judgeSites } from '#lib/library/judge.js';
	import { BoardStore } from '#lib/board/store.svelte.js';

	const root = '../../../';
	const store = new BoardStore('../api/board');
	let tab = $state('sites');

	const groups = judgeGroups('betlab', 'site');
	const sites = judgeSites('betlab', 'site', root);
	const effects = itemsOf('betlab', 'effect');
	const ideaGroups = judgeGroups('betlab', 'idea');
	const ideas = judgeSites('betlab', 'idea', root);

	const liveSites = $derived(sites.filter((r) => !isDropped(store, r.id)));
	const liveEffects = $derived(effects.filter((e) => !isDropped(store, markKey(e))));
	const liveIdeas = $derived(ideas.filter((r) => !isDropped(store, r.id)));
	const rated = (id: string) => store.item(id).like === 1 || store.item(id).like === -1;
	const judged = $derived(liveSites.filter((r) => rated(r.id)).length);
	const judgedEffects = $derived(liveEffects.filter((e) => rated(markKey(e))).length);
	const judgedIdeas = $derived(liveIdeas.filter((r) => rated(r.id)).length);
	/** What the 「버린 것」 tab lists, with the picture each row shows. */
	const droppedRows = $derived<DroppedRow[]>([
		...droppedJudged(store, sites, groups, '사이트'),
		...effects
			.filter((e) => isDropped(store, markKey(e)))
			.map((e) => ({
				id: markKey(e),
				title: `${e.n} ${e.title}`,
				sub: `효과 · ${e.name}`,
				by: store.hands(markKey(e)).bucket,
				poster: mediaUrl(root, e.media.dir, e.media.poster)
			})),
		...droppedJudged(store, ideas, ideaGroups, '구상')
	]);
	const posters = $derived(new Map(droppedRows.map((r) => [r.id, r.poster])));
	const names = new Map([...[...sites, ...ideas].map((s) => [s.id, s.name] as const), ...effects.map((e) => [markKey(e), `${e.n} ${e.title}`] as const)]);
	const tabs: FrameTab[] = $derived([
		{ id: 'sites', label: '사이트', icon: AppWindow, count: `${judged}/${liveSites.length}`, countLabel: '판정한 사이트' },
		{
			id: 'effects',
			label: '효과',
			icon: Sparkles,
			count: `${judgedEffects}/${liveEffects.length}`,
			countLabel: '판정한 효과',
			lead: '다른 사이트가 스크롤할 때 하는 일을 녹화한 것입니다. 모양이 아니라 효과의 종류를 고르는 자료입니다. 링크로 실제 사이트를 열어 직접 스크롤해 볼 수 있습니다.'
		},
		{ id: 'ideas', label: '구상', icon: Lightbulb, count: `${judgedIdeas}/${liveIdeas.length}`, countLabel: '판정한 구상' },
		{
			id: 'dropped',
			label: '버린 것',
			icon: Trash2,
			count: String(droppedRows.length),
			countLabel: '버린 사이트, 효과, 구상',
			lead: '버린 사이트, 효과, 구상은 목록과 에이전트의 참고에서 빠집니다. 녹화와 목록 항목은 대화에서 "버린 것 정리해"라고 하면 목록을 확인받고 지웁니다.'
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

<HubFrame base={root} title="betlab · 참고" {tabs} {fromHash} {store} nameOf={(id) => names.get(id)} bind:tab>
	{#if tab === 'sites'}
		<RefsJudge {store} {groups} {sites} hint="스크롤 녹화를 보고 좋아요·싫어요를 누르면, 다음 시안의 컨셉을 그쪽으로 잡습니다." />
	{:else if tab === 'effects'}
		<EffectsRefs {store} {effects} groups={setsOf('betlab', 'effect')} {root} />
	{:else if tab === 'ideas'}
		<RefsJudge
			{store}
			groups={ideaGroups}
			sites={ideas}
			ratio="16/10"
			boundList
			noun="구상"
			hint="녹화를 보고 좋아요·싫어요를 누르면, 다음 장면을 그쪽으로 잡습니다."
		/>
	{:else}
		<Discarded rows={droppedRows} ready={store.known} onrestore={restore}>
			{#snippet thumb(r: DiscardedRow)}
				<img src={posters.get(r.id)} alt="" loading="lazy" class="size-full object-cover" />
			{/snippet}
		</Discarded>
	{/if}
</HubFrame>
