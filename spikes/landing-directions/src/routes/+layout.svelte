<script lang="ts">
	import { onMount } from 'svelte';
	import { tryScheme } from '#lib/brand/standard.svelte.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// While the wordmark's weight standard is being chosen: `?wm=` on any page (standard.svelte.ts).
	onMount(tryScheme);
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

{@render children()}
