<script lang="ts">
	// Every publication of the lab's record, in three parts by kind — journal articles, conference
	// papers, other publications — and each part by year. One choice narrows the list: the research
	// area. Each area has a sign made of a few dots; a publication carries the signs of its areas, and
	// the sign of the area chosen (or pointed at) takes the light down the list. The choice is written
	// into the address as `?area=<an area's address>` (the link an area's own page uses).
	import { tick } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { t } from '#lib/site/copy.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from '../AreaMark.svelte';
	import Short from '../Short.svelte';
	import { getSite, moved } from '../context.js';
	import WorkRow from '../WorkRow.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	let area = $state<TopicId | 'all'>('all');
	/** the area whose choice is under the pointer or has the focus */
	let near = $state<TopicId | null>(null);
	const lit = $derived(area === 'all' ? near : area);

	// The address is read in the browser only: a prerendered page has no query (an effect does not run
	// while the page is written out). A value the page does not know stands for All.
	const areaOf = (slug: string | null) => topics.find((x) => x.slug === slug)?.id ?? 'all';
	// The list follows the address however it changes — a link, the head line's Publications panel, a
	// way back or forward in either language, also a way back the router takes without a navigation
	// (over a link to a part of this page) — before the router seeks the place, so that it finds the
	// part a link names (#journal …) and the length a way back or forward left. On arrival it changes
	// once the written page has come alive, not while it does.
	$effect(() => {
		area = areaOf(page.url.searchParams.get('area'));
	});
	// On arrival the list changes only once the page is live, after the browser has already tried to
	// reach a part: the part is reached again then.
	afterNavigate(async ({ to, type }) => {
		const id = to?.url.hash.slice(1);
		if (type !== 'enter' || !id || area === 'all') return;
		await tick();
		document.getElementById(decodeURIComponent(id))?.scrollIntoView({ block: 'start', behavior: 'instant' });
	});

	/**
	 * The choice goes into the address too, in place of the current history entry, so that a reload,
	 * the other language's link and a way back all keep it. Other parts of the query stay.
	 */
	const choose = async (next: TopicId | 'all') => {
		// a link pressed just before, still fetching its page, gives way to this choice — even to the area
		// already chosen, which says the reader stays here
		moved();
		// the area already chosen changes nothing else
		if (next === area) return;
		area = next;
		const url = new URL(location.href);
		const slug = topics.find((x) => x.id === area)?.slug;
		if (slug) url.searchParams.set('area', slug);
		else url.searchParams.delete('area');
		// a whole navigation in place of this entry (not a shallow one), so that the router keeps the
		// address it shows; the place and the focus stay
		void goto(url, { replace: true, reset: false });
		await tick();
		bringListBack();
	};

	let bar = $state<HTMLElement>();
	/** the bar's height, which grows by a line where its chips wrap: what stops under it clears it (before the
	    script runs, the list's styles tell it from the list's width) */
	let barHeight = $state<number>();
	let list = $state<HTMLElement>();
	/**
	 * A reader who chose an area from deep inside the list (the bar stays on screen there) would be
	 * left past the end of a shorter list, at the footer. Bring the start of the list back under the
	 * bar then; a reader above the list stays where they are.
	 */
	const bringListBack = () => {
		if (!bar || !list) return;
		const stuck = getComputedStyle(bar).position === 'sticky';
		const cover = stuck ? bar.getBoundingClientRect().bottom : (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0);
		const top = list.getBoundingClientRect().top;
		if (top >= cover) return;
		window.scrollTo({ top: window.scrollY + top - cover, behavior: 'instant' });
	};

	const byYear = (list: Work[]) => {
		const by: { year: number; items: Work[] }[] = [];
		for (const w of list) {
			const last = by.at(-1);
			if (last && last.year === w.year) last.items.push(w);
			else by.push({ year: w.year, items: [w] });
		}
		return by;
	};
	const kinds = ['journal', 'conference', 'other'] as const;
	const inArea = $derived(recent.filter((w) => area === 'all' || topicsOf(w).includes(area)));
	/** the parts that have something in the chosen area, in their order */
	const parts = $derived(
		kinds.map((id) => ({ id, years: byYear(inArea.filter((w) => w.type === id)) })).filter((k) => k.years.length > 0)
	);
	// What a screen reader hears when the choice changes the list: the area chosen, never a count
	// (the page shows no number of publications), and that nothing matches when so.
	const areaName = $derived(area === 'all' ? t.allTopics[lang] : (topics.find((x) => x.id === area)?.name ?? ''));
	const status = $derived(parts.length === 0 ? `${areaName} — ${t.none[lang]}` : areaName);
</script>

<svelte:head>
	<title>Publications · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">Publications</h1>
	<p class="lead"><Short text={t.pubsLead[lang]} /></p>
</section>

<div class="wrap bar" bind:this={bar} bind:offsetHeight={barHeight}>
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
		<nav class="to-kind" aria-label={t.pubKindsNav[lang]}>
			{#each parts as k (k.id)}
				<a href="#{k.id}">{t.pubKinds[k.id][lang]}</a>
			{/each}
		</nav>
		<p class="status" role="status">{status}</p>
	</div>
</div>

<div class="wrap list" bind:this={list} style:--bar={barHeight ? `${barHeight}px` : undefined}>
	{#each parts as k (k.id)}
		<section class="kind" id={k.id}>
			<h2 class="h-sec">{t.pubKinds[k.id][lang]}</h2>
			{#each k.years as group (group.year)}
				<section class="year">
					<h3>{group.year}</h3>
					<ul class="rows">
						{#each group.items as w (w.title + w.venue)}
							<WorkRow work={w} {lit} dated={false} />
						{/each}
					</ul>
				</section>
			{/each}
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
		background: rgb(var(--bg-rgb) / 0.94);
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
		/* as wide as the bar above it: the width tells the bar's height before it is measured (below) */
		container-type: inline-size;
		padding-top: 28px;
	}
	/* ---- the parts ---- */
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
	/* a part reached from the bar comes to rest with its heading 30px below it, the bar of one line or two;
	   until the bar is measured (`--bar`, no script yet), its chips take one line only where they fit in the
	   list's width (1312.8px of chips) — a width that leaves out a scrollbar, which the window's does not */
	.kind {
		--bar-fit: 166px;
		scroll-margin-top: calc(var(--head) + var(--bar, var(--bar-fit)) + 30px);
	}
	@container (min-width: 1312.85px) {
		.kind {
			--bar-fit: 120px;
		}
	}
	/* a paper reached by the keyboard stops below the bar, not under it */
	.list :global(:where(a[href], button)) {
		scroll-margin-top: calc(var(--head) + var(--bar, var(--bar-fit, 166px)) + 12px);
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
		.list :global(:where(a[href], button)) {
			scroll-margin-top: calc(var(--head) + 12px);
		}
		.kind .year > h3 {
			position: static;
			padding: 0 0 14px;
		}
	}
</style>
