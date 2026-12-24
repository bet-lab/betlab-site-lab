<script lang="ts">
	// One picture of the stream. It fills the box it is put in (cover), or stands at its own shape
	// (natural). A picture that will not load leaves the box's paper behind it; a new picture tries again.
	// A picture that comes in two sizes is fetched in the one its place needs: `sizes` says how wide it is
	// drawn there. When it is fetched, and in which size, is said before its address: Safari takes them in turn.
	import { smallOf, srcOf, type Photo } from './feed.js';
	import { SMALL } from './pictures.js';

	let {
		photo,
		eager = false,
		natural = false,
		sizes
	}: { photo: Photo; eager?: boolean; natural?: boolean; sizes: string } = $props();

	const src = $derived(srcOf(photo));
	const small = $derived(smallOf(photo));
	let failed = $state('');
</script>

{#if failed !== src}
	<img
		class:natural
		loading={eager ? 'eager' : 'lazy'}
		decoding="async"
		sizes={small && sizes}
		srcset={small && `${small} ${SMALL}w, ${src} ${photo.width}w`}
		{src}
		alt={photo.alt}
		width={Math.round(1200 * Math.min(1, photo.ratio))}
		height={Math.round(1200 / Math.max(1, photo.ratio))}
		style:aspect-ratio={natural ? photo.ratio : undefined}
		style:object-position={photo.pos ?? '50% 50%'}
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
