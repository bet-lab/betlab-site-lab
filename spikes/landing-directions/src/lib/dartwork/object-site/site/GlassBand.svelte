<script lang="ts">
	// A wide band of a work's or a product's plate, around its glass and the beam, which fades into
	// the wall above and the floor below (as the plate under a page's title does). It shows the plate
	// from 14 % of its height down, so the tallest glass (the towers, the building) keeps its top.
	import type { GlassSet } from '../media.js';
	import GlassPicture from './GlassPicture.svelte';

	let { set, slug, eager = false }: { set: GlassSet; slug: string; eager?: boolean } = $props();
</script>

<div class="band"><GlassPicture {set} {slug} sizes="100vw" {eager} /></div>

<style>
	.band {
		--pos: 50% 89%;
		aspect-ratio: 2.1;
		-webkit-mask-image: linear-gradient(to bottom, transparent, #000 12%, #000 86%, transparent);
		mask-image: linear-gradient(to bottom, transparent, #000 12%, #000 86%, transparent);
	}
	@media (max-width: 859.98px) {
		.band {
			--pos: 50% 70%;
			aspect-ratio: 1.25;
		}
	}
</style>
