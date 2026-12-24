<script lang="ts">
	// The selected element (thumbnail that opens the live viewer, handle with copy, title,
	// description, style/theme badges that filter, verdict, basket, study link), or a summary
	// with bulk actions when several are selected. With none, what the panel is for, and the keys.
	import { onMount } from 'svelte';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Maximize from '@lucide/svelte/icons/maximize-2';
	import Play from '@lucide/svelte/icons/play';
	import Send from '@lucide/svelte/icons/send';
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import X from '@lucide/svelte/icons/x';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import type { BoardStore } from '../board/store.svelte.js';
	import { studyBySlug, thumbOf, type BoardEl } from '../board/studies.js';
	import { bucketKo, buckets, deviceKo, roleKo, type Bucket } from '../board/types.js';
	import { toggleBasket, ui } from '../board/ui.svelte.js';
	import { ROOT } from '../board-v2/model.js';
	import { effective, facets, optionOf, type Choice } from './facets.js';
	import { onePress } from './held.js';
	import { elementNamed } from './named.js';
	import Tile from './Tile.svelte';
	import Verdict from './Verdict.svelte';

	type Props = {
		board: BoardStore;
		els: BoardEl[];
		choice: Choice;
		onopen: (id: string) => void;
		onclose: () => void;
		onpick: (id: string, e: MouseEvent) => void;
		only: (facet: string, option: string) => void;
		bulkBucket: (b: Bucket) => void;
		bulkLike: (v: -1 | 0 | 1) => void;
		bulkBasket: () => void;
		/** Open the study's live view at 0 and play it through. */
		onplaystudy: (slug: string) => void;
		/** Hide the close button (the phone Sheet has its own). */
		closable?: boolean;
		/** Esc in the note: put the keyboard back on the element's tile. */
		onleave?: (id: string) => void;
	};
	let {
		board,
		els,
		choice,
		onopen,
		onclose,
		onpick,
		only,
		bulkBucket,
		bulkLike,
		bulkBasket,
		onplaystudy,
		closable = true,
		onleave
	}: Props = $props();

	let mounted = $state(false);
	onMount(() => (mounted = true));
	const el = $derived(els.length === 1 ? els[0] : undefined);
	const study = $derived(el ? studyBySlug.get(el.study) : undefined);
	const inBasket = $derived(el ? ui.basket.includes(el.id) : false);
	const allInBasket = $derived(els.every((e) => ui.basket.includes(e.id)));
	const metaFacets = facets.filter((f) => f.id === 'style' || f.id === 'theme');
</script>

<div class="grid gap-3 p-3" data-note-host>
	{#if els.length}
		<div class="flex items-center gap-2">
			<span class="flex-1 text-xs font-medium text-muted-foreground">
				{els.length > 1 ? `${els.length}개 선택` : '고른 요소'}
			</span>
			{#if closable}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="ghost" size="icon-sm" onclick={onclose} aria-label="선택 풀기 (Esc)"><X /></Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>선택 풀기 <Kbd>Esc</Kbd></Tooltip.Content>
				</Tooltip.Root>
			{/if}
		</div>
	{:else}
		<div class="grid gap-1 py-1" data-nothing-picked>
			<p class="text-sm font-medium">고른 요소가 없습니다</p>
			<p class="text-[13px] leading-relaxed text-pretty text-muted-foreground">누르면 여기에서 크게 보고, 분류하고, 메모를 씁니다.</p>
		</div>
	{/if}

	{#if el}
		<button
			type="button"
			class="group/thumb relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 max-md:aspect-auto max-md:h-20"
			onclick={() => onopen(el.id)}
			aria-label="{el.handle} 시안에서 크게 보기"
		>
			{#if mounted}<img src={thumbOf(el, ROOT)} alt="" class="size-full object-cover" />{/if}
			<span class="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-1 text-xs text-white">
				<Maximize class="size-3" />시안에서 보기 <Kbd class="h-4 bg-white/20 text-white">↵</Kbd>
			</span>
		</button>
		<div class="flex items-start gap-2">
			<CopyLink look="chip" {...elementNamed(el)} class="shrink-0" data-handle />
			<h2 class="pt-0.5 text-sm leading-snug font-semibold">{el.title}</h2>
		</div>
		<p class="text-[13px] leading-relaxed text-muted-foreground">{el.what}</p>
		<div class="flex flex-wrap gap-1">
			{#each metaFacets as f (f.id)}
				{@const o = optionOf(f.id, f.of(el, board.item(el.id))[0])}
				{#if o}
					{@const on = (choice[f.id] ?? []).length === 1 && choice[f.id][0] === o.id}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									aria-pressed={on}
									class="inline-flex h-6 items-center gap-1 rounded-md border px-2 text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:text-brand"
									onclick={() => only(f.id, o.id)}
									><span class="text-muted-foreground">{f.title}</span>{o.title}</button
								>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>이 {f.title}만 보기</Tooltip.Content>
					</Tooltip.Root>
				{/if}
			{/each}
			<Badge variant="outline" class="h-6 rounded-md font-normal text-muted-foreground">{roleKo[el.role]}</Badge>
			{#each el.device as d (d)}
				<Badge variant="outline" class="h-6 rounded-md font-normal text-muted-foreground">{deviceKo[d]}</Badge>
			{/each}
		</div>
		<Separator />
		<Verdict {board} id={el.id} name={el.handle} kind="element" study={el.study} onleave={onleave && (() => onleave(el.id))} />
		<div class="grid grid-cols-[1fr_auto] gap-2">
			<Button
				variant={inBasket ? 'secondary' : 'outline'}
				size="sm"
				class="h-8 text-[13px]"
				aria-pressed={inBasket}
				aria-keyshortcuts="R"
				onkeydown={onePress}
				onclick={() => toggleBasket(el.id)}
			>
				<Send />{inBasket ? '요청에 담김' : '요청에 담기'}<Kbd class="ml-auto">R</Kbd>
			</Button>
			<Button
				variant="ghost"
				size="sm"
				class="h-8 text-[13px]"
				href="{ROOT}{el.study}/"
				data-sveltekit-reload
				target="_blank"
				rel="noopener"
				aria-label="{study?.label} 새 탭에서 열기"><ExternalLink />{study?.label}</Button
			>
		</div>
		<Button variant="outline" size="sm" class="h-8 justify-start text-[13px]" onclick={() => onplaystudy(el.study)} data-play-study
			><Play />{study?.label.replace(/\s+/g, '')} 전체 재생<span class="ml-auto text-xs text-muted-foreground">처음부터 끝까지</span></Button
		>
	{:else if els.length}
		<!-- (four in a row: the longest number, “M1v2-10”, is 62px wide) -->
		<div class="grid grid-cols-4 gap-1">
			{#each els.slice(0, 12) as e (e.id)}
				<Tile
					el={e}
					item={board.item(e.id)}
					inBasket={ui.basket.includes(e.id)}
					bucket={effective(board, e).bucket}
					inherited={effective(board, e).inherited}
					mini
					{onpick}
				/>
			{/each}
		</div>
		{#if els.length > 12}<p class="text-xs text-muted-foreground">+{els.length - 12}개 더</p>{/if}
		<div class="grid grid-cols-2 gap-1.5" role="group" aria-label="{els.length}개 분류">
			{#each buckets as b, i (b)}
				<Button variant="outline" size="sm" class="h-8 justify-start text-[13px]" aria-keyshortcuts={String(i + 1)} onkeydown={onePress} onclick={() => bulkBucket(b)}
					><Kbd>{i + 1}</Kbd>모두 {bucketKo[b]}</Button
				>
			{/each}
		</div>
		<div class="grid grid-cols-2 gap-1.5">
			<Button variant="outline" size="sm" class="h-8 justify-start text-[13px]" onkeydown={onePress} onclick={() => bulkLike(1)}><ThumbsUp />모두 좋아요</Button>
			<Button variant="outline" size="sm" class="h-8 justify-start text-[13px]" onkeydown={onePress} onclick={() => bulkLike(-1)}><ThumbsDown />모두 싫어요</Button>
			<Button variant="outline" size="sm" class="h-8 justify-start text-[13px]" onkeydown={onePress} onclick={() => bulkLike(0)}><Kbd>0</Kbd>평가 지우기</Button>
			<Button variant="outline" size="sm" class="h-8 justify-start text-[13px]" onkeydown={onePress} onclick={bulkBasket}
				><Send />{allInBasket ? '요청에서 빼기' : '요청에 담기'}</Button
			>
		</div>
		<CopyLink {...elementNamed(els[0])} others={els.slice(1).map(elementNamed)} class="-ml-2" />
		<p class="text-xs text-muted-foreground">메모는 하나씩 고른 뒤에 쓸 수 있습니다.</p>
	{/if}
	<div class="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-muted px-2.5 py-2 text-xs text-muted-foreground max-md:hidden">
		<span><Kbd>←</Kbd><Kbd>→</Kbd> 옮기기</span>
		<span><Kbd>Shift</Kbd> 여러 개</span>
		<span><Kbd>1</Kbd>–<Kbd>4</Kbd> 분류</span>
		<span><Kbd>+</Kbd><Kbd>−</Kbd> 평가</span>
		<span><Kbd>N</Kbd> 메모</span>
		<span><Kbd>R</Kbd> 담기</span>
		<span><Kbd>?</Kbd> 전체</span>
	</div>
</div>
