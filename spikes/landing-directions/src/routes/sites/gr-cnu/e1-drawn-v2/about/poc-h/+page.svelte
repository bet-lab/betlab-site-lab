<script lang="ts">
	// 사업단 소개 as the walk's last steps: the landing ends on the studio window at dusk; this page opens on that
	// window and walks on — over the old neighbourhood to why the programme was set up, into the three kinds of
	// teaching it aims at, and back over the neighbourhood once it is mended, where the person it raises is
	// named — then, on the same dusk ground, the people who teach and the pages that follow.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { ABOUT } from '#lib/gr-cnu/e1-drawn-v2/about/facts.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';
	import Walk from '#lib/gr-cnu/e1-drawn-v2/poc/about-h/Walk.svelte';
	import Still from '#lib/gr-cnu/e1-drawn-v2/poc/about-h/Still.svelte';
	import Faculty from '#lib/gr-cnu/e1-drawn-v2/poc/about-h/Faculty.svelte';

	$effect(() => watch());
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={ABOUT.lead} />
</svelte:head>

<div class="dusk">
	<div class="tabs"><PartTabs /></div>
	{#if view.reduced}
		<Still />
	{:else}
		<Walk />
	{/if}
	<Faculty />
</div>

<style>
	.dusk {
		background: var(--ground);
		color: var(--ink);
	}
	/* the part's tabs on the dusk ground rather than the paper: the same row in the ground's light ink */
	.tabs {
		--paper-ink: var(--ink);
		--paper-ink-3: var(--ink-3);
		--paper-rule: var(--rule);
		--lamp-deep: var(--glow);
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		padding: var(--head-h) var(--pad) 0;
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
		border-bottom-color: transparent;
	}
</style>
