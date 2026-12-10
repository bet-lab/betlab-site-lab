<script lang="ts">
	// Every publication of the lab's record, in three parts by kind — journal articles, conference
	// papers, other publications — and each part by year. One choice narrows the list: the research
	// area, written into the address (`?area=<an area's address>`, the link an area's own page uses).
	// The bar under the film holds the areas and a way straight to each part; on a wide window it
	// stays under the head line while the list passes.
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { afterNavigate, goto } from '$app/navigation';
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

	let area = $state<TopicId | 'all'>('all');
	/**
	 * The part a link was followed to. The last part can be short enough that the page would end
	 * before its title came up under the bar; the part followed to is given that room, and only it,
	 * so a list read from the top still ends where it ends.
	 */
	let reached = $state('');
	const kinds = ['journal', 'conference', 'other'] as const;

	// The address is read in the browser only: a page written out ahead of time has no query. A value
	// the page does not know stands for every area; an old link's `type=` is let be. An address that
	// names a part (`#conference`) is brought to that part once it has its room.
	afterNavigate(async ({ to, type }) => {
		area = topics.find((x) => x.slug === to?.url.searchParams.get('area'))?.id ?? 'all';
		reached = kinds.find((k) => `#${k}` === to?.url.hash) ?? '';
		if (type === 'enter' && reached) {
			await tick();
			document.getElementById(reached)?.scrollIntoView({ block: 'start', behavior: 'instant' });
		}
	});

	// A choice is written into the address, so it survives a reload and the way back, can be passed
	// on, and is kept when the language is changed. Other parts of the query stay; a part named after
	// `#` goes, as the new list may not have it. The area already chosen, pressed again, changes nothing.
	const choose = async (id: TopicId | 'all') => {
		if (id === area) return;
		area = id;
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
						<a href="#{k.id}" onclick={() => (reached = k.id)}>{t.pubKinds[k.id][lang]}</a>
					{/each}
				</nav>
			{/if}
		</div>
		<p class="status" role="status">{status}</p>
	</div>

	<div class="wrap list" bind:this={list}>
		{#each parts as k (k.id)}
			<section class="kind" class:reached={reached === k.id} id={k.id}>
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
	/* Room for the part followed to: a window less the head line, the bar, the gap above the rule,
	   and the foot that follows the list. */
	.kind.reached {
		min-height: calc(100lvh - var(--head) - var(--bar, 0px) - 28px - var(--foot, 0px));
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
		.kind.reached {
			min-height: calc(100lvh - var(--head) - 20px - var(--foot, 0px));
		}
		.kind .by-year {
			margin-top: 18px;
		}
		.kind .by-year + .by-year {
			margin-top: 28px;
		}
	}
</style>
