<script lang="ts">
	// Board v6 (from v5): one element as a thumbnail with tidy marks: handle chip (bottom left), bucket
	// corner (top left, one colour per bucket; faded when the bucket is the study's, inherited),
	// rating and basket (top right), note (bottom right; on a small one at the top too). Title on hover and keyboard focus.
	import { onMount } from 'svelte';
	import Maximize2 from '@lucide/svelte/icons/maximize-2';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import Send from '@lucide/svelte/icons/send';
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import { cn } from '#lib/utils.js';
	import { thumbOf, type BoardEl } from '../board/studies.js';
	import { studyBySlug } from '../board/studies.js';
	import { objectMarker } from '#lib/hub/words.js';
	import { bucketKo, unsortedKo, type Bucket, type ItemState } from '../board/types.js';
	import { ROOT } from '../board-v2/model.js';

	type Props = {
		el: BoardEl;
		item: ItemState;
		inBasket: boolean;
		/** The bucket shown: the element's own, or its study's when `inherited`. */
		bucket?: Bucket;
		inherited?: boolean;
		selected?: boolean;
		active?: boolean;
		mini?: boolean;
		/** A click opens the element large (시안 tab) instead of selecting it (요소 tab): shown on hover. */
		opens?: boolean;
		/** Its number is put on it by what holds it, as something to press. */
		numbered?: boolean;
		onpick: (id: string, e: MouseEvent) => void;
		onopen?: (id: string) => void;
	};
	let {
		el,
		item,
		inBasket,
		bucket,
		inherited = false,
		selected = false,
		active = false,
		mini = false,
		opens = false,
		numbered = true,
		onpick,
		onopen
	}: Props = $props();
	const studyLabel = $derived(studyBySlug.get(el.study)?.label.replace(/\s+/g, '') ?? el.study);
	const label = $derived(
		[
			`${el.handle} ${el.title}`,
			bucket ? `${bucketKo[bucket]}${inherited ? ` (시안 ${studyLabel}${objectMarker(studyLabel)} 따름)` : ''}` : unsortedKo,
			item.like === 1 ? '좋아요' : item.like === -1 ? '싫어요' : '',
			item.note?.trim() ? '메모 있음' : '',
			inBasket ? '요청에 담김' : ''
		]
			.filter(Boolean)
			.join(', ')
	);

	// Thumbnails are media kept out of git: only the browser asks for them.
	let mounted = $state(false);
	onMount(() => (mounted = true));
	let failed = $state(false);
	const like = $derived(item.like ?? 0);
	const corner: Record<string, string> = {
		landing: 'bg-bucket-landing',
		element: 'bg-bucket-element',
		drop: 'bg-bucket-drop',
		undecided: 'bg-bucket-undecided'
	};
</script>

{#snippet noted(place = '')}
	{#if item.note?.trim()}
		<span aria-hidden="true" class={cn('grid size-4 place-items-center rounded-sm bg-background/90 text-foreground', place)} data-noted
			><MessageSquare class="size-2.5" /></span
		>
	{/if}
{/snippet}

<!-- The role is a button or an option, both interactive; the check cannot read a role chosen at runtime. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class={cn(
		'group/tile relative block aspect-[16/10] overflow-hidden rounded-md bg-muted outline-none select-none',
		opens ? 'cursor-zoom-in' : 'cursor-pointer',
		'focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background',
		selected && 'ring-2 ring-brand ring-offset-2 ring-offset-background'
	)}
	style="scroll-margin: calc(var(--top-h, 112px) + 44px) 0 var(--sheet-h, 8px)"
	role={opens ? 'button' : 'option'}
	tabindex={opens || active ? 0 : -1}
	aria-selected={opens ? undefined : selected}
	aria-label={opens ? `크게 보기: ${label}` : label}
	title={inherited && bucket ? `시안 ${studyLabel}${objectMarker(studyLabel)} 따름` : undefined}
	data-tile={el.id}
	data-id={el.id}
	data-bucket={bucket ?? 'none'}
	data-inherited={inherited || undefined}
	onclick={(e) => onpick(el.id, e)}
	ondblclick={() => onopen?.(el.id)}
	onkeydown={(e) => {
		// A tile that opens is a button: Enter and Space open it (the 요소 tab's keys live on its grid).
		if (!opens || (e.key !== 'Enter' && e.key !== ' ')) return;
		e.preventDefault();
		(e.currentTarget as HTMLElement).click();
	}}
>
	{#if mounted && !failed}
		<!-- (the tile takes the press: one on a picture that then turns out to be missing would be lost in Safari) -->
		<img
			src={thumbOf(el, ROOT)}
			alt=""
			loading="lazy"
			decoding="async"
			draggable="false"
			class="pointer-events-none block size-full object-cover"
			onerror={() => (failed = true)}
		/>
	{/if}
	{#if bucket}
		<span
			aria-hidden="true"
			class={cn('absolute top-0 left-0', mini ? 'size-3' : 'size-4', corner[bucket], inherited && 'opacity-40')}
			style="clip-path: polygon(0 0, 100% 0, 0 100%)"
		></span>
	{/if}
	<span aria-hidden="true" class="absolute top-1 right-1 flex gap-0.5">
		<!-- (the number of a small one takes the whole of its bottom) -->
		{#if mini}{@render noted()}{/if}
		{#if inBasket}
			<span class="grid size-5 place-items-center rounded-sm bg-background/90 text-brand shadow-sm"><Send class="size-3" /></span>
		{/if}
		{#if like === 1}
			<span class="grid size-5 place-items-center rounded-sm bg-brand text-brand-foreground"><ThumbsUp class="size-3" /></span>
		{:else if like === -1}
			<span class="grid size-5 place-items-center rounded-sm bg-foreground text-background"><ThumbsDown class="size-3" /></span>
		{/if}
	</span>
	{#if numbered}
		<span
			aria-hidden="true"
			class="absolute bottom-1 left-1 rounded-sm bg-black/60 px-1 text-xs leading-4 font-medium whitespace-nowrap text-white tabular-nums"
			data-number>{el.handle}</span
		>
	{/if}
	{#if !mini}{@render noted('absolute right-1 bottom-1')}{/if}
	{#if opens}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition-opacity group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100"
			><span class="flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-[12px] font-medium text-foreground shadow-sm"
				><Maximize2 class="size-3.5" />크게 보기</span
			></span
		>
	{/if}
	{#if !mini}
		<span
			aria-hidden="true"
			class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 pt-5 pb-6 text-xs leading-tight text-white opacity-0 transition-opacity group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100"
			>{el.title}</span
		>
	{/if}
</div>
