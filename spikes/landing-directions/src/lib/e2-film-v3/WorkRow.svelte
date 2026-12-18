<script lang="ts">
	// One publication in a list: its title (a link to the paper where there is a DOI), its authors,
	// and where it appeared, as the lab's record words it.
	import type { Work } from '#lib/site/works.js';
	import Held from './Held.svelte';
	import { venueParts } from './lines.js';

	let { work }: { work: Work } = $props();
	const venue = $derived(venueParts(work.venue));
</script>

<li lang="en">
	<div>
		{#if work.doi}
			<a class="title" href="https://doi.org/{work.doi}" rel="external"><Held text={work.title} /></a>
		{:else}
			<span class="title"><Held text={work.title} /></span>
		{/if}
		<p class="by">{work.authors}</p>
	</div>
	<p class="in">{venue[0]}<span class="held">{venue[1]}</span></p>
</li>

<style>
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 20em);
		gap: 6px 48px;
		padding: 17px 0 18px;
	}
	.title {
		display: inline;
		font-size: 17.5px;
		line-height: 1.36;
		font-weight: 470;
		letter-spacing: -0.004em;
		text-wrap: pretty;
	}
	a.title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in oklch, currentColor 26%, transparent);
		transition: text-decoration-color 0.18s var(--ease);
	}
	a.title:hover,
	a.title:focus-visible {
		text-decoration-color: var(--accent);
	}
	.by {
		margin-top: 4px;
		font-size: 14.5px;
		line-height: 1.45;
		color: var(--ink-2);
	}
	.in {
		font-size: 14.5px;
		line-height: 1.45;
		color: var(--ink-2);
		padding-top: 3px;
	}
	/* The year and what follows it stay on one line. */
	.held {
		white-space: nowrap;
	}
	@media (max-width: 900px) {
		li {
			grid-template-columns: 1fr;
			padding: 15px 0 16px;
		}
		.in {
			padding-top: 0;
		}
	}
</style>
