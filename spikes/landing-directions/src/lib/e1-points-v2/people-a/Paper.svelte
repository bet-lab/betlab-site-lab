<script lang="ts">
	// One of a person's papers: the site's publication row (WorkRow.svelte) in look and in what it says,
	// set so that its lines break only where they may — an author's name is never split, nor the
	// year and issue at the end of where it appeared ("2023 Oct;297:113410." stays one piece).
	import { topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from '../AreaMark.svelte';

	let { work, lit = null }: { work: Work; lit?: TopicId | null } = $props();

	const areas = $derived(topicsOf(work));
	const names = $derived(areas.map((id) => topics.find((x) => x.id === id)?.name).join(', '));
	const authors = $derived(work.authors.split(', '));
	/** the title's last two words are held together, so its last line is never one word alone */
	const title = $derived(work.title.replace(/ (\S+)$/, '\u00a0$1'));
	/** where it appeared, cut before its year: the journal or meeting, then the year and the rest */
	const venue = $derived.by(() => {
		const at = work.venue.lastIndexOf(` ${work.year}`);
		if (at < 0) return { head: work.venue.split(', '), tail: '' };
		return { head: work.venue.slice(0, at).split(', '), tail: work.venue.slice(at + 1) };
	});
	/** short parts of a name (a city, a country) keep together; a long journal name may wrap */
	const short = (part: string) => part.length <= 28;
</script>

<li lang="en">
	{#if areas.length}
		<span class="areas" role="img" aria-label={names}>
			{#each areas as id (id)}
				<AreaMark area={id} lit={lit === id} />
			{/each}
		</span>
	{/if}
	<div class="what">
		{#if work.doi}
			<a class="title" href="https://doi.org/{work.doi}" rel="external">{title}</a>
		{:else}
			<span class="title">{title}</span>
		{/if}
		<p class="by">
			{#each authors as a, i (i)}{i ? ', ' : ''}<span class="unit">{a}</span>{/each}
		</p>
	</div>
	<p class="in">
		{#each venue.head as part, i (i)}{i ? ', ' : ''}<span class:unit={short(part)}>{part}</span>{/each}{#if venue.tail}{venue.head.length ? ' ' : ''}<span class="unit">{venue.tail}</span>{/if}
	</p>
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
		text-wrap: pretty;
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
		color: var(--ink-3);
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
		.areas,
		.what,
		.in {
			grid-column: 1;
			padding-left: 0;
		}
	}
</style>
