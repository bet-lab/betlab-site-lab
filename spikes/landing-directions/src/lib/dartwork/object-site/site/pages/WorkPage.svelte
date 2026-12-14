<script lang="ts">
	// One work: its glass, the journal and date, the summary in the company's words, the authors and
	// the paper.
	import { WORKS, type Work } from '../../io.js';
	import Article from '../Article.svelte';
	import Meta from '../Meta.svelte';
	import Pager from '../Pager.svelte';
	import GlassBand from '../GlassBand.svelte';
	import { getSite } from '../nav.js';
	import { line, short, title } from '../wrap.js';

	let { item }: { item: Work } = $props();

	const site = getSite();
	const at = $derived(WORKS.indexOf(item));
	const step = (w: Work | undefined) => (w ? { title: w.title, href: site.to(`works/${w.slug}/`) } : undefined);
</script>

<Meta title={item.title} description={item.line} />

{#snippet band()}
	<div class="figure"><GlassBand set="works" slug={item.slug} eager /></div>
{/snippet}

<Article
	figure={band}
	crumb={{ label: 'Works', href: site.to('works/') }}
	meta={[item.date, item.venue, item.kind]}
	title={item.title}
	lede={item.line}
	links={[{ label: 'Paper', href: item.doi }]}
>
	{#snippet aside()}
		<h2>Authors</h2>
		<p>{line(item.authors)}</p>
		<h2>Paper (DOI)</h2>
		<p><a href={item.doi} rel="noopener">{item.doi.replace('https://doi.org/', '')}</a></p>
	{/snippet}
	<h2>{title(item.summaryTitle, 24)}</h2>
	{#each item.summary as p (p)}<p class:short={short(p)}>{line(p)}</p>{/each}
	{#if item.points}
		<ul>
			{#each item.points as p (p)}<li>{line(p)}</li>{/each}
		</ul>
	{/if}
</Article>

<Pager all={{ label: 'All works', href: site.to('works/') }} prev={step(WORKS[at + 1])} next={step(WORKS[at - 1])} />

<style>
	.figure {
		margin-top: calc(-1 * clamp(0px, 3vw, 48px));
	}
</style>
