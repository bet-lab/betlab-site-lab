<script lang="ts">
	// The lab's open-source tools, each with where its documentation and code are, then the datasets
	// it has published.
	import { thinned } from '../motion.js';
	import { t } from '#lib/site/copy.js';
	import { datasets, lab, repos, repoUrl } from '#lib/site/facts.js';
	import { areasOfTool, topics } from '#lib/site/topics.js';
	import { inkOf } from '../film/index.js';
	import { getSite, toolId } from '../context.js';
	import { say } from '../copy.js';
	import Held from '../Held.svelte';

	const site = getSite();
	const lang = $derived(site.lang);

	const areaOf = (id: string) => topics.find((x) => x.id === id)!;
</script>

<svelte:head>
	<title>Software · betlab</title>
</svelte:head>

<div class="page" {@attach thinned}>
	<header class="wrap page-head">
		<h1 class="t-page" lang="en">Software</h1>
		<p class="lead"><Held text={t.softwareLead[lang]} loose /></p>
	</header>

	<ul class="wrap rows tools">
		{#each repos as r (r.name)}
			<li id={toolId(r.name)}>
				<div class="what" lang="en">
					<h2 class="t-item">{r.name}</h2>
					<p>{r.about}</p>
				</div>
				<p class="meta" class:no-area={areasOfTool(r.name).length === 0} lang="en">
					<span class="num when-now">{r.language}</span>
					{#each areasOfTool(r.name) as id (id)}
						<a class="link area" style:--tone={inkOf(id)} href={site.to(`research/${areaOf(id).slug}/`)}>{areaOf(id).name}</a>
					{/each}
				</p>
				<p class="go">
					{#if r.docs}<a class="link" href={r.docs} rel="external">{t.docs[lang]}</a>{/if}
					<a class="link" href={repoUrl(r.name)} rel="external">{t.code[lang]}</a>
				</p>
			</li>
		{/each}
	</ul>

	<section class="wrap sec when-now" id="datasets">
		<div class="sec-head">
			<h2 class="t-sec">{t.datasets[lang]}</h2>
		</div>
		<p class="quiet intro">{t.datasetsLead[lang]}</p>
		<ul class="rows">
			{#each datasets as d (d.title)}
				<li class="data" lang="en">
					<p class="title">{d.title}</p>
					<p class="in"><span>{d.venue}</span><span class="num">{d.year}</span></p>
				</li>
			{/each}
		</ul>
	</section>

	<p class="wrap org when-now">
		<a class="link strong" href={lab.github} rel="external">{say.onGithub[lang]}</a>
	</p>
</div>

<style>
	/* An area named beside a tool is underlined in the colour its frame lays on. */
	.meta .area {
		text-decoration-color: var(--tone);
		text-decoration-thickness: 1.5px;
	}
	.meta .area:hover,
	.meta .area:focus-visible {
		text-decoration-color: currentColor;
	}
	.tools li {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) 236px;
		gap: 8px 40px;
		align-items: baseline;
		padding: 22px 0 24px;
		/* reached from the head line's Software panel: the tool comes to rest under the line */
		scroll-margin-top: calc(var(--head) + 8px);
	}
	#datasets {
		scroll-margin-top: calc(var(--head) + 32px);
	}
	/* A tool or the datasets never take the focus themselves (a click on their text would send Tab back to
	   their start). A link that leads there makes them, for a moment, where Tab goes on from: no ring then. */
	.tools li:focus,
	#datasets:focus {
		outline: none;
	}
	.what p {
		margin-top: 4px;
		color: var(--ink-2);
		max-width: 34em;
		text-wrap: pretty;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 18px;
		font-size: 15px;
	}
	.meta .num {
		color: var(--ink-2);
	}
	.go {
		display: flex;
		justify-content: flex-end;
		gap: 22px;
		font-size: 15.5px;
		white-space: nowrap;
	}
	.intro {
		margin-bottom: 18px;
	}
	.data {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 20em);
		gap: 6px 48px;
		padding: 17px 0 18px;
	}
	.data .title {
		font-size: 17.5px;
		line-height: 1.36;
		font-weight: 470;
		text-wrap: pretty;
	}
	.data .in {
		display: flex;
		gap: 14px;
		align-items: baseline;
		font-size: 14.5px;
		color: var(--ink-2);
		padding-top: 3px;
	}
	.org {
		margin-top: 56px;
	}
	/* without boxes (?box=): a tool of no area leaves no empty line, and its links keep their column */
	:global(:root[data-e2-box]) .no-area {
		display: none;
	}
	@media (min-width: 901px) {
		:global(:root[data-e2-box]) .go {
			grid-column: 3;
		}
	}
	@media (max-width: 900px) {
		.tools li,
		.data {
			grid-template-columns: 1fr;
		}
		.go {
			justify-content: flex-start;
			margin-top: 4px;
		}
	}
</style>
