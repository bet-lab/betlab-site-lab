<script lang="ts">
	// Every publication of the lab's record, in three parts by kind — journal articles, conference
	// papers, other publications — and each part by year. One choice narrows the list: the research
	// area, written into the address (`?area=<an area's address>`, the link an area's own page uses).
	// The bar under the film holds the areas and a way straight to each part; on a wide window it
	// stays under the head line while the list passes.
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { afterNavigate, goto, onNavigate } from '$app/navigation';
	import { navigating } from '$app/state';
	import { t } from '#lib/site/copy.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import { getSite } from '../context.js';
	import Frame from '../Frame.svelte';
	import { inkOf } from '../film/index.js';
	import { thinned } from '../motion.js';
	import WorkRow from '../WorkRow.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	const kinds = ['journal', 'conference', 'other'] as const;
	/** what an address asks for: an area (a value the page does not know stands for every one) and a part */
	const read = (url: URL | null | undefined) => ({
		area: topics.find((x) => x.slug === url?.searchParams.get('area'))?.id ?? ('all' as const),
		part: kinds.find((k) => `#${k}` === url?.hash) ?? ''
	});
	const bring = (part: string) => document.getElementById(part)?.scrollIntoView({ block: 'start', behavior: 'instant' });

	// The address is read in the browser only: a page written out ahead of time has no query, so a
	// page opened afresh is drawn with every area and set from its address once it is up. Come to from
	// another page of the site, it is set from the address before it is drawn, so the scroll that
	// follows — to a part, or back to where the reader was — lands on the list as it will stand.
	const coming = read(navigating.to?.url);
	let area = $state<TopicId | 'all'>(coming.area);
	/**
	 * The parts links were followed to while this list has been open. The last part can be short
	 * enough that the page would end before its title came up under the bar; the list is given that
	 * room at its end, and only once a part is followed to, so a list read from the top still ends
	 * where it ends. The room is kept until the area changes: a page that never grows shorter under
	 * the reader brings back and forward to where they were, the foot of the page included.
	 */
	let followed = $state<string[]>(coming.part ? [coming.part] : []);
	const follow = (part: string) => {
		if (!followed.includes(part)) followed = [...followed, part];
	};
	const take = (url: URL | null | undefined) => {
		const now = read(url);
		area = now.area;
		followed = now.part ? [now.part] : [];
		return now;
	};

	// Moving within this page to another address (an area from elsewhere, the other language, back
	// and forward across them), the list is set before it is drawn, as above.
	onNavigate(({ from, to }) => {
		if (to?.route.id && to.route.id === from?.route.id) take(to.url);
	});

	// A page opened afresh is set once it is up, then brought to the part its address names; a page
	// reloaded, or returned to from another site, is put back where the reader was, now that the list
	// stands as it did. An old link's `type=` is let be.
	afterNavigate(async ({ to, type }) => {
		if (type !== 'enter') return;
		const now = take(to?.url);
		if (!now.part && now.area === 'all') return;
		const was = to?.scroll;
		const how = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
		await tick();
		if (how === 'reload' || how === 'back_forward') {
			if (was) scrollTo(was.x, was.y);
		} else if (now.part) bring(now.part);
	});

	// A part named after `#` that no link here was followed to (an address typed in) is given its
	// room and brought up. Back and forward between parts already followed need nothing: the page
	// has kept its length, so the reader is put back where they were.
	const onHash = async () => {
		const part = read(new URL(location.href)).part;
		if (!part || followed.includes(part)) return;
		follow(part);
		await tick();
		bring(part);
	};

	// A choice is written into the address, so it survives a reload and the way back, can be passed
	// on, and is kept when the language is changed. Other parts of the query stay; a part named after
	// `#` goes, as the new list may not have it. The area already chosen, pressed again, changes nothing.
	const choose = async (id: TopicId | 'all') => {
		if (id === area) return;
		area = id;
		followed = [];
		const url = new URL(location.href);
		const slug = topics.find((x) => x.id === area)?.slug;
		if (slug) url.searchParams.set('area', slug);
		else url.searchParams.delete('area');
		url.hash = '';
		void goto(url, { replace: true, reset: false });
		await tick();
		bringListBack();
	};

	let filters = $state<HTMLElement>();
	let list = $state<HTMLElement>();
	/**
	 * A reader who chose an area from deep inside the list (the bar stays on screen there) would be
	 * left past the end of a shorter list, at the foot. The start of the list is brought back under
	 * the bar then, where a link to a part would bring it; a reader above the list stays where they are.
	 */
	const bringListBack = () => {
		if (!filters || !list) return;
		const head = document.querySelector('header.top')?.getBoundingClientRect().bottom ?? 0;
		const held = getComputedStyle(filters).position === 'sticky';
		const cover = held ? Math.max(head, filters.getBoundingClientRect().bottom) : head;
		const start = list.getBoundingClientRect().top;
		if (start >= cover) return;
		window.scrollTo({ top: window.scrollY + start - cover - 28, behavior: 'instant' });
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
	const inArea = $derived(recent.filter((w) => area === 'all' || topicsOf(w).includes(area)));
	/** the parts that have something in the chosen area, in their order */
	const parts = $derived(
		kinds.map((id) => ({ id, years: byYear(inArea.filter((w) => w.type === id)) })).filter((k) => k.years.length > 0)
	);
	// What a screen reader hears when the choice changes the list: the area chosen, never a count
	// (the page shows no number of publications), and that nothing matches when so.
	const areaName = $derived(area === 'all' ? t.allTopics[lang] : (topics.find((x) => x.id === area)?.name ?? ''));
	const status = $derived(parts.length === 0 ? `${areaName} — ${t.none[lang]}` : areaName);

	/** of the parts followed to, the one furthest down the list: the room that serves it serves the rest */
	const deepest = $derived(parts.filter((k) => followed.includes(k.id)).at(-1)?.id);
	/**
	 * The room at the end of the list measures how far that part's title stands above the list's end;
	 * the style makes up what a window less the head line, the bar and the foot still lacks.
	 */
	const fit =
		(part: string): Attachment<HTMLElement> =>
		(node) => {
			const measure = () => {
				const title = document.getElementById(part);
				if (title) node.style.setProperty('--below', `${node.getBoundingClientRect().top - title.getBoundingClientRect().top}px`);
			};
			measure();
			const watch = new ResizeObserver(measure);
			if (node.parentElement) watch.observe(node.parentElement);
			return () => watch.disconnect();
		};

	/** whether the bar has come up against the head line and stays there */
	let stuck = $state(false);

	/**
	 * The bar tells the page how tall it stands, so a part's title and a year come to rest below it,
	 * and whether it is held under the head line, where a hairline parts it from the list beneath.
	 */
	const stand: Attachment<HTMLElement> = (node) => {
		const page = node.closest<HTMLElement>('.page');
		if (!page) return;
		const tell = () => page.style.setProperty('--bar', `${node.offsetHeight}px`);
		const look = () => {
			const top = parseFloat(getComputedStyle(node).top);
			stuck = getComputedStyle(node).position === 'sticky' && node.getBoundingClientRect().top <= top + 0.5 && scrollY > 0;
		};
		const watch = new ResizeObserver(() => {
			tell();
			look();
		});
		watch.observe(node);
		tell();
		look();
		addEventListener('scroll', look, { passive: true });
		return () => {
			watch.disconnect();
			removeEventListener('scroll', look);
			page.style.removeProperty('--bar');
		};
	};
</script>

<svelte:window onhashchange={onHash} />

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

	<div class="filters" class:stuck bind:this={filters} {@attach stand}>
		<div class="wrap line">
			<div class="pick" role="group" aria-label={t.filterArea[lang]}>
				<button type="button" aria-pressed={area === 'all'} onclick={() => choose('all')}>{t.allTopics[lang]}</button>
				{#each topics as topic (topic.id)}
					<button type="button" lang="en" aria-pressed={area === topic.id} onclick={() => choose(topic.id)}>{topic.name}</button>
				{/each}
			</div>
			{#if parts.length > 1}
				<nav class="to-kind" aria-label={t.pubKindsNav[lang]}>
					{#each parts as k (k.id)}
						<a href="#{k.id}" onclick={() => follow(k.id)}>{t.pubKinds[k.id][lang]}</a>
					{/each}
				</nav>
			{/if}
		</div>
		<p class="status" role="status">{status}</p>
	</div>

	<div class="wrap list" bind:this={list}>
		{#each parts as k (k.id)}
			<section class="kind" id={k.id}>
				<h2 class="t-sec">{t.pubKinds[k.id][lang]}</h2>
				{#each k.years as group (group.year)}
					<section class="by-year">
						<h3>{group.year}</h3>
						<ul class="rows">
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
		{#if deepest}<div class="room" {@attach fit(deepest)}></div>{/if}
	</div>
</div>

<style>
	.strip {
		position: relative;
		height: clamp(132px, 15vw, 264px);
		margin-top: -20px;
		margin-bottom: 28px;
		overflow: hidden;
		border-radius: 4px;
	}
	/* The bar is the paper of the head line carried down: it stays under it on a wide window, with a
	   hairline where the list passes beneath. */
	.filters {
		position: sticky;
		top: var(--head);
		z-index: 20;
		background: var(--paper);
		box-shadow: 0 1px 0 transparent;
		transition: box-shadow 0.18s var(--ease);
	}
	.filters.stuck {
		box-shadow: 0 1px 0 var(--line);
	}
	.line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 32px;
		padding-block: 12px;
	}
	.to-kind {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 28px;
		font-size: 15px;
		line-height: 1.4;
	}
	.to-kind a {
		padding-block: 6px;
		color: var(--ink-2);
		white-space: nowrap;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.24em;
		text-decoration-color: color-mix(in oklch, currentColor 30%, transparent);
		transition:
			color 0.18s var(--ease),
			text-decoration-color 0.18s var(--ease);
	}
	.to-kind a:hover,
	.to-kind a:focus-visible {
		color: var(--ink);
		text-decoration-color: var(--accent);
	}
	/* read out, not shown: what is chosen shows in the pressed choice */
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
	/* A part opens under a rule of ink with its title over the full width; its years stand in the
	   margin below. A link to a part brings its rule to rest just under the bar. */
	.kind {
		margin-top: 88px;
		padding-top: 22px;
		border-top: 1px solid var(--ink);
		scroll-margin-top: calc(var(--head) + var(--bar, 0px) + 28px);
	}
	.kind:first-child {
		margin-top: 44px;
	}
	/* Room for the parts followed to: what a window less the head line, the bar, the gap above the
	   rule and the foot that follows the list lacks below the furthest one's title. */
	.room {
		height: max(0px, calc(100lvh - var(--head) - var(--bar, 0px) - 28px - var(--foot, 0px) - var(--below, 100lvh)));
	}
	.kind .by-year {
		margin-top: 22px;
	}
	.kind .by-year + .by-year {
		margin-top: 44px;
	}
	.kind .by-year > h3 {
		top: calc(var(--head) + var(--bar, 0px) + 22px);
	}
	.none {
		margin-top: 48px;
		color: var(--ink-2);
	}
	@media (max-width: 900px) {
		/* On a narrow window the bar would take too much of it: it stays where it is. */
		.filters {
			position: static;
		}
		.filters.stuck {
			box-shadow: none;
		}
		.line {
			padding-block: 0;
		}
		.kind {
			margin-top: 64px;
			padding-top: 18px;
			scroll-margin-top: calc(var(--head) + 20px);
		}
		.kind:first-child {
			margin-top: 36px;
		}
		.room {
			height: max(0px, calc(100lvh - var(--head) - 20px - var(--foot, 0px) - var(--below, 100lvh)));
		}
		.kind .by-year {
			margin-top: 18px;
		}
		.kind .by-year + .by-year {
			margin-top: 28px;
		}
	}
</style>
