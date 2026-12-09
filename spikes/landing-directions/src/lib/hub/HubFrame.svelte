<script lang="ts" module>
	import type { Component } from 'svelte';

	/** One view of a working page, as a tab in the header bar (the board's tabs, for every page). */
	export type FrameTab = {
		/** In the address as ?v=<id>; the first tab has none. */
		id: string;
		label: string;
		icon: Component;
		/** Progress, as the board's tabs show it ('6/32'); a view with nothing to judge has none. */
		count?: string;
		/** What the count counts, for the screen reader ('판정한 사이트'). */
		countLabel?: string;
		/** One line under the header bar, as the board's 시안 tab has. A view with a toolbar of its own
		 * says it there instead. */
		lead?: string;
	};
</script>

<script lang="ts">
	// The inside of every working page the hub lists (registry.ts) other than the board: the board's
	// header bar and theme, inside the hub's frame (HubShell, which holds the navigation). The bar
	// holds the page's views as tabs, as the board's does, so a page reads the same from one project
	// to the next: a page with one view still shows it as a tab. Under the bar, the view's line, then
	// the view. Tailwind comes in as a <link> only while one of these pages is mounted, as on the
	// board, so it never reaches a study page.
	import { onMount, tick, type Snippet } from 'svelte';
	import { browser } from '$app/env';
	import { replaceState } from '$app/navigation';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import appCss from '#lib/board-v6/app.css?url';

	let {
		base,
		title,
		tabs,
		tab = $bindable(tabs[0].id),
		fromHash,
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

	/** The view the address names: ?v=, else what its anchor belongs to, else the first. */
	function fromAddress() {
		const v = new URLSearchParams(location.search).get('v');
		const id = v ?? fromHash?.(location.hash);
		return tabs.find((t) => t.id === id)?.id ?? tabs[0].id;
	}

	// The address names the view (?v=), so a link can open one. The page is prerendered with the first
	// view, so an anchor in another view is reached once that view is in the page.
	onMount(() => {
		tab = fromAddress();
		if (location.hash.length > 1) {
			const id = decodeURIComponent(location.hash.slice(1));
			void tick().then(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView()));
		}
	});

	function choose(next: string) {
		if (next === tab || !tabs.some((t) => t.id === next)) return;
		tab = next;
		// A view's own place (the site open on the 사이트 tab) means nothing to another view.
		replaceState(next === tabs[0].id ? location.pathname : `?v=${next}`, {});
	}
</script>

<!-- Back and forward over an anchor link (a view's own history entries) bring that entry's view back. -->
<svelte:window onpopstate={() => (tab = fromAddress())} />

<svelte:head>
	<title>{title}</title>
	<link rel="stylesheet" href={cssHref} />
</svelte:head>

<Tabs.Root value={current.id} onValueChange={choose} class="flex min-h-dvh flex-col gap-0 bg-background text-[13px] text-foreground" data-sveltekit-reload data-hub>
	<header class="sticky top-0 z-30 border-b bg-background">
		<div class="flex h-13 min-w-0 items-center gap-3 px-4 max-md:h-12 max-md:gap-1.5 max-md:px-2">
			<h1 class="sr-only" data-hub-title>{title}</h1>
			<Tabs.List class="h-8 min-w-0">
				{#each tabs as t (t.id)}
					<Tabs.Trigger value={t.id} class="h-7 min-w-0 gap-1.5 px-3 text-[13px] whitespace-nowrap md:flex-none max-md:px-2">
						<t.icon class="size-3.5" />
						{t.label}
						{#if t.count}<span class="text-[11px] text-muted-foreground tabular-nums" aria-label="{t.countLabel ?? ''} {t.count}">{t.count}</span>{/if}
					</Tabs.Trigger>
				{/each}
			</Tabs.List>
		</div>
	</header>
	<main class="flex flex-1 flex-col">
		{#each tabs as t (t.id)}
			<Tabs.Content value={t.id} class="mt-0 grid content-start gap-3 px-4 py-3 max-md:px-2">
				{#if t.id === current.id}
					{#if t.lead}<p class="max-w-[72ch] text-xs text-muted-foreground">{t.lead}</p>{/if}
					{@render children()}
				{/if}
			</Tabs.Content>
		{/each}
	</main>
</Tabs.Root>
