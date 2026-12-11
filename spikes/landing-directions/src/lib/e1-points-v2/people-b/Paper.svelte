<script lang="ts">
	// One publication on a person's page: the signs of its research areas, the title (a link to the
	// paper where there is a DOI), the authors with this person's name in full ink, and where it
	// appeared. Set like the site's publication rows, with the ends of lines kept whole.
	import { topics, topicsOf } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from '../AreaMark.svelte';
	import { authorUnits, tie, venueParts } from './words.js';

	let { work, byline }: { work: Work; byline: string } = $props();

	const areas = $derived(topicsOf(work));
	const names = $derived(areas.map((id) => topics.find((x) => x.id === id)?.name).join(', '));
	const title = $derived(tie(work.title));
	const venue = $derived(venueParts(work.venue));
	const authors = $derived(authorUnits(work.authors));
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
			<a class="title" href="https://doi.org/{work.doi}" rel="external">{title[0]}<span class="unit">{title[1]}</span></a>
		{:else}
			<span class="title">{title[0]}<span class="unit">{title[1]}</span></span>
		{/if}
		<p class="by">
			{#each authors as a, i (i)}{i ? ', ' : ''}<span class={['unit', { me: a === byline }]}>{a}</span>{/each}
		</p>
		<p class="in">{venue[0]}<span class="unit">{venue[1]}</span></p>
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
	.unit {
		white-space: nowrap;
	}
	.title {
		display: block;
		max-width: 62ch;
		font-size: 18px;
		line-height: 1.38;
		font-weight: 480;
		letter-spacing: -0.006em;
		text-wrap: pretty;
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
	.by {
		margin-top: 6px;
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-3);
		text-wrap: pretty;
	}
	/* the person whose page this is, among the authors */
	.me {
		color: var(--ink-2);
	}
	.in {
		margin-top: 2px;
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-2);
		text-wrap: pretty;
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
</style>
