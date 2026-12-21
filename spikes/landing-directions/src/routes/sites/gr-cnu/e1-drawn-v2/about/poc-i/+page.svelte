<script lang="ts">
	// 사업단 소개, read as the landing's lower sections read: the same head as every page under the landing,
	// then on the paper the aim beside the finished neighbourhood; on the dusk ground why the programme was set
	// up (the old neighbourhood under a pencil sheet, and how many of the region's homes are that old), the
	// three kinds of education it aims at, and the person it means to form; back on the paper, who teaches, and
	// where to read on. Little moves: blocks come in slowly the first time they are seen, and the pencil
	// lines in them are drawn.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import { ABOUT } from '#lib/gr-cnu/e1-drawn-v2/about/facts.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Vision from '#lib/gr-cnu/e1-drawn-v2/poc/about-i/Vision.svelte';
	import Why from '#lib/gr-cnu/e1-drawn-v2/poc/about-i/Why.svelte';
	import Teach from '#lib/gr-cnu/e1-drawn-v2/poc/about-i/Teach.svelte';
	import Person from '#lib/gr-cnu/e1-drawn-v2/poc/about-i/Person.svelte';
	import Faculty from '#lib/gr-cnu/e1-drawn-v2/poc/about-i/Faculty.svelte';
	import Next from '#lib/gr-cnu/e1-drawn-v2/poc/about-i/Next.svelte';
	import { tie } from '#lib/gr-cnu/e1-drawn-v2/poc/about-i/copy.js';
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={ABOUT.lead} />
</svelte:head>

<PageHead title={ABOUT.title} lead={tie(ABOUT.lead)} picture={{ src: walk('d/k0d.webp'), alt: REVEAL.alt, pos: '70% 50%' }} />

<div class="body tabs"><PartTabs /></div>

<Vision />

<div class="ai-night">
	<Why />
	<Teach />
	<Person />
</div>

<Faculty />
<Next />

<style>
	/* the dusk ground of the walk, for the three sections that tell why and how */
	.ai-night {
		background: var(--ground);
		color: var(--ink);
	}
	.ai-night :global(.under:hover) {
		text-decoration-color: var(--glow);
	}
	.ai-night :global(:focus-visible) {
		outline-color: var(--glow);
	}
	/* a block before it is first seen, and as it comes in */
	:global(.dr .ai-rv) {
		opacity: 0;
		transform: translateY(16px);
		transition:
			opacity 1100ms cubic-bezier(0.2, 0.7, 0.2, 1) var(--ai-delay, 0ms),
			transform 1100ms cubic-bezier(0.2, 0.7, 0.2, 1) var(--ai-delay, 0ms);
	}
	:global(.dr .ai-rv.ai-in) {
		opacity: 1;
		transform: none;
	}
</style>
