<script lang="ts">
	// A research area's own page. Its opening is the same for every area: the name, one paragraph,
	// the area's drawing on a ground of its hue. What follows is free: an area with a longer piece
	// shows that piece, an area without one shows three statements; then the software and the
	// publications that belong to it, and a row leading to the other areas.
	import TopicArt from '../TopicArt.svelte';
	import TopicTrack from '../TopicTrack.svelte';
	import WorkRow from '../WorkRow.svelte';
	import { getSite } from '../context.js';
	import { approach, t } from '../copy.js';
	import { features, repos, repoUrl } from '../facts.js';
	import { areasOfTool, topics, worksOf, type Topic } from '../topics.js';

	let { topic }: { topic: Topic } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const feature = $derived(topic.id === 'ai' || topic.id === 'exergy' ? features[topic.id] : undefined);
	const statements = $derived(approach[topic.id]);
	const tools = $derived(repos.filter((r) => areasOfTool(r.name).includes(topic.id)));
	const papers = $derived(worksOf(topic.id));
	const others = $derived(topics.filter((x) => x.id !== topic.id));
</script>

<svelte:head>
	<title>{topic.name} · betlab</title>
</svelte:head>

<section class="hero" data-st-hero style:--h={topic.hue}>
	<div class="wrap in">
		<div>
			<h1 class="h-page" lang="en">{topic.name}</h1>
			<p class="lead">{topic.lead[lang]}</p>
		</div>
		<div class="art"><TopicArt id={topic.id} /></div>
	</div>
</section>

{#if feature}
	<article class="wrap piece" lang="en">
		<header>
			<h2 class="h-sec">{feature.title}</h2>
			{#if feature.venue}<p class="venue">{feature.venue}</p>{/if}
		</header>
		<div class="body">
			{#each feature.body as p (p)}
				<p>{p}</p>
			{/each}
		</div>
	</article>
{:else if statements}
	<section class="wrap three">
		{#each statements as s (s.head.en)}
			<div>
				<h2>{s.head[lang]}</h2>
				<p>{s.body[lang]}</p>
			</div>
		{/each}
	</section>
{/if}

{#if tools.length}
	<section class="wrap block">
		<div class="sec-head">
			<h2 class="h-sec">{t.softwareInArea[lang]}</h2>
			<a class="link" href={site.to('software/')}>{t.allSoftware[lang]}</a>
		</div>
		<ul class="rows" lang="en">
			{#each tools as r (r.name)}
				<li class="tool">
					<a href={r.docs ?? repoUrl(r.name)} rel="external">
						<strong>{r.name}</strong>
						<span>{r.about}</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if papers.length}
	<section class="wrap block">
		<div class="sec-head">
			<h2 class="h-sec">{t.inThisArea[lang]}</h2>
			{#if papers.length > 6}
				<a class="link" href="{site.to('publications/')}?area={topic.slug}">{t.allInArea[lang]}</a>
			{/if}
		</div>
		<ul class="rows">
			{#each papers.slice(0, 6) as w (w.title)}
				<WorkRow work={w} />
			{/each}
		</ul>
	</section>
{/if}

<div class="more">
	<TopicTrack heading={t.moreAreas[lang]} items={others} shape="wide" />
</div>

<style>
	.hero {
		margin-top: calc(-1 * var(--head));
		padding: calc(var(--head) + clamp(56px, 6.6vw, 104px)) 0 clamp(64px, 7vw, 108px);
		background: hsl(var(--h) 46% 10%);
		color: #fff;
	}
	.in {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
		align-items: center;
		gap: 56px;
	}
	.hero .h-page {
		max-width: 9.6em;
	}
	.hero .lead {
		margin-top: 28px;
		color: hsl(var(--h) 30% 84%);
	}
	.art {
		justify-self: end;
		width: min(100%, 380px);
		color: hsl(var(--h) 82% 80%);
		--art-stroke: 1.6;
	}
	.art :global(svg) {
		display: block;
		width: 100%;
		height: auto;
	}

	.piece {
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
		gap: 72px;
		padding-top: clamp(72px, 8vw, 120px);
	}
	.piece header {
		align-self: start;
		position: sticky;
		top: calc(var(--head) + 32px);
	}
	.venue {
		margin-top: 16px;
		font-size: 15.5px;
		color: var(--ink-3);
	}
	.body p {
		font-size: 18.5px;
		line-height: 1.62;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.body p + p {
		margin-top: 1.1em;
	}
	.body p:first-child {
		color: var(--ink);
	}

	.three {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 0 48px;
		padding-top: clamp(72px, 8vw, 120px);
	}
	.three > div {
		padding-top: 22px;
		border-top: 1px solid var(--ink);
	}
	.three h2 {
		font-size: 26px;
		font-weight: 560;
		letter-spacing: -0.02em;
	}
	.three p {
		margin-top: 12px;
		color: var(--ink-2);
		text-wrap: pretty;
	}

	.block {
		margin-top: clamp(80px, 8.4vw, 128px);
	}
	.tool a {
		display: grid;
		grid-template-columns: minmax(0, 320px) minmax(0, 1fr);
		gap: 8px 48px;
		padding: 22px 0;
	}
	.tool strong {
		font-size: 20px;
		font-weight: 560;
		letter-spacing: -0.012em;
	}
	.tool span {
		color: var(--ink-2);
	}
	.tool a:hover strong {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.more {
		margin-top: clamp(88px, 9vw, 136px);
	}
	@media (max-width: 900px) {
		.in,
		.piece {
			grid-template-columns: 1fr;
			gap: 40px;
		}
		.art {
			justify-self: start;
			width: min(72%, 300px);
		}
		.piece header {
			position: static;
		}
		.tool a {
			grid-template-columns: 1fr;
		}
	}
</style>
