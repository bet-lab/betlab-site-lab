<script lang="ts">
	// The landing: the walk (E1's copy of drawn-v3's, walk/) — its words, pictures and pencil — and under it what
	// the programme is and its news, each now opening the site's own pages.
	import LandAbout from '#lib/gr-cnu/e1-drawn-v2/LandAbout.svelte';
	import LandNews from '#lib/gr-cnu/e1-drawn-v2/LandNews.svelte';
	import Stage from '#lib/gr-cnu/e1-drawn-v2/walk/Stage.svelte';
	import Still from '#lib/gr-cnu/e1-drawn-v2/walk/Still.svelte';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import { view, watch } from '#lib/gr-cnu/e1-drawn-v2/walk/view.svelte.js';

	let failed = $state(false);

	$effect(() => watch());
</script>

<svelte:head>
	<title>{SITE.title}</title>
	<meta name="description" content={SITE.description} />
</svelte:head>

<div data-stage-end>
	{#if view.reduced || failed}
		<Still />
	{:else}
		<Stage onfail={() => (failed = true)} />
	{/if}
</div>
<LandAbout />
<LandNews />
