<script lang="ts">
	// One picture of the stream. It fills the box it is put in (cover), or stands at its own shape
	// (natural). A picture that will not load leaves the box's paper behind it; a new picture tries again.
	import { srcOf, type Photo } from './feed.js';

	let {
		photo,
		eager = false,
		natural = false,
		pos = '50% 50%'
	}: { photo: Photo; eager?: boolean; natural?: boolean; pos?: string } = $props();

	const src = $derived(srcOf(photo));
	let failed = $state('');
</script>

{#if failed !== src}
	<img
		class:natural
		{src}
		alt={photo.alt}
		width={Math.round(1200 * Math.min(1, photo.ratio))}
		height={Math.round(1200 / Math.max(1, photo.ratio))}
		style:aspect-ratio={natural ? photo.ratio : undefined}
		style:object-position={pos}
		loading={eager ? 'eager' : 'lazy'}
		decoding="async"
		onerror={() => (failed = src)}
	/>
{/if}

<style>
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	img.natural {
		height: auto;
	}
</style>
