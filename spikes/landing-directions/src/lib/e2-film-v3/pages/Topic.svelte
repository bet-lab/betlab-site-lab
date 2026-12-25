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
	import Placed from '../film/Placed.svelte';
	import Readout from '../film/Readout.svelte';
	import Year from '../film/Year.svelte';
	import { aloneOf, highOf, inkOf, shadeOf } from '../film/index.js';
	import type { Reading } from '../film/types.js';
	import Held from '../Held.svelte';
	import { nameParts } from '../lines.js';
	import { thinned, underHead } from '../motion.js';
	import { holds, isOff, isShort, lies, panelOf, standOf } from '../panel.svelte.js';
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
	/** …and whether it says all it has to say on its picture, with no panel (`?prob=`). */
	const alone = $derived((void site.search, aloneOf(topic.id)));

	/** How the panel stands (?panel=, panel.svelte.ts); a phone held upright keeps it under the frame. */
	const way = $derived(panelOf(site.search));
	let upright = $state(false);
	const stand = $derived(standOf(way));
	const off = $derived(isOff(stand) && !upright);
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
	<section class="head" class:high class:alone data-film>
		<div class="pic" data-head><FilmScene scene={topic.id} eager alt={altOf(topic.id, site.search)[lang]} stillAlt={altOf(topic.id, site.search, true)[lang]} photoAlt={photoAltOf(topic.id, site.search)?.[lang]} bind:reading /></div>
		<div class="shade" style:opacity={shade}></div>
		{#if reading?.chart.kind === 'year'}<Year stage={reading.chart.stage} moves {upright} />{/if}
		<div class="wrap low">
			<div class="words">
				<h1 class="t-page" lang="en" {@attach underHead}><Held parts={nameParts(topic)} /></h1>
				<p class="about" {@attach underHead}><Held text={topic.about[lang]} /></p>
			</div>
			{#if reading?.chart.kind === 'year' && upright}<Year stage={reading.chart.stage} moves ground />{/if}
			{#if reading && reading.rows.length && !off}
				<!-- (folded, the panel opens upward: opened near the head line it thins line by line, as a slate does) -->
				<div class="panel" {@attach way === 'e' ? thinned : underHead}><Readout {reading} ink={inkOf(topic.id)} fold={way === 'e'} short={isShort(stand)} /></div>
			{:else if reading && reading.rows.length}
				<!-- the panel's room on the words' line is kept, so the words break as they did (a room, not a
				     panel: what looks the panel up by that name finds the one that stands) -->
				<div class="room" aria-hidden="true"></div>
			{/if}
		</div>
		<!-- ?panel=c: the panel on a band under the frame; i (and r, on a window not wide): in one line on the
		     picture's foot; b, f: on the frame, where it covers least -->
		{#if reading && reading.rows.length && off}
			{#if stand === 'c'}
				<div class="panel band" {@attach holds}><div class="wrap" {@attach underHead}><Readout {reading} ink={inkOf(topic.id)} strip /></div></div>
			{:else if stand === 'i'}
				<div class="panel line" {@attach lies}><div class="wrap" {@attach underHead}><Readout {reading} ink={inkOf(topic.id)} strip short /></div></div>
			{:else}
				{#key `${way} ${topic.id}`}
					<Placed scene={topic.id} {reading} ink={inkOf(topic.id)} how={way === 'f' ? 'corner' : 'pointer'} {high} timed />
				{/key}
			{/if}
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
	.panel,
	.room {
		flex: none;
	}
	.room {
		width: 320px;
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
		.panel :global(svg),
		.head :global(.placed .readout svg) {
			display: none;
		}
		.panel :global(dl),
		.head :global(.placed .readout dl) {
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
		.high .panel:not(.band, .line) {
			align-self: flex-end;
		}
		.head.high .shade,
		:global(:root[data-e2-tone] .e2v3) .head.high .shade {
			background:
				radial-gradient(ellipse 74% 58% at 6% 16%, rgb(11 15 19 / 0.52), rgb(11 15 19 / 0.44) 38%, rgb(11 15 19 / 0.16) 74%, rgb(11 15 19 / 0)),
				radial-gradient(ellipse 44% 46% at 100% 100%, rgb(11 15 19 / 0.8), rgb(11 15 19 / 0.52) 46%, rgb(11 15 19 / 0)),
				linear-gradient(to bottom, rgb(11 15 19 / 0.52), rgb(11 15 19 / 0.355) 12%, rgb(11 15 19 / 0) 44%);
		}
	}
	/* (how much of the shade it keeps, the scene's own number, film/scenes/renew-dusk.ts, from the first paint) */
	.head.high .shade {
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
	/* ?panel=c: the frame gives up a band at its foot to the panel, which lies along it on the film's slate. */
	.band {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: var(--strip);
		border-top: 1px solid rgb(255 255 255 / 0.1);
	}
	.band > .wrap {
		height: 100%;
	}
	/* ?panel=i: the panel lies in one line on the picture's foot, on a shade that fades up into it; the area's
	   name rises above it. */
	.line {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 40px 0 clamp(14px, 2.4vh, 24px);
		pointer-events: none;
		background: linear-gradient(to top, rgb(11 15 19 / 0.5), rgb(11 15 19 / 0.3) 55%, rgb(11 15 19 / 0));
	}
	.line > .wrap {
		pointer-events: auto;
	}
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(:root[data-e2-panel='i']) .head .low {
			bottom: calc(var(--lying, 96px) - 8px);
		}
	}
	/* ?panel=r, on a window that is not wide: the same line, on the frame's own shade; the words above it have
	   the frame's width to themselves. */
	@media (max-width: 1199.98px) {
		:global(:root[data-e2-panel='r']) .room {
			display: none;
		}
		:global(:root[data-e2-panel='r']) .line {
			padding-top: 18px;
			background: none;
		}
	}
	@media (max-width: 1199.98px) and (min-width: 900.02px), (max-width: 1199.98px) and (orientation: landscape) {
		/* (until the line's own height is read: its shade, its hairline and a chart, and the space under it) */
		:global(:root[data-e2-panel='r']) .head .low {
			bottom: calc(var(--lying, calc(51px + clamp(14px, 2.4vh, 24px))) + 10px);
		}
		/* (a line with no chart in it is as high as one with a chart, so the areas' names stand at one height) */
		:global(:root[data-e2-panel='r']) .head .line :global(.strip.short) {
			min-height: 33px;
		}
	}
	/* on a phone on its side the line stands lower on the picture, where its foot is often bright */
	@media (max-height: 520px) and (orientation: landscape) {
		.line {
			padding: 28px 0 10px;
			background: linear-gradient(to top, rgb(11 15 19 / 0.62), rgb(11 15 19 / 0.4) 55%, rgb(11 15 19 / 0));
		}
	}
	@media (max-width: 1199.98px) and (max-height: 520px) and (orientation: landscape) {
		:global(:root[data-e2-panel='r']) .head .low {
			bottom: calc(var(--lying, 61px) + 10px);
		}
	}
	/* (every research area has a reading: the band is given up from the first paint, but by one that is told on its
	   picture alone, ?prob=a) */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(:root[data-e2-panel='c']) .head:not(.alone) {
			--strip: max(clamp(104px, 13.5vh, 124px), var(--need, 0px));
		}
		:global(:root[data-e2-panel='c']) .head:not(.alone) :is(.pic, .shade) {
			bottom: var(--strip);
		}
		:global(:root[data-e2-panel='c']) .head:not(.alone) .low {
			bottom: calc(var(--strip) + clamp(28px, 6vh, 52px));
		}
	}
	/* On a phone on its side the chart is put away and the band is as tall as what it holds, no less than 72 px. */
	@media (max-height: 520px) and (orientation: landscape) {
		:global(:root[data-e2-panel='c']) .head:not(.alone) {
			--strip: max(72px, var(--need, 0px));
		}
	}
	/* Where the window is narrow or short, the band can grow tall, so the words take the width the panel
	   left rather than run long down a narrow column into it. */
	@media (max-width: 900px), (max-height: 520px) and (orientation: landscape) {
		:global(:root:is([data-e2-panel='c'], [data-e2-panel='i'])) .room {
			display: none;
		}
	}

	/* The looks (?tone=): as on the landing's film, the shade stands only round the words in their
	   corner; the head line carries its own band (e2.css). */
	:global(:root[data-e2-tone] .e2v3) .head .shade {
		background:
			radial-gradient(ellipse 60% 64% at 0% 100%, rgb(11 15 19 / 0.82), rgb(11 15 19 / 0.52) 44%, rgb(11 15 19 / 0) 100%);
	}
	@media (max-width: 900px) and (orientation: portrait) {
		:global(:root[data-e2-tone] .e2v3) .head .shade {
			background: none;
		}
	}
</style>
