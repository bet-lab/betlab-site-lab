<script lang="ts">
	// One blog post. It opens with the tool it writes about, at work across the whole page; under it, beside a narrow
	// column with the date and the tool's links, the title, the summary and the text, and its points across the text's
	// side. The other posts follow at the end, each with its own tool.
	import { posts, t, type Post } from '#lib/site/copy.js';
	import { day } from '#lib/site/dates.js';
	import { readme, repos, repoUrl } from '#lib/site/facts.js';
	import Short from '../Short.svelte';
	import { getSite } from '../context.js';
	import { say } from '../copy.js';
	import type { SceneId } from '../tools/scenes.js';
	import Show from '../tools/Show.svelte';

	let { post }: { post: Post } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const text = $derived(readme[post.repo]);
	const tool = $derived(repos.find((r) => r.name === post.repo));
	const others = $derived(posts.filter((p) => p.slug !== post.slug));

	/** nothing can be drawn here */
	let flat = $state(false);
	/** the other post under the pointer: its picture plays */
	let over = $state('');
</script>

<!-- running text whose hyphenated words (up-to-date) stay in one piece -->
{#snippet whole(line: string)}
	{#each line.split(/(\S*\w-\w\S*)/) as bit, i (i)}{#if i % 2}<span class="nw">{bit}</span>{:else}{bit}{/if}{/each}
{/snippet}

<svelte:head>
	<title>{post.title} · betlab</title>
</svelte:head>

{#if !flat}
	<div class="scene" data-sky="night">
		{#key post.repo}
			<Show tools={[post.repo as SceneId]} band failed={() => (flat = true)} />
		{/key}
	</div>
{/if}

<article class="wrap post" class:flat>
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
			<p>{@render whole(p)}</p>
		{/each}
	</div>
	{#if text?.points}
		<dl class="points" lang="en" class:four={text.points.length === 4}>
			{#each text.points as [head, what] (head)}
				<div>
					<dt>{head}</dt>
					<dd>{@render whole(what)}</dd>
				</div>
			{/each}
		</dl>
	{/if}
</article>

<section class="wrap more" class:flat>
	<div class="sec-head">
		<h2 class="h-sec">{t.morePosts[lang]}</h2>
		<a class="link" href={site.to('news/', { kind: 'blog' })}>{say.allPosts[lang]}</a>
	</div>
	<ul>
		{#each others as p (p.slug)}
			<li onpointerenter={(e) => (over = e.pointerType === 'mouse' ? p.slug : '')} onpointerleave={() => (over = '')}>
				{#if !flat}
					<div class="small" data-sky="night"><Show tools={[p.repo as SceneId]} fade={36} quiet={over !== p.slug} /></div>
				{/if}
				<p class="date">{day(p.date, lang)}</p>
				<a class="title" lang="en" href={site.to(`news/${p.slug}/`)}><Short text={p.title} min={16} /></a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.scene,
	.small {
		display: none;
	}
	.post {
		display: grid;
		grid-template-columns: minmax(180px, 216px) minmax(0, 1fr);
		column-gap: clamp(40px, 5.8vw, 112px);
		padding-top: calc(var(--head) + clamp(44px, 6vw, 88px));
	}
	/* The tool at work, from under the head line and across the whole page; the title stands close under it */
	@media (scripting: enabled) {
		.scene {
			display: block;
			height: clamp(300px, 54svh, 720px);
			margin-top: var(--head);
			background: var(--bg);
		}
		.post:not(.flat) {
			padding-top: clamp(26px, 2.8vw, 48px);
		}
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
	/* the first says what it is: a little larger, in the title's ink */
	.body p:first-child {
		font-size: 1.15em;
		line-height: 1.6;
		color: var(--ink);
	}
	.post .points {
		grid-column: 2;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 clamp(24px, 2.6vw, 44px);
		margin-top: clamp(44px, 5vw, 76px);
	}
	.post .four {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.points > div {
		padding: 18px 0 20px;
		border-top: 1px dotted var(--rule);
	}
	.nw {
		white-space: nowrap;
	}
	.points dt {
		font-family: var(--display);
		font-size: 20px;
		line-height: 1.3;
		font-weight: 420;
		letter-spacing: -0.012em;
		color: var(--ink);
		text-wrap: balance;
	}
	.points dd {
		margin-top: 8px;
		font-size: 16.5px;
		line-height: 1.58;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.more {
		padding-top: clamp(72px, 9vw, 136px);
	}
	.more ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px clamp(20px, 2.6vw, 44px);
	}
	.more li {
		position: relative;
		padding-top: 16px;
		border-top: 1px dotted var(--rule);
	}
	.date {
		font-size: 14.5px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.title {
		display: inline-block;
		margin-top: 6px;
		font-family: var(--display);
		font-size: clamp(20px, 1.75vw, 26px);
		line-height: 1.26;
		font-weight: 400;
		letter-spacing: -0.015em;
		text-decoration: underline;
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		text-wrap: balance;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	/* the picture opens the post too */
	.title::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.title:active {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (hover: hover) {
		li:hover .title {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	@media (scripting: enabled) {
		.small {
			display: block;
			aspect-ratio: 16 / 10;
			margin-bottom: 18px;
			background: var(--bg);
		}
		.more:not(.flat) li {
			padding-top: 0;
			border-top: 0;
		}
	}
	@media (max-width: 1240px) {
		.post .four {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 1000px) {
		.post .points {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 900px) {
		.body {
			font-size: 17.5px;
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
		.post .points {
			grid-column: 1;
		}
		.more ul {
			grid-template-columns: minmax(0, 1fr);
			gap: 44px;
		}
	}
	/* a low window holds no part in place: what would not fit in it could not be reached */
	@media (max-height: 640px) {
		.tool {
			position: static;
		}
	}
</style>
