<script lang="ts">
	// One blog post: its date, title and summary, the text in a reading column, and where the tool
	// it writes about lives. The other posts follow at the end.
	import { posts, t, type Post } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { readme, repos, repoUrl } from '#lib/site/facts.js';
	import Short from '../Short.svelte';
	import { getSite } from '../context.js';

	let { post }: { post: Post } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const text = $derived(readme[post.repo]);
	const tool = $derived(repos.find((r) => r.name === post.repo));
	const others = $derived(posts.filter((p) => p.slug !== post.slug));
</script>

<svelte:head>
	<title>{post.title} · betlab</title>
</svelte:head>

<article class="wrap post">
	<header>
		<p class="when"><a class="link" href={site.to('news/')} lang="en">News &amp; Blog</a><span>{day(post.date, lang)}</span></p>
		<h1 lang="en">{post.title}</h1>
		<p class="lead" lang="en"><Short text={post.about} /></p>
	</header>

	<div class="cols">
		<div class="body" lang="en">
			{#each text?.body ?? [] as p (p)}
				<p>{p}</p>
			{/each}
			{#if text?.points}
				<dl class="rows">
					{#each text.points as [head, what] (head)}
						<div>
							<dt>{head}</dt>
							<dd>{what}</dd>
						</div>
					{/each}
				</dl>
			{/if}
		</div>
		{#if tool}
			<aside>
				<h2 class="label">{t.aboutTool[lang]}</h2>
				<p class="name" lang="en">{tool.name}</p>
				<p class="about" lang="en"><Short text={tool.about} /></p>
				<p class="go">
					{#if tool.docs}<a class="link" href={tool.docs} rel="external">{t.docs[lang]}</a>{/if}
					<a class="link" href={repoUrl(tool.name)} rel="external">{t.code[lang]}</a>
				</p>
			</aside>
		{/if}
	</div>
</article>

<section class="wrap more">
	<div class="sec-head">
		<h2 class="h-sec">{t.morePosts[lang]}</h2>
		<a class="link" href={site.to('news/')}>{t.allPosts[lang]}</a>
	</div>
	<ul class="rows">
		{#each others as p (p.slug)}
			<li>
				<p class="date">{day(p.date, lang)}</p>
				<a class="title" lang="en" href={site.to(`news/${p.slug}/`)}>{p.title}</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.post {
		padding-top: calc(var(--head) + clamp(48px, 8vw, 112px));
	}
	.when {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 20px;
		font-size: 15px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.when .link {
		color: var(--ink-2);
	}
	h1 {
		max-width: 20ch;
		margin-top: 20px;
		font-family: var(--display);
		font-size: clamp(36px, 4.6vw, 66px);
		line-height: 1.04;
		font-weight: 340;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	header .lead {
		margin-top: 22px;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 66ch) minmax(240px, 320px);
		justify-content: space-between;
		gap: 48px clamp(40px, 7vw, 120px);
		margin-top: clamp(40px, 6vw, 80px);
		padding-top: 32px;
		border-top: 1px dotted var(--rule);
	}
	.body {
		display: grid;
		gap: 1.25em;
		font-size: 18.5px;
		line-height: 1.72;
		color: var(--soft);
		text-wrap: pretty;
	}
	dl {
		margin-top: 12px;
	}
	dl div {
		padding: 16px 0;
	}
	dt {
		font-family: var(--display);
		font-size: 19px;
		font-weight: 440;
		letter-spacing: -0.01em;
		color: var(--ink);
	}
	dd {
		margin-top: 4px;
		font-size: 17px;
		line-height: 1.6;
		color: var(--ink-2);
	}
	aside {
		position: sticky;
		top: calc(var(--head) + 24px);
		align-self: start;
		padding: 22px 22px 24px;
		border: 1px solid var(--rule-2);
		background: var(--bg-2);
	}
	.name {
		margin-top: 12px;
		font-family: var(--display);
		font-size: 26px;
		font-weight: 380;
		letter-spacing: -0.018em;
	}
	aside .about {
		margin-top: 8px;
		font-size: 15.5px;
		color: var(--ink-2);
	}
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		margin-top: 18px;
		font-size: 15.5px;
	}
	.more {
		padding-top: clamp(72px, 9vw, 136px);
	}
	.more li {
		display: grid;
		grid-template-columns: 168px minmax(0, 1fr);
		gap: 6px 28px;
		align-items: baseline;
		padding: 18px 0;
	}
	.date {
		font-size: 14.5px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.title {
		font-size: 18px;
		font-weight: 520;
		text-decoration: underline;
		text-decoration-color: var(--rule);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.title:hover {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (max-width: 900px) {
		.cols,
		.more li {
			grid-template-columns: 1fr;
		}
		aside {
			position: static;
		}
		.body {
			font-size: 17.5px;
		}
	}
</style>
