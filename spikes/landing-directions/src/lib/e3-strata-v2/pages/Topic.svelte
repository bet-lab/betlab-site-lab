<script lang="ts">
	// A research area's own page. It opens the way the landing left it: the area's scene, still
	// moving, in the frame on the right and its words on the left, so following "More on this area"
	// changes nothing on screen but the page under it. What follows is free: an area with a longer
	// piece shows that piece, an area without one shows its approach; then the software and the
	// publications that belong to it, and the other areas as strips of their scenes.
	import Band from '../Band.svelte';
	import Stage from '../Stage.svelte';
	import WorkRow from '../WorkRow.svelte';
	import { getSite } from '../context.js';
	import { e3, labelOf } from '../copy.js';
	import { NARROW, say } from '../lines.js';
	import { FRAME_SIZES, sceneOf } from '../scenes.js';
	import { approach, t } from '#lib/site/copy.js';
	import { features, repos, repoUrl } from '#lib/site/facts.js';
	import { areasOfTool, topics, worksOf, type Topic } from '#lib/site/topics.js';

	let { topic }: { topic: Topic } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const scene = $derived(sceneOf[topic.id]);
	const trial = $derived(site.trials[scene]);
	const feature = $derived(topic.id === 'ai' || topic.id === 'exergy' ? features[topic.id] : undefined);
	const statements = $derived(approach[topic.id]);
	const tools = $derived(repos.filter((r) => areasOfTool(r.name).includes(topic.id)));
	const papers = $derived(worksOf(topic.id));
	const others = $derived(topics.filter((x) => x.id !== topic.id));
</script>

<svelte:head>
	<title>{topic.name} · betlab</title>
	<meta name="description" content={topic.lead[lang]} />
</svelte:head>

<section class="opening">
	<div class="frame">
		{#key scene}
			<Stage id={scene} label={labelOf(scene, trial, site.by)[lang]} eager sizes={FRAME_SIZES} {trial} vt="e3-scene" class="fill" />
		{/key}
	</div>
	<div class="side">
		<div class="words">
			<h1 class="hg" lang="en">{topic.name}</h1>
			<p class="about hg">{say(topic.about, lang, NARROW)}</p>
			<p class="text hg">{say(topic.lead, lang)}</p>
		</div>
		<ol class="index" lang="en" aria-label={t.areas[lang]}>
			{#each topics as x (x.id)}
				<li class="hg" class:on={x.id === topic.id}>
					<a href={site.toArea(x.slug)} aria-current={x.id === topic.id ? 'page' : undefined}>
						<span>{x.name}</span>
					</a>
				</li>
			{/each}
		</ol>
	</div>
</section>

{#if feature}
	<article class="pad piece" lang="en">
		<header class="hg">
			<h2 class="sec-h">{feature.title}</h2>
			{#if feature.venue}<p class="venue">{feature.venue}</p>{/if}
		</header>
		<div class="body">
			{#each feature.body as p (p)}
				<p class="hg">{p}</p>
			{/each}
		</div>
	</article>
{:else if statements}
	<section class="pad piece">
		<h2 class="sec-h hg">{e3.approach[lang]}</h2>
		<dl class="ln steps">
			{#each statements as s (s.head.en)}
				<div class="hg">
					<dt>{s.head[lang]}</dt>
					<dd>{say(s.body, lang)}</dd>
				</div>
			{/each}
		</dl>
	</section>
{/if}

{#if tools.length}
	<section class="pad block">
		<h2 class="cap hg">{t.softwareInArea[lang]}</h2>
		<ul class="ln" lang="en">
			{#each tools as r (r.name)}
				<li class="tool hg">
					<a href={r.docs ?? repoUrl(r.name)} rel="external">
						<strong class="hover-u">{r.name}</strong>
						<span>{r.about}</span>
					</a>
				</li>
			{/each}
		</ul>
		<a class="act hg" href={site.to('software/')}>{t.allSoftware[lang]}</a>
	</section>
{/if}

{#if papers.length}
	<section class="pad block">
		<h2 class="cap hg">{t.inThisArea[lang]}</h2>
		<ul class="ln">
			{#each papers.slice(0, 6) as w (w.title)}
				<WorkRow work={w} />
			{/each}
		</ul>
		{#if papers.length > 6}
			<a class="act hg" href={site.to(`publications/?area=${topic.slug}`)}>{t.allInArea[lang]}</a>
		{/if}
	</section>
{/if}

<section class="pad block more">
	<h2 class="cap hg">{t.moreAreas[lang]}</h2>
	<ul>
		{#each others as x (x.id)}
			<li class="hg">
				<a href={site.toArea(x.slug)}>
					<span class="name" lang="en">{x.name}</span>
					<span class="about">{say(x.about, lang, NARROW)}</span>
					<Band id={sceneOf[x.id]} sizes="(max-width: 900px) 100vw, 50vw" class="strip" />
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	/* ---------- the opening: the landing's frame and column of words, held (Landing.svelte) ----------
	   The frame's place and size, and the windows they change at, are the landing's: the scene stays
	   where it was when a reader comes from there. */
	.opening {
		--ft: calc(var(--head) + 8px);
		--fb: 0px;
		--fl: 33vw;
		position: relative;
		display: grid;
		/* as tall as the window, or taller where the words need it: they then go on past the picture */
		min-height: 100svh;
		padding: var(--ft) 0 28px var(--gut);
	}
	.frame {
		position: absolute;
		top: var(--ft);
		right: 0;
		left: var(--fl);
		height: calc(100svh - var(--ft) - var(--fb));
		overflow: hidden;
	}
	.frame :global(.fill) {
		position: absolute;
		inset: 0;
	}
	.side {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: 1fr auto;
		gap: 32px;
		width: calc(var(--fl) - var(--gut) - 56px);
	}
	.words {
		/* clear of the fade under the head line (44px, .hg in e3.css) while the page is at its top */
		padding-top: clamp(36px, 6svh, 64px);
		animation: rise 0.7s var(--ease) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.words {
			animation: none;
		}
	}
	h1 {
		font-size: var(--t-1);
		line-height: 1.06;
		max-width: 11em;
	}
	.words .about {
		text-wrap: balance;
		margin-top: 16px;
		max-width: 24em;
		font-size: 18px;
		line-height: 1.45;
	}
	.words .text {
		margin-top: 12px;
		max-width: 30em;
		font-size: 16px;
		line-height: 1.6;
		color: var(--ink-3);
	}
	/* the lines go with the names, so they fade with them under the head line */
	.index li:first-child a {
		border-top: 1px solid var(--line);
	}
	.index a {
		position: relative;
		display: block;
		padding: 9px 0 10px;
		border-bottom: 1px solid var(--line);
		font-size: 14.5px;
		font-weight: 500;
		color: var(--ink-3);
		transition: color 0.3s var(--ease);
	}
	.index a:hover,
	.index .on a {
		color: var(--ink);
	}
	.index .on a::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1px;
		height: 1px;
		background: var(--ink);
	}

	/* ---------- what follows ---------- */
	.piece {
		display: grid;
		grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.6fr);
		gap: clamp(28px, 4vw, 64px);
		padding-top: clamp(88px, 9vw, 144px);
	}
	.piece header,
	.piece > h2 {
		align-self: start;
		position: sticky;
		top: calc(var(--head) + 32px);
	}
	.piece h2 {
		max-width: 14em;
	}
	.venue {
		margin-top: 16px;
		font-size: 15px;
		line-height: 1.5;
		color: var(--ink-3);
	}
	.body p {
		max-width: 38em;
		font-size: 18px;
		line-height: 1.62;
		color: var(--ink-2);
	}
	.body p + p {
		margin-top: 1.1em;
	}
	.body p:first-child {
		color: var(--ink);
	}
	.steps {
		border-top: 1px solid var(--line-2);
	}
	.steps > div {
		display: grid;
		grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr);
		gap: 8px 40px;
		padding: 24px 0 26px;
	}
	.steps dt {
		font-size: var(--t-3);
		line-height: 1.3;
		font-weight: 500;
		letter-spacing: -0.01em;
	}
	.steps dd {
		margin: 0;
		font-size: 16px;
		line-height: 1.6;
		color: var(--ink-2);
	}

	.block {
		margin-top: clamp(88px, 9vw, 136px);
	}
	.block > ul {
		margin-bottom: 14px;
	}
	.tool a {
		display: grid;
		grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.6fr);
		gap: 6px clamp(28px, 4vw, 64px);
		padding: 20px 0 21px;
	}
	.tool strong {
		font-size: 18px;
		font-weight: 600;
	}
	.tool span {
		color: var(--ink-2);
	}

	.more {
		padding-bottom: clamp(96px, 10vw, 160px);
	}
	.more ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 clamp(28px, 4vw, 64px);
	}
	.more a {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		gap: 4px 24px;
		padding: 22px 0;
		border-bottom: 1px solid var(--line);
	}
	.more .name {
		font-size: var(--t-3);
		line-height: 1.25;
		font-weight: 400;
		letter-spacing: -0.012em;
	}
	.more .about {
		grid-column: 1;
		font-size: 14.5px;
		line-height: 1.5;
		color: var(--ink-3);
	}
	.more :global(.strip) {
		grid-column: 2;
		grid-row: 1 / span 2;
		height: 112px;
	}
	.more a:hover .name {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.more a:hover :global(.strip .fg) {
		transform: translateY(-4%);
	}

	/* a narrow window held on its side (a phone turned): the words keep a wider column */
	@media (max-width: 900px) and (min-aspect-ratio: 7/5) {
		.opening {
			--fl: 47vw;
		}
	}
	@media (max-height: 340px) {
		.opening {
			--fb: 16px;
		}
	}
	/* the frame on top, the words under it */
	@media (max-aspect-ratio: 1/1), (max-width: 900px) and (max-aspect-ratio: 7/5), (max-width: 559px) {
		.opening {
			--ft: calc(var(--head) + 2px);
			--fb: max(33svh, 240px);
			display: block;
			min-height: 0;
			padding: var(--ft) 0 0;
		}
		.frame {
			position: relative;
			inset: auto;
		}
		.side {
			display: block;
			width: auto;
			padding: 22px var(--gut) 0;
		}
		.words {
			padding-top: 0;
		}
	}
	@media (max-aspect-ratio: 1/1) and (max-height: 440px), (max-width: 900px) and (max-aspect-ratio: 7/5) and (max-height: 440px), (max-width: 559px) and (max-height: 440px) {
		.opening {
			--fb: max(37svh, 176px);
		}
	}
	@media (max-aspect-ratio: 1/1) and (max-height: 360px), (max-width: 900px) and (max-aspect-ratio: 7/5) and (max-height: 360px), (max-width: 559px) and (max-height: 360px) {
		.opening {
			--fb: min(max(108px, min(176px, calc((100svh - var(--ft)) * 0.55))), calc((100svh - var(--ft)) * 0.65));
		}
	}
	/* the shorter words, and one column for what follows */
	@media (max-aspect-ratio: 1/1), (max-width: 900px) {
		h1 {
			font-size: 30px;
		}
		.words .about {
			margin-top: 10px;
			font-size: 16.5px;
		}
		.index {
			display: none;
		}
		.piece,
		.steps > div,
		.tool a {
			grid-template-columns: 1fr;
		}
		.piece {
			gap: 24px;
		}
		.piece header,
		.piece > h2 {
			position: static;
		}
		.more ul {
			grid-template-columns: 1fr;
		}
	}
	/* the frame on top with room beside a name: the name on the left, its words on the right, the frame's
	   height the landing's (Landing.svelte) */
	@media (min-width: 680px) and (min-height: 441px) and (max-aspect-ratio: 1/1), (min-width: 680px) and (max-width: 900px) and (min-height: 441px) and (max-aspect-ratio: 7/5) {
		.opening {
			--fb: 230px;
		}
		.side {
			padding-top: 26px;
		}
		.words {
			display: grid;
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			column-gap: clamp(24px, 4.2vw, 52px);
		}
		h1 {
			grid-row: 1 / span 2;
			font-size: clamp(30px, 3.9vw, 46px);
			line-height: 1.08;
			overflow-wrap: break-word;
		}
		.words .about {
			margin-top: 4px;
			font-size: 17px;
		}
		.words .text {
			grid-column: 2;
			margin-top: 8px;
			font-size: 15.5px;
			line-height: 1.55;
		}
	}
	@media (min-width: 860px) and (min-height: 441px) and (max-aspect-ratio: 1/1), (min-width: 860px) and (max-width: 900px) and (min-height: 441px) and (max-aspect-ratio: 7/5) {
		.opening {
			--fb: 206px;
		}
		.words {
			grid-template-columns: minmax(0, 1fr) minmax(443px, 1.12fr);
			column-gap: clamp(28px, 10vw - 58px, min(4.2vw, 52px));
		}
		.words .about {
			max-width: none;
		}
	}
	@media (min-width: 680px) and (min-height: 901px) and (max-aspect-ratio: 1/1), (min-width: 680px) and (max-width: 900px) and (min-height: 901px) and (max-aspect-ratio: 7/5) {
		.opening {
			--fb: 324px;
		}
	}
	@media (min-width: 860px) and (min-height: 901px) and (max-aspect-ratio: 1/1), (min-width: 860px) and (max-width: 900px) and (min-height: 901px) and (max-aspect-ratio: 7/5) {
		.opening {
			--fb: 292px;
		}
	}
	/* (at exactly 7 : 5 the frame is on top, and its sizes above stay) */
	@media (max-width: 900px) and (min-aspect-ratio: 1401/1000) {
		h1 {
			font-size: 28px;
		}
		.words .about {
			font-size: 16px;
		}
	}
	/* the narrowest phones: the widest Korean phrase still fits beside the strip */
	@media (max-width: 343px) {
		.more a {
			grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
			column-gap: 16px;
		}
	}
	@media (max-width: 300px) {
		.more a {
			grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		}
	}
</style>
