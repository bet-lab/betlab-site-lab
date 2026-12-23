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
	import Choices from '../Choices.svelte';
	import Kinds from '../Kinds.svelte';
	import Short from '../Short.svelte';
	import { getSite, lastMove, moved, movesSoFar } from '../context.js';
	import { say } from '../copy.js';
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
	// reach a part: the part is reached again then — and once more when the web fonts are in, which may
	// come later and wrap the rows above it anew, unless the reader has gone on meanwhile.
	afterNavigate(async ({ to, type }) => {
		const id = to?.url.hash.slice(1);
		if (type !== 'enter' || !id || area === 'all') return;
		await tick();
		const part = document.getElementById(decodeURIComponent(id));
		if (!part) return;
		const reach = () => part.scrollIntoView({ block: 'start', behavior: 'instant' });
		reach();
		// The reader has gone on once a move is counted (a link, a choice), or once the page has scrolled, by whatever
		// means: while the fonts are awaited the engine does not scroll by itself to make up for the rows.
		const { style } = document.documentElement;
		const move = movesSoFar();
		const y = scrollY;
		let gone = false;
		const look = () => {
			if (Math.abs(scrollY - y) < 1) return;
			gone = true;
			style.overflowAnchor = '';
		};
		style.overflowAnchor = 'none';
		addEventListener('scroll', look, { passive: true });
		await document.fonts.ready;
		removeEventListener('scroll', look);
		style.overflowAnchor = '';
		if (!gone && lastMove(move)) reach();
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
		// a part the narrower list does not have is no place to come back to
		if (kinds.some((id) => `#${id}` === url.hash) && !parts.some((k) => `#${k.id}` === url.hash)) url.hash = '';
		// a whole navigation in place of this entry (not a shallow one), so that the router keeps the
		// address it shows; the place and the focus stay
		void goto(url, { replace: true, reset: false });
		await tick();
		bringListBack();
	};

	let bar = $state<HTMLElement>();
	/** the bar's height, which grows by a line where the areas take two: what stops under it clears it (before
	    the script runs, the list's styles tell it from the window's width) */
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
	const choices = $derived([
		{ id: 'all' as const, name: t.allTopics[lang] },
		...topics.map((x) => ({ id: x.id, name: x.name, area: x.id, en: true }))
	]);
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
	<Choices label={t.filterArea[lang]} items={choices} value={area} {choose} near={{ area: near, set: (id) => (near = id) }} />
	<nav class="to-kind" aria-label={t.pubKindsNav[lang]}>
		{#each parts as k (k.id)}
			<a href="#{k.id}">{t.pubKinds[k.id][lang]}</a>
		{/each}
	</nav>
	<p class="status" role="status">{status}</p>
</div>

<div class="wrap list" bind:this={list} style:--bar={barHeight ? `${barHeight}px` : undefined}>
	<!-- in a narrow window, in place of the bar's links: a row that stays over the list -->
	{#if parts.length}
		<Kinds label={t.pubKindsNav[lang]} items={parts.map((k) => ({ id: k.id, name: say.kinds[k.id][lang], full: t.pubKinds[k.id][lang] }))} />
	{/if}
	{#each parts as k (k.id)}
		<section class="kind" id={k.id}>
			<h2 class="h-sec">{t.pubKinds[k.id][lang]}</h2>
			{#each k.years as group (group.year)}
				<section class="year">
					<h3 data-year={group.year}>{group.year}</h3>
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
	/* the page's own ground, whole: nothing of the list shows through the bar */
	.bar {
		position: sticky;
		top: var(--head);
		z-index: 20;
		display: grid;
		gap: 4px;
		padding-block: 8px 12px;
		background: var(--bg);
		border-bottom: 1px dotted var(--rule);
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
	/* the bar's height until it is measured (`--bar`, no script yet): the areas take one line from 1430px and
	   two below it (Choices) */
	.list {
		--bar-fit: 103px;
		padding-top: 28px;
	}
	@media (max-width: 1429.98px) {
		.list {
			--bar-fit: 147px;
		}
	}
	/* ---- the parts ---- */
	/* a choice narrows the list where it stands; a link to a part goes there, and has a link's line */
	.to-kind {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 28px;
		font-size: 14.5px;
	}
	.to-kind a {
		padding-block: 6px;
		color: var(--ink-2);
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.to-kind a:hover,
	.to-kind a:focus-visible {
		color: var(--ink);
		text-decoration-color: var(--amber);
	}
	/* a part reached from the bar comes to rest with its heading 30px below it */
	.kind {
		scroll-margin-top: calc(var(--head) + var(--bar, var(--bar-fit)) + 30px);
	}
	/* a paper reached by the keyboard stops below the bar, not under it */
	.list :global(:where(a[href], button)) {
		scroll-margin-top: calc(var(--head) + var(--bar, var(--bar-fit)) + 12px);
	}
	.kind + .kind {
		margin-top: clamp(72px, 8vw, 112px);
	}
	.kind > .h-sec {
		padding-bottom: 6px;
	}
	/* the year stays in sight under the bar */
	.kind .year > h3 {
		position: sticky;
		top: calc(var(--head) + var(--bar, var(--bar-fit)) + 16px);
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
	@media (max-width: 1100px) {
		/* the bar stays over the list, not over what is read */
		.bar {
			position: static;
		}
		.kind {
			scroll-margin-top: calc(var(--head) + 30px);
		}
		.list :global(:where(a[href], button)) {
			scroll-margin-top: calc(var(--head) + 12px);
		}
		.kind .year > h3 {
			top: calc(var(--head) + 16px);
		}
	}
	/* The row of kinds (Kinds) heads the list and stays over it, with the year being read: what a link or the
	   keyboard reaches stops under it (`--line`, the row's height) */
	@media (max-width: 900px) {
		.to-kind {
			display: none;
		}
		.bar {
			padding-bottom: 8px;
			border-bottom: 0;
		}
		.list {
			--line: 44px;
			container: pubs / inline-size;
			padding-top: 0;
		}
		.list :global(:where(a[href], button)) {
			scroll-margin-top: calc(var(--head) + var(--line) + 12px);
		}
		.kind {
			scroll-margin-top: calc(var(--head) + var(--line) + 20px);
		}
		.kind:first-of-type {
			margin-top: 28px;
		}
		.kind .year > h3 {
			position: static;
			padding: 0 0 14px;
		}
		/* an unfolded phone, a small tablet: the years in a column that stays, as in a wide window */
		@container pubs (width >= 620px) {
			.kind .year {
				grid-template-columns: 96px minmax(0, 1fr);
			}
			.kind .year > h3 {
				position: sticky;
				top: calc(var(--head) + var(--line) + 4px);
				padding: 18px 0 14px;
			}
		}
	}
	/* a phone held sideways: the row does not stay (Kinds) */
	@media (max-width: 900px) and (max-height: 480px) {
		.list {
			--line: 0px;
		}
	}
</style>
