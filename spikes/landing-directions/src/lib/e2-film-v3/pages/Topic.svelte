<script lang="ts">
	// A research area's own page. It opens with the area's frame of the film, alive, with its name
	// and its reading: the same frame its door showed. What follows is paper and free in form: an
	// area with a longer piece shows the piece, an area without one shows how the work goes in three
	// rows; then the software and the publications that belong to it, and the other areas.
	import { onMount } from 'svelte';
	import { approach, t } from '#lib/site/copy.js';
	import { features, repos, repoUrl } from '#lib/site/facts.js';
	import { areasOfTool, topics, worksOf, type Topic } from '#lib/site/topics.js';
	import { getSite } from '../context.js';
	import { say } from '../copy.js';
	import { altOf, photoAltOf } from '../film/alts.js';
	import Doors from '../Doors.svelte';
	import FilmScene from '../film/FilmScene.svelte';
	import Readout from '../film/Readout.svelte';
	import Year from '../film/Year.svelte';
	import { besideOf, highOf, inkOf, shadeOf } from '../film/index.js';
	import type { Reading } from '../film/types.js';
	import Held from '../Held.svelte';
	import { nameParts } from '../lines.js';
	import { thinned, underHead } from '../motion.js';
	import { alongFoot, lies } from '../panel.svelte.js';
	import WorkRow from '../WorkRow.svelte';

	let { topic }: { topic: Topic } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	const feature = $derived(topic.id === 'ai' || topic.id === 'exergy' ? features[topic.id] : undefined);
	const statements = $derived(approach[topic.id]);
	const tools = $derived(repos.filter((r) => areasOfTool(r.name).includes(topic.id)));
	const papers = $derived(worksOf(topic.id));
	const others = $derived(topics.filter((x) => x.id !== topic.id));

	let reading: Reading | null = $state(null);
	/** How much of the shade its frame keeps (a version of the address may say less). */
	const shade = $derived((void site.search, shadeOf(topic.id)));
	/** Whether the area's words stand in its frame's sky (Scene.high): a version the address asks for (`?renew=`) may say so. */
	const high = $derived((void site.search, highOf(topic.id)));

	/** Where the panel stands (panel.svelte.ts): a window held upright has it under the frame. */
	let upright = $state(false);
	/** …and a frame made with a small one beside its words has it there (Scene.beside). */
	const beside = $derived(besideOf(topic.id));
	const foot = $derived(alongFoot(upright, beside));
	onMount(() => {
		const phone = matchMedia('(max-width: 900px) and (orientation: portrait)');
		upright = phone.matches;
		const on = () => (upright = phone.matches);
		phone.addEventListener('change', on);
		return () => phone.removeEventListener('change', on);
	});
</script>

<svelte:head>
	<title>{topic.name} · betlab</title>
</svelte:head>

<div class="area" style:--tone={inkOf(topic.id)}>
	<section class="head" class:high class:beside data-film>
		<div class="pic" data-head><FilmScene scene={topic.id} eager alt={altOf(topic.id, site.search)[lang]} stillAlt={altOf(topic.id, site.search, true)[lang]} photoAlt={photoAltOf(topic.id, site.search)?.[lang]} bind:reading /></div>
		<div class="shade" style:opacity={shade}></div>
		{#if reading?.chart.kind === 'year'}<Year stage={reading.chart.stage} moves {upright} />{/if}
		<div class="wrap low">
			<div class="words">
				<h1 class="t-page" lang="en" {@attach underHead}><Held parts={nameParts(topic)} /></h1>
				<p class="about" {@attach underHead}><Held text={topic.about[lang]} /></p>
			</div>
			{#if reading?.chart.kind === 'year' && upright}<Year stage={reading.chart.stage} moves ground />{/if}
			{#if reading && reading.rows.length && !foot}
				<div class="panel" {@attach underHead}><Readout {reading} ink={inkOf(topic.id)} /></div>
			{/if}
		</div>
		{#if reading && reading.rows.length && foot}
			<div class="panel line" {@attach lies}><div class="wrap" {@attach underHead}><Readout {reading} ink={inkOf(topic.id)} strip /></div></div>
		{/if}
	</section>

	<div class="wrap opening" {@attach thinned}>
		<p class="say"><Held text={topic.lead[lang]} /></p>
	</div>

	{#if feature}
		<article class="wrap piece" {@attach thinned}>
			<header>
				<h2 class="t-sec" lang="en">{feature.title}</h2>
				{#if feature.venue}<p class="from">{feature.venue}</p>{/if}
			</header>
			<div class="text" lang="en">
				{#each feature.body as para (para)}
					<p>{para}</p>
				{/each}
			</div>
		</article>
	{:else if statements}
		<section class="wrap piece" {@attach thinned}>
			<header>
				<h2 class="t-sec">{say.approach[lang]}</h2>
			</header>
			<dl class="how rows">
				{#each statements as s (s.head.en)}
					<div>
						<dt class="t-item"><Held text={s.head[lang]} /></dt>
						<dd><Held text={s.body[lang]} /></dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}

	{#if tools.length}
		<section class="wrap sec" {@attach thinned}>
			<div class="sec-head">
				<h2 class="t-sec">{t.softwareInArea[lang]}</h2>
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
		<section class="wrap sec" {@attach thinned}>
			<div class="sec-head">
				<h2 class="t-sec">{t.inThisArea[lang]}</h2>
				{#if papers.length > 6}
					<a class="link" href={site.to(`publications/?area=${topic.slug}`)}>{t.allInArea[lang]}</a>
				{/if}
			</div>
			<ul class="rows">
				{#each papers.slice(0, 6) as w (w.title)}
					<WorkRow work={w} />
				{/each}
			</ul>
		</section>
	{/if}

	<section class="others last">
		<div class="wrap">
			<div class="sec-head" {@attach thinned}>
				<h2 class="t-sec">{say.otherAreas[lang]}</h2>
				<a class="link" href={site.to('research/')}>{t.allAreas[lang]}</a>
			</div>
			<Doors items={others} />
		</div>
	</section>
</div>

<style>
	.area {
		--accent: var(--tone);
	}
	/* The page ends on the other areas' doors, which with the foot fill the last window. */
	.others.last {
		--rest: 238px;
		margin-top: 40px;
		padding-bottom: 48px;
	}
	.others :global(.sec-head) {
		flex: none;
	}
	@media (max-width: 900px) {
		.others.last {
			margin-top: 24px;
			padding-bottom: 32px;
		}
		.others :global(.sec-head) {
			margin-bottom: 16px;
		}
	}
	@media (min-width: 600px) and (max-height: 520px) {
		.others.last {
			padding-bottom: 8px;
		}
	}
	.head {
		position: relative;
		height: clamp(500px, 82svh, 860px);
		background: var(--film);
		color: #fff;
		overflow: hidden;
	}
	.pic {
		position: absolute;
		inset: 0;
		view-transition-name: e2-film-v3;
	}
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to top, rgb(11 15 19 / 0.86), rgb(11 15 19 / 0.56) 24%, rgb(11 15 19 / 0) 56%),
			linear-gradient(to bottom, rgb(11 15 19 / 0.66), rgb(11 15 19 / 0.52) 9%, rgb(11 15 19 / 0) 25%);
	}
	.low {
		position: absolute;
		left: 0;
		right: 0;
		bottom: clamp(28px, 6vh, 52px);
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 40px;
	}
	.words {
		display: grid;
		gap: 12px;
		max-width: 660px;
	}
	.about {
		font-size: clamp(17px, 1.4vw, 19.5px);
		line-height: 1.45;
		color: rgb(255 255 255 / 0.86);
		max-width: 31em;
	}
	.panel {
		flex: none;
	}

	.opening {
		padding-top: clamp(64px, 7.5vw, 108px);
	}
	.say {
		font-size: clamp(24px, 2.7vw, 38px);
		line-height: 1.24;
		font-weight: 440;
		font-stretch: 92%;
		letter-spacing: -0.014em;
		max-width: 25em;
		text-wrap: pretty;
	}
	.area:lang(ko) .say {
		font-stretch: 100%;
		line-height: 1.4;
		letter-spacing: -0.02em;
		max-width: 23em;
	}

	.piece {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: 24px 72px;
		margin-top: clamp(72px, 8vw, 116px);
		align-items: start;
	}
	.piece header {
		display: grid;
		gap: 14px;
		position: sticky;
		top: calc(var(--head) + 28px);
	}
	.from {
		font-size: 14.5px;
		color: var(--ink-2);
	}
	.text {
		display: grid;
		gap: 1.05em;
		font-size: 18px;
		line-height: 1.62;
		max-width: 38em;
		text-wrap: pretty;
		hyphens: auto;
	}
	.text p:first-child {
		font-size: 20px;
		line-height: 1.54;
	}
	.how > div {
		display: grid;
		grid-template-columns: 9.5em minmax(0, 1fr);
		gap: 24px;
		padding: 20px 0 22px;
	}
	.how dd {
		font-size: 18px;
		line-height: 1.55;
		max-width: 34em;
		text-wrap: pretty;
	}

	.tool a {
		display: grid;
		grid-template-columns: 15em minmax(0, 1fr);
		gap: 6px 24px;
		padding: 16px 0 17px;
		align-items: baseline;
	}
	.tool strong {
		font-size: 17.5px;
		font-weight: 480;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		text-decoration-color: color-mix(in oklch, currentColor 26%, transparent);
		transition: text-decoration-color 0.18s var(--ease);
	}
	.tool a:hover strong,
	.tool a:focus-visible strong {
		text-decoration-color: var(--accent);
	}
	.tool span {
		font-size: 15.5px;
		line-height: 1.45;
		color: var(--ink-2);
	}

	@media (max-width: 900px) and (orientation: portrait) {
		.head {
			height: auto;
			overflow: visible;
		}
		.pic,
		.shade {
			position: relative;
			inset: auto;
			height: 50svh;
		}
		.shade {
			position: absolute;
			inset: 0 0 auto 0;
			background: linear-gradient(to bottom, rgb(11 15 19 / 0.68), rgb(11 15 19 / 0.5) 12%, rgb(11 15 19 / 0) 32%);
		}
		.low {
			position: relative;
			bottom: auto;
			flex-direction: column;
			align-items: stretch;
			gap: 18px;
			padding: 22px 0 24px;
		}
		.words {
			gap: 8px;
		}
		.about {
			font-size: 16px;
		}
	}
	@media (max-width: 900px) {
		.piece {
			grid-template-columns: 1fr;
		}
		.piece header {
			position: static;
		}
		.text {
			font-size: 17px;
		}
		.text p:first-child {
			font-size: 18.5px;
		}
		.how > div,
		.tool a {
			grid-template-columns: 1fr;
			gap: 4px;
		}
	}
	@media (max-height: 520px) and (orientation: landscape) {
		.head {
			height: 100svh;
		}
		.panel :global(svg) {
			display: none;
		}
		.panel :global(dl) {
			margin-top: 0;
		}
	}
	/* An area whose words stand in its frame's sky (Scene.high), as on the landing's film. */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		.head.high .low {
			top: clamp(100px, 12.6vh, 150px);
			align-items: stretch;
			pointer-events: none;
		}
		.high .low > * {
			pointer-events: auto;
		}
		.high .words {
			align-self: flex-start;
		}
		.high .about {
			color: rgb(255 255 255 / 0.94);
		}
		.high .panel:not(.line) {
			align-self: flex-end;
		}
		.head.high:not(.beside) .shade,
		:global(:root[data-e2-tone] .e2v3) .head.high:not(.beside) .shade {
			background:
				radial-gradient(ellipse 74% 58% at 6% 16%, rgb(11 15 19 / 0.52), rgb(11 15 19 / 0.44) 38%, rgb(11 15 19 / 0.16) 74%, rgb(11 15 19 / 0)),
				radial-gradient(ellipse 44% 46% at 100% 100%, rgb(11 15 19 / 0.8), rgb(11 15 19 / 0.52) 46%, rgb(11 15 19 / 0)),
				linear-gradient(to bottom, rgb(11 15 19 / 0.52), rgb(11 15 19 / 0.355) 12%, rgb(11 15 19 / 0) 44%);
		}
		/* …and its panel beside them (Scene.beside). */
		.head.beside .low {
			bottom: auto;
			align-items: flex-start;
		}
		.beside .panel:not(.line) {
			align-self: flex-start;
		}
		.head.beside .shade {
			background:
				linear-gradient(to bottom, rgb(11 15 19 / 0.68), rgb(11 15 19 / 0.5) 28%, rgb(11 15 19 / 0) 60%),
				linear-gradient(to top, rgb(11 15 19 / 0.4), rgb(11 15 19 / 0) 22%);
		}
	}
	/* (what such a frame says of its people is written on it, so on a phone held upright it is as high as on the film) */
	@media (max-width: 900px) and (orientation: portrait) {
		.beside :is(.pic, .shade) {
			height: 64svh;
		}
	}
	/* (how much of the shade it keeps, the scene's own number, film/scenes/renew-dusk.ts, from the first paint) */
	.head.high:not(.beside) .shade {
		opacity: 0.62 !important;
	}
	/* (a phone on its side has little sky: the words are set as small as on the film, and stay clear of the roof and of
	   what is written over it, which begins at six tenths of the photograph) */
	@media (max-height: 520px) and (orientation: landscape) {
		.high .words {
			gap: 6px;
		}
		.high .words .t-page {
			font-size: min(30px, 4.4vw);
		}
		.high .about {
			font-size: 15.5px;
		}
	}
	@media (max-height: 520px) and (orientation: landscape), (max-width: 760px) and (orientation: landscape) {
		.high .about {
			max-width: calc(60vw - var(--gut) - 16px);
		}
	}
	/* (held upright and wide, the frame is taller, so its sky has room for what is written on it) */
	@media (min-width: 600px) and (max-width: 900px) and (orientation: portrait) {
		.high :is(.pic, .shade) {
			height: 64svh;
		}
	}
	/* On a window that is not wide the panel lies in one line on the picture's foot (panel.svelte.ts), on the frame's own
	   shade. The words above it have the frame's width to themselves, and rise above it. */
	.line {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 18px 0 clamp(14px, 2.4vh, 24px);
		pointer-events: none;
	}
	.line > .wrap {
		pointer-events: auto;
	}
	@media (max-width: 1199.98px) and (min-width: 900.02px), (max-width: 1199.98px) and (orientation: landscape) {
		/* (until the line's own height is read: its shade, its hairline and a chart, and the space under it) */
		.head .low {
			bottom: calc(var(--lying, calc(51px + clamp(14px, 2.4vh, 24px))) + 10px);
		}
		/* (a line with no chart in it is as high as one with a chart, so the areas' names stand at one height) */
		.head .line :global(.strip) {
			min-height: 33px;
		}
	}
	/* on a phone on its side the line stands lower on the picture */
	@media (max-height: 520px) and (orientation: landscape) {
		.line {
			padding-bottom: 10px;
		}
	}
	@media (max-width: 1199.98px) and (max-height: 520px) and (orientation: landscape) {
		.head .low {
			bottom: calc(var(--lying, 61px) + 10px);
		}
	}
	/* The looks (?tone=): as on the landing's film, the shade stands only round the words in their
	   corner; the head line carries its own band (e2.css). */
	:global(:root[data-e2-tone] .e2v3) .head .shade {
		background:
			radial-gradient(ellipse 60% 64% at 0% 100%, rgb(11 15 19 / 0.82), rgb(11 15 19 / 0.52) 44%, rgb(11 15 19 / 0) 100%);
	}
	:global(:root[data-e2-tone] .e2v3) .head.beside .shade {
		background:
			radial-gradient(ellipse 70% 66% at 0% 0%, rgb(11 15 19 / 0.82), rgb(11 15 19 / 0.58) 50%, rgb(11 15 19 / 0) 100%);
	}
	@media (max-width: 900px) and (orientation: portrait) {
		:global(:root[data-e2-tone] .e2v3) .head .shade,
		:global(:root[data-e2-tone] .e2v3) .head.beside .shade {
			background: none;
		}
	}
</style>
