<script lang="ts">
	// One piece of news, as the company tells it.
	import { NEWS, type NewsItem } from '../../io.js';
	import Article from '../Article.svelte';
	import Meta from '../Meta.svelte';
	import Pager from '../Pager.svelte';
	import { getSite } from '../nav.js';
	import { line, short, title } from '../wrap.js';

	let { item }: { item: NewsItem } = $props();

	const site = getSite();
	const at = $derived(NEWS.indexOf(item));
	const step = (n: NewsItem | undefined) => (n ? { title: n.title, href: site.to(`news/${n.slug}/`) } : undefined);
</script>

<Meta title={item.title} description={item.line} />

<Article
	crumb={{ label: 'News', href: site.to('news/') }}
	meta={[item.date, item.source]}
	title={item.title}
	lede={item.line}
	links={item.work ? [...item.links, { label: 'Project page', href: site.to(`works/${item.work}/`) }] : item.links}
>
	{#each item.parts as part (part.title)}
		<h2>{title(part.title, 24)}</h2>
		{#each part.text as p (p)}<p class:short={short(p)}>{line(p)}</p>{/each}
		{#if part.list}
			<ul>
				{#each part.list as l (l)}<li>{l}</li>{/each}
			</ul>
		{/if}
	{/each}
</Article>

<Pager all={{ label: 'All news', href: site.to('news/') }} prev={step(NEWS[at + 1])} next={step(NEWS[at - 1])} />

