<script lang="ts">
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if data.hub}
	<data.hub.Shell here={data.hub.here}>{@render children()}</data.hub.Shell>
{:else}
	{@render children()}
{/if}
