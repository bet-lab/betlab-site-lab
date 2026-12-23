<script lang="ts">
	// The landing: the stage (five places, one for each research area) and, passing over it, the
	// newest publications and news. The stage ends the page as five doors, and the site's foot.
	import { t } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { news } from '#lib/site/facts.js';
	import { recent } from '#lib/site/topics.js';
	import { getSite } from '../context.js';
	import Short from '../Short.svelte';
	import Stage from '../Stage.svelte';
	import WorkRow from '../WorkRow.svelte';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>{t.siteTitle[lang]}</title>
</svelte:head>

<Stage>
	<section class="wrap two">
		<div>
			<div class="sec-head">
				<h2 class="h-sec">{t.recentPapers[lang]}</h2>
				<a class="link" href={site.to('publications/')}>{t.allPapers[lang]}</a>
			</div>
			<ul class="rows">
				{#each recent.slice(0, 4) as w (w.title + w.venue)}
					<WorkRow work={w} stack />
				{/each}
			</ul>
		</div>
		<div>
			<div class="sec-head">
				<h2 class="h-sec">{t.latestNews[lang]}</h2>
				<a class="link" href={site.to('news/')}>{t.allNews[lang]}</a>
			</div>
			<ul class="rows news">
				{#each news.slice(0, 5) as n (n.date + n.title)}
					<li>
						<span class="when">{day(n.date, lang, n.until)}</span>
						<span lang="en"><Short text={n.title} min={16} /></span>
					</li>
				{/each}
			</ul>
		</div>
	</section>
</Stage>

<style>
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		gap: 56px clamp(40px, 6vw, 104px);
		padding-top: clamp(72px, 10vw, 150px);
	}
	.news li {
		display: grid;
		gap: 4px;
		padding: 17px 0;
		font-size: 16.5px;
		line-height: 1.4;
	}
	.when {
		font-size: 13.5px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	@media (max-width: 900px) {
		.two {
			grid-template-columns: 1fr;
		}
	}
</style>
