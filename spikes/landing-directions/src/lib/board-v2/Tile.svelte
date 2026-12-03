<script lang="ts">
	// One element as a thumbnail with quiet marks: its handle, a filled corner in its bucket's
	// colour, like/dislike, a dot for a note, and a mark when it is in the request basket. The
	// title shows on hover and focus. Selection is shown with a uniform outline.
	import { onMount } from 'svelte';
	import { thumbOf, type BoardEl } from '../board/studies.js';
	import type { ItemState } from '../board/types.js';
	import { ROOT, describe } from './model.js';

	type Props = {
		el: BoardEl;
		item: ItemState;
		inBasket: boolean;
		selected?: boolean;
		/** The tile that takes keyboard focus (roving tabindex). */
		active?: boolean;
		/** Smaller marks, for the filmstrip. */
		mini?: boolean;
		onpick: (id: string, e: MouseEvent) => void;
		onopen?: (id: string) => void;
	};
	let {
		el,
		item,
		inBasket,
		selected = false,
		active = false,
		mini = false,
		onpick,
		onopen
	}: Props = $props();

	// Thumbnails are media kept out of git: only the browser asks for them (see board/Thumb.svelte).
	let mounted = $state(false);
	onMount(() => (mounted = true));
	let failed = $state(false);
	const like = $derived(item.like ?? 0);
</script>

<div
	class="tile"
	class:mini
	class:selected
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
			onerror={() => (failed = true)}
		/>
	{/if}
	{#if item.bucket}<span class="corner b-{item.bucket}" aria-hidden="true"></span>{/if}
	<span class="marks" aria-hidden="true">
		{#if inBasket}<span class="m basket">담</span>{/if}
		{#if like === 1}<span class="m up">+</span>{/if}
		{#if like === -1}<span class="m down">−</span>{/if}
	</span>
	<span class="handle" aria-hidden="true">{el.handle}</span>
	{#if item.note?.trim()}<span class="dot" aria-hidden="true"></span>{/if}
	{#if !mini}<span class="title" aria-hidden="true">{el.title}</span>{/if}
</div>

<style>
	.tile {
		position: relative;
		display: block;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		background: var(--tint);
		border-radius: 4px;
		cursor: pointer;
		outline: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
		scroll-margin: calc(var(--top-h, 120px) + 8px) 0 var(--sheet-h, 8px);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.selected {
		box-shadow:
			0 0 0 2px var(--surface),
			0 0 0 5px var(--accent);
	}
	.tile:focus-visible {
		box-shadow:
			0 0 0 2px var(--surface),
			0 0 0 5px var(--focus);
	}
	.tile.selected:focus-visible {
		box-shadow:
			0 0 0 2px var(--surface),
			0 0 0 5px var(--accent),
			0 0 0 7px var(--focus);
	}
	/* Bucket: a filled corner, one colour per bucket. */
	.corner {
		position: absolute;
		top: 0;
		left: 0;
		width: 18px;
		height: 18px;
		clip-path: polygon(0 0, 100% 0, 0 100%);
	}
	.mini .corner {
		width: 12px;
		height: 12px;
	}
	.b-landing {
		background: var(--b-landing);
	}
	.b-element {
		background: var(--b-element);
	}
	.b-drop {
		background: var(--b-drop);
	}
	.b-undecided {
		background: var(--b-undecided);
	}
	.marks {
		position: absolute;
		top: 4px;
		right: 4px;
		display: flex;
		gap: 3px;
	}
	.m {
		display: grid;
		place-items: center;
		min-width: 16px;
		height: 16px;
		padding: 0 3px;
		box-sizing: border-box;
		font-size: 11px;
		font-weight: 600;
		line-height: 1;
		border-radius: 3px;
	}
	.mini .m {
		min-width: 12px;
		height: 12px;
		font-size: 9px;
		padding: 0 2px;
	}
	.up {
		color: #fff;
		background: var(--accent);
	}
	.down {
		color: #fff;
		background: var(--ink);
	}
	.basket {
		color: var(--accent-strong);
		background: var(--accent-tint);
	}
	.handle {
		position: absolute;
		left: 4px;
		bottom: 4px;
		padding: 1px 4px;
		font-size: 11px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		color: #fff;
		background: rgb(0 0 0 / 0.58);
		border-radius: 3px;
	}
	.mini .handle {
		font-size: 9px;
		padding: 0 3px;
		left: 2px;
		bottom: 2px;
	}
	.dot {
		position: absolute;
		right: 6px;
		bottom: 6px;
		width: 7px;
		height: 7px;
		background: #fff;
		border: 1.5px solid var(--ink);
		border-radius: 50%;
	}
	.title {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 18px 6px 22px;
		font-size: 12px;
		line-height: 1.3;
		color: #fff;
		background: linear-gradient(rgb(0 0 0 / 0), rgb(0 0 0 / 0.72));
		opacity: 0;
		transition: opacity 0.12s;
		pointer-events: none;
	}
	.tile:focus-visible .title {
		opacity: 1;
	}
	@media (hover: hover) {
		.tile:hover .title {
			opacity: 1;
		}
	}
</style>
