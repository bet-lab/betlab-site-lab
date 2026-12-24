<script lang="ts">
	// On a phone, where another year begins in the list: a few storeys of the building the page opened with, as wide as
	// the window, and the year comes on in their windows once, as it comes into sight. The heading itself says the year
	// (Publications.svelte); this is a picture of it.
	import { onMount } from 'svelte';
	import { own, writes, YEAR } from './windows.js';

	let { year }: { year: number } = $props();

	/** windows across the band and down it, and where the year begins in it */
	const COLS = 27, ROWS = 9, AT = [2, 1] as const;
	/** the lit windows in a few hands, each of which comes on in its own moment */
	const HANDS = 6;
	const lit = $derived(
		Array.from({ length: HANDS }, (_, h) => {
			let d = '';
			for (let y = 0; y < YEAR.h; y++)
				for (let x = 0; x < YEAR.w; x++) if (writes(year, x, y) && Math.floor(own(x, y, year % 50) * HANDS) === h) d += `M${x + AT[0] + 0.16} ${y + AT[1] + 0.2}h.68v.6h-.68z`;
			return d;
		})
	);

	let box = $state<HTMLElement>();
	let on = $state(false);
	onMount(() => {
		if (!box) return;
		const sight = new IntersectionObserver(
			([x]) => {
				if (!x.isIntersecting) return;
				on = true;
				sight.disconnect();
			},
			{ rootMargin: '0px 0px -18% 0px' }
		);
		sight.observe(box);
		return () => sight.disconnect();
	});
</script>

<div class="band" class:on bind:this={box} data-sky="night" aria-hidden="true" style:--cols={COLS} style:--rows={ROWS}>
	<svg viewBox="0 0 {COLS} {ROWS}" preserveAspectRatio="none">
		{#each lit as d, i (i)}<path {d} style:--i={i} />{/each}
	</svg>
</div>

<style>
	.band {
		aspect-ratio: var(--cols) / calc(var(--rows) * 0.8);
		background-color: #141c27;
		background-image:
			linear-gradient(90deg, var(--bg) 16%, transparent 16% 84%, var(--bg) 84%),
			linear-gradient(var(--bg) 20%, transparent 20% 80%, var(--bg) 80%);
		background-size:
			calc(100% / var(--cols)) 100%,
			100% calc(100% / var(--rows));
	}
	:global(html:not([data-e1v4-theme='light'])) .band {
		mask-image: linear-gradient(transparent, #000 24% 76%, transparent);
	}
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	path {
		fill: #f2c583;
	}
	path:nth-child(3n) {
		fill: #f8ddb0;
	}
	path:nth-child(3n + 2) {
		fill: #e8ae67;
	}
	path {
		opacity: 0.8;
	}
	@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
		path {
			opacity: 0;
		}
		.on path {
			animation: lit 0.9s calc(0.08s + var(--i) * 0.13s) both;
		}
	}
	/* a lamp comes on a little brighter than it stays */
	@keyframes lit {
		0% {
			opacity: 0;
		}
		14%,
		40% {
			opacity: 1;
		}
		100% {
			opacity: 0.8;
		}
	}
</style>
