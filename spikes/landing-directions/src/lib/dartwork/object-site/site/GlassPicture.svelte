<script lang="ts">
	// The glass of one work or product. It fills the box it is put in, which decides how much of the
	// plate shows (`--pos` moves the plate inside the box; the beam is at 73 % of the plate's height).
	import { glassSrc, glassSrcset, type GlassSet } from '../media.js';
	import { GLASS_ALT } from './copy.js';

	let {
		set,
		slug,
		sizes,
		eager = false
	}: { set: GlassSet; slug: string; sizes: string; eager?: boolean } = $props();
</script>

<img
	src={glassSrc(set, slug, 1912)}
	srcset={glassSrcset(set, slug)}
	{sizes}
	alt={GLASS_ALT[set][slug] ?? ''}
	width="2864"
	height="1618"
	loading={eager ? 'eager' : 'lazy'}
	decoding="async"
/>

<style>
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--pos, 50% 50%);
	}
</style>
