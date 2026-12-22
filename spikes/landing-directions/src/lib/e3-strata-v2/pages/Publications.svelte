<script lang="ts">
	// Every publication of the lab's record, in three parts by kind — journal articles, conference
	// papers, other publications — and each part by year. One choice narrows the list: the research
	// area; a part with nothing in it is left out. `?area=<an area's address>` opens the page on
	// that area (the link an area's own page uses), and a choice is written back into the address.
	// The page does not count anything.
	import { afterNavigate, disableScrollHandling, goto, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Band from '../Band.svelte';
	import WorkRow from '../WorkRow.svelte';
	import { getSite } from '../context.js';
	import { say } from '../lines.js';
	import { t } from '#lib/site/copy.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';

	const site = getSite();
	const lang = $derived(site.lang);

	let area = $state<TopicId | 'all'>('all');
	/** the bar's height as drawn (one, two or three lines by the width): a paper reached by the keyboard stops below it */
	let barHeight = $state(0);

	// The address is read in the browser only: a prerendered page has no query (an effect does not run
	// while the page is written out). A value the page does not know stands for all areas.
	const areaOf = (url: { readonly searchParams: { get(name: string): string | null } } | undefined) =>
		topics.find((x) => x.slug === url?.searchParams.get('area'))?.id ?? 'all';
	// The list follows the address however it changes — a move within this page, a link from another
	// page, a way back or forward in either language — as the page takes the new address, before the
	// router seeks the place: a link to one kind (#journal …) then finds its part, and the router brings
	// the keyboard there; a way back or forward finds the length and the place it left. On arrival the
	// list changes once the written page has come alive.
	$effect(() => {
		area = areaOf(page.url);
	});
	// A move within this page (an area chosen here or from the head line's Publications panel, a way
	// back or forward) changes the list already as it starts, once the router has kept the place being
	// left.
	onNavigate(({ from, to, type }) => {
		if (!to || from?.url.pathname !== to.url.pathname) return;
		area = areaOf(to.url);
		heading = null;
		// only the press's own move keeps the place; a way back or forward puts back the one it left
		if (type !== 'popstate' && pressed?.href === to.url.href) disableScrollHandling();
		else pressed = null;
	});
	afterNavigate(() => {
		heading = null;
	});

	/**
	 * The area a move under way is taking the list to — a press, or a way back or forward (its address
	 * is already in place) — until the list follows it. The router lets only its latest move change the
	 * list, so that move lands on the latest press or way back, and the area is then the list's own.
	 */
	let heading: TopicId | 'all' | null = null;
	// a way back or forward also cuts short a press under way: that press will not land. The browser's
	// own jump to a place on the page (one made before the page came alive) fires the same event as it
	// makes its entry, with no state yet: it goes nowhere else, and a press under way still lands.
	const went = (e: PopStateEvent) => {
		if (e.state === null) return;
		heading = areaOf(new URL(location.href));
		pressed = null;
	};

	/** the area pressed: its move keeps the place, and the focus goes back to it */
	let pressed: { at: HTMLElement; href: string } | null = null;
	afterNavigate(({ to, type }) => {
		if (type !== 'popstate' && pressed && pressed.href === to?.url.href) pressed.at.focus({ preventScroll: true });
		pressed = null;
	});

	/**
	 * The choice goes into the address too, so a reload and the other language keep it, as an entry of
	 * its own in the history: a way back returns to the list as it was and the place the reader had in
	 * it, a way forward to this one. (Written over the entry instead, it could share the router's count
	 * with the entry before — after a link to a place on this page — and a way back would then pass over
	 * the hooks and the place.) The router resets to it, so it puts the places back; the press itself
	 * keeps the place (no scroll of the router) and gives the focus back to the area. The place on the
	 * page (#journal …) is left out of the address: the list it pointed into has changed.
	 */
	const choose = (next: TopicId | 'all', e: MouseEvent) => {
		const url = new URL(location.href);
		url.hash = '';
		const slug = topics.find((x) => x.id === next)?.slug;
		if (slug) url.searchParams.set('area', slug);
		else url.searchParams.delete('area');
		// the area the list shows, or the one a move under way is taking it to, does nothing
		if (next === (heading ?? area)) return;
		const press = { at: e.currentTarget as HTMLElement, href: url.href };
		pressed = press;
		heading = next;
		// a move cut short (by a way back, another link) leaves no press behind for a later one, and a
		// move that fails or is called off leaves its area free to be pressed again
		// a press back to the address the list is still on (another press under way) calls that one off
		// and writes the entry over itself, keeping its count of resets so the entries around it still put
		// their places back: no second entry of the same list
		const same = url.href === location.href;
		void goto(url, { reset: !same, replace: same }).finally(() => {
			if (pressed !== press) return;
			pressed = null;
			if (heading === next) heading = null;
		});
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

<svelte:window onpopstate={went} />

<svelte:head>
	<title>Publications · betlab</title>
</svelte:head>

<section class="pad pg-top">
	<h1 class="page-h hg" lang="en">Publications</h1>
	<p class="lead hg">{say(t.pubsLead, lang)}</p>
</section>

<div class="pad">
	<Band id="exergy" eager class="strip" sizes="100vw" />
</div>

<div class="pad bar" bind:offsetHeight={barHeight}>
	<div class="pick areas" role="group" aria-label={t.filterArea[lang]}>
		<button type="button" aria-pressed={area === 'all'} onclick={(e) => choose('all', e)}>{t.allTopics[lang]}</button>
		{#each topics as topic (topic.id)}
			<button type="button" lang="en" aria-pressed={area === topic.id} onclick={(e) => choose(topic.id, e)}>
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

<div class="pad list" style:--bar={barHeight ? `${barHeight}px` : undefined}>
	{#each parts as k (k.id)}
		<section class="kind" id={k.id}>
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
	/* a paper reached by the keyboard stops below the bar that stays under the head line, not under it; until the
	   bar is measured (no script yet), the bar of three lines (149px, 901–1160px) */
	.list :global(:where(a[href], button)) {
		scroll-margin-top: calc(var(--head) + var(--bar, 149px) + 12px);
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
		/* the bar scrolls away with the page here */
		.list :global(:where(a[href], button)) {
			scroll-margin-top: calc(var(--head) + 48px);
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
