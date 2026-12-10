<script lang="ts">
	// One publication in a list: the signs of the research areas it belongs to, its title (a link to
	// the paper where there is a DOI), its authors, and where it appeared, as the lab's record words
	// it. `lit` is the area being looked at: its sign takes the light in every row that has it.
	import { topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from './AreaMark.svelte';

	let { work, lit = null, stack = false }: { work: Work; lit?: TopicId | null; stack?: boolean } = $props();

	const areas = $derived(topicsOf(work));
	const names = $derived(areas.map((id) => topics.find((x) => x.id === id)?.name).join(', '));
</script>

<li lang="en" class:stack>
	{#if areas.length}
		<span class="areas" role="img" aria-label={names}>
			{#each areas as id (id)}
				<AreaMark area={id} lit={lit === id} />
			{/each}
		</span>
	{/if}
	<div class="what">
		{#if work.doi}
			<a class="title" href="https://doi.org/{work.doi}" rel="external">{work.title}</a>
		{:else}
			<span class="title">{work.title}</span>
		{/if}
		<p class="by">{work.authors}</p>
	</div>
	<p class="in">{work.venue}</p>
</li>

<style>
	li {
		display: grid;
		grid-template-columns: 33px minmax(0, 1fr) minmax(0, 300px);
		gap: 8px 20px;
		padding: 20px 0;
	}
	.areas {
		grid-column: 1;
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
	.in {
		grid-column: 3;
		padding-left: 26px;
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	/* where the list is one of two side by side: the place it appeared goes under the title */
	.stack {
		grid-template-columns: 33px minmax(0, 1fr);
	}
	.stack .in {
		grid-column: 2;
		padding-left: 0;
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
		color: var(--ink-3);
	}
	@media (max-width: 900px) {
		li,
		.stack {
			grid-template-columns: 1fr;
		}
		.areas {
			grid-auto-flow: column;
			justify-content: start;
			gap: 10px;
			padding-top: 0;
		}
		.areas,
		.what,
		.in,
		.stack .in {
			grid-column: 1;
			padding-left: 0;
		}
	}
</style>
