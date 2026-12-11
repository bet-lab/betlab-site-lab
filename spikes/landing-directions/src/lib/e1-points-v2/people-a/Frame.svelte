<script lang="ts">
	// What the list and the profiles share while the reader moves between them: the roster of names
	// and the sky the names travel through (roster.ts). It stays while the pages under it change.
	//
	// The site's frame (Shell.svelte) cross-fades every change of page with a view transition. Between
	// two People pages the name's own journey takes its place: while this frame is mounted, a view
	// transition started for such a change is skipped at once (its update still runs), and the
	// pages fade their text in themselves. Every other change of page keeps the site's cross-fade.
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { afterNavigate, beforeNavigate, onNavigate } from '$app/navigation';
	import { Roster, setRoster } from './roster.js';

	let { children }: { children: Snippet } = $props();

	const roster = new Roster();
	setRoster(roster);
	beforeNavigate((nav) => roster.plan(nav));
	onNavigate((nav) => roster.navigate(nav));
	afterNavigate((nav) => roster.arrived(nav));

	const sky: Attachment<HTMLCanvasElement> = (canvas) => {
		const off = roster.attach(canvas);
		// older engines have no view transitions at all; then there is nothing to skip
		const real = (document as { startViewTransition?: Document['startViewTransition'] }).startViewTransition;
		if (real) {
			const start = (...args: Parameters<Document['startViewTransition']>) => {
				const transition = real.apply(document, args);
				if (roster.takeSkip()) transition.skipTransition();
				return transition;
			};
			Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true, writable: true });
		}
		return () => {
			if (real) delete (document as { startViewTransition?: unknown }).startViewTransition;
			off();
		};
	};
</script>

<!-- Names written in dots show their text when scripts do not run. -->
<svelte:head>
	<noscript><style>.pa-name .tx { color: inherit !important; }</style></noscript>
</svelte:head>

<canvas class="pa-sky" aria-hidden="true" {@attach sky}></canvas>
{@render children()}

<style>
	.pa-sky {
		position: fixed;
		inset: 0;
		z-index: 58;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
