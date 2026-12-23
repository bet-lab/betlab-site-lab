<script lang="ts">
	// The research areas, all in one building (open/Opened.svelte), and under them what the lab says of itself.
	import { t } from '#lib/site/copy.js';
	import { lab } from '#lib/site/facts.js';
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

<section class="wrap lab">
	<h2 class="label">{t.aboutLab[lang]}</h2>
	<div class="statement" lang="en">
		{#each lab.statement as p (p)}
			<p>{p}</p>
		{/each}
	</div>
	<p class="go">
		<a class="link" href={site.to('publications/')}>{t.allPapers[lang]}</a>
		<a class="link" href={site.to('people/')}>{t.members[lang]}</a>
	</p>
</section>

<style>
	/* (these stand over the shared type, whichever sheet comes last) */
	h1.h-page:lang(en) {
		font-size: clamp(38px, 5vw, 76px);
	}
	p.lead.lead {
		margin-top: 14px;
		max-width: 32ch;
		color: var(--ink);
	}
	.lab {
		display: grid;
		grid-template-columns: 132px minmax(0, 1fr);
		gap: 20px 24px;
		padding-top: clamp(64px, 8vw, 120px);
	}
	.label {
		padding-top: 6px;
	}
	.statement {
		display: grid;
		gap: 16px;
		max-width: 64ch;
		font-size: clamp(18px, 1.5vw, 21px);
		line-height: 1.55;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.go {
		grid-column: 2;
		display: flex;
		flex-wrap: wrap;
		gap: 10px 28px;
		font-size: 15.5px;
	}
	@media (max-width: 900px) {
		.lab {
			grid-template-columns: 1fr;
		}
		.go {
			grid-column: 1;
		}
	}
</style>
