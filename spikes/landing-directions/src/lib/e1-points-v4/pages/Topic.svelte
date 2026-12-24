<script lang="ts">
	// A research area's own page. Its head is the area's place with its dots at work. Under it stand
	// the area's pictures: what it is good for, worked out as the reader sets one thing. What follows
	// is for reading: an area with a longer piece shows that piece in a reading column, an area
	// without one shows three statements; then the software and the publications that belong to it,
	// and the doors to the other areas.
	import { approach, t } from '#lib/site/copy.js';
	import { features, repos, repoUrl } from '#lib/site/facts.js';
	import { areasOfTool, topics, worksOf, type Topic } from '#lib/site/topics.js';
	// (the pictures are those of E1 v3's area pages, which find the language and the addresses in its context)
	import Scene from '../../e1-points-v3/area/Scene.svelte';
	import { scenesOf } from '../../e1-points-v3/area/scenes.js';
	import { setSite } from '../../e1-points-v3/context.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
	import Doors from '../Doors.svelte';
	import Hero from '../Hero.svelte';
	import Short from '../Short.svelte';
	import WorkRow from '../WorkRow.svelte';

	let { topic }: { topic: Topic } = $props();

	const site = getSite();
	setSite(site);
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

<Hero {topic} />

<div class="wrap facts">
	<p class="about"><AreaMark area={topic.id} lit /><span><Short text={topic.about[lang]} /></span></p>
	<p class="on">
		{#if papers.length}<a class="link" href="#publications">{t.inThisArea[lang]}</a>{/if}
		{#if tools.length}<a class="link" href="#software">{t.softwareInArea[lang]}</a>{/if}
	</p>
</div>

{#each scenesOf[topic.id] ?? [] as id (id)}
	<Scene {id} />
{/each}

{#if feature}
	<article class="wrap piece" lang="en">
		<header>
			<h2>{feature.title}</h2>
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
	<section class="wrap block" id="software">
		<div class="sec-head">
			<h2 class="h-sec">{t.softwareInArea[lang]}</h2>
			<a class="link" href={site.to('software/')}>{t.allSoftware[lang]}</a>
		</div>
		<ul class="rows" lang="en">
			{#each tools as r (r.name)}
				<li class="tool">
					<a href={r.docs ?? repoUrl(r.name)} rel="external">
						<strong>{r.name}</strong>
						<span><Short text={r.about} /></span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if papers.length}
	<section class="wrap block" id="publications">
		<div class="sec-head">
			<h2 class="h-sec">{t.inThisArea[lang]}</h2>
			{#if papers.length > 6}
				<a class="link" href={site.to('publications/', { area: topic.slug })}>{t.allInArea[lang]}</a>
			{/if}
		</div>
		<ul class="rows">
			{#each papers.slice(0, 6) as w (w.title + w.venue)}
				<WorkRow work={w} />
			{/each}
		</ul>
	</section>
{/if}

<section class="wrap block more">
	<div class="sec-head">
		<h2 class="h-sec">{t.moreAreas[lang]}</h2>
		<a class="link" href={site.to('research/')}>{t.allAreas[lang]}</a>
	</div>
	<Doors items={others} />
</section>

<style>
	.facts {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 8px 40px;
		padding-block: 22px;
		font-size: 15px;
		color: var(--ink-2);
	}
	/* (its second line, where there is one, stands under the first and not under the mark) */
	.about {
		display: flex;
		align-items: baseline;
		gap: 12px;
	}
	/* (as low beside the line as it hangs in one: AreaMark) */
	.about :global(.mark) {
		position: relative;
		top: 0.16em;
	}
	.on {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 28px;
	}
	/* (one under the other, each keeps the room a finger needs) */
	@media (pointer: coarse) {
		.on {
			row-gap: 20px;
		}
	}
	.facts::after {
		content: '';
		flex-basis: 100%;
		margin-top: 8px;
		border-bottom: 1px dotted var(--rule);
	}
	.block[id] {
		scroll-margin-top: calc(var(--head) + 8px);
	}

	/* ---- the longer piece: a column for reading ---- */
	.piece {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 66ch);
		gap: 28px clamp(32px, 6vw, 104px);
		padding-top: clamp(40px, 6vw, 88px);
	}
	.piece h2 {
		max-width: 20ch;
		font-family: var(--display);
		font-size: clamp(26px, 2.7vw, 38px);
		line-height: 1.14;
		font-weight: 360;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.venue {
		margin-top: 16px;
		font-size: 15px;
		color: var(--ink-3);
	}
	.body {
		display: grid;
		gap: 1.25em;
		font-size: 18.5px;
		line-height: 1.72;
		/* long text on a dark ground: one step below the brightest ink */
		color: var(--soft);
		text-wrap: pretty;
	}
	.body p:first-child::first-line {
		color: var(--ink);
	}

	/* ---- three statements ---- */
	.three {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 0 clamp(28px, 4vw, 64px);
		padding-top: clamp(40px, 6vw, 88px);
	}
	.three > div {
		padding-block: 24px 28px;
		border-top: 1px dotted var(--rule);
	}
	.three h2 {
		font-family: var(--display);
		font-size: clamp(24px, 2.3vw, 32px);
		line-height: 1.1;
		font-weight: 360;
		letter-spacing: -0.02em;
	}
	.three p {
		margin-top: 14px;
		max-width: 38ch;
		font-size: 18px;
		line-height: 1.6;
		color: var(--soft);
		text-wrap: pretty;
	}

	.block {
		padding-top: clamp(64px, 8vw, 120px);
	}
	.tool a {
		display: grid;
		grid-template-columns: minmax(0, 260px) minmax(0, 1fr);
		gap: 6px 32px;
		padding: 20px 0;
	}
	.tool strong {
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
	.tool a:active strong {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (hover: hover) {
		.tool a:hover strong {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	.tool span {
		color: var(--ink-2);
	}
	@media (max-width: 900px) {
		.piece {
			grid-template-columns: 1fr;
		}
		.body {
			font-size: 17.5px;
		}
		.tool a {
			grid-template-columns: 1fr;
		}
	}
</style>
