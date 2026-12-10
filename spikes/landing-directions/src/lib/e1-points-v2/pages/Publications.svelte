<script lang="ts">
	// Every publication of the lab's record, by year. Two choices narrow the list: the research area
	// and the kind of publication. Each area has a sign made of a few dots; a publication carries the
	// signs of its areas, and the sign of the area chosen (or pointed at) takes the light down the list.
	// Both choices are written into the address: `?area=<an area's address>` (the link an area's own
	// page uses) and `&type=<kind>`.
	import { afterNavigate, goto } from '$app/navigation';
	import { t } from '#lib/site/copy.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work, WorkType } from '#lib/site/works.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
	import WorkRow from '../WorkRow.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	const types = ['all', 'journal', 'conference', 'other'] as const;
	let area = $state<TopicId | 'all'>('all');
	let type = $state<WorkType | 'all'>('all');
	/** the area whose choice is under the pointer or has the focus */
	let near = $state<TopicId | null>(null);
	const lit = $derived(area === 'all' ? near : area);

	// The address is read in the browser only: a prerendered page has no query.
	// Values the page does not know stand for All.
	afterNavigate(({ to }) => {
		const query = to?.url.searchParams;
		area = topics.find((x) => x.slug === query?.get('area'))?.id ?? 'all';
		type = types.find((k) => k === query?.get('type')) ?? 'all';
	});

	/**
	 * A choice goes into the address too, in place of the current history entry, so that a reload,
	 * the other language's link and a way back all keep it. Other parts of the query stay.
	 */
	const write = () => {
		const url = new URL(location.href);
		const slug = topics.find((x) => x.id === area)?.slug;
		if (slug) url.searchParams.set('area', slug);
		else url.searchParams.delete('area');
		if (type !== 'all') url.searchParams.set('type', type);
		else url.searchParams.delete('type');
		void goto(url, { shallow: true, replace: true });
	};
	const choose = (next: TopicId | 'all') => {
		area = next;
		write();
	};
	const chooseType = (next: WorkType | 'all') => {
		type = next;
		write();
	};

	const shown = $derived(recent.filter((w) => (type === 'all' || w.type === type) && (area === 'all' || topicsOf(w).includes(area))));
	// What a screen reader hears when a choice changes the list: the choices in force, never a count
	// (the page shows no number of publications), and that nothing matches when so. The choices lead
	// even then, so moving between two empty results still changes what is read.
	const choices = $derived(
		`${area === 'all' ? t.allTopics[lang] : (topics.find((x) => x.id === area)?.name ?? '')} · ${t.filterType[lang]}: ${t.types[type][lang]}`
	);
	const status = $derived(shown.length === 0 ? `${choices} — ${t.none[lang]}` : choices);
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
		<button class="chip" type="button" aria-pressed={area === 'all'} onclick={() => choose('all')}>
			{t.allTopics[lang]}
		</button>
		{#each topics as topic (topic.id)}
			<button
				class="chip"
				type="button"
				lang="en"
				aria-pressed={area === topic.id}
				onclick={() => choose(topic.id)}
				onpointerenter={() => (near = topic.id)}
				onpointerleave={() => (near = null)}
				onfocus={() => (near = topic.id)}
				onblur={() => (near = null)}
			>
				<AreaMark area={topic.id} live={area === topic.id} lit={near === topic.id} />
				{topic.name}
			</button>
		{/each}
	</div>
	<div class="line">
		<div class="seg" role="group" aria-label={t.filterType[lang]}>
			{#each types as k (k)}
				<button type="button" aria-pressed={type === k} onclick={() => chooseType(k)}>{t.types[k][lang]}</button>
			{/each}
		</div>
		<p class="status" role="status">{status}</p>
	</div>
</div>

<div class="wrap list">
	{#each years as group (group.year)}
		<section class="year">
			<h2>{group.year}</h2>
			<ul class="rows">
				{#each group.items as w (w.title + w.venue)}
					<WorkRow work={w} {lit} />
				{/each}
			</ul>
		</section>
	{:else}
		<p class="none">{t.none[lang]}</p>
	{/each}
</div>

<style>
	.opening {
		padding-bottom: clamp(36px, 5vw, 64px);
	}
	.bar {
		position: sticky;
		top: var(--head);
		z-index: 20;
		display: grid;
		gap: 14px;
		padding-block: 16px;
		background: rgb(6 13 22 / 0.94);
		border-bottom: 1px dotted var(--rule);
	}
	.line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px 24px;
	}
	/* read out, not shown: the visible state of the choices is their pressed look */
	.status {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		border: 0;
	}
	.list {
		padding-top: 28px;
	}
	.none {
		padding-block: 56px;
		color: var(--ink-2);
	}
	@media (max-width: 900px) {
		.bar {
			position: static;
		}
	}
</style>
