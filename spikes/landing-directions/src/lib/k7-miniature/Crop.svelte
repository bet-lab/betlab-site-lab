<script lang="ts">
	// A window onto one part of a plate: the whole photograph is placed behind a box so that only
	// `view` shows. With `over`, a second photograph of the same plate lies on top and fades in
	// when `on` is set (the same model with its lights on).
	import { media } from './media.js';
	import type { Box } from './plate.js';

	let {
		src,
		over,
		on = false,
		plate,
		view,
		alt,
		eager = false
	}: {
		src: string;
		over?: string;
		on?: boolean;
		plate: { w: number; h: number };
		view: Box;
		alt: string;
		eager?: boolean;
	} = $props();

	const bw = $derived(view[2] - view[0]);
	const bh = $derived(view[3] - view[1]);
	const left = $derived(`${(-view[0] / bw) * 100}%`);
	const top = $derived(`${(-view[1] / bh) * 100}%`);
	const width = $derived(`${(plate.w / bw) * 100}%`);
</script>

<div class="crop" style:aspect-ratio={bw / bh}>
	<img
		src={media(src)}
		{alt}
		width={plate.w}
		height={plate.h}
		loading={eager ? 'eager' : 'lazy'}
		decoding="async"
		style:left
		style:top
		style:width
	/>
	{#if over}
		<img
			class="over"
			class:on
			src={media(over)}
			alt=""
			width={plate.w}
			height={plate.h}
			loading="lazy"
			decoding="async"
			style:left
			style:top
			style:width
		/>
	{/if}
</div>

<style>
	.crop {
		position: relative;
		overflow: hidden;
		width: 100%;
	}
	img {
		position: absolute;
		max-width: none;
		height: auto;
	}
	.over {
		opacity: 0;
		transition: opacity 1.4s cubic-bezier(0.3, 0, 0.2, 1) 0.25s;
	}
	.over.on {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.over {
			transition: none;
		}
	}
</style>
