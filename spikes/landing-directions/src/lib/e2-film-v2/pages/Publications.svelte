<script lang="ts">
	// Every publication of the lab's record, by year. Two choices narrow the list: the research area
	// and the kind of publication. Both are written into the address (`?area=<an area's address>`, the
	// link an area's own page uses, and `&type=<kind>`).
	import { afterNavigate, goto } from '$app/navigation';
	import { t } from '#lib/site/copy.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work, WorkType } from '#lib/site/works.js';
	import { getSite } from '../context.js';
	import Frame from '../Frame.svelte';
	import { inkOf } from '../film/index.js';
	import { thinned } from '../motion.js';
	import WorkRow from '../WorkRow.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	const types = ['all', 'journal', 'conference', 'other'] as const;
	let area = $state<TopicId | 'all'>('all');
	let type = $state<WorkType | 'all'>('all');

	// The address is read in the browser only: a page written out ahead of time has no query.
	afterNavigate(({ to }) => {
		const query = to?.url.searchParams;
		area = topics.find((x) => x.slug === query?.get('area'))?.id ?? 'all';
		type = types.find((k) => k === query?.get('type')) ?? 'all';
	});

	// A choice is written into the address, so it survives a reload and the way back, can be passed
	// on, and is kept when the language is changed.
	const write = () => {
		const url = new URL(location.href);
		const slug = topics.find((x) => x.id === area)?.slug;
		if (slug) url.searchParams.set('area', slug);
		else url.searchParams.delete('area');
		if (type !== 'all') url.searchParams.set('type', type);
		else url.searchParams.delete('type');
		void goto(url, { replace: true, reset: false });
	};
	const choose = (id: TopicId | 'all') => {
		area = id;
		write();
	};
	const chooseType = (kind: WorkType | 'all') => {
		type = kind;
		write();
	};
	const shown = $derived(recent.filter((w) => (type === 'all' || w.type === type) && (area === 'all' || topicsOf(w).includes(area))));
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

<div class="page" style:--accent={area === 'all' ? undefined : inkOf(area)} {@attach thinned}>
	<header class="wrap page-head">
		<h1 class="t-page" lang="en">Publications</h1>
		<p class="lead">{t.pubsLead[lang]}</p>
	</header>

	<!-- The film above the list: the chosen area's frame, its colour coming in as it is chosen; with
	     every area, the opening frame. -->
	<div class="wrap strip" aria-hidden="true">
		{#key area}<Frame id={area === 'all' ? 'open' : area} when="now" eager />{/key}
	</div>

	<div class="wrap filters">
		<div class="pick" role="group" aria-label={t.filterArea[lang]}>
			<button type="button" aria-pressed={area === 'all'} onclick={() => choose('all')}>{t.allTopics[lang]}</button>
			{#each topics as topic (topic.id)}
				<button type="button" lang="en" aria-pressed={area === topic.id} onclick={() => choose(topic.id)}>{topic.name}</button>
			{/each}
		</div>
		<div class="tools-bar">
			<div class="pick" role="group" aria-label={t.filterType[lang]}>
				{#each types as k (k)}
					<button type="button" aria-pressed={type === k} onclick={() => chooseType(k)}>{t.types[k][lang]}</button>
				{/each}
			</div>
			<p class="tally" aria-live="polite">{t.count[lang](shown.length)}</p>
		</div>
	</div>

	<div class="wrap">
		{#each years as group (group.year)}
			<section class="by-year">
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
</div>

<style>
	.strip {
		position: relative;
		height: clamp(132px, 15vw, 264px);
		margin-top: -20px;
		margin-bottom: 40px;
		overflow: hidden;
		border-radius: 4px;
	}
	.filters {
		display: grid;
		gap: 14px;
	}
	.none {
		margin-top: 48px;
		color: var(--ink-2);
	}
</style>
