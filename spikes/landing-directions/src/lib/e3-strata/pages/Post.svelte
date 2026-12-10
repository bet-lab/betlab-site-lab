<script lang="ts">
	// One blog post: its date, title and summary, the text, and where the tool it writes about
	// lives. The other posts follow at the end.
	import { getSite } from '../context.js';
	import { posts, t, type Post } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { readme, repos, repoUrl } from '#lib/site/facts.js';

	let { post }: { post: Post } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const text = $derived(readme[post.repo]);
	const tool = $derived(repos.find((r) => r.name === post.repo));
	const others = $derived(posts.filter((p) => p.slug !== post.slug));
</script>

<svelte:head>
	<title>{post.title} · betlab</title>
	<meta name="description" content={post.about} />
</svelte:head>

<article class="pad pg-top">
	<header class="hg">
		<p class="when">{day(post.date, lang)}</p>
		<h1 lang="en">{post.title}</h1>
		<p class="lead" lang="en">{post.about}</p>
	</header>
	<div class="cols">
		<div class="body" lang="en">
			{#each text?.body ?? [] as p (p)}
				<p class="hg">{p}</p>
			{/each}
			{#if text?.points}
				<dl class="ln">
					{#each text.points as [head, what] (head)}
						<div class="hg">
							<dt>{head}</dt>
							<dd>{what}</dd>
						</div>
					{/each}
				</dl>
			{/if}
		</div>
		{#if tool}
			<aside class="hg">
				<h2 class="cap">{t.aboutTool[lang]}</h2>
				<p class="name" lang="en">{tool.name}</p>
				<p class="about" lang="en">{tool.about}</p>
				<p class="go">
					{#if tool.docs}<a class="act" href={tool.docs} rel="external">{t.docs[lang]}</a>{/if}
					<a class="act" href={repoUrl(tool.name)} rel="external">{t.code[lang]}</a>
				</p>
			</aside>
		{/if}
	</div>
</article>

{#if others.length}
	<section class="pad more">
		<h2 class="cap hg">{t.morePosts[lang]}</h2>
		<ul class="ln">
			{#each others as p (p.slug)}
				<li class="hg">
					<p class="when">{day(p.date, lang)}</p>
					<a class="title" lang="en" href={site.to(`news/${p.slug}/`)}>{p.title}</a>
				</li>
			{/each}
		</ul>
		<a class="act hg" href={site.to('news/')}>{t.allPosts[lang]}</a>
	</section>
{/if}

<div class="end"></div>

<style>
	header {
		max-width: 46em;
	}
	h1 {
		margin-top: 14px;
		font-size: var(--t-1);
		line-height: 1.08;
		max-width: 16em;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) minmax(0, 0.7fr);
		gap: 48px clamp(40px, 6vw, 112px);
		margin-top: clamp(56px, 6vw, 96px);
		padding-top: clamp(32px, 3vw, 48px);
		border-top: 1px solid var(--line-2);
	}
	.body p {
		max-width: 38em;
		font-size: 18px;
		line-height: 1.65;
		color: var(--ink-2);
	}
	.body p + p {
		margin-top: 1.1em;
	}
	.body p:first-child {
		color: var(--ink);
	}
	dl {
		margin-top: 40px;
		border-top: 1px solid var(--line-2);
	}
	dl > div {
		display: grid;
		grid-template-columns: minmax(0, 0.5fr) minmax(0, 1fr);
		gap: 6px 28px;
		padding: 16px 0 17px;
	}
	dt {
		font-weight: 600;
	}
	dd {
		margin: 0;
		color: var(--ink-2);
	}
	aside {
		align-self: start;
		position: sticky;
		top: calc(var(--head) + 32px);
	}
	.name {
		margin-top: 16px;
		font-size: var(--t-3);
		font-weight: 600;
		letter-spacing: -0.012em;
	}
	aside .about {
		margin-top: 6px;
		font-size: 15px;
		line-height: 1.55;
		color: var(--ink-2);
	}
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 0 22px;
		margin-top: 8px;
	}
	.more {
		margin-top: clamp(88px, 9vw, 136px);
	}
	.more ul {
		margin-bottom: 14px;
	}
	.more li {
		display: grid;
		grid-template-columns: 8.6em minmax(0, 1fr);
		gap: 4px 28px;
		padding: 18px 0 19px;
	}
	.more .title {
		font-size: var(--t-3);
		line-height: 1.3;
		font-weight: 500;
		letter-spacing: -0.012em;
	}
	.more .title:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.end {
		height: clamp(96px, 10vw, 160px);
	}
	@media (max-width: 900px) {
		.cols,
		dl > div,
		.more li {
			grid-template-columns: 1fr;
		}
		aside {
			position: static;
		}
	}
</style>
