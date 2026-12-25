<script lang="ts">
	// One blog post: beside a narrow column with its date and the tool it writes about, the title, the
	// summary and the text; its points stand across the text's side. The other posts follow at the end.
	import { posts, t, type Post } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { readme, repos, repoUrl } from '#lib/site/facts.js';
	import Short from '../Short.svelte';
	import { getSite } from '../context.js';
	import { say } from '../copy.js';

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
	<p class="when"><a class="link" href={site.to('news/')} lang="en">News &amp; Blog</a><span>{day(post.date, lang)}</span></p>
	<header>
		<h1 lang="en">{post.title}</h1>
		<p class="lead" lang="en"><Short text={post.about} /></p>
	</header>
	{#if tool}
		<div class="tool">
			<h2 class="label">{t.aboutTool[lang]}</h2>
			<p class="name" lang="en">{tool.name}</p>
			<p class="what" lang="en"><Short text={tool.about} /></p>
			<p class="go">
				{#if tool.docs}<a class="link" href={tool.docs} rel="external">{t.docs[lang]}</a>{/if}
				<a class="link" href={repoUrl(tool.name)} rel="external">{t.code[lang]}</a>
			</p>
		</div>
	{/if}
	<div class="body" lang="en">
		{#each text?.body ?? [] as p (p)}
			<p>{p}</p>
		{/each}
	</div>
	{#if text?.points}
		<dl lang="en" class:four={text.points.length === 4}>
			{#each text.points as [head, what] (head)}
				<div>
					<dt>{head}</dt>
					<dd>{what}</dd>
				</div>
			{/each}
		</dl>
	{/if}
</article>

<section class="wrap more">
	<div class="sec-head">
		<h2 class="h-sec">{t.morePosts[lang]}</h2>
		<a class="link" href={site.to('news/', { kind: 'blog' })}>{say.allPosts[lang]}</a>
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
		display: grid;
		grid-template-columns: minmax(180px, 216px) minmax(0, 1fr);
		column-gap: clamp(40px, 5.8vw, 112px);
		padding-top: calc(var(--head) + clamp(44px, 6vw, 88px));
	}
	.when {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px 20px;
		padding-top: 0.7em;
		font-size: 15px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.when .link {
		--at-rest: var(--ink-2);
	}
	h1 {
		max-width: 21ch;
		font-family: var(--display);
		font-size: clamp(34px, 4.6vw, 66px);
		line-height: 1.04;
		font-weight: 340;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	.lead {
		margin-top: 22px;
	}
	.tool,
	.body {
		margin-top: clamp(36px, 4.6vw, 68px);
	}
	/* beside the text and the points: it stays while both go by */
	.tool {
		grid-row: 2 / span 2;
		position: sticky;
		top: calc(var(--head) + 28px);
		align-self: start;
		padding-top: 6px;
	}
	.name {
		margin-top: 10px;
		font-family: var(--display);
		font-size: 24px;
		line-height: 1.2;
		font-weight: 380;
		letter-spacing: -0.018em;
		overflow-wrap: anywhere;
	}
	.what {
		margin-top: 8px;
		font-size: 15.5px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	.go {
		display: flex;
		flex-direction: column;
		flex-wrap: wrap;
		gap: 6px 22px;
		margin-top: 16px;
		font-size: 15.5px;
	}
	.body {
		grid-column: 2;
		display: grid;
		gap: 1.25em;
		max-width: 700px;
		font-size: 20px;
		line-height: 1.7;
		color: var(--soft);
		text-wrap: pretty;
	}
	dl {
		grid-column: 2;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 clamp(24px, 2.6vw, 44px);
		margin-top: clamp(40px, 5vw, 72px);
	}
	dl.four {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	dl > div {
		padding: 16px 0 18px;
		border-top: 1px dotted var(--rule);
	}
	dt {
		font-family: var(--display);
		font-size: 19px;
		line-height: 1.3;
		font-weight: 440;
		letter-spacing: -0.01em;
		color: var(--ink);
		text-wrap: balance;
	}
	dd {
		margin-top: 6px;
		font-size: 16.5px;
		line-height: 1.58;
		color: var(--ink-2);
		text-wrap: pretty;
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
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.title:active {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (hover: hover) {
		.title:hover {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	@media (max-width: 1240px) {
		dl.four {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 1000px) {
		dl,
		dl.four {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 900px) {
		.body {
			font-size: 17.5px;
		}
		.more li {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 760px) {
		.post {
			grid-template-columns: minmax(0, 1fr);
		}
		.when {
			flex-flow: row wrap;
			padding: 0;
		}
		header {
			margin-top: 18px;
		}
		.tool {
			grid-row: auto;
			position: static;
			padding-top: 18px;
			border-top: 1px dotted var(--rule);
		}
		.go {
			flex-direction: row;
		}
		.body,
		dl {
			grid-column: 1;
		}
	}
	/* a low window holds no part in place: what would not fit in it could not be reached */
	@media (max-height: 640px) {
		.tool {
			position: static;
		}
	}
</style>
