<script lang="ts">
	// Direction C2 — light editorial data, second scene (primary reference Etched, secondary Rerun).
	// The first claim is an object: a synthetic district masterplan in perspective, drawn in fine ink
	// on paper, with energy pulses on its network and buildings lifting small copper forecasts.
	// Notes: notes/c2-editorial.md.
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import '@fontsource/ibm-plex-mono/400.css';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import { join, lab, nav, papers, software, topics, type TopicId } from '#lib/content.js';
	import Header from '#lib/c2-editorial/Header.svelte';
	import Masterplan from '#lib/c2-editorial/Masterplan.svelte';
	import Specimen from '#lib/c2-editorial/Specimen.svelte';

	const CAPTIONS = {
		a: 'Learning Buildings and Cities',
		b: 'Data-Driven Energy for Buildings and Cities',
		c: 'Built Environments That Learn'
	} as const;
	type CaptionKey = keyof typeof CAPTIONS;
	let captionKey: CaptionKey = $state('a');

	let look: 'solid' | 'hatch' | null = $state(null);

	onMount(() => {
		const params = new URLSearchParams(location.search);
		const q = params.get('caption');
		if (q && q in CAPTIONS) captionKey = q as CaptionKey;
		look = params.get('look') === 'solid' ? 'solid' : 'hatch';
	});

	const blurbs: Record<TopicId, string> = {
		network:
			'Networks that share renewable heat and power between buildings, and the heat pumps, ground loops and energy walls in them.',
		probabilistic:
			'Forecasts and design values that carry their uncertainty, so that decisions can weigh what is not known.',
		ml: 'Learning models that forecast load and temperature, stay interpretable, and carry what they learn from one building to the next.',
		exergy:
			'Where the useful part of energy is lost, from a conducting wall to the ground under a district.'
	};
	// the header mark as a tab icon (also avoids a 404 for /favicon.ico)
	const favicon =
		'data:image/svg+xml,' +
		encodeURIComponent(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#0b0b0b"/><path d="M4 16.5H7.5L9.5 8.5L12 13L14.5 11L17 12.5H20" fill="none" stroke="#edeeec" stroke-width="1.6"/></svg>'
		);
	const latest = (id: TopicId) => papers.filter((p) => p.topic === id).sort((a, b) => b.year - a.year)[0];
</script>

<svelte:head>
	<title>betlab · direction C2 — light editorial data, masterplan</title>
	<meta name="description" content="betlab, {lab.fullName}, {lab.school}, {lab.university}." />
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="c-root" id="top">
	<a class="skip" href="#main">Skip to content</a>
	<div class="rails" aria-hidden="true">
		<i class="r1"></i><i class="r2"></i><i class="r3"></i><i class="r4"></i>
	</div>

	<Header onPaperAfter={200} />

	<main id="main">
		<section class="opening" aria-labelledby="c-title">
			<div class="stage">
				{#if look}
					<Masterplan {look} />
				{/if}
				<div class="fade" aria-hidden="true"></div>
				<p class="plate-note">synthetic district · illustrative</p>
				<p class="legend">
					<span class="sw s10" aria-hidden="true"></span><span class="sw s25" aria-hidden="true"
					></span><span class="sw s50" aria-hidden="true"></span><span>forecast with its uncertainty</span>
				</p>
				<p class="sr-only">
					Drawing: a masterplan of a synthetic city district in perspective — streets, blocks,
					building footprints, parks, a solar field and an energy centre whose network runs along the
					avenues. Pulses travel along the network, and buildings in turn lift a small daily load
					curve with a copper forecast band.
				</p>
			</div>
			<h1 id="c-title" class="category">
				<span class="sr-only">{lab.name}: </span>{CAPTIONS[captionKey]}
			</h1>
		</section>

		<section class="spread" id="research" aria-labelledby="c-lead">
			<div class="lane specimen-lane">
				<div class="sticky">
					<Specimen />
				</div>
			</div>
			<div class="lane reading">
				<h2 id="c-lead" class="lead">
					From one room to a whole city, we learn from energy data to make the built environment work
					better.
				</h2>
				<p class="body">
					{lab.name} is the {lab.fullName} in the {lab.school} at {lab.university}, {lab.city}. We bring
					data science, Bayesian statistics and machine learning to buildings, cities and their energy
					systems: models that forecast with honest uncertainty, carry what they learn from one building
					to the next, and help design and run them better.
				</p>
				{#each topics as t (t.id)}
					{@const p = latest(t.id)}
					<article class="chapter">
						<h3>{t.en}</h3>
						<p class="body">{blurbs[t.id]}</p>
						{#if p}
							<p class="cite">
								<span class="k">Recent</span>
								{p.title}. <span class="venue">{p.venue}, {p.year}</span>
							</p>
						{/if}
					</article>
				{/each}
				<a class="action" href="#research">
					Explore research
					<svg width="7" height="8" viewBox="0 0 7 8" aria-hidden="true"><path d="M0 0 L7 4 L0 8 Z" fill="currentColor" /></svg>
				</a>
			</div>
		</section>

		<footer class="index" aria-labelledby="c-index">
			<h2 id="c-index" class="index-k">Index · pages beyond this first-screen study</h2>
			<ul>
				{#each nav.slice(1) as item (item.id)}
					<li id={item.id}>
						<span class="name">{item.en}</span>
						{#if item.id === 'software'}
							<span class="note">{software.join(' · ')}</span>
						{:else}
							<span class="note">not built in this spike</span>
						{/if}
					</li>
				{/each}
				<li id="join"><span class="name">{join.en}</span><span class="note">not built in this spike</span></li>
				<li id="ko"><span class="name" lang="ko">한국어</span><span class="note">/ko, not built in this spike</span></li>
			</ul>
		</footer>
	</main>
</div>
<SpikeBadge label="C2" />

<style>
	:global(html) {
		background: #edeeec;
		scroll-behavior: auto;
	}
	:global(body) {
		margin: 0;
		background: #edeeec;
	}
	.c-root {
		--c-paper: #edeeec;
		--c-ink: #0b0b0b;
		--c-paragraph: #4a4a48;
		--c-hairline: rgba(0, 0, 0, 0.2);
		--c-seam: rgba(0, 0, 0, 0.12);
		--c-reverse: #ffffff;
		--c-copper: #b4602f;
		--c-sans: 'IBM Plex Sans Variable', 'IBM Plex Sans', system-ui, sans-serif;
		--c-mono: 'IBM Plex Mono', ui-monospace, monospace;
		--c-channel: 89px;
		--c-inset: 20px;
		--stage-h: max(520px, calc(100svh - 105px));

		position: relative;
		min-height: 100vh;
		background: var(--c-paper);
		color: var(--c-ink);
		font: 400 17px/1.6 var(--c-sans);
		-webkit-font-smoothing: antialiased;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
		border: 0;
	}
	.skip {
		position: absolute;
		left: 8px;
		top: -48px;
		z-index: 60;
		padding: 10px 14px;
		background: var(--c-ink);
		color: var(--c-reverse);
		font: 400 14px/1 var(--c-mono);
	}
	.skip:focus {
		top: 8px;
	}

	/* drafting frame: two 89px channels traced with 0.5px rules */
	.rails {
		position: absolute;
		inset: 0;
		max-width: 1440px;
		margin: 0 auto;
		pointer-events: none;
	}
	.rails i {
		position: absolute;
		top: 0;
		bottom: 0;
		width: 0;
		border-left: 0.5px solid var(--c-hairline);
	}
	.r1 {
		left: var(--c-inset);
	}
	.r2 {
		left: calc(var(--c-inset) + var(--c-channel));
	}
	.r3 {
		right: calc(var(--c-inset) + var(--c-channel));
	}
	.r4 {
		right: var(--c-inset);
	}

	.opening {
		position: relative;
	}
	.stage {
		position: relative;
		height: var(--stage-h);
		overflow: hidden;
	}
	.fade {
		position: absolute;
		left: calc(var(--c-inset) + var(--c-channel) + 0.5px);
		right: calc(var(--c-inset) + var(--c-channel) + 0.5px);
		bottom: 0;
		height: 150px;
		pointer-events: none;
		background-image: linear-gradient(
			rgba(237, 238, 236, 0) 0,
			rgba(237, 238, 236, 0.45) 40%,
			rgba(237, 238, 236, 0.85) 72%,
			#edeeec 100%
		);
	}
	.plate-note,
	.legend {
		position: absolute;
		bottom: 14px;
		margin: 0;
		display: flex;
		gap: 10px;
		align-items: center;
		font: 400 12px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}
	.plate-note {
		left: calc(var(--c-inset) + var(--c-channel) + 16px);
	}
	.legend {
		right: calc(var(--c-inset) + var(--c-channel) + 16px);
		gap: 6px;
	}
	.sw {
		display: inline-block;
		width: 14px;
		height: 8px;
	}
	.s50 + span {
		margin-left: 4px;
	}
	.s10 {
		background: rgba(180, 96, 47, 0.15);
	}
	.s25 {
		background: rgba(180, 96, 47, 0.3);
	}
	.s50 {
		height: 0;
		border-top: 1px solid rgba(180, 96, 47, 0.6);
	}

	.category {
		margin: 12px auto 0;
		padding: 0 24px 24px;
		max-width: 1222px;
		text-align: center;
		font: 400 52px/1.32 var(--c-sans);
		text-wrap: balance;
		letter-spacing: -0.02em;
		color: var(--c-ink);
	}

	/* technical spread: two lanes split by a 1px seam */
	.spread {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 1fr;
		max-width: 1222px;
		margin: 0 auto;
		padding-bottom: 160px;
	}
	.spread::before {
		content: '';
		position: absolute;
		left: 50%;
		top: 0;
		bottom: 0;
		width: 1px;
		background: var(--c-seam);
	}
	.specimen-lane .sticky {
		position: sticky;
		top: 0;
		height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.reading {
		padding: 80px 70px 0;
		max-width: 611px;
		box-sizing: border-box;
	}
	.lead {
		margin: 0 0 40px;
		font: 400 27px/1.32 var(--c-sans);
		letter-spacing: -0.02em;
	}
	.body {
		margin: 0 0 27px;
		color: var(--c-paragraph);
	}
	.chapter {
		margin-top: 40px;
	}
	.chapter h3 {
		margin: 0 0 20px;
		font: 400 27px/1.32 var(--c-sans);
		letter-spacing: -0.02em;
	}
	.chapter .body {
		margin-bottom: 12px;
	}
	.cite {
		margin: 0;
		font: 400 14px/1.4 var(--c-sans);
		color: var(--c-ink);
	}
	.cite .k {
		font: 400 12px/1 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
		margin-right: 6px;
	}
	.cite .venue {
		color: var(--c-paragraph);
	}
	.action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		height: 44px;
		margin-top: 48px;
		padding: 0 90px;
		box-sizing: border-box;
		background: var(--c-ink);
		color: var(--c-reverse);
		text-decoration: none;
		font: 400 14px/0.85 var(--c-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.action:active {
		transform: scale(0.98);
	}
	.action:focus-visible {
		outline: 1px solid var(--c-ink);
		outline-offset: 4px;
	}

	/* footer utilities: one ruled band of mono index entries */
	.index {
		position: relative;
		max-width: 1222px;
		margin: 0 auto;
		padding: 60px 24px 120px;
		border-top: 0.5px solid var(--c-hairline);
	}
	.index-k {
		margin: 0 0 24px;
		font: 400 14px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}
	.index ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 16px 24px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.index li {
		display: flex;
		flex-direction: column;
		gap: 4px;
		scroll-margin-top: 120px;
	}
	.index .name {
		font: 400 21px/1.32 var(--c-sans);
		letter-spacing: -0.02em;
	}
	.index .note {
		font: 400 14px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}

	@media (max-width: 1023px) {
		.rails {
			display: none;
		}
	}
	@media (max-width: 699px) {
		.c-root {
			--stage-h: min(580px, 68svh);
			font-size: 16px;
		}
		.plate-note,
		.legend {
			font-size: 11px;
		}
		.plate-note {
			left: 20px;
			bottom: 10px;
		}
		.plate-note {
			bottom: 30px;
		}
		.legend {
			left: 20px;
			right: auto;
			bottom: 10px;
			gap: 4px;
		}
		.legend .sw {
			margin-left: 0;
			width: 10px;
		}
		.category {
			margin-top: 8px;
			padding: 0 20px 20px;
			font-size: 34px;
			line-height: 1.24;
		}
		.spread {
			grid-template-columns: 1fr;
		}
		.spread::before {
			display: none;
		}
		.specimen-lane .sticky {
			position: static;
			height: auto;
			padding: 40px 20px 0;
		}
		.reading {
			padding: 40px 20px 0;
		}
		.lead {
			font-size: 24px;
		}
		.action {
			width: 100%;
			padding: 0 24px;
		}
	}
</style>
