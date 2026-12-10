<script lang="ts">
	// The research areas as a row of doors, each with the still of its place and how many of the
	// lab's publications fall in it (one dot each, counted from the record).
	import { t } from '#lib/site/copy.js';
	import { lab } from '#lib/site/facts.js';
	import { topics } from '#lib/site/topics.js';
	import { getSite } from '../context.js';
	import Doors from '../Doors.svelte';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>Research · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">Research</h1>
	<p class="lead">{t.researchLead[lang]}</p>
</section>

<section class="wrap">
	<Doors items={topics} counts />
</section>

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
	.lab {
		display: grid;
		grid-template-columns: 132px minmax(0, 1fr);
		gap: 20px 24px;
		margin-top: clamp(72px, 9vw, 136px);
		padding-top: 28px;
		border-top: 1px dotted var(--rule);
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
