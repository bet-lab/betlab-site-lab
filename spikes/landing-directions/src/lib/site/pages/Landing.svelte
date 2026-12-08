<script lang="ts">
	// The landing: one line on what the lab does, the research areas as a row of cards, then the
	// newest of what the other menus hold. The opening scene of the final landing is not part of
	// this study.
	import TopicTrack from '../TopicTrack.svelte';
	import { getSite } from '../context.js';
	import { t } from '../copy.js';
	import { day } from '../dates.js';
	import { news, repos, repoUrl } from '../facts.js';
	import { topics } from '../topics.js';
	import { works } from '../works.js';

	const site = getSite();
	const lang = $derived(site.lang);

	const papers = works.filter((w) => w.type === 'journal').slice(0, 4);
	const latest = news.slice(0, 5);
	const tools = repos.filter((r) => r.docs);
</script>

<svelte:head>
	<title>{t.siteTitle[lang]}</title>
</svelte:head>

<section class="wrap hero">
	<h1 class="h-page">{t.heroTitle[lang]}</h1>
	<p class="lead">{t.heroLead[lang]}</p>
</section>

<TopicTrack heading={t.areas[lang]} items={topics} />

<div class="wrap two">
	<section>
		<div class="sec-head">
			<h2 class="h-sec">{t.recentPapers[lang]}</h2>
			<a class="link" href={site.to('publications/')}>{t.allPapers[lang]}</a>
		</div>
		<ul class="rows">
			{#each papers as w (w.title)}
				<li class="paper" lang="en">
					{#if w.doi}
						<a class="title" href="https://doi.org/{w.doi}" rel="external">{w.title}</a>
					{:else}
						<span class="title">{w.title}</span>
					{/if}
					<p class="meta">{w.venue.split('.')[0]} · {w.year}</p>
				</li>
			{/each}
		</ul>
	</section>
	<section>
		<div class="sec-head">
			<h2 class="h-sec">{t.latestNews[lang]}</h2>
			<a class="link" href={site.to('news/')}>{t.allNews[lang]}</a>
		</div>
		<ul class="rows">
			{#each latest as n (n.date + n.title)}
				<li class="item">
					<p class="title" lang="en">{n.title}</p>
					<p class="meta">{day(n.date, lang, n.until)}</p>
				</li>
			{/each}
		</ul>
	</section>
</div>

<section class="wrap tools">
	<div class="sec-head">
		<h2 class="h-sec">{t.openSource[lang]}</h2>
		<a class="link" href={site.to('software/')}>{t.allSoftware[lang]}</a>
	</div>
	<ul class="grid" lang="en">
		{#each tools as r (r.name)}
			<li>
				<a href={r.docs ?? repoUrl(r.name)} rel="external">
					<strong>{r.name}</strong>
					<span>{r.about}</span>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.hero {
		padding: clamp(64px, 7.4vw, 112px) 0 clamp(48px, 5vw, 76px);
	}
	.hero .h-page {
		max-width: 12em;
	}
	.hero .lead {
		margin-top: 26px;
	}
	.two {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
		gap: 72px;
		margin-top: clamp(88px, 9vw, 136px);
	}
	.paper,
	.item {
		padding: 18px 0;
	}
	.title {
		display: block;
		font-size: 17.5px;
		line-height: 1.38;
		font-weight: 520;
		letter-spacing: -0.006em;
		text-wrap: pretty;
	}
	a.title:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.meta {
		margin-top: 5px;
		font-size: 14.5px;
		color: var(--ink-3);
	}
	.tools {
		margin-top: clamp(88px, 9vw, 136px);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		border-top: 1px solid var(--line);
	}
	.grid li {
		border-bottom: 1px solid var(--line);
	}
	.grid a {
		display: block;
		height: 100%;
		padding: 22px 24px 24px 0;
	}
	.grid strong {
		display: block;
		font-size: 20px;
		font-weight: 560;
		letter-spacing: -0.012em;
	}
	.grid span {
		display: block;
		margin-top: 6px;
		font-size: 15px;
		line-height: 1.45;
		color: var(--ink-2);
	}
	.grid a:hover strong {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	@media (max-width: 900px) {
		.two {
			grid-template-columns: 1fr;
			gap: 64px;
		}
	}
</style>
