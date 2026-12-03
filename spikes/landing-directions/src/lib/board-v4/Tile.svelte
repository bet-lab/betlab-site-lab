<script lang="ts">
	// One element as a thumbnail with tidy marks: handle chip (bottom left), bucket corner (top
	// left, one colour per bucket), rating and basket (top right), note dot (bottom right).
	// The title shows on hover and keyboard focus.
	import { onMount } from 'svelte';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import Send from '@lucide/svelte/icons/send';
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import { cn } from '#lib/utils.js';
	import { thumbOf, type BoardEl } from '../board/studies.js';
	import type { ItemState } from '../board/types.js';
	import { ROOT, describe } from '../board-v2/model.js';

	type Props = {
		el: BoardEl;
		item: ItemState;
		inBasket: boolean;
		selected?: boolean;
		active?: boolean;
		mini?: boolean;
		onpick: (id: string, e: MouseEvent) => void;
		onopen?: (id: string) => void;
	};
	let { el, item, inBasket, selected = false, active = false, mini = false, onpick, onopen }: Props =
		$props();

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

<div
	class={cn(
		'group/tile relative block aspect-[16/10] cursor-pointer overflow-hidden rounded-md bg-muted outline-none select-none',
		'focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background',
		selected && 'ring-2 ring-brand ring-offset-2 ring-offset-background'
	)}
	style="scroll-margin: calc(var(--top-h, 112px) + 44px) 0 var(--sheet-h, 8px)"
	role="option"
	tabindex={active ? 0 : -1}
	aria-selected={selected}
	aria-label={describe(el, item, inBasket)}
	data-tile={el.id}
	onclick={(e) => onpick(el.id, e)}
	ondblclick={() => onopen?.(el.id)}
	onkeydown={() => {}}
>
	{#if mounted && !failed}
		<img
			src={thumbOf(el, ROOT)}
			alt=""
			loading="lazy"
			decoding="async"
			draggable="false"
			class="block size-full object-cover"
			onerror={() => (failed = true)}
		/>
	{/if}
	{#if item.bucket}
		<span
			aria-hidden="true"
			class={cn('absolute top-0 left-0', mini ? 'size-3' : 'size-4', corner[item.bucket])}
			style="clip-path: polygon(0 0, 100% 0, 0 100%)"
		></span>
	{/if}
	<span aria-hidden="true" class="absolute top-1 right-1 flex gap-0.5">
		{#if inBasket}
			<span class="grid size-5 place-items-center rounded-sm bg-background/90 text-brand shadow-sm"><Send class="size-3" /></span>
		{/if}
		{#if like === 1}
			<span class="grid size-5 place-items-center rounded-sm bg-brand text-brand-foreground"><ThumbsUp class="size-3" /></span>
		{:else if like === -1}
			<span class="grid size-5 place-items-center rounded-sm bg-foreground text-background"><ThumbsDown class="size-3" /></span>
		{/if}
	</span>
	<span
		aria-hidden="true"
		class={cn(
			'absolute bottom-1 left-1 rounded-sm bg-black/60 px-1 font-medium text-white tabular-nums',
			mini ? 'text-[9px] leading-3' : 'text-[11px] leading-4'
		)}>{el.handle}</span
	>
	{#if item.note?.trim()}
		<span aria-hidden="true" class="absolute right-1 bottom-1 grid size-4 place-items-center rounded-sm bg-background/90 text-foreground"
			><MessageSquare class="size-2.5" /></span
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
