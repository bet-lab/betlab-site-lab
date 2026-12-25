<script lang="ts">
	// The frame of the three pages under Contact: one picture behind them (Scene.svelte), which stays while the page over
	// it changes. The page of the two ways takes the whole first window for it, a way's own page its head.
	import type { Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { ways } from '#lib/site/copy.js';
	import { getSite } from '../context.js';
	import { setPorch } from './ask.svelte.js';
	import Scene from './Scene.svelte';

	let { children }: { children: Snippet } = $props();

	const site = getSite();
	setPorch();
	/** the way whose page is open (none: the page of the two) */
	const here = $derived(ways.find((w) => site.path.startsWith(w.path))?.id ?? null);
	const narrow = new MediaQuery('(max-width: 700px)', false), middling = new MediaQuery('(max-width: 1180px)', false);
</script>

<div class="porch" class:one={here} data-porch-frame>
	<div class="clip">
		<div class="sheet"><Scene {here} phone={narrow.current} mid={middling.current} /></div>
	</div>
	{@render children()}
</div>

<style>
	.porch {
		--stage: max(100svh, 700px);
		/* The page of the two ways. The picture's left edge and how much of it the window shows (units), and the ground its
		   words need under the doors: the picture reads these (Scene.svelte). Then what they make of a window: a unit of
		   the picture at the glass, and the ground's line under the doors (view.ts `whole` says the same) */
		--x: 62;
		--span: 686;
		--low: 256px;
		--u: max(0.6px, min(100cqw / var(--span), (100cqh - 194px - var(--low)) / 231));
		--foot: max(194px + 231 * var(--u), min(70cqh, 100cqh - var(--low), 364px + 231 * var(--u)));
		--one: clamp(440px, 64svh, 760px);
		position: relative;
	}
	.clip {
		position: absolute;
		inset: 0 0 auto;
		height: var(--stage);
		overflow: hidden;
		background: #060d16;
	}
	.one .clip {
		height: var(--one);
	}
	/* (it ends in the page's own dark, without a line; on a light page a way's picture has its edge) */
	.porch:not(.one) .clip,
	:global(html[data-e1v4-theme='dark']) .clip {
		mask-image: linear-gradient(#000 calc(100% - 84px), transparent);
	}
	.sheet {
		position: absolute;
		inset: 0 0 auto;
		height: var(--stage);
		container-type: size;
	}
	.porch:not(.one) {
		background: #060d16;
	}
	.porch :global(.thin) {
		mask-image: linear-gradient(180deg, rgb(0 0 0 / calc(1 - var(--k))) var(--y), rgb(0 0 0 / calc(1 - 0.62 * var(--k))) calc(var(--y) + 22px), #000 calc(var(--y) + 44px));
	}
	/* (in a middling window the hall's ends stand outside it) */
	@media (max-width: 1180px) {
		.porch {
			--x: 100;
			--span: 640;
		}
	}
	/* (and in a narrower one what is said of a way takes more lines) */
	@media (max-width: 880px) {
		.porch {
			--low: 312px;
		}
	}
	@media (max-width: 780px) {
		.porch {
			--low: 344px;
		}
	}
	@media (max-width: 700px) {
		.porch {
			--stage: max(100svh, 860px);
			--one: clamp(470px, 68svh, 640px);
		}
		/* (the photograph that stands in for the picture shows both doors at once: the second needs no part of its own, and the
		   first keeps the photograph's height) */
		:global(html:not([data-e1v4-theme])) .porch :global(.students .view),
		.porch:has(:global(.bare)) :global(.students .view) {
			height: 270px;
		}
		:global(html:not([data-e1v4-theme])) .porch :global(.collaboration .view),
		.porch:has(:global(.bare)) :global(.collaboration .view) {
			height: 0;
		}
	}
</style>
