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
	/**
	 * A candidate under comparison (`?by=kind`): the list in parts by the kind of publication, each
	 * part by year, in place of the choice of kind.
	 */
	let byKind = $state(false);

	// The address is read in the browser only: a prerendered page has no query.
	// Values the page does not know stand for All.
	afterNavigate(({ to }) => {
		const query = to?.url.searchParams;
		area = topics.find((x) => x.slug === query?.get('area'))?.id ?? 'all';
		type = types.find((k) => k === query?.get('type')) ?? 'all';
		byKind = query?.get('by') === 'kind';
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
	const byYear = (list: Work[]) => {
		const by: { year: number; items: Work[] }[] = [];
		for (const w of list) {
			const last = by.at(-1);
			if (last && last.year === w.year) last.items.push(w);
			else by.push({ year: w.year, items: [w] });
		}
		return by;
	};
	const years = $derived(byYear(shown));

	const kinds = [
		{ id: 'journal', name: { en: 'Journal Articles', ko: '학술지 논문' } },
		{ id: 'conference', name: { en: 'Conference Papers', ko: '학술대회 논문' } },
		{ id: 'other', name: { en: 'Other Publications', ko: '기타' } }
	] as const;
	const inArea = $derived(recent.filter((w) => area === 'all' || topicsOf(w).includes(area)));
	const parts = $derived(
		kinds.map((k) => ({ ...k, years: byYear(inArea.filter((w) => w.type === k.id)) })).filter((k) => k.years.length > 0)
	);
	const areaName = $derived(area === 'all' ? t.allTopics[lang] : (topics.find((x) => x.id === area)?.name ?? ''));
	const status = $derived(
		byKind
			? parts.length === 0
				? `${areaName} — ${t.none[lang]}`
				: areaName
			: shown.length === 0
				? `${choices} — ${t.none[lang]}`
				: choices
	);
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
		{#if byKind}
			<nav class="to-kind" aria-label={t.filterType[lang]}>
				{#each parts as k (k.id)}
					<a href="#{k.id}">{k.name[lang]}</a>
				{/each}
			</nav>
		{:else}
			<div class="seg" role="group" aria-label={t.filterType[lang]}>
				{#each types as k (k)}
					<button type="button" aria-pressed={type === k} onclick={() => chooseType(k)}>{t.types[k][lang]}</button>
				{/each}
			</div>
		{/if}
		<p class="status" role="status">{status}</p>
	</div>
</div>

{#if byKind}
	<div class="wrap list">
		{#each parts as k (k.id)}
			<section class="kind" id={k.id}>
				<h2 class="h-sec">{k.name[lang]}</h2>
				{#each k.years as group (group.year)}
					<section class="year">
						<h3>{group.year}</h3>
						<ul class="rows">
							{#each group.items as w (w.title + w.venue)}
								<WorkRow work={w} {lit} />
							{/each}
						</ul>
					</section>
				{/each}
			</section>
		{:else}
			<p class="none">{t.none[lang]}</p>
		{/each}
	</div>
{:else}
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
{/if}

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
	/* ---- the list in parts by kind ---- */
	.to-kind {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 28px;
		font-size: 15px;
	}
	.to-kind a {
		padding-block: 6px;
		color: var(--ink-2);
		text-decoration: underline;
		text-decoration-color: transparent;
		text-underline-offset: 0.25em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.to-kind a:hover,
	.to-kind a:focus-visible {
		color: var(--ink);
		text-decoration-color: currentColor;
	}
	.kind {
		scroll-margin-top: calc(var(--head) + 150px);
	}
	.kind + .kind {
		margin-top: clamp(72px, 8vw, 112px);
	}
	.kind > .h-sec {
		padding-bottom: 6px;
	}
	.kind .year > h3 {
		position: sticky;
		top: calc(var(--head) + 16px);
		align-self: start;
		padding-top: 18px;
		font-family: var(--display);
		font-size: 26px;
		line-height: 1;
		font-weight: 360;
		letter-spacing: -0.01em;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.none {
		padding-block: 56px;
		color: var(--ink-2);
	}
	@media (max-width: 900px) {
		.bar {
			position: static;
		}
		.kind {
			scroll-margin-top: calc(var(--head) + 16px);
		}
		.kind .year > h3 {
			position: static;
			padding: 0 0 14px;
		}
	}
</style>
