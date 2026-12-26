<script lang="ts">
	// A frame of the film as a picture on a page: the bare photograph, and over it the frame with its
	// reading laid on, which comes in behind the area's line as it rises, the way colour arrives on the
	// film. `when` says what starts it: 'now' as soon as the frame is on the page (a frame that has
	// just been chosen), 'view' the first time most of it is in view. Without motion the colour is
	// simply there.
	import type { Attachment } from 'svelte/attachments';
	import { getSite, media } from './context.js';
	import { GLOW, inkOf, photo, scenes, still } from './film/index.js';
	import type { SceneId } from './film/types.js';
	import { look } from './tone.svelte.js';

	let {
		id,
		when = 'view',
		eager = false,
		delay = 0,
		at
	}: {
		id: SceneId;
		when?: 'now' | 'view';
		eager?: boolean;
		delay?: number;
		/** Which part of the picture a box of another shape shows (0..1), where that is not what the frame itself is about. */
		at?: readonly [number, number];
	} = $props();

	let lit = $state(false);
	const focus = $derived(at ?? scenes[id].focus);
	const site = getSite();
	/** The picture, bare and with its reading. A trial version (TRIALS) may have pictures of its own, and the page is written
	 *  out without the query: a new pair once the browser has read it, so both are named again. */
	const pics = $derived.by(() => {
		void site.search;
		return { bare: media(photo(id)), read: media(still(id)) };
	});

	const start: Attachment<HTMLElement> = (el) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			lit = true;
			return;
		}
		if (when === 'now' || !('IntersectionObserver' in window)) {
			// The next frame, so the frame is laid out bare before the colour starts to come in.
			const raf = requestAnimationFrame(() => requestAnimationFrame(() => (lit = true)));
			return () => cancelAnimationFrame(raf);
		}
		const io = new IntersectionObserver(
			(seen) => {
				if (seen.some((e) => e.isIntersecting)) {
					lit = true;
					io.disconnect();
				}
			},
			{ threshold: 0.5 }
		);
		io.observe(el);
		return () => io.disconnect();
	};
</script>

<span
	class="frame"
	class:lit
	style:--ink={inkOf(id)}
	style:--at="{delay}s"
	style:--pos="{focus[0] * 100}% {focus[1] * 100}%"
	{@attach start}
>
	<img class="bare" src={pics.bare} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
	<img class="read" src={pics.read} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
	{#if look.tone === 'b' && GLOW[id] > 0}
		<!-- look b: the coloured thing's light, spilled round it — what the reading adds to the bare
		     photograph, blurred and laid on as light (e2.css) -->
		<span class="read glow" aria-hidden="true">
			<img src={pics.bare} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
			<img src={pics.read} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
			<img src={pics.read} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
		</span>
	{/if}
	<span class="sweep" aria-hidden="true"></span>
</span>

<style>
	.frame {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--film-2);
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--pos);
	}
	.read {
		clip-path: inset(100% 0 0 0);
		transition: clip-path 1.4s var(--ease) var(--at);
	}
	.sweep {
		position: absolute;
		inset: 0;
		border-top: 1.5px solid var(--ink);
		box-shadow: 0 -10px 24px -14px var(--ink);
		translate: 0 100%;
		opacity: 0;
		pointer-events: none;
		transition: translate 1.4s var(--ease) var(--at);
	}
	.lit .read {
		clip-path: inset(0 0 0 0);
	}
	.lit .sweep {
		translate: 0 0;
		animation: brink 1.4s var(--ease) var(--at) both;
	}
	@keyframes brink {
		0% {
			opacity: 0;
		}
		12%,
		70% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.read,
		.sweep {
			transition: none;
		}
		.lit .sweep {
			animation: none;
		}
	}
</style>
