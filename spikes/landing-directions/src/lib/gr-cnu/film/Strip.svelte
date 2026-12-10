<script lang="ts">
	// A band cut from the film's last scene, between the dark of the course and the paper of the
	// notices. It is the same two rows of windows at dusk and in the evening; the page going down
	// turns the lights on.
	import { photo } from './media.js';
	import { smooth } from './timeline.js';
	import { onframe, view } from './view.svelte.js';

	let band = $state<HTMLElement>();
	let lit = $state(0);

	$effect(() => {
		if (!band || view.reduced) return;
		const el = band;
		return onframe(() => {
			const box = el.getBoundingClientRect();
			const mid = (box.top + box.height / 2) / innerHeight;
			lit = smooth(0.86, 0.42, mid);
		});
	});
</script>

<figure class="strip" bind:this={band} style:--lit={view.reduced ? 1 : lit}>
	<img src={photo('sa')} alt="" width="2880" height="1234" loading="lazy" decoding="async" />
	<img class="lit" src={photo('sb')} alt="고친 건물의 두 층. 회백색 외벽에 짙은 틀의 창이 줄지어 있고, 저녁이 되어 창마다 불이 켜졌다." width="2880" height="1234" loading="lazy" decoding="async" />
</figure>

<style>
	.strip {
		position: relative;
		height: clamp(260px, 52vh, 560px);
		overflow: hidden;
		background: #4a5d7a;
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 46% 62%;
	}
	.lit {
		opacity: var(--lit);
	}
	@media (max-width: 899.98px) {
		.strip {
			height: clamp(200px, 34vh, 320px);
		}
		img {
			object-position: 30% 62%;
		}
	}
</style>
