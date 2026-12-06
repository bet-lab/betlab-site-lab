<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { askedScheme, scheme, schemeForKey, standardScheme } from '#lib/brand/standard.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// While the wordmark's weight standard is being chosen (standard.svelte.ts): the address picks the
	// curve — read again on every arrival, since moving between pages does not load this layout anew —
	// and while the address names one, the keys 1, 2, 3 switch curves in place.
	afterNavigate(() => {
		scheme.id = askedScheme(location.search) ?? standardScheme;
	});

	function onKeydown(e: KeyboardEvent) {
		if (!askedScheme(location.search)) return;
		const next = schemeForKey(e);
		if (!next || next === scheme.id) return;
		scheme.id = next;
		const url = new URL(location.href);
		url.searchParams.set('wm', next);
		// The address keeps the choice; nothing is loaded again, and scroll and focus stay where they are.
		void goto(url, { state: page.state, shallow: true, replace: true });
	}
</script>

<svelte:window onkeydown={onKeydown} />

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

{@render children()}
