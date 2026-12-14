<script lang="ts">
	// One product: its glass, what it is, how it works, how to start and its licence.
	import { PRODUCTS, type Product } from '../../io.js';
	import Article from '../Article.svelte';
	import GlassBand from '../GlassBand.svelte';
	import Meta from '../Meta.svelte';
	import Pager from '../Pager.svelte';
	import { getSite } from '../nav.js';
	import { line, short, title } from '../wrap.js';

	let { item }: { item: Product } = $props();

	const site = getSite();
	const at = $derived(PRODUCTS.indexOf(item));
	const step = (p: Product | undefined) => (p ? { title: p.name, href: site.to(`products/${p.slug}/`) } : undefined);
</script>

<Meta title={item.name} description={item.line} />

{#snippet band()}
	<div class="figure"><GlassBand set="products" slug={item.slug} eager /></div>
{/snippet}

<Article
	figure={band}
	crumb={{ label: 'Products', href: site.to('products/') }}
	meta={[item.kind, item.license]}
	title={item.name}
	lede={item.line}
	links={item.links}
>
	{#snippet aside()}
		<h2>Built with</h2>
		<p>{item.stack.join(' · ')}</p>
		<h2>Licence</h2>
		<p>{item.licence}</p>
	{/snippet}
	{#each item.intro as p (p)}<p class:short={short(p)}>{line(p)}</p>{/each}
	{#each item.parts as part (part.title)}
		<h2>{title(part.title, 24)}</h2>
		{#each part.text as p (p)}<p class:short={short(p)}>{line(p)}</p>{/each}
		{#if part.list}
			<ul>
				{#each part.list as l (l)}<li>{l}</li>{/each}
			</ul>
		{/if}
	{/each}
	<h2>Getting started</h2>
	<pre><code>{item.start.code.join('\n')}</code></pre>
	<p class:short={short(item.start.text)}>{line(item.start.text)}</p>
</Article>

<Pager all={{ label: 'All products', href: site.to('products/') }} prev={step(PRODUCTS[at - 1])} next={step(PRODUCTS[at + 1])} />

<style>
	.figure {
		margin-top: calc(-1 * clamp(0px, 3vw, 48px));
	}
</style>
