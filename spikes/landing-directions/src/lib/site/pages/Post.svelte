<script lang="ts">
	// One blog post: its date, title and summary, the text, and where the tool it writes about
	// lives. The other posts follow at the end.
	import { getSite } from '../context.js';
	import { posts, t, type Post } from '../copy.js';
	import { day } from '../dates.js';
	import { readme, repos, repoUrl } from '../facts.js';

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
		<p class="when">{day(post.date, lang)}</p>
		<h1 lang="en">{post.title}</h1>
		<p class="lead" lang="en">{post.about}</p>
	</header>

	<div class="cols">
		<div class="body" lang="en">
			{#each text?.body ?? [] as p (p)}
				<p>{p}</p>
			{/each}
			{#if text?.points}
				<dl>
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
				<h2>{t.aboutTool[lang]}</h2>
				<p class="name" lang="en">{tool.name}</p>
				<p class="about" lang="en">{tool.about}</p>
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
				<p class="when">{day(p.date, lang)}</p>
				<a class="title" lang="en" href={site.to(`news/${p.slug}/`)}>{p.title}</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.post header {
		padding: clamp(56px, 7vw, 104px) 0 clamp(40px, 4.4vw, 64px);
		max-width: 940px;
	}
	.when {
		font-size: 15px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	h1 {
		margin-top: 14px;
		font-size: clamp(38px, 4.4vw, 60px);
		line-height: 1.05;
		font-weight: 560;
		letter-spacing: -0.03em;
		text-wrap: balance;
	}
	header .lead {
		margin-top: 22px;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 320px;
		align-items: start;
		gap: 88px;
		padding-top: 40px;
		border-top: 1px solid var(--line);
	}
	.body {
		max-width: 40em;
	}
	.body p {
		font-size: 18.5px;
		line-height: 1.62;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.body p:first-child {
		color: var(--ink);
	}
	.body p + p {
		margin-top: 1.1em;
	}
	dl {
		margin-top: 40px;
	}
	dl > div {
		display: grid;
		grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr);
		gap: 8px 32px;
		padding: 16px 0;
		border-top: 1px solid var(--line);
	}
	dt {
		font-weight: 560;
	}
	dd {
		color: var(--ink-2);
	}
	aside {
		position: sticky;
		top: calc(var(--head) + 32px);
		padding: 24px;
		border-radius: 20px;
		background: var(--soft);
	}
	aside h2 {
		font-size: 14.5px;
		font-weight: 520;
		color: var(--ink-3);
	}
	.name {
		margin-top: 10px;
		font-size: 24px;
		font-weight: 560;
		letter-spacing: -0.018em;
	}
	.about {
		margin-top: 6px;
		font-size: 15.5px;
		color: var(--ink-2);
	}
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 20px;
		margin-top: 18px;
		font-size: 15.5px;
		font-weight: 520;
	}
	.more {
		margin: clamp(88px, 9vw, 136px) auto 0;
	}
	.more li {
		display: grid;
		grid-template-columns: 176px minmax(0, 1fr);
		align-items: baseline;
		gap: 8px 32px;
		padding: 20px 0;
	}
	.title {
		font-size: 18px;
		font-weight: 520;
		letter-spacing: -0.008em;
	}
	.title:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	@media (max-width: 900px) {
		.cols {
			grid-template-columns: 1fr;
			gap: 48px;
		}
		aside {
			position: static;
		}
		.more li,
		dl > div {
			grid-template-columns: 1fr;
		}
	}
</style>
