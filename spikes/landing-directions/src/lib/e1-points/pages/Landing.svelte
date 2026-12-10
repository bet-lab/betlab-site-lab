<script lang="ts">
	// The landing: the stage (five places, one for each research area) and, passing over it, the
	// lab's record in the same language of dots (every publication one dot, by year) with the newest
	// publications and news. The stage ends the page as five doors.
	import { t } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { news } from '#lib/site/facts.js';
	import { recent, topics, topicsOf, type TopicId } from '#lib/site/topics.js';
	import { getSite } from '../context.js';
	import { say } from '../copy.js';
	import PaperDots from '../PaperDots.svelte';
	import Stage from '../Stage.svelte';
	import WorkRow from '../WorkRow.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	let area = $state<TopicId | 'all'>('all');
	const first = Math.min(...recent.map((w) => w.year));
	const newest = $derived(recent.filter((w) => area === 'all' || topicsOf(w).includes(area)).slice(0, 4));
	const chosen = $derived(topics.find((x) => x.id === area));
</script>

<svelte:head>
	<title>{t.siteTitle[lang]}</title>
</svelte:head>

<Stage>
	<section class="wrap record">
		<div class="sec-head">
			<h2 class="h-sec">{say.dotsHead[lang](recent.length, first)}</h2>
			<a class="link" href={site.to('publications/')}>{t.allPapers[lang]}</a>
		</div>
		<div class="pick">
			<p>{say.dotsHint[lang]}</p>
			<div class="chips" role="group" aria-label={t.filterArea[lang]}>
				<button class="chip" type="button" aria-pressed={area === 'all'} onclick={() => (area = 'all')}>{t.allTopics[lang]}</button>
				{#each topics as topic (topic.id)}
					<button class="chip" type="button" lang="en" aria-pressed={area === topic.id} onclick={() => (area = topic.id)}>{topic.name}</button>
				{/each}
			</div>
		</div>
		<PaperDots {area} />
	</section>

	<section class="wrap two">
		<div>
			<div class="sec-head">
				<h2 class="h-sec">{t.recentPapers[lang]}</h2>
				{#if chosen}
					<a class="link" lang="en" href="{site.to('publications/')}?area={chosen.slug}">{chosen.name}</a>
				{/if}
			</div>
			<ul class="rows">
				{#each newest as w (w.title + w.venue)}
					<WorkRow work={w} />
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
						<span lang="en">{n.title}</span>
					</li>
				{/each}
			</ul>
		</div>
	</section>
</Stage>

<style>
	.record {
		padding-top: clamp(72px, 10vw, 150px);
	}
	.pick {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 14px 32px;
		margin-bottom: clamp(28px, 4vw, 52px);
	}
	.pick p {
		font-size: 15.5px;
		color: var(--ink-3);
	}
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		gap: 56px clamp(40px, 6vw, 104px);
		padding-top: clamp(64px, 8vw, 120px);
	}
	.two :global(li) {
		grid-template-columns: 1fr;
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
