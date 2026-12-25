<script lang="ts">
	// A strip of one scene: its sky and its buildings as two layers, cropped so the buildings fill
	// the strip. As the strip scrolls past, the sky drifts a little behind the buildings. A scene whose
	// layers are not what its cards show has one whole picture here instead (scenes.ts `chosenPhoto`).
	// The addresses the server wrote (read from where the page stands) are made whole as the scripts take the strip, so
	// that a width chosen after the language changes (the same page at another depth), or a strip still waiting to come
	// near, is still found.
	import { pinned } from '#lib/people-kit/photos.js';
	import { fill } from './crop.js';
	import { chosenPhoto, media, type SceneId } from './scenes.js';

	let {
		id,
		sizes = '100vw',
		eager = false,
		class: cls = ''
	}: { id: SceneId; sizes?: string; eager?: boolean; class?: string } = $props();

	const strip = $derived(chosenPhoto[id]?.strip);
	/** back to front: how each layer is laid (the style below), and its file */
	const layers = $derived(strip ? [['fg', strip]] : [['sky', 'sky'], ['fg', 'fg']]);
</script>

<div class="band {cls}" aria-hidden="true" {@attach fill(id)}>
	{#each layers as [as, file] (file)}
		<img
			class={as}
			src={media(id, `${file}-1200.webp`)}
			srcset="{media(id, `${file}-1200.webp`)} 1200w, {media(id, `${file}-2336.webp`)} 2336w"
			{sizes}
			alt=""
			loading={eager ? 'eager' : 'lazy'}
			decoding="async"
			{@attach pinned}
		/>
	{/each}
</div>

<style>
	.band {
		position: relative;
		overflow: hidden;
		background: var(--sky);
		border-radius: 3px;
	}
	img {
		display: block;
		transition: transform 0.6s var(--ease);
	}
	.sky {
		transform: scale(1.1);
	}
	@supports (animation-timeline: view()) {
		.sky {
			animation: drift linear both;
			animation-timeline: view();
		}
	}
	@keyframes drift {
		from {
			transform: translateY(-4%) scale(1.1);
		}
		to {
			transform: translateY(4%) scale(1.1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sky {
			animation: none;
		}
	}
</style>
