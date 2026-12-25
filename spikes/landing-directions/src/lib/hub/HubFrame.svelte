<script lang="ts" module>
	import { getContext, type Component } from 'svelte';

	const placeKey = Symbol('hub-frame-place');

	/** For a view that keeps its place in the address (the site open on the 사이트 tab): a function
	 * that writes the place (`lens=research&ref=x`) into the address under the view's ?v=, and hands
	 * it to the frame, so the view comes back at it when it is shown again, however it was left (by
	 * a tab or by Back). Call it while the component is set up; outside a frame it is undefined. */
	export function framePlace(): ((search: string) => void) | undefined {
		const frame = getContext<{ join: () => void; write: (search: string) => void } | undefined>(placeKey);
		frame?.join();
		return frame?.write;
	}

	/** For a view whose items are anchors (an effect on the 효과 tab: #e14): a function that drops the
	 * anchor from the address and from the place the frame keeps for the view, once its item is gone,
	 * leaving the rest of the place. Outside a frame it is undefined. */
	export function frameUnanchor(): (() => void) | undefined {
		return getContext<{ unanchor: () => void } | undefined>(placeKey)?.unanchor;
	}

	/** One view of a working page, as a tab in the header bar (the board's tabs, for every page). */
	export type FrameTab = {
		/** In the address as ?v=<id>; the first tab has none. */
		id: string;
		label: string;
		icon: Component;
		/** Progress, as the board's tabs show it ('6/32'); a view with nothing to judge has none. */
		count?: string;
		/** What the count counts ('판정한 사이트'): said on the tab when it is pointed at, and by a screen reader. */
		countLabel?: string;
		/** One line under the header bar, as the board's 시안 tab has. A view with a toolbar of its own
		 * says it there instead. */
		lead?: string;
		/** It shows nothing of the owner's marks, and need not wait for them. */
		unmarked?: boolean;
	};
</script>

<script lang="ts">
	// The inside of every working page the hub lists (registry.ts) other than the board: the board's
	// header bar and theme, inside the hub's frame (HubShell, which holds the navigation). The bar
	// holds the page's views as tabs, as the board's does, so a page reads the same from one project
	// to the next: a page with one view still shows it as a tab. Under the bar, the view's line, then
	// the view. Tailwind comes in as a <link> only while one of these pages is mounted, as on the
	// board, so it never reaches a study page.
	import { onMount, setContext, tick, type Snippet } from 'svelte';
	import { browser } from '$app/env';
	import { replaceState } from '$app/navigation';
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils.js';
	import appCss from '#lib/board/view/app.css?url';
	import { hubTitle } from './registry.js';
	import Reading from './Reading.svelte';
	import SaveLine from './SaveLine.svelte';
	import Saving from './Saving.svelte';

	let {
		base,
		title,
		tabs,
		tab = $bindable(tabs[0].id),
		fromHash,
		store,
		nameOf,
		children
	}: {
		/** Path from this page to the site's root ('./', '../'). */
		base: string;
		/** The page's title (the tab of the browser, and the heading a screen reader finds). */
		title: string;
		tabs: FrameTab[];
		/** The view shown. */
		tab?: string;
		/** The view an address with no ?v= but this anchor opens (an anchor from before the tabs). */
		fromHash?: (hash: string) => string | undefined;
		/** The store of the owner's marks, for a page that has them: the views and the tabs' counts wait until it has been
		 * read, and what could not be saved is said under the bar. */
		store?: BoardStore;
		/** What the page calls an entry of that store (nothing for one that is not the page's). */
		nameOf?: (id: string) => string | undefined;
		children: Snippet;
	} = $props();

	// The stylesheet. On the server (prerender) Vite gives a root-absolute URL: make it relative so the
	// page also works under a path prefix. In the browser the URL is already absolute and is used as
	// it is. Decide by `browser`, a build-time constant, never by testing the URL: the bundler turned
	// such a test into one that is always true in the browser, so arriving here from another page
	// broke the URL and the page lost its styles (see Board.svelte).
	// svelte-ignore state_referenced_locally
	const cssHref = browser ? appCss : appCss.startsWith('/') ? `${base}${appCss.slice(1)}` : appCss;

	const current = $derived(tabs.find((t) => t.id === tab) ?? tabs[0]);
	const reading = $derived(!!store?.awaited && !current.unmarked);
	/** The header's height: what stays in view under it stands below it (--top-h). */
	let topH = $state(53);
	/** (a text kept from the board, which this browser sends from any page of the project, is none of this page's) */
	const names = (ids: string[]) => [...new Set(ids.map((id) => nameOf?.(id) ?? '보드에서 쓰던 것'))].join(', ');

	/** The view the address names: ?v=, else what its anchor belongs to, else the first. */
	function fromAddress() {
		const v = new URLSearchParams(location.search).get('v');
		const id = v ?? fromHash?.(location.hash);
		return tabs.find((t) => t.id === id)?.id ?? tabs[0].id;
	}

	/** Scrolls to the decoded anchor, or its literal name when it contains a bare percent sign. */
	function toAnchor(hash: string) {
		if (hash.length < 2) return;
		let id = hash.slice(1);
		try {
			id = decodeURIComponent(id);
		} catch {
			// A literal percent sign is valid in an element id.
		}
		void tick().then(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView()));
	}

	// The address names the view (?v=), so a link can open one. The page is prerendered with the first
	// view, so an anchor in another view is reached once that view is in the page.
	/** This page's path: Back to another page is SvelteKit's to handle, not a view's history. */
	let path = '';

	onMount(() => {
		path = location.pathname;
		tab = fromAddress();
		places[tab] = here();
		toAnchor(location.hash);
	});

	/** A view's own place in the address: what follows its ?v= (the site open on the 사이트 tab:
	 * lens=…&ref=…), and its anchor (an effect on the 효과 tab: #e14). */
	type Place = { search: string; hash: string };

	/** Each view's place: the shown view's as it shows it, the others' as they were left. A view is
	 * built anew when it comes back and reads its place from the address, so without this it would
	 * open at its start. */
	const places: Record<string, Place> = {};

	/** The place the address says now. */
	function here(): Place {
		const q = new URLSearchParams(location.search);
		q.delete('v');
		return { search: q.toString(), hash: location.hash };
	}

	/** Counts the times the shown view is built anew in place (see onPop). */
	let built = $state(0);
	/** The views that write their place through the frame (framePlace): their place here is always
	 * the one they show, and they read it only as they are built. A view joins as it is built, while
	 * it is the shown one (only the shown view is in the page). */
	const writers = new Set<string>();

	/** The address of a view at a place: the view first, then its place. */
	function address(id: string, place: Place) {
		const q = new URLSearchParams(id === tabs[0].id ? '' : { v: id });
		for (const [k, v] of new URLSearchParams(place.search)) q.append(k, v);
		const search = q.toString();
		return `${search ? `?${search}` : location.pathname}${place.hash}`;
	}

	// A view that keeps its place in the address writes it through the frame (framePlace): the frame
	// then knows it also when the view is left by Back, when the address no longer says it.
	setContext(placeKey, {
		join: () => writers.add(tab),
		write: (search: string) => {
			places[tab] = { search, hash: '' };
			void replaceState(address(tab, places[tab]), {});
		},
		unanchor: () => {
			places[tab] = { ...here(), hash: '' };
			void replaceState(address(tab, places[tab]), {});
		}
	});

	async function choose(next: string) {
		if (next === tab || !tabs.some((t) => t.id === next)) return;
		places[tab] = here();
		// Another view's place means nothing to this one. The view is built only once the address
		// names its place: it reads it from the address as it is built, and SvelteKit changes the
		// address a few microtasks after the call (with no reroute hook, nothing it waits on leaves
		// the page): before the next paint and before another click can land.
		const place = (places[next] ??= { search: '', hash: '' });
		await replaceState(address(next, place), {});
		tab = next;
		toAnchor(place.hash);
	}

	// Back and forward over an anchor link (a view's own history entries) bring that entry's view
	// back, at that entry's place, which becomes the view's. A view reads its place only as it is
	// built, so when the entry is the shown view's at another place (another site), it is built anew;
	// another anchor alone is the browser's to scroll to. A view that comes back goes to its anchor
	// itself: the scroll the browser restores was measured on the other view, maybe at another width.
	function onPop() {
		if (location.pathname !== path) return;
		const next = fromAddress();
		const place = here();
		if (next === tab && writers.has(tab) && place.search !== places[tab]?.search) built++;
		const back = next !== tab;
		places[next] = place;
		tab = next;
		if (back) toAnchor(place.hash);
	}
</script>

<svelte:window onpopstate={onPop} />

<svelte:head>
	<title>{hubTitle(title)}</title>
	<link rel="stylesheet" href={cssHref} />
</svelte:head>

<Tooltip.Provider delayDuration={300}>
<Tabs.Root value={current.id} onValueChange={choose} class="flex min-h-dvh flex-col gap-0 bg-background text-[13px] text-foreground" style="--top-h: {topH}px" data-sveltekit-reload data-hub>
	<header class="sticky top-0 z-30 border-b bg-background" bind:offsetHeight={topH}>
		<div class="flex h-13 min-w-0 items-center gap-3 px-4 max-md:h-12 max-md:gap-1.5 max-md:px-2">
			<h1 class="sr-only" data-hub-title>{title}</h1>
			<Tabs.List class="h-8 min-w-0">
				{#each tabs as t (t.id)}
					{@const known = !store || store.known}
					{@const said = known && t.count && t.countLabel ? `${t.countLabel} ${t.count}` : ''}
					<Tooltip.Root disabled={!said}>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Tabs.Trigger {...props} value={t.id} class="h-7 min-w-0 gap-1.5 px-3 text-[13px] whitespace-nowrap md:flex-none max-md:px-2">
									<t.icon class="size-3.5" />
									{t.label}
									{#if t.count}<span class={cn('text-[11px] text-muted-foreground tabular-nums', !known && 'invisible')} aria-label={said || undefined}>{t.count}</span>{/if}
								</Tabs.Trigger>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>{said}</Tooltip.Content>
					</Tooltip.Root>
				{/each}
			</Tabs.List>
			{#if store}
				<span class="flex-1 max-md:hidden"></span>
				<Saving {store} />
			{/if}
		</div>
		{#if store}<SaveLine {store} nameOf={names} />{/if}
	</header>
	{#if store && reading}<Reading {store} />{/if}
	<main class={cn('flex flex-1 flex-col', reading && 'invisible')}>
		{#each tabs as t (t.id)}
			<Tabs.Content value={t.id} class="mt-0 grid content-start gap-3 px-4 py-3 max-md:px-2">
				{#if t.id === current.id}
					{#if t.lead}<p class="max-w-[72ch] text-xs text-muted-foreground">{t.lead}</p>{/if}
					{#key built}{@render children()}{/key}
				{/if}
			</Tabs.Content>
		{/each}
	</main>
</Tabs.Root>
</Tooltip.Provider>
