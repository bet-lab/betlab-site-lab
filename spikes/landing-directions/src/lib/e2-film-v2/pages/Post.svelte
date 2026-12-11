<script lang="ts">
	// One blog post: its date, title and summary, the text, and where the tool it writes about lives.
	// The other posts follow at the end.
	import Held from '../Held.svelte';
	import { thinned } from '../motion.js';
	import { posts, t, type Post } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { readme, repos, repoUrl } from '#lib/site/facts.js';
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

<div class="page" {@attach thinned}>
	<article class="wrap post">
		<header>
			<p class="when">{day(post.date, lang)}</p>
			<h1 class="t-page" lang="en">{post.title}</h1>
			<p class="lead" lang="en">{post.about}</p>
		</header>

		<div class="cols">
			<div class="text" lang="en">
				{#each text?.body ?? [] as p (p)}
					<p><Held text={p} /></p>
				{/each}
				{#if text?.points}
					<dl class="rows">
						{#each text.points as [head, what] (head)}
							<div>
								<dt><Held text={head} /></dt>
								<dd><Held text={what} /></dd>
							</div>
						{/each}
					</dl>
				{/if}
			</div>
			{#if tool}
				<aside>
					<h2>{t.aboutTool[lang]}</h2>
					<p class="name t-item" lang="en">{tool.name}</p>
					<p class="about" lang="en">{tool.about}</p>
					<p class="go">
						{#if tool.docs}<a class="link" href={tool.docs} rel="external">{t.docs[lang]}</a>{/if}
						<a class="link" href={repoUrl(tool.name)} rel="external">{t.code[lang]}</a>
					</p>
				</aside>
			{/if}
		</div>
	</article>

	<section class="wrap sec">
		<div class="sec-head">
			<h2 class="t-sec">{t.morePosts[lang]}</h2>
			<a class="link" href={site.to('news/')}>{say.backToNews[lang]}</a>
		</div>
		<ul class="rows more">
			{#each others as p (p.slug)}
				<li>
					<p class="when">{day(p.date, lang)}</p>
					<a class="title" lang="en" href={site.to(`news/${p.slug}/`)}>{p.title}</a>
				</li>
			{/each}
		</ul>
	</section>
</div>

<style>
	header {
		display: grid;
		gap: 18px;
		max-width: 58rem;
		margin-bottom: 60px;
	}
	.when {
		font-size: 14.5px;
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: 48px 96px;
		align-items: start;
		padding-top: 36px;
		border-top: 1px solid var(--ink);
	}
	.text {
		display: grid;
		gap: 1.05em;
		font-size: 18px;
		line-height: 1.62;
		max-width: 38em;
		text-wrap: pretty;
	}
	.text > p:first-child {
		font-size: 20px;
		line-height: 1.54;
	}
	dl {
		margin: 18px 0 0;
	}
	dl div {
		display: grid;
		grid-template-columns: 13em minmax(0, 1fr);
		gap: 6px 24px;
		padding: 15px 0 16px;
		font-size: 16.5px;
		line-height: 1.5;
	}
	dt {
		font-weight: 480;
	}
	dd {
		color: var(--ink-2);
	}
	aside {
		position: sticky;
		top: calc(var(--head) + 28px);
		display: grid;
		gap: 6px;
	}
	aside h2 {
		font-size: 14.5px;
		font-weight: 480;
		color: var(--ink-2);
		margin-bottom: 4px;
	}
	aside .about {
		font-size: 15.5px;
		color: var(--ink-2);
	}
	.go {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		margin-top: 10px;
		font-size: 15.5px;
	}
	.more li {
		display: grid;
		grid-template-columns: 12em minmax(0, 1fr);
		gap: 4px 32px;
		align-items: baseline;
		padding: 16px 0 17px;
	}
	.title {
		font-size: 17.5px;
		font-weight: 480;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in oklch, currentColor 26%, transparent);
		transition: text-decoration-color 0.18s var(--ease);
	}
	.title:hover,
	.title:focus-visible {
		text-decoration-color: var(--accent);
	}
	@media (max-width: 900px) {
		header {
			margin-bottom: 40px;
		}
		.cols,
		dl div,
		.more li {
			grid-template-columns: 1fr;
		}
		aside {
			position: static;
			padding-top: 22px;
			border-top: 1px solid var(--line);
		}
		.text {
			font-size: 17px;
		}
		.text > p:first-child {
			font-size: 18.5px;
		}
	}
</style>
