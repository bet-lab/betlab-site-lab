<script lang="ts">
	// One book: its glass, its line, who writes it, and its chapters in their parts.
	import { type Book } from '../../io.js';
	import Article from '../Article.svelte';
	import GlassBand from '../GlassBand.svelte';
	import Meta from '../Meta.svelte';
	import Pager from '../Pager.svelte';
	import { getSite } from '../nav.js';
	import { line, title } from '../wrap.js';

	let { item }: { item: Book } = $props();

	const site = getSite();
</script>

<Meta title={item.title} description={item.line} />

{#snippet band()}
	<div class="figure"><GlassBand set="books" slug={item.slug} eager /></div>
{/snippet}

<Article
	figure={band}
	crumb={{ label: 'Books', href: site.to('books/') }}
	meta={[item.by, item.updated]}
	title={item.title}
	lede={item.line}
>
	{#snippet aside()}
		<h2>Written by</h2>
		<p>{line(item.by)}</p>
	{/snippet}
	<ol class="toc">
		<li class="intro">{title(item.intro.title)}</li>
	</ol>
	{#each item.parts as part (part.title)}
		<h2>{title(part.title, 24)}</h2>
		<ol class="toc">
			{#each part.chapters as c (c.slug)}
				<li><span class="n">{c.number}</span><span>{title(c.title, 30)}</span></li>
			{/each}
		</ol>
	{/each}
</Article>

<Pager all={{ label: 'All books', href: site.to('books/') }} />

<style>
	.figure {
		margin-top: calc(-1 * clamp(0px, 3vw, 48px));
	}
	.toc {
		margin: 0 0 18px;
		padding: 0;
		list-style: none;
	}
	.toc li {
		display: grid;
		grid-template-columns: 3em minmax(0, 1fr);
		gap: 12px;
		margin: 0;
		padding: 12px 0;
		border-top: 1px solid var(--line);
		color: var(--text);
	}
	.toc li.intro {
		display: block;
	}
	.n {
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
</style>
