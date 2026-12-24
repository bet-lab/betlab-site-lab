<script lang="ts">
	// The research areas, all in one building, and under it each with its picture and its latest paper
	// (open/Opened.svelte).
	import { t } from '#lib/site/copy.js';
	import Opened from '../open/Opened.svelte';
	import Short from '../Short.svelte';
	import { getSite } from '../context.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>Research · betlab</title>
</svelte:head>

<Opened>
	{#snippet words()}
		<h1 class="h-page" lang="en">Research</h1>
		<p class="lead"><Short text={t.researchLead[lang]} /></p>
	{/snippet}
</Opened>

<style>
	/* (over the shared type, whichever sheet comes last) */
	p.lead.lead {
		margin-top: 14px;
		max-width: 32ch;
		color: var(--ink);
	}
</style>
