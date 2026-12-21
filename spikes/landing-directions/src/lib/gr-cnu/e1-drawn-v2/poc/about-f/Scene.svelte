<script lang="ts">
	// A scene of the film: a shot held still in the frame while its lines pass over it like subtitles, one
	// screen each. On the wide screen the lines lie on the shot's dark side; on the phone the shot is a band
	// at the top and the lines pass under it on the dusk ground.
	import { onMount, type Snippet } from 'svelte';
	import Clip from './Clip.svelte';
	import type { Clip as Shot } from './media.js';

	let {
		clip,
		id,
		labelledby,
		side = 'l',
		eager = false,
		fade = true,
		band = 'mid',
		strong = false,
		children
	}: {
		clip: Shot;
		id: string;
		labelledby: string;
		/** the side of the shot the lines lie on */
		side?: 'l' | 'r';
		eager?: boolean;
		/** do the lines come in as they reach the screen (not the opening, read at once) */
		fade?: boolean;
		/** the height of the phone's band */
		band?: 'short' | 'mid';
		/** a bright shot: a deeper shade under the lines */
		strong?: boolean;
		children: Snippet;
	} = $props();

	let el: HTMLElement;
	let armed = $state(false);

	onMount(() => {
		if (!fade || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		armed = true;
		const io = new IntersectionObserver(
			(es) => {
				for (const e of es) {
					if (e.isIntersecting) {
						e.target.classList.add('on');
						io.unobserve(e.target);
					}
				}
			},
			{ rootMargin: '0px 0px -24% 0px' }
		);
		el.querySelectorAll('.beat').forEach((b) => io.observe(b));
		return () => io.disconnect();
	});
</script>

<section class="scene side-{side} band-{band}" class:armed class:strong {id} aria-labelledby={labelledby} bind:this={el}>
	<div class="stage">
		<Clip {clip} {eager} />
		<div class="scrim"></div>
	</div>
	<div class="beats">
		{@render children()}
	</div>
</section>
