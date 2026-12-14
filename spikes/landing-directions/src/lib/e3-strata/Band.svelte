<script lang="ts">
	// A strip of one scene: its sky and its buildings as two layers, cropped so the buildings fill
	// the strip. As the strip scrolls past, the sky drifts a little behind the buildings.
	// With `whole`, the addresses the server wrote (read from where the page stands) are made whole as the scripts
	// take the strip, so that a width chosen after the language changes (the same page at another depth) is still found.
	import { pinned } from '#lib/people-kit/photos.js';
	import { fill } from './crop.js';
	import { media, type SceneId } from './scenes.js';

	let {
		id,
		sizes = '100vw',
		eager = false,
		whole = false,
		class: cls = ''
	}: { id: SceneId; sizes?: string; eager?: boolean; whole?: boolean; class?: string } = $props();

	const set = (kind: 'sky' | 'fg') =>
		`${media(`${id}-${kind}-1200.webp`)} 1200w, ${media(`${id}-${kind}-2336.webp`)} 2336w`;
</script>

<div class="band {cls}" aria-hidden="true" {@attach fill(id)}>
	<img
		class="sky"
		src={media(`${id}-sky-1200.webp`)}
		srcset={set('sky')}
		{sizes}
		alt=""
		loading={eager ? 'eager' : 'lazy'}
		decoding="async"
		{@attach whole && pinned}
	/>
	<img
		class="fg"
		src={media(`${id}-fg-1200.webp`)}
		srcset={set('fg')}
		{sizes}
		alt=""
		loading={eager ? 'eager' : 'lazy'}
		decoding="async"
		{@attach whole && pinned}
	/>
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
