<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// While the size of the small header wordmark is being chosen: `?xs=14` or `?xs=16` on any page
	// shows the header wordmarks that are set at 12px at that height instead. Read on every arrival;
	// without the argument the page is as it is. Goes, with the rules below, once it is chosen.
	afterNavigate(() => {
		const asked = new URLSearchParams(location.search).get('xs');
		if (asked === '14' || asked === '16') document.documentElement.dataset.xs = asked;
		else delete document.documentElement.dataset.xs;
	});
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

{@render children()}

<style>
	/* The heights ride on each wordmark as its own style, so only an important rule changes one. */
	:global(html[data-xs='14'] :is(header, nav) svg[data-size='xs']) {
		--wordmark-xs: 14px !important;
	}
	:global(html[data-xs='16'] :is(header, nav) svg[data-size='xs']) {
		--wordmark-xs: 16px !important;
	}
</style>
