<script lang="ts">
	// Every publication of the lab's record, by year. Two choices narrow the list: the research
	// area and the kind of publication. `?area=<an area's address>` opens the page on that area
	// (the link an area's own page uses).
	import { afterNavigate } from '$app/navigation';
	import WorkRow from '../WorkRow.svelte';
	import { getSite } from '../context.js';
	import { t } from '../copy.js';
	import { recent, topics, topicsOf, type TopicId } from '../topics.js';
	import type { Work, WorkType } from '../works.js';

	const site = getSite();
	const lang = $derived(site.lang);

	let area = $state<TopicId | 'all'>('all');
	let type = $state<WorkType | 'all'>('all');

	// The address is read in the browser only: a prerendered page has no query.
	afterNavigate(({ to }) => {
		const slug = to?.url.searchParams.get('area');
		area = topics.find((x) => x.slug === slug)?.id ?? 'all';
	});

	const types = ['all', 'journal', 'conference', 'other'] as const;
	const shown = $derived(
		recent.filter((w) => (type === 'all' || w.type === type) && (area === 'all' || topicsOf(w).includes(area)))
	);
	const years = $derived.by(() => {
		const by: { year: number; items: Work[] }[] = [];
		for (const w of shown) {
			const last = by.at(-1);
			if (last && last.year === w.year) last.items.push(w);
			else by.push({ year: w.year, items: [w] });
		}
		return by;
	});
</script>

<svelte:head>
	<title>Publications · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">Publications</h1>
	<p class="lead">{t.pubsLead[lang]}</p>
</section>

<div class="wrap bar">
	<div class="chips" role="group" aria-label={t.filterArea[lang]}>
		<button class="chip" type="button" aria-pressed={area === 'all'} onclick={() => (area = 'all')}>
			{t.allTopics[lang]}
		</button>
		{#each topics as topic (topic.id)}
			<button class="chip" type="button" lang="en" aria-pressed={area === topic.id} onclick={() => (area = topic.id)}>
				{topic.name}
			</button>
		{/each}
	</div>
	<div class="line">
		<div class="seg" role="group" aria-label={t.filterType[lang]}>
			{#each types as k (k)}
				<button type="button" aria-pressed={type === k} onclick={() => (type = k)}>{t.types[k][lang]}</button>
			{/each}
		</div>
		<p class="count" aria-live="polite">{t.count[lang](shown.length)}</p>
	</div>
</div>

<div class="wrap list">
	{#each years as group (group.year)}
		<section class="year">
			<h2>{group.year}</h2>
			<ul class="rows">
				{#each group.items as w (w.title + w.venue)}
					<WorkRow work={w} />
				{/each}
			</ul>
		</section>
	{:else}
		<p class="none">{t.none[lang]}</p>
	{/each}
</div>

<style>
	.bar {
		padding-bottom: 28px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		margin-top: 18px;
	}
	.count {
		font-size: 15px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.year {
		display: grid;
		grid-template-columns: 132px minmax(0, 1fr);
		gap: 0 40px;
		margin-top: 28px;
	}
	.year h2 {
		position: sticky;
		top: calc(var(--head) + 20px);
		align-self: start;
		padding-top: 16px;
		font-size: 26px;
		font-weight: 560;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}
	.year :global(.rows > li:last-child) {
		border-bottom: 0;
	}
	.none {
		padding: 56px 0;
		color: var(--ink-3);
	}
	@media (max-width: 900px) {
		.line {
			flex-wrap: wrap;
		}
		.year {
			grid-template-columns: 1fr;
		}
		.year h2 {
			position: static;
			padding-bottom: 8px;
		}
	}
</style>
