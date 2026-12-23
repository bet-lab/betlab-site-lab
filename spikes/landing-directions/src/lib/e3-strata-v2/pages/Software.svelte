<script lang="ts">
	// The lab's open-source tools, each with where its documentation and code are, then the
	// datasets it has published.
	import Band from '../Band.svelte';
	import { getSite, toolId } from '../context.js';
	import { say } from '../lines.js';
	import { t } from '#lib/site/copy.js';
	import { datasets, lab, repos, repoUrl } from '#lib/site/facts.js';
	import { areasOfTool, topics } from '#lib/site/topics.js';

	const site = getSite();
	const lang = $derived(site.lang);

	const areaOf = (id: string) => topics.find((x) => x.id === id)!;
</script>

<svelte:head>
	<title>Software · betlab</title>
</svelte:head>

<section class="pad pg-top">
	<h1 class="page-h hg" lang="en">Software</h1>
	<p class="lead hg">{say(t.softwareLead, lang)}</p>
</section>

<div class="pad">
	<Band id="ai" eager class="strip" sizes="100vw" />
</div>

<ul class="pad tools">
	{#each repos as r (r.name)}
		<li class="hg" id={toolId(r.name)}>
			<div class="what" lang="en">
				<h2>{r.name}</h2>
				<p>{r.about}</p>
			</div>
			<div class="meta" class:no-area={areasOfTool(r.name).length === 0}>
				<p class="lang when-now" lang="en">{r.language}</p>
				{#each areasOfTool(r.name) as id (id)}
					<a class="area hover-u" lang="en" href={site.toArea(areaOf(id).slug)}>{areaOf(id).name}</a>
				{/each}
			</div>
			<p class="go">
				{#if r.docs}<a class="act" href={r.docs} rel="external">{t.docs[lang]}</a>{/if}
				<a class="act" href={repoUrl(r.name)} rel="external">{t.code[lang]}</a>
			</p>
		</li>
	{/each}
</ul>

<section class="pad data when-now" id="datasets">
	<div class="data-head hg">
		<h2 class="sec-h">{t.datasets[lang]}</h2>
		<p>{say(t.datasetsLead, lang)}</p>
	</div>
	<ul class="ln">
		{#each datasets as d (d.title)}
			<li class="hg" lang="en">
				<p class="title">{d.title}</p>
				<p class="in">{d.venue} · {d.year}</p>
			</li>
		{/each}
	</ul>
	<a class="act org hg" href={lab.github} rel="external">{t.organization[lang]}</a>
</section>

<style>
	.pad > :global(.strip) {
		height: clamp(132px, 13vw, 210px);
		margin-top: clamp(40px, 4.4vw, 64px);
	}
	/* the list holds the columns and every row takes them over (subgrid), so the language and the areas start at
	   one x down the list: a row without documentation does not widen its own middle column */
	.tools {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.8fr) auto;
		column-gap: clamp(24px, 3.4vw, 56px);
		margin-top: clamp(48px, 5vw, 80px);
		border-top: 1px solid var(--line-2);
	}
	.tools li {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: subgrid;
		gap: 10px clamp(24px, 3.4vw, 56px);
		align-items: start;
		padding: 26px 0 28px;
		border-bottom: 1px solid var(--line);
		/* reached from the head line's Software panel: the tool comes to rest below the band where
		   words fade under the line (e3.css), so its name is whole */
		scroll-margin-top: calc(var(--head) + 48px);
	}
	.what h2 {
		font-size: var(--t-3);
		line-height: 1.2;
		font-weight: 600;
		letter-spacing: -0.012em;
	}
	.what p {
		margin-top: 8px;
		max-width: 34em;
		color: var(--ink-2);
	}
	.meta {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding-top: 3px;
		font-size: 14.5px;
	}
	.lang {
		font-family: var(--mono);
		font-size: 12.5px;
		color: var(--ink-3);
	}
	.area {
		color: var(--ink-2);
	}
	.go {
		display: flex;
		gap: 0 22px;
		margin-top: -9px;
	}
	.data {
		display: grid;
		grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.6fr);
		gap: 0 clamp(28px, 4vw, 64px);
		margin-top: clamp(88px, 9vw, 136px);
		padding-bottom: clamp(96px, 10vw, 160px);
		scroll-margin-top: calc(var(--head) + 48px);
	}
	.data-head p {
		margin-top: 12px;
		max-width: 22em;
		color: var(--ink-2);
	}
	.data ul {
		border-top: 1px solid var(--line-2);
	}
	.data li {
		padding: 18px 0 19px;
	}
	.data .title {
		font-size: 16px;
		line-height: 1.45;
		font-weight: 600;
	}
	.in {
		margin-top: 4px;
		font-size: 14px;
		color: var(--ink-3);
	}
	.org {
		grid-column: 2;
		justify-self: start;
		margin-top: 14px;
	}
	/* without boxes (?box=) the tools are the page, and end it; a tool of no area leaves no empty line */
	:global(:root[data-e3-box]) .tools {
		margin-bottom: clamp(96px, 10vw, 160px);
	}
	:global(:root[data-e3-box]) .no-area {
		display: none;
	}
	@media (min-width: 901px) {
		/* its areas start on the line of its name, as its links do, and the links keep their column
		   (their 40px stand 6px above that line: the row gives them back) */
		:global(:root[data-e3-box]) .tools li {
			align-items: baseline;
			padding-top: 20px;
		}
		:global(:root[data-e3-box]) .meta {
			padding-top: 0;
		}
		:global(:root[data-e3-box]) .go {
			grid-column: 3;
			margin-top: 0;
		}
	}
	@media (max-width: 900px) {
		.tools,
		.data {
			grid-template-columns: minmax(0, 1fr);
		}
		.meta {
			flex-direction: row;
			flex-wrap: wrap;
			gap: 4px 16px;
		}
		.go {
			margin-top: 0;
		}
		.data ul {
			margin-top: 28px;
		}
		.org {
			grid-column: 1;
		}
	}
</style>
