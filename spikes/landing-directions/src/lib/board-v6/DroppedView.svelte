<script lang="ts" module>
	import type { BoardStore } from '../board/store.svelte.js';
	import { boardElements, studies, studyBySlug } from '../board/studies.js';

	/**
	 * What the 「버린 것」 tab lists. 시안: every study discarded, with the elements that left with it (those that follow
	 * it) and those discarded on their own inside it. 요소: the elements discarded on their own whose study is still on
	 * the board — one inside a discarded study waits under its study, since bringing it back alone would leave it
	 * following the study's 버림.
	 */
	export function droppedOf(board: BoardStore) {
		const gone = new Set(studies.filter((s) => board.item(s.slug).bucket === 'drop').map((s) => s.slug));
		const own = boardElements.filter((e) => board.item(e.id).bucket === 'drop');
		return {
			studies: studies
				.filter((s) => gone.has(s.slug))
				.map((s) => {
					const els = boardElements.filter((e) => e.study === s.slug);
					return {
						slug: s.slug,
						following: els.filter((e) => !board.item(e.id).bucket).length,
						alone: els.filter((e) => board.item(e.id).bucket === 'drop').length
					};
				}),
			elements: own.filter((e) => !gone.has(e.study)),
			/** A study's label as said on the board. */
			label: (slug: string) => studyBySlug.get(slug)?.label ?? slug
		};
	}
</script>

<script lang="ts">
	// Board v6 「버린 것」 tab: the studies and the elements the owner discarded, each with 되살리기 (back to no bucket:
	// a study's elements that followed it come back with it). The list and its keyboard are the hub's
	// (hub/Discarded.svelte), as on the reference pages.
	import Discarded, { type DiscardedRow } from '#lib/hub/Discarded.svelte';
	import { ROOT } from '../board-v2/model.js';
	import { elementById, thumbOf } from '../board/studies.js';

	let { board }: { board: BoardStore } = $props();

	const d = $derived(droppedOf(board));
	const studyRows = $derived<DiscardedRow[]>(
		d.studies.map((s) => {
			const st = studyBySlug.get(s.slug);
			const parts = [
				st ? `${st.round}차` : '',
				s.following ? `요소 ${s.following}개가 함께 빠짐` : '',
				s.alone ? `따로 버린 요소 ${s.alone}개` : ''
			];
			return { id: s.slug, title: `${st?.label ?? s.slug} ${st?.nameKo ?? ''}`.trim(), sub: parts.filter(Boolean).join(' · '), at: board.item(s.slug).bt };
		})
	);
	const elementRows = $derived<DiscardedRow[]>(
		d.elements.map((e) => {
			const st = studyBySlug.get(e.study);
			return { id: e.id, title: `${e.handle} ${e.title}`, sub: `${st?.label ?? e.study} ${st?.nameKo ?? ''}`.trim(), at: board.item(e.id).bt };
		})
	);
	const ready = $derived(board.known);
	const restore = (id: string) => board.send({ op: 'item', id, patch: { bucket: null } });
	let failed = $state<string[]>([]);
</script>

<div class="grid gap-6 px-4 pt-4 pb-16" data-dropped-view>
	<p class="max-w-3xl text-xs leading-relaxed break-keep text-muted-foreground">
		버린 시안과 요소는 시안·요소 탭과 거르개, 셈, 비교에서 빠집니다. 시안의 요소는 시안을 따라 함께 빠지고, 시안을 되살리면 함께 돌아옵니다. 시안 파일과 녹화는 대화에서 "버린 것 정리해"라고 하면 목록을 확인받고 지웁니다.
	</p>
	<section class="grid gap-2" aria-labelledby="dropped-studies">
		<h2 id="dropped-studies" class="flex items-baseline gap-2 border-b pb-2 text-[13px] font-semibold text-muted-foreground">
			시안{#if ready}<span class="text-xs font-normal tabular-nums">{studyRows.length}</span>{/if}
		</h2>
		<Discarded rows={studyRows} {ready} onrestore={restore}>
			{#snippet thumb(r: DiscardedRow)}
				{#if !failed.includes(r.id)}
					<img src="{ROOT}k/media/{r.id}.jpg" alt="" loading="lazy" class="size-full object-cover" onerror={() => (failed = [...failed, r.id])} />
				{/if}
			{/snippet}
		</Discarded>
	</section>
	<section class="grid gap-2" aria-labelledby="dropped-elements">
		<h2 id="dropped-elements" class="flex items-baseline gap-2 border-b pb-2 text-[13px] font-semibold text-muted-foreground">
			요소{#if ready}<span class="text-xs font-normal tabular-nums">{elementRows.length}</span>{/if}
		</h2>
		<Discarded rows={elementRows} {ready} onrestore={restore}>
			{#snippet thumb(r: DiscardedRow)}
				{@const e = elementById.get(r.id)}
				{#if e}<img src={thumbOf(e, ROOT)} alt="" loading="lazy" class="size-full object-cover" />{/if}
			{/snippet}
		</Discarded>
	</section>
</div>
