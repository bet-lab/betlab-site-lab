<script lang="ts" module>
	/** the building has shown the areas' signs since the site was opened: it does so once */
	let seen = false;
</script>

<script lang="ts">
	// Every publication of the lab's record, in three parts by kind — journal articles, conference
	// papers, other publications — and each part by year. Beside it stands a building at night whose windows
	// write the year being read (tower/Tower.svelte): the page opens before it, and it goes along with the
	// list.
	//
	// One choice narrows the list: the research area. Each area has a sign made of a few dots; a publication
	// carries the signs of its areas (and those of its keywords, see Signs), and the sign of the area chosen
	// (or pointed at) takes the light down the list. Before the list is reached the building draws it too, in
	// its windows, and shows the five of them once by itself; in a wide window the areas stand beside it there,
	// each a link to its papers, and go over into the list's bar once that has come up to them. The choice is
	// written into the address as `?area=<an area's address>` (the link an area's own page uses).
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { t } from '#lib/site/copy.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import type { Work } from '#lib/site/works.js';
	import AreaMark from '../AreaMark.svelte';
	import Choices from '../Choices.svelte';
	import Kinds from '../Kinds.svelte';
	import Short from '../Short.svelte';
	import { getSite, moved } from '../context.js';
	import { say } from '../copy.js';
	import { keepPlace } from '../place.js';
	import { theme } from '../theme.svelte.js';
	import Facade from '../tower/Facade.svelte';
	import Tower from '../tower/Tower.svelte';
	import YearBand from '../tower/YearBand.svelte';
	import WorkRow from '../WorkRow.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	let area = $state<TopicId | 'all'>('all');
	/** the area whose choice is under the pointer or has the focus */
	let near = $state<TopicId | null>(null);
	const lit = $derived(area === 'all' ? near : area);
	/** the area whose sign the building draws by itself: each of them once after the page has opened, then the year again */
	let toured = $state<TopicId | null>(null);
	/** … and the one whose sign is drawn in the building's windows */
	const sign = $derived(near ?? (area === 'all' ? toured : area));

	let turn = 0;
	/** ms the year stands before the first, and each of them */
	const REST = 1500, EACH = 2300;
	const stop = () => {
		cancelAnimationFrame(turn);
		toured = null;
	};
	/** on a phone the areas stand in a row that runs past the window: it goes along with the signs, and back */
	const follow = (id: TopicId | null) => {
		const row = bar?.querySelector<HTMLElement>('.row'), word = id && row?.querySelector(`[data-area="${id}"]`)?.closest('button');
		if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: word ? word.offsetLeft - (row.clientWidth - word.offsetWidth) / 2 : 0, behavior: 'smooth' });
	};
	const tour = () => {
		// (whoever is already on the way, has chosen, or wants less motion is shown the year alone)
		if (seen || scrollY > 8 || near || area !== 'all' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		seen = true;
		// (by the frames, as the building goes: a page out of sight waits)
		let last = performance.now(), into = -REST;
		const go = (now: number) => {
			into += Math.min(100, now - last);
			last = now;
			const id = into < 0 ? null : (topics[Math.floor(into / EACH)]?.id ?? null);
			if (id !== toured) follow((toured = id));
			if (into < EACH * topics.length) turn = requestAnimationFrame(go);
		};
		turn = requestAnimationFrame(go);
	};
	// the reader's own hand comes first
	$effect(() => {
		if (near || area !== 'all') stop();
	});
	onMount(() => {
		const moved = () => {
			// (until the building is there the page tells itself how far it has gone)
			if (!led) leave(matchMedia('(prefers-reduced-motion: reduce)').matches ? +(scrollY > 0.1 * innerHeight) : Math.min(1, Math.max(0, scrollY / (0.52 * innerHeight))));
			if (scrollY <= 8) return;
			if (toured) follow(null);
			stop();
		};
		moved();
		addEventListener('scroll', moved, { passive: true });
		addEventListener('keydown', stop);
		addEventListener('pointerdown', stop);
		return () => {
			stop();
			removeEventListener('scroll', moved);
			removeEventListener('keydown', stop);
			removeEventListener('pointerdown', stop);
		};
	});
	// The address is read in the browser only: a prerendered page has no query (an effect does not run
	// while the page is written out). A value the page does not know stands for All.
	const areaOf = (slug: string | null) => topics.find((x) => x.slug === slug)?.id ?? 'all';
	keepPlace(
		() => list,
		'.kind',
		() => areaOf(page.url.searchParams.get('area')) !== 'all'
	);
	// The list follows the address however it changes — a link, the head line's Publications panel, a
	// way back or forward in either language, also a way back the router takes without a navigation
	// (over a link to a part of this page) — before the router seeks the place, so that it finds the
	// part a link names (#journal …) and the length a way back or forward left. On arrival it changes
	// once the written page has come alive, not while it does.
	$effect(() => {
		area = areaOf(page.url.searchParams.get('area'));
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
		if (/^#(journal|conference|other)/.test(url.hash) && !places.includes(url.hash.slice(1))) url.hash = '';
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
	/** the part an area's papers begin with */
	const begins = (id: TopicId) => kinds.find((k) => recent.some((w) => w.type === k && topicsOf(w).includes(id))) ?? 'journal';
	let house = $state<HTMLElement>();
	let names = $state<HTMLElement>();
	/** From its place beside the building each area goes to its own word in the bar over the list: how far (px), and how
	 *  small its name is there. */
	let ways: { el: HTMLElement; name: HTMLElement; x: number; y: number; k: number; dx: number; dy: number }[] = [];
	/** How far the page goes until they leave (px): the list's heading has come up near the last of them, and the bar is
	 *  close by. … and until the bar has stopped under the head line. */
	let due = 200, rest = 1e6;
	const measure = () => {
		ways = [];
		if (!names || !bar || !names.offsetWidth) return;
		const foot = (names.closest('section')?.getBoundingClientRect().bottom ?? 0) + scrollY, over = bar.getBoundingClientRect().top;
		rest = foot - (parseFloat(getComputedStyle(bar).top) || 64);
		// (they are held in the window at this height)
		const held = parseFloat(getComputedStyle(names).top), top = names.getBoundingClientRect().top - held;
		const mid = (r: DOMRect) => r.top + r.height / 2;
		for (const el of names.querySelectorAll<HTMLElement>('a')) el.style.transform = '';
		for (const el of names.querySelectorAll<HTMLElement>('a')) {
			const mark = el.querySelector('.mark'), name = el.querySelector('span');
			const to = [...bar.querySelectorAll(`.row [data-area]`)].find((x) => x.getAttribute('data-area') === mark?.getAttribute('data-area')), word = to?.closest('button')?.querySelector('.name');
			if (!mark || !name || !to || !word) continue;
			name.style.transform = '';
			const a = mark.getBoundingClientRect(), b = to.getBoundingClientRect(), n = name.getBoundingClientRect(), m = word.getBoundingClientRect();
			// (the bar may be stopped under the head line: its own place is where the opening ends)
			ways.push({ el, name, x: b.left - a.left, y: b.top - over + foot - (a.top - top), k: m.width / n.width, dx: m.left - b.left - (n.left - a.left), dy: mid(m) - b.top - (mid(n) - a.top) });
		}
		due = foot + bar.offsetHeight - (held + names.offsetHeight) - 30;
	};
	let gone = 0, led = false;
	/** how far the areas are on their way into the bar, and where they are to be */
	let way = 0, to = 0, ahead = 0, flight = 0, last = 0;
	/** How far the camera has drawn back (Tower). The areas stand beside the building until the bar has come up close to
	 *  them; then they go over into it by themselves, all at once, whether the page moves on or not: wherever it is left,
	 *  they stand in the one place or the other. Where the building is a still they go up with the page. */
	const leave = (back: number) => {
		const fresh = !led || back < 0 || matchMedia('(prefers-reduced-motion: reduce)').matches;
		gone = back;
		if (!house || !names) return;
		house.classList.add('led');
		house.classList.toggle('still', back < 0);
		// (as far as the building has made room for them; a little earlier on the way back up, so that they do not waver)
		const at = Math.min(0.96, Math.max(0.36, due / (0.52 * innerHeight)));
		to = back < 0 ? 0 : back > (to ? at - 0.06 : at) ? 1 : 0;
		// (a page that runs on takes them along, before the list has come up under them)
		ahead = to ? Math.min(1, ((back - at) * 0.52 * innerHeight) / 110) : 0;
		if (fresh) way = to;
		if (way !== to && !flight) {
			last = performance.now();
			flight = requestAnimationFrame(fly);
		}
		lay();
	};
	const fly = (now: number) => {
		const d = Math.min(50, now - last) / 560;
		last = now;
		way = to > way ? Math.min(to, Math.max(way + d, Math.min(ahead, way + 3 * d))) : Math.max(to, way - d);
		flight = way === to ? 0 : requestAnimationFrame(fly);
		lay();
	};
	const lay = () => {
		if (!house || !names) return;
		const part = (a: number, b: number, t = way) => {
			const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
			return x * x * (3 - 2 * x);
		};
		// (across a little ahead of down, so that on the way no name runs over another)
		const x = part(0, 0.74), y = part(0.12, 0.9), there = part(0.9, 1), clear = Math.min(there, part(0.5, 0.6, gone));
		house.classList.toggle('coming', gone >= 0 && clear < 1);
		house.style.setProperty('--come', y.toFixed(3));
		house.style.setProperty('--there', there.toFixed(3));
		house.style.setProperty('--clear', clear.toFixed(3));
		names.style.opacity = there ? (1 - there).toFixed(3) : '';
		names.style.visibility = there === 1 ? 'hidden' : '';
		if (there === 1) return;
		const at = Math.min(scrollY, rest);
		for (const w of ways) {
			w.el.style.transform = x ? `translate(${(w.x * x).toFixed(2)}px, ${((w.y - at) * y).toFixed(2)}px)` : '';
			w.name.style.transform = x ? `translate(${(w.dx * x).toFixed(2)}px, ${(w.dy * x).toFixed(2)}px) scale(${(1 + (w.k - 1) * x).toFixed(4)})` : '';
		}
	};
	onMount(() => {
		const again = () => {
			measure();
			leave(gone);
		};
		const size = new ResizeObserver(again);
		for (const el of [house, bar, names]) if (el) size.observe(el);
		void document.fonts.ready.then(again);
		return () => {
			size.disconnect();
			cancelAnimationFrame(flight);
		};
	});
	/** A link of the opening is taken by the router (Shell); on its way down to the list the page glides, so that the
	 *  building can be seen to draw back. */
	const glide = (e: MouseEvent) => {
		if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const { style } = document.documentElement;
		style.scrollBehavior = 'smooth';
		const done = () => {
			clearTimeout(late);
			removeEventListener('scrollend', done);
			style.scrollBehavior = '';
		};
		const late = setTimeout(done, 1600);
		addEventListener('scrollend', done);
	};
	/** every place of the list a link can name: its parts, and their years */
	const places = $derived(parts.flatMap((k) => [k.id, ...k.years.map((g) => `${k.id}-${g.year}`)]));
	// What a screen reader hears when the choice changes the list: the area chosen, never a count
	// (the page shows no number of publications), and that nothing matches when so.
	const areaName = $derived(area === 'all' ? t.allTopics[lang] : (topics.find((x) => x.id === area)?.name ?? ''));
	const status = $derived(parts.length === 0 ? `${areaName} — ${t.none[lang]}` : areaName);

	/** the head line's height (style.css) and what stays over the list under it */
	let head = $state(64);
	onMount(() => {
		const read = () => (head = document.querySelector('header')?.offsetHeight ?? 64);
		read();
		addEventListener('resize', read);
		return () => removeEventListener('resize', read);
	});
	/** the paper under the pointer or with the focus: somebody has a light on for it in the building */
	let over = $state<string | null>(null);
	$effect(() => {
		const node = list;
		if (!node) return;
		const paper = (e: Event) => (e.target as Element).closest?.('li')?.querySelector('.title')?.textContent ?? null;
		const at = (e: Event) => (over = paper(e));
		const off = () => (over = null);
		node.addEventListener('pointerover', at);
		node.addEventListener('focusin', at);
		node.addEventListener('pointerleave', off);
		node.addEventListener('focusout', off);
		return () => {
			node.removeEventListener('pointerover', at);
			node.removeEventListener('focusin', at);
			node.removeEventListener('pointerleave', off);
			node.removeEventListener('focusout', off);
		};
	});
</script>

<svelte:head>
	<title>Publications · betlab</title>
</svelte:head>

<div class="house e1v4-ends" bind:this={house}>
	<!-- at night the head line is clear over the whole of it -->
	<div class="sky" data-e1v4-under={theme.mode === 'light' ? undefined : ''}></div>
	<div class="lid" aria-hidden="true"></div>

	<section class="wrap opening">
		<div class="stand">
			<div class="words">
				<h1 class="h-page" lang="en">Publications</h1>
				<p class="lead"><Short text={t.pubsLead[lang]} /></p>
			</div>
		</div>
		<!-- in a wide window: where the areas' bar is not yet in sight -->
		<div class="areas">
			<nav aria-label={t.filterArea[lang]} bind:this={names}>
				<ul onpointerleave={() => (near = null)}>
					{#each topics as x (x.id)}
						<li>
							<a
								href="{site.to('publications/', { area: x.slug })}#{begins(x.id)}"
								lang="en"
								class:lit={(lit ?? toured) === x.id}
								onpointerenter={() => (near = x.id)}
								onfocus={(e) => e.currentTarget.matches(':focus-visible') && (near = x.id)}
								onblur={() => (near = null)}
								onclick={glide}><AreaMark area={x.id} lit={(lit ?? toured) === x.id} /><span>{x.name}</span></a
							>
						</li>
					{/each}
				</ul>
			</nav>
		</div>
	</section>
	<!-- (after the words and the areas, for those who go through the page by key or by ear) -->
	<Tower {parts} choice={area} cover={head + (barHeight ?? 147)} label={lang === 'ko' ? '해' : 'Years'} {over} {sign} leave={(back) => ((led = true), leave(back))} up={tour} />
	<!-- in a narrow window -->
	<div class="band"><Facade year={parts[0]?.years[0]?.year} {sign} up={tour} /></div>

	<div class="wrap bar" bind:this={bar} bind:offsetHeight={barHeight}>
		<Choices label={t.filterArea[lang]} items={choices} value={area} {choose} near={{ area: near ?? toured, set: (id) => (near = id) }} />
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
					<section class="year" id="{k.id}-{group.year}">
						<h3 data-year={group.year}>{group.year}</h3>
						<!-- (the first year is written in the building right above) -->
						{#if k !== parts[0] || group !== k.years[0]}<div class="turn"><YearBand year={group.year} /></div>{/if}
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
</div>

<style>
	.house {
		position: relative;
		padding-bottom: clamp(96px, 12vw, 176px);
	}
	.sky,
	.lid {
		display: none;
	}
	.opening {
		padding-bottom: clamp(36px, 5vw, 64px);
	}
	.areas {
		display: none;
	}
	/* ---- a wide window: the building on the right, the page in the column beside it ---- */
	@media (min-width: 1101px) {
		.house {
			/* the tower far off: a bay is three dots wide, or four finer ones where the screen has the pixels for them;
			   27 bays, the pier that ends them, and something of the building's other side */
			--pitch: 9px;
			--net: 3;
			--side: 32px;
			--tower: calc(27.165 * var(--pitch) + var(--side));
			--aside: clamp(36px, 3.4vw, 76px);
			/* where the picture starts under the window's top: at night behind the clear head line */
			--under: 0px;
			/* the opening is a little less high than the window (at rest nothing of the bar shows, see .coming), so that
			   the list is there as soon as the building has moved out of its way */
			--open: max(86svh, 100svh - 96px);
			--word: clamp(16.5px, 1.32vw, 21px);
			--lead: clamp(6px, 1.15svh, 11px);
		}
		:global(html[data-e1v4-theme='light']) .house {
			--under: var(--head);
		}
		.band {
			display: none;
		}
		.sky {
			display: block;
			position: absolute;
			inset: 0;
			pointer-events: none;
		}
		.house > :is(.opening, .list) {
			position: relative;
		}
		.house > :is(.opening, .bar, .list) {
			width: auto;
			margin-right: calc(var(--tower) + var(--aside));
			padding-right: 0;
		}
		.list :global(.year) {
			grid-template-columns: 108px minmax(0, 1fr);
		}
		.house > .opening {
			display: flex;
			flex-direction: column;
			min-height: var(--open);
			/* the bar comes up with a head line's height of ground over it, which is not to touch the words */
			padding-bottom: calc(var(--head) + 24px);
			margin-right: 0;
			padding-right: 60vw;
		}
		/* they stand where they are while the building draws back, until the areas have come up to them */
		.stand {
			flex: 1;
			padding-bottom: 40px;
		}
		.words {
			position: sticky;
			top: var(--title-top);
		}
		/* the areas are held in the window too while the building draws back: the bar comes up to them */
		.areas {
			display: block;
			position: absolute;
			z-index: 22;
			inset: 0 auto 0 var(--pad);
			pointer-events: none;
		}
		/* (where they go up with the page, the words over them go before them) */
		.house:is(:not(:global(.led)), :global(.still)) .stand {
			padding-bottom: calc(5 * (1.28 * var(--word) + 2 * var(--lead)) + 40px);
		}
		.house:global(.led) .areas {
			bottom: -60svh;
		}
		.areas nav {
			position: sticky;
			top: calc(var(--open) - var(--head) - 24px - 5 * (1.28 * var(--word) + 2 * var(--lead)));
			width: max-content;
			pointer-events: auto;
		}
		.areas span {
			transform-origin: 0 50%;
		}
		/* with a still for a building nothing moves, and the bar waits below the window */
		.house:global(.still) {
			--open: 104svh;
		}
		.house:global(.still) .areas {
			bottom: 0;
		}
		/* on their way the bar has only what they do not bring, and the building may still stand over the last column */
		@media (scripting: enabled) {
			/* (a page that comes alive late shows it all the same) */
			.house:not(:global(.still)) {
				--still: 100svh;
			}
			.house:not(:global(.led)) > .bar {
				animation: bar-in 0.5s 2.4s both;
			}
			.house:global(.coming) > .bar {
				border-color: transparent;
			}
			.house:global(.coming) .to-kind {
				opacity: var(--come, 0);
			}
			.house:global(.coming) .bar :global(.row > button) {
				opacity: var(--there, 0);
				transition: none;
			}
			.house:global(.coming) .list :global(.rows .in) {
				opacity: var(--clear, 0);
				transition: none;
			}
		}
		@media (scripting: none) {
			.house {
				--open: 104svh;
			}
		}
		.areas a {
			display: flex;
			gap: 14px;
			padding-block: var(--lead);
			font-family: var(--display);
			font-size: var(--word);
			line-height: 1.28;
			font-weight: 440;
			letter-spacing: -0.008em;
			transition: color 0.3s;
		}
		.areas a :global(.mark) {
			margin-top: 3px;
		}
		.areas span {
			text-decoration: underline;
			text-decoration-color: var(--ink-3);
			text-decoration-thickness: 1px;
			text-underline-offset: 0.2em;
			transition: text-decoration-color 0.3s;
		}
		.areas .lit {
			color: var(--amber);
		}
		.areas .lit span {
			text-decoration-color: var(--amber);
		}
		/* at night, the words of the opening are gone before they reach the names of the clear head line */
		:global(html:not([data-e1v4-theme='light'])) .lid {
			display: block;
			position: sticky;
			top: 0;
			z-index: 1;
			height: 0;
		}
		.lid::before {
			content: '';
			position: absolute;
			inset: 0 auto auto 0;
			width: 40vw;
			height: calc(var(--head) + 40px);
			background: linear-gradient(var(--bg) var(--head), transparent);
			mask-image: linear-gradient(90deg, #000 calc(100% - 40px), transparent);
		}
		/* … and those of the list under the bar */
		.bar::before {
			content: '';
			position: absolute;
			inset: auto 0 100%;
			height: var(--head);
			background: var(--bg);
		}
	}
	@media (min-width: 1101px) and (min-resolution: 1.5dppx) {
		.house {
			--pitch: 10px;
			--net: 4;
			--side: 36px;
		}
	}
	@media (min-width: 1700px) {
		.house {
			--pitch: 12px;
			--net: 4;
			--side: 44px;
		}
	}
	@media (min-width: 1101px) and (max-width: 1239.98px) {
		.bar :global(.row:not(.plain)) {
			column-gap: 24px;
		}
	}
	/* the areas in two lines of three (Choices has them so below 1430px, in a page without a building) */
	@media (min-width: 1430px) and (max-width: 1859.98px) {
		.bar :global(.row:not(.plain)) {
			display: grid;
			grid-template-columns: repeat(3, max-content);
			column-gap: clamp(20px, 3.4vw, 48px);
		}
	}
	/* where the column is short, the place a paper appeared goes under its title */
	@media (min-width: 1101px) and (max-width: 1379.98px) {
		.list :global(.rows > li) {
			grid-template-columns: 74px minmax(0, 1fr);
		}
		.list :global(.rows > li > .in) {
			grid-column: 2;
			padding-left: 0;
		}
	}
	@keyframes bar-in {
		from {
			opacity: 0;
		}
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
	/* the bar's height until it is measured (`--bar`, no script yet): the areas take one line from 1860px and
	   two below it (Choices) */
	.list {
		--bar-fit: 103px;
		padding-top: 28px;
	}
	@media (max-width: 1859.98px) {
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
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.to-kind a:active {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	/* (a finger that has gone to a part leaves no colour behind on the link) */
	@media (hover: hover) {
		.to-kind a:hover {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	/* a part reached from the bar comes to rest with its heading 30px below it */
	.kind {
		scroll-margin-top: calc(var(--head) + var(--bar, var(--bar-fit)) + 30px);
	}
	.kind > .year {
		scroll-margin-top: calc(var(--head) + var(--bar, var(--bar-fit)));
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
	.turn {
		display: none;
	}
	.none {
		padding-block: 56px;
		color: var(--ink-2);
	}
	@media (max-width: 1100px) {
		.band {
			position: relative;
			margin-bottom: 20px;
		}
		/* at night the building has no edge: it goes up and down into the dark of the page */
		:global(html:not([data-e1v4-theme='light'])) .band {
			margin-top: -26px;
			margin-bottom: 4px;
		}
		:global(html:not([data-e1v4-theme='light'])) .band::before,
		:global(html:not([data-e1v4-theme='light'])) .band::after {
			content: '';
			position: absolute;
			inset: 0 0 auto;
			z-index: 1;
			height: 28%;
			background: linear-gradient(var(--bg), rgb(6 13 22 / 0.8) 26%, rgb(6 13 22 / 0.3) 64%, transparent);
			pointer-events: none;
		}
		:global(html:not([data-e1v4-theme='light'])) .band::after {
			inset: auto 0 -1px;
			transform: scaleY(-1);
		}
		/* the word of the sign the building is drawing */
		.bar :global(button:has(.mark.lit) .name) {
			color: var(--ink);
		}
		.opening {
			padding-bottom: clamp(28px, 4vw, 44px);
		}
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
		/* a phone: a year begins with a piece of the building, as wide as the window */
		@container pubs (width < 620px) {
			.turn {
				display: block;
				margin: 8px calc(-1 * var(--pad)) 14px;
			}
			.kind .year > h3:has(+ .turn) {
				position: absolute;
				clip-path: inset(50%);
			}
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
