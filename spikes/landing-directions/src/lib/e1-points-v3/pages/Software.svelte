<script lang="ts">
	// The lab's open-source tools, each with where its documentation and code are, then the
	// datasets it has published.
	import { t } from '#lib/site/copy.js';
	import { datasets, lab, repos, repoUrl } from '#lib/site/facts.js';
	import { areasOfTool, topics } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import Short from '../Short.svelte';
	import { getSite, toolId } from '../context.js';

	const site = getSite();
	const lang = $derived(site.lang);

	const areaOf = (id: string) => topics.find((x) => x.id === id)!;
</script>

<svelte:head>
	<title>Software · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">Software</h1>
	<p class="lead"><Short text={t.softwareLead[lang]} /></p>
</section>

<ul class="wrap-list rows tools">
	{#each repos as r (r.name)}
		<li id={toolId(r.name)}>
			<div class="what" lang="en">
				<h2>{r.name}</h2>
				<p><Short text={r.about} /></p>
			</div>
			<p class="meta" lang="en">
				<span>{r.language}</span>
				{#each areasOfTool(r.name) as id (id)}
					<a class="area" href={site.to(`research/${areaOf(id).slug}/`)}><AreaMark area={id} />{areaOf(id).name}</a>
				{/each}
			</p>
			<p class="go">
				{#if r.docs}<a class="link" href={r.docs} rel="external">{t.docs[lang]}</a>{/if}
				<a class="link" href={repoUrl(r.name)} rel="external">{t.code[lang]}</a>
			</p>
		</li>
	{/each}
</ul>

<section class="wrap data" id="datasets">
	<h2 class="label">{t.datasets[lang]}</h2>
	<div>
		<p class="about"><Short text={t.datasetsLead[lang]} /></p>
		<ul class="rows">
			{#each datasets as d (d.title)}
				<li lang="en">
					<p class="title">{d.title}</p>
					<p class="in">{d.venue} · {d.year}</p>
				</li>
			{/each}
		</ul>
		<p class="org"><a class="btn quiet" href={lab.github} rel="external">{t.organization[lang]}</a></p>
	</div>
</section>

<style>
	.wrap-list {
		width: 100%;
		padding-inline: var(--pad);
	}
	/* the rows share one set of columns, and the middle one is never narrower than the longest area's name */
	.tools {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(min-content, 0.8fr) 252px;
		column-gap: 40px;
	}
	.tools li {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		gap: 10px 40px;
		align-items: baseline;
		padding: 26px 0;
		/* reached from the head line's Software panel: the tool comes to rest under the line */
		scroll-margin-top: calc(var(--head) + 8px);
	}
	.tools h2 {
		font-family: var(--display);
		font-size: clamp(24px, 2.3vw, 32px);
		line-height: 1.1;
		font-weight: 360;
		letter-spacing: -0.02em;
	}
	.what p {
		margin-top: 8px;
		max-width: 58ch;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 18px;
		font-size: 15px;
		color: var(--ink-3);
	}
	.area {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		white-space: nowrap;
		color: var(--ink-2);
		transition: color 0.2s;
	}
	.area:hover {
		color: var(--amber);
	}
	.area :global(.mark) {
		transition: color 0.2s;
	}
	.area:hover :global(.mark) {
		color: var(--amber);
	}
	.go {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 4px 22px;
		font-size: 15.5px;
	}
	.data {
		display: grid;
		grid-template-columns: 132px minmax(0, 1fr);
		gap: 18px 24px;
		margin-top: clamp(64px, 8vw, 120px);
		scroll-margin-top: calc(var(--head) + 32px);
	}
	.data > .label {
		padding-top: 4px;
	}
	.about {
		margin-bottom: 20px;
		color: var(--ink-2);
	}
	.data li {
		padding: 20px 0;
	}
	.title {
		max-width: 64ch;
		font-size: 18px;
		line-height: 1.4;
		text-wrap: pretty;
	}
	.in {
		margin-top: 6px;
		font-size: 14.5px;
		color: var(--ink-3);
	}
	.org {
		margin-top: 32px;
	}
	@media (max-width: 900px) {
		.tools,
		.data {
			grid-template-columns: 1fr;
		}
		/* one column: a name may wrap rather than run past a narrow phone */
		.area {
			white-space: normal;
		}
	}
</style>
