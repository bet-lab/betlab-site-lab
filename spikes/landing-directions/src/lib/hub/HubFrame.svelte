<script lang="ts">
	// The frame of the hub's index pages (/, /<kind>/): the board's header bar and theme, so moving
	// between the hub and a board stays in one interface. Tailwind comes in as a <link> only while one
	// of these pages is mounted, as on the board, so it never reaches a study page.
	import type { Snippet } from 'svelte';
	import appCss from '#lib/board-v6/app.css?url';

	let {
		base,
		title,
		trail = [],
		lead,
		children
	}: {
		/** Path from this page to the site's root ('./', '../'). */
		base: string;
		title: string;
		/** The pages above this one, from the top: [label, path from this page]. */
		trail?: [string, string][];
		/** One line under the header, as the board's tabs have. */
		lead?: string;
		children: Snippet;
	} = $props();

	// Vite gives a root-absolute URL; make it relative so the page also works under a path prefix.
	// svelte-ignore state_referenced_locally
	const cssHref = appCss.startsWith('/') ? `${base}${appCss.slice(1)}` : appCss;
</script>

<svelte:head>
	<title>{title}</title>
	<link rel="stylesheet" href={cssHref} />
</svelte:head>

<div class="flex min-h-dvh flex-col bg-background text-[13px] text-foreground" data-hub>
	<header class="sticky top-0 z-30 border-b bg-background">
		<div class="flex h-13 min-w-0 items-center gap-1.5 px-4 max-md:h-12 max-md:px-2">
			{#each trail as [label, href] (href)}
				<a {href} class="text-sm whitespace-nowrap text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{label}</a>
				<span class="text-sm text-muted-foreground" aria-hidden="true">/</span>
			{/each}
			<h1 class="text-sm font-semibold whitespace-nowrap" data-hub-title>{title}</h1>
		</div>
	</header>
	<main class="grid gap-3 px-4 py-3 max-md:px-2">
		{#if lead}<p class="text-xs text-muted-foreground">{lead}</p>{/if}
		{@render children()}
	</main>
</div>
