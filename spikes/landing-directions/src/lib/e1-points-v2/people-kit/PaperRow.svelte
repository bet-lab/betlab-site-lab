<script lang="ts">
	// One publication on a profile: the site's own row (the signs of its research areas, the title, a
	// link where there is a DOI, the authors, where it appeared under the title), set so no line breaks
	// where the meaning does not: an author's name stays whole, and so do the year with its volume and
	// pages, a conference's place, and a journal's or a conference's name wherever the column can hold
	// it (only a name longer than the column breaks inside).
	import { topics, topicsOf } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from '../AreaMark.svelte';
	import { authorNames, venueUnits } from './words.js';

	let { work }: { work: Work } = $props();

	const areas = $derived(topicsOf(work));
	const names = $derived(areas.map((id) => topics.find((x) => x.id === id)?.name).join(', '));
	const authors = $derived(authorNames(work.authors));
	const venue = $derived(venueUnits(work.venue));
</script>

<li lang="en">
	{#if areas.length}
		<span class="areas" role="img" aria-label={names}>
			{#each areas as id (id)}
				<AreaMark area={id} />
			{/each}
		</span>
	{/if}
	<div class="what">
		{#if work.doi}
			<a class="title" href="https://doi.org/{work.doi}" rel="external">{work.title}</a>
		{:else}
			<span class="title">{work.title}</span>
		{/if}
		<p class="by">
			{#each authors as a, i (i)}{i ? ' ' : ''}<span class="nw">{a}</span>{/each}
		</p>
		<p class="in">
			{#each venue as v, i (i)}{i ? ' ' : ''}<span class={['unit', { nw: v.keep }]}>{v.text}</span>{/each}
		</p>
	</div>
</li>

<style>
	li {
		display: grid;
		grid-template-columns: 33px minmax(0, 1fr);
		gap: 8px 20px;
		padding: 20px 0;
	}
	.areas {
		display: grid;
		align-content: start;
		gap: 8px;
		padding-top: 3px;
	}
	.areas :global(.mark) {
		width: 33px;
		height: 22px;
	}
	.what {
		grid-column: 2;
	}
	.title {
		display: block;
		max-width: 62ch;
		font-size: 18px;
		line-height: 1.38;
		font-weight: 480;
		letter-spacing: -0.006em;
		text-wrap: balance;
	}
	a.title {
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	a.title:hover {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	.by,
	.in {
		font-size: 14.5px;
		line-height: 1.5;
	}
	.by {
		margin-top: 6px;
		color: var(--ink-3);
		text-wrap: balance;
	}
	.in {
		margin-top: 8px;
		color: var(--ink-2);
	}
	.unit {
		display: inline-block;
		text-wrap: balance;
	}
	.nw {
		white-space: nowrap;
	}
	@media (max-width: 900px) {
		li {
			grid-template-columns: 1fr;
		}
		.areas {
			grid-auto-flow: column;
			justify-content: start;
			gap: 10px;
			padding-top: 0;
		}
		.what {
			grid-column: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		a.title {
			transition: none;
		}
	}
</style>
