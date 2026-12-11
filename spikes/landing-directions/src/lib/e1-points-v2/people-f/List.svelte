<script lang="ts">
	// F, the wall: everyone as an upright picture of one size, set close together in one wall that takes
	// as many columns as the window allows, the name and position small under each. Pointing at a
	// picture (or reaching it with the keyboard) brings up, over it, the research interest and the signs
	// of the research areas (Escape puts them away again); on a touch screen, or in a tile too narrow for
	// them, they stand under the position. The groups are a choice above the wall (all, or one group), made from the members
	// themselves: one group, no choice. The choice belongs to the step in the browser's history, so going
	// back to the list, or loading it again, finds it as it was. The whole picture is the way to the member's profile, and the
	// same frame opens it.
	import { afterNavigate, replaceState, snapshot } from '$app/navigation';
	import { page } from '$app/state';
	import { SvelteSet } from 'svelte/reactivity';
	import { t } from '#lib/site/copy.js';
	import { areasOf, people, personBySlug } from '#lib/site/people.js';
	import { topics } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite, moved } from '../context.js';
	import { comeBack, leave } from '../people-kit/back.js';
	import { firstOf, photoOf } from '../people-kit/photos.js';
	import { groupName, groupsOf } from '../people-kit/roster.js';
	import { tie } from '../people-kit/words.js';
	import { say } from './copy.js';
	import Opening from '../people-kit/Opening.svelte';
	import { HERE, PREFIX } from './here.js';

	const site = getSite();
	const lang = $derived(site.lang);
	const groups = groupsOf(people);
	const tiles = people.map((p) => ({ p, areas: areasOf(p).map((id) => topics.find((x) => x.id === id)!) }));
	/** the first row of the wall on a wide window */
	const early = firstOf(people, 9);

	/** a group this list has, or none */
	const groupOf = (v: unknown) => (typeof v === 'string' && groups.some((g) => g.group === v) ? v : null);
	/** the choice kept in this history step (put there by `choose`; the site's PageState does not name it) */
	const KEY = 'peopleGroup';
	const keptChoice = () => groupOf((page.state as Record<string, unknown>)[KEY]);

	/** the router's number for the history step the browser is at (its own mark in the step; none on the
	 * server, or if the router marks its steps otherwise) */
	const stepNow = () => {
		if (typeof history === 'undefined') return undefined;
		const n = (history.state as Record<string, { historyIndex?: unknown } | undefined> | null)?.['sveltekit:metadata']?.historyIndex;
		return typeof n === 'number' ? n : undefined;
	};

	/** the group shown alone, or none (everyone): as this history step has it. A choice shows at once; the
	 * router writes it into the step (the whole address, its part too) a moment later. */
	let only = $state<string | null>(keptChoice());
	/** the step whose choice the list shows: the router writes a new step before it draws its page, and the
	 * browser is at a step it goes back or forward to before the page follows, so the step the browser is
	 * at when the list takes a choice is the one the choice belongs to — unless the browser has already gone
	 * on (a second step back while the page still follows the first): then the page's address is not the
	 * browser's, and the step is not known */
	// the addresses as the router tells them apart: the file a static server answers for a folder (which the
	// router writes with a closing slash after it), a closing slash, an empty `?` or `#` are the same place.
	// So a choice taken while the page still follows a step back from the folder to its file (the same list
	// on both) is the step's the browser is at: the router writes it into that step too, and a reload before
	// the page arrives brings the list as it was last seen
	const folder = (p: string) => p.replace(/\/index\.html\/?$/, '/').replace(/([^/])$/, '$1/');
	const following = () =>
		folder(page.url.pathname) !== folder(location.pathname) || page.url.search !== location.search || page.url.hash !== location.hash;
	const stepShown = () => (typeof location !== 'undefined' && !following() ? stepNow() : undefined);
	let shownFor = stepShown();
	function keep(g: string | null) {
		only = g;
		shownFor = stepShown();
		// an address the router has no page for (the folder's file itself) keeps no state; the list still
		// shows the choice
		replaceState(location.href, { ...page.state, [KEY]: g } as App.PageState).catch(() => {});
	}
	// A step back or forward between two steps of this list (a part of it reached, then another group
	// chosen) brings that step's choice: the list follows the step's state while the list is the page, in
	// either language. The state a page left for has (a profile's, none) is not this list's, even for the
	// moment the list is still there.
	// Only a change counts: the list starts with its step's choice above, and coming back by a link it is
	// set back after that, whenever this first runs.
	let first = true;
	$effect(() => {
		const g = keptChoice();
		const here = page.url.pathname.endsWith(`/${HERE}`);
		if (first) return void (first = false);
		if (!here) return;
		only = g;
		shownFor = stepShown();
	});
	// A new load of the page (a reload, or coming back from another site when the browser no longer kept
	// the page) does not bring a step's state, but the router keeps what each step showed, saved when the
	// page was last hidden or left: on such a load the list shows that again and writes it into the step,
	// so that what it shows and what the step holds stay one. Only then: within the page the step's state
	// is the one source. The router saves whatever list is there under the step it is leaving, even when a
	// step back is still changing the page and the list there belongs to the step before (two quick steps
	// back, or a reload in that moment): so the choice is saved with the step it belongs to, and taken only
	// by a load of that step. A tab copied right after a choice, before the page was hidden, opens with the
	// choice saved before it.
	let loaded = false;
	afterNavigate((nav) => {
		if (nav.type !== 'enter') return;
		loaded = true;
		setTimeout(() => (loaded = false));
	});
	snapshot<{ g: string | null; step?: number }>({
		id: 'people-f-group',
		capture: () => ({ g: only, step: shownFor }),
		restore: (v) => {
			if (!loaded) return;
			loaded = false;
			const step = stepNow();
			if (step === undefined || v?.step !== step) return;
			const g = groupOf(v.g);
			if (g === keptChoice()) only = g;
			else keep(g);
		}
	});
	function choose(g: string | null) {
		// a link pressed just before, still fetching its page, gives way to this choice
		moved();
		keep(g);
	}

	let list: HTMLElement | undefined = $state();
	// coming back by a link (a new step): the choice the list was last left with, if the member come
	// back from is among that group; else everyone, so that member's picture is there to come back to
	comeBack(HERE, PREFIX, () => list, (choice, slug) => {
		const g = groupOf(choice);
		// the list setting itself back is no press: a link pressed meanwhile keeps its way
		keep(g && personBySlug(slug)?.group === g ? g : null);
	});

	/** the members whose words over the picture were put away with Escape: until neither pointer nor focus is on it */
	const quiet = new SvelteSet<string>();
	function hush(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !list) return;
		for (const tile of list.querySelectorAll<HTMLElement>('.tile:hover, .tile:focus-within')) {
			if (tile.dataset.member) quiet.add(tile.dataset.member);
		}
	}
	function unhush(e: PointerEvent | FocusEvent, slug: string) {
		const tile = e.currentTarget as HTMLElement;
		const pointed = e.type === 'focusout' && tile.matches(':hover');
		const focused = e.type === 'pointerleave' ? tile.matches(':focus-within') : tile.contains((e as FocusEvent).relatedTarget as Node | null);
		if (!pointed && !focused) quiet.delete(slug);
	}
</script>

<svelte:window onkeydown={hush} />

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<Opening />

<div class="wrap wall-wrap">
	{#if groups.length > 1}
		<div class="chips" role="group" aria-label={say.groups[lang]} data-choice>
			<button type="button" class="chip" aria-pressed={only === null} onclick={() => choose(null)}>{say.everyone[lang]}</button>
			{#each groups as g (g.group)}
				<button type="button" class="chip" aria-pressed={only === g.group} onclick={() => choose(g.group)} data-group-name>{groupName(g.group, lang)}</button>
			{/each}
		</div>
	{/if}

	<ul class="wall" aria-label={t.members[lang]} bind:this={list}>
		{#each tiles as { p, areas } (p.slug)}
			{@const ph = photoOf(p)}
			{@const [rHead, rEnd] = tie(p.role)}
			{@const [iHead, iEnd] = tie(p.interest ?? '')}
			<li
				class={['tile', { quiet: quiet.has(p.slug) }]}
				data-member={p.slug}
				data-group={p.group}
				hidden={only !== null && p.group !== only}
				onpointerleave={(e) => unhush(e, p.slug)}
				onfocusout={(e) => unhush(e, p.slug)}
			>
				<div class="pic" data-pic>
					{#if ph}<img {...ph} sizes="(max-width: 640px) 34vw, 168px" alt={p.name} loading={early.has(p.slug) ? 'eager' : 'lazy'} decoding="async" />{/if}
				</div>
				<h2 class="name" lang="en" data-name>
					<a href={site.to(`${HERE}${p.slug}/`)} onclick={() => leave(HERE, PREFIX, p.slug, list, only)}>{p.name}</a>
				</h2>
				<p class="role" lang="en" data-role>{rHead}<span class={{ nw: rEnd.length <= 16 }}>{rEnd}</span></p>
				{#if p.interest || areas.length}
					<div class="over">
						<div class="veil">
							{#if p.interest}
								<p class="interest" lang="en" data-interest>{iHead}<span class={{ nw: iEnd.length <= 17 }}>{iEnd}</span></p>
							{/if}
							{#if areas.length}
								<span class="areas" role="img" lang="en" aria-label={areas.map((a) => a.name).join(', ')}>
									{#each areas as a (a.id)}
										<AreaMark area={a.id} />
									{/each}
								</span>
							{/if}
						</div>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.wall-wrap {
		padding-bottom: clamp(56px, 7vw, 112px);
		/* a word wider than its picture (a very long name) breaks rather than runs out */
		overflow-wrap: break-word;
	}
	.chips {
		margin-bottom: 28px;
	}

	/* one wall, as many columns as fit, the pictures close together */
	.wall {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(calc(33.3% - 6px), 132px), 1fr));
		gap: 30px 8px;
	}
	.tile {
		position: relative;
		display: flex;
		flex-direction: column;
		/* the tile's width, in its own em, decides what its words can do (below): larger text needs a wider tile */
		container: tile / inline-size;
	}
	.tile[hidden] {
		display: none;
	}
	/* the frame: an even grain, like paper waiting for its print; a picture covers it */
	.pic {
		aspect-ratio: 3 / 4;
		overflow: hidden;
		background-color: #0d1520;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.92 0 0 0 0 0.9 0 0 0 0 0.86 0.13 0 0 0 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
		background-size: 180px 180px;
		transition: filter 0.3s var(--ease);
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
	}
	.name {
		margin-top: 10px;
		font-family: var(--display);
		font-size: clamp(16px, 1.2vw, 18px);
		line-height: 1.22;
		font-weight: 400;
		letter-spacing: -0.01em;
		text-wrap: balance;
	}
	.name a {
		transition: color 0.2s;
	}
	/* the whole tile answers to the name's link */
	.name a::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	.name a:focus-visible {
		outline: none;
	}
	.tile:has(a:focus-visible) {
		outline: 2px solid var(--amber);
		outline-offset: 5px;
	}
	.role {
		margin-top: 4px;
		font-size: 13px;
		line-height: 1.4;
		color: var(--ink-3);
		text-wrap: balance;
	}
	/* the last two words of a position (16 letters at most) or of an interest (17) stay together while the
	   tile holds them: at the sizes set for each width below they fit from 6.1em up */
	@container tile (width >= 6.1em) {
		.nw {
			white-space: nowrap;
		}
	}

	/* what the person works on, over the picture's lower part while it is pointed at or reached */
	.over {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		aspect-ratio: 3 / 4;
		/* exactly the picture's height: words longer than the picture rise above it rather than
		   covering the name below */
		min-height: 0;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		opacity: 0;
		transform: translateY(6px);
		transition:
			opacity 0.28s var(--ease),
			transform 0.28s var(--ease);
		pointer-events: none;
	}
	/* the darkening follows the words: however many lines they take, every line stands on the dark part,
	   and it fades out only above the first */
	.veil {
		display: flex;
		flex-direction: column;
		gap: 7px;
		padding: 36px 10px 10px;
		background: linear-gradient(to top, rgb(6 13 22 / 0.94), rgb(6 13 22 / 0.86) calc(100% - 36px), rgb(6 13 22 / 0));
	}
	.interest {
		font-size: 13px;
		line-height: 1.34;
		color: var(--ink);
		text-wrap: balance;
	}
	.areas {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.areas :global(.mark) {
		color: var(--ink-2);
	}
	@media (hover: hover) {
		.tile:hover .over {
			opacity: 1;
			transform: none;
		}
		.tile:hover .name a {
			color: var(--amber);
		}
		.tile:hover .pic {
			filter: brightness(1.18);
		}
	}
	.tile:has(a:focus-visible) .over {
		opacity: 1;
		transform: none;
	}
	/* Escape puts the words away, so the picture can be seen whole, until it is left */
	@media (hover: hover) {
		.tile.quiet:is(:hover, :has(a:focus-visible)) .over {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	/* no pointer to bring it up: it stands under the position */
	@media (hover: none) {
		.over {
			position: static;
			aspect-ratio: auto;
			margin-top: 6px;
			opacity: 1;
			transform: none;
		}
		.veil {
			gap: 6px;
			padding: 0;
			background: none;
		}
		.interest {
			font-size: 13.5px;
			color: var(--ink-2);
		}
	}
	/* a tile too narrow for the words to fit over its picture (a narrow window, or larger text): they stand
	   under the position, as on a touch screen, at the position's size */
	@container tile (width < 7.5em) {
		.over,
		.tile.quiet:is(:hover, :has(a:focus-visible)) .over {
			position: static;
			aspect-ratio: auto;
			margin-top: 6px;
			opacity: 1;
			transform: none;
		}
		.veil {
			gap: 6px;
			padding: 0;
			background: none;
		}
		.interest {
			font-size: 13px;
			color: var(--ink-2);
		}
	}
	/* narrower still: the position and the words a little smaller, so their last two words fit as one */
	@container tile (width < 6.5em) {
		.role,
		.interest {
			font-size: 12.5px;
		}
	}
	@media (max-width: 640px) {
		.wall {
			gap: 26px 6px;
		}
		.name {
			margin-top: 10px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.over,
		.pic,
		.name a {
			transition: none;
		}
		.over {
			transform: none;
		}
	}
</style>
