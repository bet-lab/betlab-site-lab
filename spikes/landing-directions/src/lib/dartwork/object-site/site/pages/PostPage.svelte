<script lang="ts">
	// One post: who wrote it and when, its topics, and its text with its figures and formulas, under
	// its glass.
	import { asset } from '$app/paths';
	import { POSTS, type Post } from '../../io.js';
	import { BODIES } from '../../posts/index.js';
	import Article from '../Article.svelte';
	import GlassBand from '../GlassBand.svelte';
	import Meta from '../Meta.svelte';
	import Pager from '../Pager.svelte';
	import { getSite } from '../nav.js';
	import { tidyHtml } from '../wrap.js';

	let { item }: { item: Post } = $props();

	const site = getSite();
	/** `asset` is typed by the files of the checkout; the pictures are not in the repository. */
	const file = asset as unknown as (path: string) => string;
	const at = $derived(POSTS.indexOf(item));
	const step = (p: Post | undefined) => (p ? { title: p.title, href: site.to(`blog/${p.slug}/`) } : undefined);
	// The body is the company's own text reduced to plain tags (posts/index.ts); only where its lines
	// may break is set here (wrap.ts).
	const body = $derived(
		tidyHtml(
			(BODIES[item.slug] ?? '')
				.replaceAll('{site}', site.to())
				.replaceAll('{media}', file(`sites/dartwork/media/object-site-io/blog/${item.slug}`))
		)
	);
</script>

<Meta title={item.title} description={item.line} />

{#snippet band()}
	<div class="figure"><GlassBand set="blog" slug={item.slug} eager /></div>
{/snippet}

<Article
	figure={band}
	crumb={{ label: 'Blog', href: site.to('blog/') }}
	meta={[item.date, item.author]}
	title={item.title}
	lede={item.line}
>
	{#snippet aside()}
		<h2>Topics</h2>
		<p>{item.tags.join(' · ')}</p>
	{/snippet}
	<div class="post">
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html body}
	</div>
</Article>

<Pager all={{ label: 'All posts', href: site.to('blog/') }} prev={step(POSTS[at + 1])} next={step(POSTS[at - 1])} />

<style>
	.figure {
		margin-top: calc(-1 * clamp(0px, 3vw, 48px));
	}
	.post :global(figure) {
		margin: 32px 0;
	}
	.post :global(figure img) {
		display: block;
		width: 100%;
		height: auto;
		padding: 16px;
		background: #fff;
		border-radius: 4px;
	}
	.post :global(figcaption) {
		margin-top: 12px;
		color: var(--text-3);
		font-size: 14.5px;
		line-height: 1.5;
		text-wrap: balance;
	}
	.post :global(blockquote) {
		margin: 0 0 18px;
		padding: 0 0 0 20px;
		border-left: 1px solid var(--line);
	}
	.post :global(hr) {
		margin: 40px 0;
		border: 0;
		border-top: 1px solid var(--line);
	}
	.post :global(table) {
		display: block;
		width: 100%;
		margin: 0 0 24px;
		overflow-x: auto;
		border-collapse: collapse;
		font-size: 15px;
		line-height: 1.45;
	}
	.post :global(th),
	.post :global(td) {
		padding: 10px 14px 10px 0;
		border-bottom: 1px solid var(--line);
		color: var(--text-2);
		text-align: left;
		vertical-align: top;
		text-wrap: balance;
	}
	.post :global(th) {
		color: var(--text);
		font-weight: 500;
	}
	.post :global(th[align='right']),
	.post :global(td[align='right']) {
		text-align: right;
	}
	.post :global(math) {
		color: var(--text);
		font-size: 1.05em;
	}
	.post :global(math[display='block']) {
		margin: 20px 0;
		overflow-x: auto;
	}
	.post :global(strong) {
		color: var(--text);
		font-weight: 600;
	}
</style>
