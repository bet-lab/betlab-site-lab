<script lang="ts">
	// One thing pinned to the wall: the photograph of it, cut to its outline, held by a pin or two strips of
	// tape, and the short tag that names it. Without its file it keeps its place as a bare sheet.
	import { THINGS, type Thing } from './copy.js';
	import { SIZE, src } from './media.js';

	let {
		thing,
		fix = 'pin',
		lamp = false,
		tag = true,
		label,
		eager = false,
		decorative = false
	}: {
		thing: Thing;
		fix?: 'pin' | 'tape' | 'none';
		lamp?: boolean;
		tag?: boolean;
		/** words before the tag (a part's number) */
		label?: string;
		eager?: boolean;
		/** the thing stands inside a link that names it */
		decorative?: boolean;
	} = $props();

	let lost = $state(false);
	const [w, h] = $derived(SIZE[thing]);
</script>

<figure class="thing">
	{#if lost}
		<span class="bare" style:aspect-ratio="{w} / {h}"></span>
	{:else}
		<img
			src={src(thing)}
			alt={decorative ? '' : THINGS[thing].alt}
			width={w}
			height={h}
			loading={eager ? 'eager' : 'lazy'}
			decoding="async"
			onerror={() => (lost = true)}
		/>
	{/if}
	{#if fix === 'pin'}<span class="pin top" class:lamp></span>{:else if fix === 'tape'}<span class="tape tl"></span><span
			class="tape tr"
		></span>{/if}
	{#if tag}<figcaption class="tag">{#if label}<span class="lab">{label}</span>{/if}{THINGS[thing].tag}</figcaption>{/if}
</figure>

<style>
	.thing {
		position: relative;
		margin: 0;
	}
	img,
	.bare {
		display: block;
		width: 100%;
		height: auto;
	}
	img {
		filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.3)) drop-shadow(0 12px 14px rgb(0 0 0 / 0.42));
	}
	.bare {
		background: var(--sheet);
		box-shadow: var(--shadow);
	}
	/* the pin and the tape sit on the paper, a little inside the cut-out's clear margin */
	.pin.top {
		top: 5%;
	}
	.tape.tl {
		top: 2%;
		left: -2%;
	}
	.tape.tr {
		top: 2%;
		right: -2%;
	}
	figcaption {
		position: absolute;
		left: 7%;
		bottom: -4px;
		rotate: -1.5deg;
		z-index: 3;
	}
	.lab {
		color: var(--lamp-deep);
		font-variant-numeric: tabular-nums;
		margin-right: 6px;
	}
</style>
