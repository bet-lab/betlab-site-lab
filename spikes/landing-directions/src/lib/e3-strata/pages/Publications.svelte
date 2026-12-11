<script lang="ts">
	// Every publication of the lab's record, in three parts by kind — journal articles, conference
	// papers, other publications — and each part by year. One choice narrows the list: the research
	// area; a part with nothing in it is left out. `?area=<an area's address>` opens the page on
	// that area (the link an area's own page uses), and a choice is written back into the address.
	// The page does not count anything.
	import { afterNavigate, goto, onNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import Band from '../Band.svelte';
	import WorkRow from '../WorkRow.svelte';
	import { getSite, read } from '../context.js';
	import { t } from '#lib/site/copy.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';

	const site = getSite();
	const lang = $derived(site.lang);

	let area = $state<TopicId | 'all'>('all');

	// The address is read in the browser only: a prerendered page has no query.
	// A value the page does not know stands for all areas.
	const areaOf = (url: URL | undefined) => topics.find((x) => x.slug === url?.searchParams.get('area'))?.id ?? 'all';
	// A move within this page (another area from the head line's Publications panel, a way back or
	// forward) changes the list before the router seeks the place: a link to one kind (#journal …)
	// then finds its part and the focus goes there, and a way back or forward finds the place it left.
	onNavigate(({ from, to }) => {
		if (!to || from?.url.pathname !== to.url.pathname) return;
		area = areaOf(to.url);
	});
	// Arriving from another page, the list follows the address only once the page is live, after the
	// browser has already looked for the kind in the whole list: the kind comes into view again then and
	// takes the focus, so the next Tab carries on from there. Only after a link: going back or forward
	// keeps the place the reader had.
	// The router passes over a way back or forward between two entries of this page when the later one
	// was written over by a choice (a place on the page, then an area chosen there): it runs no hook and
	// puts back the place against the list still shown. The list then follows the address it returns to,
	// and the place the reader had in that entry is put back once the list has changed. This waits for
	// the next task, so that the router has kept the place the reader is leaving before the list changes
	// (this listener may run before the router's own). This page in either language: one component.
	$effect(() => {
		// the place the reader had in each entry of the history, noted as they scroll
		const places = new Map<string, number>();
		const entry = () => JSON.stringify(history.state ?? null);
		const note = () => places.set(entry(), scrollY);
		let soon: ReturnType<typeof setTimeout> | undefined;
		const follow = () => {
			const place = places.get(entry());
			clearTimeout(soon);
			soon = setTimeout(() => {
				if (read(location.pathname).path.split('/')[0] !== 'publications') return;
				const next = areaOf(new URL(location.href));
				// the same area: the router has run its hooks (or nothing changed), and keeps the place itself
				if (next === area) return;
				area = next;
				if (place !== undefined) void tick().then(() => scrollTo(0, place));
			});
		};
		addEventListener('scroll', note, { passive: true });
		addEventListener('popstate', follow);
		return () => {
			clearTimeout(soon);
			removeEventListener('scroll', note);
			removeEventListener('popstate', follow);
		};
	});
	afterNavigate(({ to, type }) => {
		const next = areaOf(to?.url);
		const moved = next !== area;
		area = next;
		const kind = to?.url.hash.slice(1);
		if (type !== 'link' || !moved || !kind) return;
		void tick().then(() => {
			const place = document.getElementById(decodeURIComponent(kind));
			if (!place) return;
			place.scrollIntoView();
			place.focus({ preventScroll: true });
		});
	});

	/** the choice goes into the address too (in place of this history entry), so a reload and the other language keep it */
	const choose = (next: TopicId | 'all') => {
		area = next;
		const url = new URL(location.href);
		const slug = topics.find((x) => x.id === next)?.slug;
		if (slug) url.searchParams.set('area', slug);
		else url.searchParams.delete('area');
		void goto(url, { shallow: true, replace: true });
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
	// What a screen reader hears when the choice changes the list: the area, never a count.
	const areaName = $derived(area === 'all' ? t.allTopics[lang] : (topics.find((x) => x.id === area)?.name ?? ''));
	const status = $derived(parts.length === 0 ? `${areaName} — ${t.none[lang]}` : areaName);
</script>

<svelte:head>
	<title>Publications · betlab</title>
</svelte:head>

<section class="pad pg-top">
	<h1 class="page-h hg" lang="en">Publications</h1>
	<p class="lead hg">{t.pubsLead[lang]}</p>
</section>

<div class="pad">
	<Band id="exergy" eager class="strip" sizes="100vw" />
</div>

<div class="pad bar">
	<div class="pick areas" role="group" aria-label={t.filterArea[lang]}>
		<button type="button" aria-pressed={area === 'all'} onclick={() => choose('all')}>{t.allTopics[lang]}</button>
		{#each topics as topic (topic.id)}
			<button type="button" lang="en" aria-pressed={area === topic.id} onclick={() => choose(topic.id)}>
				{topic.name}
			</button>
		{/each}
	</div>
	<nav class="to-kind" aria-label={t.pubKindsNav[lang]}>
		{#each parts as k (k.id)}
			<a class="hover-u" href="#{k.id}">{t.pubKinds[k.id][lang]}</a>
		{/each}
	</nav>
	<p class="status" role="status">{status}</p>
</div>

<div class="pad list">
	{#each parts as k (k.id)}
		<section class="kind" id={k.id} tabindex="-1">
			<h2 class="sec-h hg">{t.pubKinds[k.id][lang]}</h2>
			{#each k.years as group (group.year)}
				<section class="year">
					<h3 class="hg">{group.year}</h3>
					<ul class="ln">
						{#each group.items as w (w.title + w.venue)}
							<WorkRow work={w} />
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
	.pad > :global(.strip) {
		height: clamp(132px, 13vw, 210px);
		margin-top: clamp(40px, 4.4vw, 64px);
	}
	.bar {
		position: sticky;
		top: var(--head);
		z-index: 5;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 4px 40px;
		margin-top: clamp(32px, 3.4vw, 48px);
		padding-block: 6px;
		background: var(--paper);
		border-bottom: 1px solid var(--line-2);
	}
	.to-kind {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 28px;
		font-size: 15px;
		font-weight: 500;
		color: var(--ink-2);
	}
	.to-kind a {
		padding-block: 10px;
	}
	.to-kind a:hover {
		color: var(--ink);
	}
	/* read out, not shown: what is chosen shows in the pressed look */
	.status {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.list {
		padding-bottom: clamp(96px, 10vw, 160px);
	}
	.kind {
		padding-top: clamp(56px, 6vw, 96px);
		scroll-margin-top: calc(var(--head) + 56px);
	}
	.kind > h2 {
		padding-bottom: 14px;
		border-bottom: 1px solid var(--line-2);
	}
	.year {
		display: grid;
		grid-template-columns: minmax(0, 0.28fr) minmax(0, 1.6fr);
		gap: clamp(20px, 3vw, 48px);
	}
	.year h3 {
		align-self: start;
		position: sticky;
		top: calc(var(--head) + 72px);
		padding-top: 20px;
		font-family: var(--mono);
		font-size: 15px;
		font-weight: 500;
		letter-spacing: 0;
		line-height: 1.4;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.none {
		padding-top: 48px;
		color: var(--ink-3);
	}
	@media (max-width: 900px) {
		.bar {
			position: static;
			flex-direction: column;
			align-items: stretch;
		}
		.pick.areas {
			gap: 0 18px;
		}
		.kind {
			scroll-margin-top: calc(var(--head) + 16px);
		}
		.year {
			grid-template-columns: 1fr;
			gap: 0;
		}
		.year h3 {
			position: static;
			padding-top: 28px;
		}
	}
</style>
