<script lang="ts">
	// The lab's open-source tools, each with where its documentation and code are, then the
	// datasets it has published.
	import { getSite } from '../context.js';
	import { t } from '../copy.js';
	import { datasets, lab, repos, repoUrl } from '../facts.js';
	import { areasOfTool, topics } from '../topics.js';

	const site = getSite();
	const lang = $derived(site.lang);

	const areaOf = (id: string) => topics.find((x) => x.id === id)!;
</script>

<svelte:head>
	<title>Software · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">Software</h1>
	<p class="lead">{t.softwareLead[lang]}</p>
</section>

<ul class="wrap rows tools">
	{#each repos as r (r.name)}
		<li>
			<div class="what" lang="en">
				<h2>{r.name}</h2>
				<p>{r.about}</p>
			</div>
			<p class="meta" lang="en">
				<span>{r.language}</span>
				{#each areasOfTool(r.name) as id (id)}
					<a class="link" href={site.to(`research/${areaOf(id).slug}/`)}>{areaOf(id).name}</a>
				{/each}
			</p>
			<p class="go">
				{#if r.docs}<a class="link" href={r.docs} rel="external">{t.docs[lang]}</a>{/if}
				<a class="link" href={repoUrl(r.name)} rel="external">{t.code[lang]}</a>
			</p>
		</li>
	{/each}
</ul>

<section class="wrap data">
	<div class="sec-head">
		<h2 class="h-sec">{t.datasets[lang]}</h2>
	</div>
	<p class="lead">{t.datasetsLead[lang]}</p>
	<ul class="rows">
		{#each datasets as d (d.title)}
			<li lang="en">
				<p class="title">{d.title}</p>
				<p class="in">{d.venue} · {d.year}</p>
			</li>
		{/each}
	</ul>
</section>

<p class="wrap org">
	<a class="btn quiet" href={lab.github} rel="external">{t.organization[lang]}</a>
</p>

<style>
	.tools > li {
		display: grid;
		/* the last column is as wide as its two links, so the middle one starts at the same place in every row */
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) 248px;
		align-items: baseline;
		gap: 12px 48px;
		padding: 28px 0;
	}
	.what h2 {
		font-size: 26px;
		font-weight: 560;
		letter-spacing: -0.02em;
	}
	.what p {
		margin-top: 8px;
		max-width: 36em;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.meta,
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 20px;
		font-size: 15.5px;
	}
	.meta {
		color: var(--ink-3);
	}
	.meta a {
		color: var(--ink-2);
	}
	.go {
		justify-content: flex-end;
		font-weight: 520;
	}
	.data {
		margin-top: clamp(80px, 8.4vw, 128px);
	}
	.data .sec-head {
		margin-bottom: 12px;
	}
	.data .rows {
		margin-top: 28px;
	}
	.data li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 320px);
		gap: 8px 48px;
		padding: 20px 0;
	}
	.title {
		font-size: 18px;
		line-height: 1.36;
		font-weight: 520;
		text-wrap: pretty;
	}
	.in {
		font-size: 14.5px;
		color: var(--ink-2);
	}
	.org {
		margin: 40px auto 0;
	}
	@media (max-width: 900px) {
		.tools > li,
		.data li {
			grid-template-columns: 1fr;
		}
		.go {
			justify-content: flex-start;
		}
	}
</style>
