<script lang="ts">
	// Every publication of the lab's record, in three parts by kind — journal articles, conference
	// papers, other publications — and each part by year. One choice narrows the list: the research
	// area, written into the address (`?area=<an area's address>`, the link an area's own page uses).
	// The bar under the film holds the areas and a way straight to each part; on a wide window it
	// stays under the head line while the list passes.
	import { flushSync, tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { afterNavigate, goto, onNavigate } from '$app/navigation';
	import { navigating } from '$app/state';
	import { t } from '#lib/site/copy.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import { getSite } from '../context.js';
	import Frame from '../Frame.svelte';
	import Held from '../Held.svelte';
	import { inkOf } from '../film/index.js';
	import { thinned } from '../motion.js';
	import { slides } from '../row.js';
	import WorkRow from '../WorkRow.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	/** With every area, the strip above the list has the opening's picture, along the street: the tower's foot among the
	 *  other buildings (its middle is a wall of glass and the sky). */
	const STREET = [0.75, 0.92] as const;

	const kinds = ['journal', 'conference', 'other'] as const;
	/** an address's fragment as the router reads it: a name may come escaped */
	const nameIn = (url: URL | null | undefined) => {
		try {
			return decodeURIComponent(url?.hash.slice(1) ?? '');
		} catch {
			return '';
		}
	};
	/** what an address asks for: an area (a value the page does not know stands for every one) and a part */
	const read = (url: URL | null | undefined) => ({
		area: topics.find((x) => x.slug === url?.searchParams.get('area'))?.id ?? ('all' as const),
		part: kinds.find((k) => k === nameIn(url)) ?? ''
	});
	const bring = (part: string) => document.getElementById(part)?.scrollIntoView({ block: 'start', behavior: 'instant' });

	// A list read from the top ends where it ends. Once a part has been gone to in an area, that area's
	// list ends with room for its last part (see `fit`), and keeps it while this page stays open, until
	// an area is chosen in the bar: a page that never grows shorter under the reader puts back and
	// forward, and a change of language, where they were, the foot of the page included; the list of an
	// area no part was gone to in has none. A page drawn again (come back to from another page, or
	// reloaded) gets the room back where the reader's place asks for it (see `putBack`).
	// The address is read in the browser only: a page written out ahead of time has no query. Come to
	// from another page of the site, the list is set from the address before the page is drawn.
	const coming = read(navigating.to?.url);
	let area = $state<TopicId | 'all'>(coming.area);
	/** the areas a part has been gone to in */
	let roomed = $state<(TopicId | 'all')[]>(coming.part ? [coming.area] : []);
	const named = $derived(roomed.includes(area));
	const lay = () => {
		if (!roomed.includes(area)) roomed = [...roomed, area];
	};
	const take = (url: URL | null | undefined) => {
		const now = read(url);
		area = now.area;
		if (now.part) lay();
		return now;
	};

	type Place = { x: number; y: number };
	/**
	 * The place a way back or forward comes to: the router keeps one for each entry of the history,
	 * each part gone to included, however many entries the way spans. The router puts the reader
	 * there itself, except between addresses an area was chosen across (written with `reset: false`,
	 * so the focus stays on the bar); and a list drawn anew, without the room its last part had, may
	 * end short of the place. Once the list stands, the room is laid if the place asks for it, and the
	 * reader put there.
	 */
	const putBack = (at: Place | null) => {
		if (!at) return;
		if (!named && at.y > document.documentElement.scrollHeight - innerHeight + 1) {
			lay();
			flushSync();
		}
		if (Math.round(scrollY) !== Math.round(at.y)) scrollTo(at.x, at.y);
	};
	/**
	 * A way back or forward across a choice of area (written with `reset: false`) leaves the focus where
	 * it was, on the bar, and Tab would go on from there over a list that has changed under it. Come to
	 * an address that names a part, the part is made where Tab goes on from, as the router does after
	 * any other navigation: it takes the focus for a moment, without keeping the means to. A focus
	 * elsewhere on the page is let be, and so is a page in a frame that does not have the focus (the
	 * router leaves it too: focusing in such a frame would take the focus from the page around it).
	 */
	const startAt = (part: string) => {
		const el = part ? document.getElementById(part) : null;
		const now = document.activeElement;
		if (!el || !(now === document.body || !!filters?.contains(now))) return;
		if (window.parent !== window && !document.hasFocus()) return;
		el.setAttribute('tabindex', '-1');
		el.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
		el.removeAttribute('tabindex');
	};
	/** the place of the entry a way back or forward is coming to, until the list stands */
	let coming_to: Place | null = navigating.type === 'popstate' ? (navigating.to?.scroll ?? null) : null;

	/** the address an area chosen in the bar is being written into, while it is (see `choose`) */
	let choosing = '';
	// Moving within this page to another address (an area from elsewhere or from the bar, the other
	// language, back and forward across them), the list is set before it is drawn, as above. This
	// comes after the router has kept where the reader was on the address left, so a way back finds
	// them there. An area chosen in the bar starts without room, and once the list is drawn and the
	// reader left where they were, its start is brought back under the bar if they were deep in it.
	onNavigate(({ from, to, type }) => {
		if (!to?.route.id || to.route.id !== from?.route.id) return;
		coming_to = type === 'popstate' ? to.scroll : null;
		const chosen = choosing !== '' && to.url.href === choosing;
		if (chosen) roomed = [];
		take(to.url);
		if (chosen) return bringListBack;
	});

	// A part typed into the address on this page: the room comes with it, then the part is brought up.
	const onHash = async () => {
		const part = read(new URL(location.href)).part;
		if (!part || named) return;
		lay();
		await tick();
		bring(part);
	};

	// A page opened afresh is drawn with every area and set from its address once it is up, then
	// brought to the part its address names; a page reloaded, or returned to from another site, is
	// put back where the reader was, now that the list stands as it did. An old link's `type=` is let be.
	afterNavigate(async ({ to, type }) => {
		if (type === 'popstate') {
			const at = coming_to;
			coming_to = null;
			putBack(at);
			startAt(read(to?.url).part);
			return;
		}
		if (type !== 'enter') return;
		const now = take(to?.url);
		const how = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
		const was = how === 'reload' || how === 'back_forward' ? to?.scroll : null;
		if (!was && !now.part) return;
		await tick();
		if (was) putBack(was);
		else bring(now.part);
	});

	// A choice is written into the address, so it survives a reload and the way back, can be passed
	// on, and is kept when the language is changed. Other parts of the query stay; a part named after
	// `#` goes, as the new list may not have it. The area already chosen, pressed again, changes nothing.
	// The choice takes the place of the address it was made at, except where that address names a
	// part the list has: the way back then returns to that part, in the area it was in, where the
	// reader was (a part the area has no papers of was no place to be at).
	// (Taken over, that address would sit in the history beside the list before it as one page, and
	// the way back would come to an address of one area over the list of another.) The list itself
	// changes as the address does (see `onNavigate`), not before: the router keeps where the reader
	// was only then, and the list must still stand as they read it.
	const choose = async (id: TopicId | 'all') => {
		if (id === area) return;
		const url = new URL(location.href);
		const { part } = read(url);
		const fromPart = part !== '' && !!document.getElementById(part);
		const slug = topics.find((x) => x.id === id)?.slug;
		if (slug) url.searchParams.set('area', slug);
		else url.searchParams.delete('area');
		url.hash = '';
		const href = (choosing = url.href);
		// a choice overtaken by another, sooner than it is written, is let go
		await goto(url, { replace: !fromPart, reset: false }).catch(() => {});
		if (choosing === href) choosing = '';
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

	/**
	 * The last part can be short enough that the page would end before its title came up under the
	 * bar. While the address names a part, the list ends with the room it lacks: what the page,
	 * without the room, falls short of to let that title rest where a link to it brings it (its
	 * `scroll-margin-top` from the window's top). What serves the last part serves every part above
	 * it, so going from part to part leaves the page as long as it was. It is measured again as soon
	 * as the area or the language changes the list, before a way back puts the reader where they
	 * were, and again when the list, the foot or the window resizes.
	 */
	const last = $derived(parts.at(-1)?.id);
	const fit =
		(part: string, _list: string): Attachment<HTMLElement> =>
		(node) => {
			const measure = () => {
				const title = document.getElementById(part);
				if (!title) return;
				const end = document.documentElement.scrollHeight - node.offsetHeight;
				const rest = parseFloat(getComputedStyle(title).scrollMarginTop) || 0;
				const top = title.getBoundingClientRect().top + scrollY;
				node.style.height = `${Math.max(0, Math.ceil(top - rest + innerHeight - end))}px`;
			};
			measure();
			// the list and the foot set the distance; the room, outside both, does not move what it watches
			const watch = new ResizeObserver(measure);
			for (const el of [node.previousElementSibling, document.querySelector('footer')]) if (el) watch.observe(el);
			addEventListener('resize', measure);
			return () => {
				watch.disconnect();
				removeEventListener('resize', measure);
			};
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
		<p class="lead"><Held text={t.pubsLead[lang]} loose /></p>
	</header>

	<!-- The film above the list: the chosen area's frame, its colour coming in as it is chosen; with
	     every area, the opening frame. -->
	<div class="wrap strip" aria-hidden="true">
		{#key area}<Frame id={area === 'all' ? 'open' : area} at={area === 'all' ? STREET : undefined} when="now" eager />{/key}
	</div>

	<div class="filters" class:stuck bind:this={filters} {@attach stand}>
		<div class="wrap line">
			<div class="pick" role="group" aria-label={t.filterArea[lang]} {@attach slides}>
				<button type="button" data-word={t.allTopics[lang]} aria-pressed={area === 'all'} onclick={() => choose('all')}>{t.allTopics[lang]}</button>
				{#each topics as topic (topic.id)}
					<button type="button" lang="en" data-word={topic.name} aria-pressed={area === topic.id} onclick={() => choose(topic.id)}>{topic.name}</button>
				{/each}
			</div>
			{#if parts.length > 1}
				<nav class="to-kind" aria-label={t.pubKindsNav[lang]}>
					{#each parts as k (k.id)}
						<a href="#{k.id}" onclick={lay}>{t.pubKinds[k.id][lang]}</a>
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
	</div>
	{#if last && named}<div class="room" {@attach fit(last, `${area} ${lang}`)}></div>{/if}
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
	/* A part never takes the focus itself (a click on its text would send Tab back to its start). A link
	   that leads to it makes it, for a moment, where Tab goes on from: no ring around the whole list then. */
	.kind:focus {
		outline: none;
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
	/* a paper reached by the keyboard (backwards too) stops below the bar, not under it */
	.rows :global(:where(a[href], button)) {
		scroll-margin-top: calc(var(--head) + var(--bar, 0px) + 12px);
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
		.rows :global(:where(a[href], button)) {
			scroll-margin-top: calc(var(--head) + 12px);
		}
		.kind:first-child {
			margin-top: 36px;
		}
		.kind .by-year {
			margin-top: 18px;
		}
		.kind .by-year + .by-year {
			margin-top: 28px;
		}
	}
</style>
