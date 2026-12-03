<script lang="ts">
	// C3 — "data drawn in lines": round-1 C's paper, ink and drafting frame, extended to a whole
	// landing. One bundle of 240 thin lines stays on screen and is rearranged for every section
	// (ridgeline → bundle → pipe network → forecast fan → transfer network → exergy flow →
	// software plates → topic emblems → horizon). Notes: notes/c3-editorial.md.
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import '@fontsource/ibm-plex-mono/400.css';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import { join, lab, nav, papers, software, topics, type TopicId } from '#lib/content.js';
	import Header from '#lib/c3-editorial/Header.svelte';
	import LineField from '#lib/c3-editorial/LineField.svelte';
	import Plate from '#lib/c3-editorial/Plate.svelte';

	type TopicCopy = { body: string; fig: string };
	const copy: Record<TopicId, TopicCopy> = {
		network: {
			body: 'How heat pumps, ground heat exchangers and energy walls are modelled, sized and operated as one system, so that renewable sources and buildings share a network well.',
			fig: 'The bundle lies down along a district network: two renewable sources, ten buildings, strands heavier where many routes share a pipe.'
		},
		probabilistic: {
			body: 'Forecasts and design values that carry their uncertainty, from borehole thermal resistance to thermal comfort. One answer becomes a spread of possible ones, with honest bands around it.',
			fig: 'The bundle closes into a single forecast, then opens into 240 possible futures with their p10–90 and p25–75 bands.'
		},
		ml: {
			body: 'Five buildings train one shared model. What it learns, not their raw data, passes through its narrow waist to a new building with little history of its own, which then forecasts with it. The same models drive predictive control of plant and storage.',
			fig: 'Lines from five source buildings pass through the narrow waist of a shared model to a new building; its forecast then draws out with a band.'
		},
		exergy: {
			body: 'Energy keeps its quantity but not its quality. Follow the useful part of it from a plant through storage, a network and a room: at every step some of it is destroyed for good.',
			fig: 'A flow of 100 units of exergy runs left to right; strands peel away at each stage (30, 20, 15, 10) and 25 arrive.'
		}
	};
	const latest = (id: TopicId) => papers.filter((p) => p.topic === id).sort((a, b) => b.year - a.year)[0];
	const topicNo = (id: TopicId) => String(topics.findIndex((t) => t.id === id) + 1).padStart(2, '0');
	const projects = ['P-01', 'P-02', 'P-03'];

	const favicon =
		'data:image/svg+xml,' +
		encodeURIComponent(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#0b0b0b"/><path d="M4 16.5H7.5L9.5 8.5L12 13L14.5 11L17 12.5H20" fill="none" stroke="#edeeec" stroke-width="1.6"/></svg>'
		);
</script>

<svelte:head>
	<title>betlab · C3 — data drawn in lines</title>
	<meta name="description" content="betlab, {lab.fullName}, {lab.school}, {lab.university}." />
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="c-root" id="top">
	<a class="skip" href="#main">Skip to content</a>
	<div class="rails" aria-hidden="true">
		<i class="r1"></i><i class="r2"></i><i class="r3"></i><i class="r4"></i>
	</div>

	<LineField />
	<Header onPaperAfter={40} />

	<main id="main">
		<!-- 0 · opening -->
		<section class="opening" data-f="0" aria-labelledby="c3-title">
			<Plate f={0} ratio={0.62} />
			<div class="caption">
				<h1 id="c3-title" class="category">
					<span class="sr-only">{lab.name}: </span>Learning Building Energy Systems
				</h1>
				<p class="sub">One bundle of 240 lines, redrawn for every question we work on <span aria-hidden="true">↓</span></p>
			</div>
			<p class="sr-only">
				Drawing: 240 synthetic building load profiles stacked as a ridgeline of thin black lines.
				As you scroll, the same lines are rearranged for each section.
			</p>
		</section>

		<!-- 1 · research intro -->
		<section class="scene" id="research" data-f="1" aria-labelledby="c3-intro">
			<div class="copy">
				<p class="kicker">Research</p>
				<h2 id="c3-intro" class="lead">
					{lab.name} makes buildings, districts and the energy systems that serve them work better,
					with data science, Bayesian statistics and machine learning.
				</h2>
				<p class="body">
					We are the {lab.fullName} in the {lab.school} at {lab.university}, {lab.city}.
				</p>
				<ol class="topic-index">
					{#each topics as t, i (t.id)}
						<li>
							<a href="#{t.id}"><span class="n">{String(i + 1).padStart(2, '0')}</span>{t.en}</a>
						</li>
					{/each}
				</ol>
				<Plate f={1} />
				<p class="fig">Fig. 1 — 240 synthetic load profiles laid over each other: one bundle. Illustrative.</p>
			</div>
		</section>

		<!-- 2–5 · four topics -->
		{#each topics as t, i (t.id)}
			{@const p = latest(t.id)}
			<section class="scene topic" id={t.id} data-f={i + 2} aria-labelledby="c3-{t.id}">
				<div class="copy">
					<p class="kicker">Research <span class="of">{String(i + 1).padStart(2, '0')} / 04</span></p>
					<h2 id="c3-{t.id}">{t.en}</h2>
					<p class="body">{copy[t.id].body}</p>
					<Plate f={i + 2} />
					<p class="fig">Fig. {i + 2} — {copy[t.id].fig} Illustrative.</p>
					{#if p}
						<p class="cite">
							<span class="k">Recent paper</span>
							{#if p.doi}
								<a href="https://doi.org/{p.doi}" rel="external">{p.title}</a>
							{:else}
								<span>{p.title}</span>
							{/if}
							<span class="venue">{p.venue} · {p.year}</span>
						</p>
					{/if}
				</div>
			</section>
		{/each}

		<!-- 6 · software and projects -->
		<section class="scene work" id="projects" data-f="6" aria-labelledby="c3-work">
			<div class="copy">
				<p class="kicker">Software · Projects</p>
				<h2 id="c3-work">Open tools, and the projects they serve</h2>
				<Plate f={6} ratio={0.9} />
				<ol class="ledger" id="software">
					{#each software as s, i (s)}
						<li>
							<span class="n">{String(i + 1).padStart(2, '0')}</span>
							<span class="name">{s}</span>
							<a class="docs" href="https://bet-lab.github.io/{s}/" rel="external">docs <span aria-hidden="true">↗</span></a>
						</li>
					{/each}
				</ol>
				<h3 class="minor">Projects <span class="tag">placeholder</span></h3>
				<ul class="ledger quiet">
					{#each projects as id (id)}
						<li>
							<span class="n">{id}</span>
							<span class="name">Project title to come</span>
							<span class="docs">placeholder</span>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<!-- 7 · papers -->
		<section class="papers" id="publications" data-f="7" aria-labelledby="c3-papers">
			<div class="papers-in">
				<p class="kicker">Publications</p>
				<h2 id="c3-papers">Recent papers</h2>
				<Plate f={7} ratio={0.9} />
				<ol class="paper-list">
					{#each papers as p (p.title)}
						<li>
							<span class="n" title={topics.find((t) => t.id === p.topic)?.en}>{topicNo(p.topic)}</span>
							<div class="p-body">
								{#if p.doi}
									<a href="https://doi.org/{p.doi}" rel="external">{p.title}</a>
								{:else}
									<span class="t">{p.title}</span>
								{/if}
								<span class="venue">{p.venue}</span>
							</div>
							<span class="yr">{p.year}</span>
						</li>
					{/each}
				</ol>
				<p class="fig">Numbers 01–04 match the research topics and the four emblems drawn from the same lines.</p>
			</div>
		</section>

		<!-- 8 · join and footer -->
		<section class="join" id="join" data-f="8" aria-labelledby="c3-join">
			<div class="join-in">
				<p class="kicker">{join.en}</p>
				<h2 id="c3-join">Work with us on buildings, data and uncertainty</h2>
				<p class="body">
					Students and researchers who like careful models and honest error bars are welcome to get
					in touch.
				</p>
				<a class="action" href="#people">
					{join.en} {lab.name}
					<svg width="7" height="8" viewBox="0 0 7 8" aria-hidden="true"><path d="M0 0 L7 4 L0 8 Z" fill="currentColor" /></svg>
				</a>
			</div>
			<Plate f={8} ratio={0.5} />
		</section>

		<footer class="index" aria-labelledby="c3-index">
			<div class="foot-top">
				<p class="addr">
					<span class="word">{lab.name}</span>
					{lab.fullName} · {lab.school}, {lab.university} · {lab.city}
				</p>
				<h2 id="c3-index" class="index-k">Index · pages beyond this study</h2>
			</div>
			<ul>
				{#each nav.filter((n) => ['people', 'news', 'blog'].includes(n.id)) as item (item.id)}
					<li id={item.id}>
						<span class="name">{item.en}</span>
						<span class="note">not built in this spike</span>
					</li>
				{/each}
				<li id="ko"><span class="name" lang="ko">한국어</span><span class="note">/ko, not built in this spike</span></li>
			</ul>
		</footer>
	</main>
</div>
<SpikeBadge label="C3" />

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
		--c-left: calc(var(--c-inset) + var(--c-channel) + 40px);
		--c-copy: min(440px, calc(45vw - 190px));

		position: relative;
		min-height: 100vh;
		background: var(--c-paper);
		color: var(--c-ink);
		font: 400 17px/1.6 var(--c-sans);
		-webkit-font-smoothing: antialiased;
	}
	main {
		position: relative;
		z-index: 1;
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
	a {
		color: inherit;
	}
	a:focus-visible {
		outline: 1px solid var(--c-ink);
		outline-offset: 3px;
	}

	/* drafting frame: two 89px channels traced with 0.5px rules */
	.rails {
		position: fixed;
		inset: 0;
		max-width: 1440px;
		margin: 0 auto;
		pointer-events: none;
		z-index: 0;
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

	/* shared type */
	.kicker {
		margin: 0 0 18px;
		font: 400 12px/1.4 var(--c-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--c-paragraph);
	}
	.kicker .of {
		margin-left: 10px;
		letter-spacing: 0;
	}
	h2 {
		margin: 0 0 22px;
		font: 400 36px/1.2 var(--c-sans);
		letter-spacing: -0.02em;
	}
	h2.lead {
		font-size: 27px;
		line-height: 1.32;
	}
	.body {
		margin: 0 0 22px;
		color: var(--c-paragraph);
	}
	.fig {
		margin: 0 0 22px;
		padding-top: 12px;
		border-top: 0.5px solid var(--c-hairline);
		font: 400 12px/1.5 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}
	.cite {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		font: 400 15px/1.45 var(--c-sans);
	}
	.cite .k,
	.cite .venue {
		font: 400 12px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}
	.cite a {
		text-decoration: underline;
		text-decoration-thickness: 0.5px;
		text-underline-offset: 3px;
	}

	/* 0 · opening: the ridge sits in the fixed field above, the category line below it */
	.opening {
		position: relative;
		height: 100svh;
		min-height: 560px;
	}
	.caption {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 34px;
		text-align: center;
		padding: 0 24px;
	}
	.category {
		margin: 0;
		font: 400 52px/1.32 var(--c-sans);
		letter-spacing: -0.02em;
	}
	.sub {
		margin: 10px 0 0;
		font: 400 13px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}

	/* 1–6 · scenes: copy on the left, the drawing on the right (in the field) */
	.scene {
		position: relative;
		min-height: 140vh;
		padding-left: var(--c-left);
		box-sizing: border-box;
	}
	.scene .copy {
		position: sticky;
		top: max(132px, calc(50vh - 220px));
		width: var(--c-copy);
		padding-bottom: 80px;
	}
	.work {
		min-height: 150vh;
	}
	.work .copy {
		top: 132px;
	}
	.topic-index {
		margin: 8px 0 28px;
		padding: 0;
		list-style: none;
		border-top: 0.5px solid var(--c-hairline);
	}
	.topic-index a {
		display: flex;
		gap: 14px;
		padding: 9px 0 8px;
		border-bottom: 0.5px solid var(--c-hairline);
		text-decoration: none;
		font: 400 16px/1.35 var(--c-sans);
		transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.topic-index a:hover {
		opacity: 0.64;
	}
	.n {
		flex: none;
		width: 22px;
		padding-top: 2px;
		font: 400 12px/1.4 var(--c-mono);
		color: var(--c-paragraph);
	}

	.ledger {
		margin: 6px 0 28px;
		padding: 0;
		list-style: none;
		border-top: 0.5px solid var(--c-hairline);
	}
	.ledger li {
		display: flex;
		align-items: baseline;
		gap: 14px;
		padding: 10px 0 9px;
		border-bottom: 0.5px solid var(--c-hairline);
	}
	.ledger .n {
		width: 36px;
	}
	.ledger .name {
		flex: 1;
		font: 400 18px/1.3 var(--c-sans);
		letter-spacing: -0.01em;
	}
	.ledger .docs {
		font: 400 12px/1.4 var(--c-mono);
		color: var(--c-paragraph);
		text-decoration: none;
	}
	.ledger a.docs:hover {
		color: var(--c-ink);
	}
	.ledger.quiet .name {
		color: var(--c-paragraph);
		font-size: 16px;
	}
	.minor {
		margin: 0 0 4px;
		font: 400 12px/1.4 var(--c-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--c-paragraph);
	}
	.tag {
		margin-left: 8px;
		padding: 1px 5px;
		border: 0.5px solid var(--c-hairline);
		letter-spacing: 0;
		text-transform: none;
	}

	/* 7 · papers: emblems left (in the field), the list right */
	.papers {
		position: relative;
		padding: 132px var(--c-left) 120px 45vw;
		min-height: 120vh;
		box-sizing: border-box;
	}
	.papers-in {
		max-width: 680px;
	}
	.paper-list {
		margin: 8px 0 24px;
		padding: 0;
		list-style: none;
		border-top: 0.5px solid var(--c-hairline);
	}
	.paper-list li {
		display: grid;
		grid-template-columns: 34px 1fr auto;
		gap: 16px;
		padding: 14px 0 13px;
		border-bottom: 0.5px solid var(--c-hairline);
	}
	.p-body {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.p-body a,
	.p-body .t {
		font: 400 16px/1.4 var(--c-sans);
		text-decoration: none;
	}
	.p-body a:hover {
		text-decoration: underline;
		text-decoration-thickness: 0.5px;
		text-underline-offset: 3px;
	}
	.venue,
	.yr {
		font: 400 12px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}
	.yr {
		padding-top: 3px;
	}

	/* 8 · join: the bundle settles into a low horizon under it */
	.join {
		position: relative;
		min-height: 100vh;
		box-sizing: border-box;
		padding: 18vh 24px 0;
		text-align: center;
	}
	.join-in {
		max-width: 620px;
		margin: 0 auto;
	}
	.join h2 {
		font-size: 41px;
	}
	.action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		height: 44px;
		margin-top: 6px;
		padding: 0 56px;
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

	.index {
		position: relative;
		z-index: 3;
		background: var(--c-paper);
		padding: 48px var(--c-left) 96px;
		border-top: 0.5px solid var(--c-hairline);
	}
	.foot-top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 24px;
		flex-wrap: wrap;
		margin-bottom: 24px;
	}
	.addr {
		margin: 0;
		font: 400 14px/1.5 var(--c-sans);
		color: var(--c-paragraph);
	}
	.addr .word {
		margin-right: 10px;
		font-weight: 500;
		color: var(--c-ink);
	}
	.index-k {
		margin: 0;
		font: 400 12px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}
	.index ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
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
		font: 400 13px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}

	@media (max-width: 1023px) {
		.rails {
			display: none;
		}
		.c-root {
			--c-left: 32px;
			--c-copy: calc(45vw - 56px);
		}
		h2 {
			font-size: 30px;
		}
	}

	/* phones: the drawing holds the top of the screen, text scrolls below it */
	@media (max-width: 699px) {
		.c-root {
			--c-left: 20px;
			--c-copy: auto;
			font-size: 16px;
		}
		.caption {
			bottom: auto;
			top: calc(60svh + 34px);
			padding: 0 20px;
		}
		.category {
			font-size: 32px;
			line-height: 1.22;
		}
		.sub {
			font-size: 12px;
		}
		.scene {
			min-height: 0;
			padding: calc(6svh + 40px) 20px 26svh;
		}
		.scene .copy {
			position: static;
			width: auto;
			padding-bottom: 0;
		}
		/* longer holds on phones so the fan, the forecast and the peeling are seen, not skipped */
		.scene.topic {
			padding-bottom: 40svh;
		}
		h2 {
			font-size: 26px;
		}
		h2.lead {
			font-size: 22px;
		}
		.papers {
			padding: calc(6svh + 40px) 20px 26svh;
			min-height: 0;
		}
		.paper-list li {
			grid-template-columns: 28px 1fr;
		}
		.yr {
			display: none;
		}
		.join {
			min-height: 0;
			padding: calc(6svh + 40px) 20px 26svh;
			text-align: left;
		}
		.join h2 {
			font-size: 28px;
		}
		.action {
			width: 100%;
			padding: 0 24px;
		}
		.index {
			padding: 40px 20px 72px;
		}
	}

	/* reduced motion: no fixed field, no sticky copy; each section carries its own still plate */
	@media (prefers-reduced-motion: reduce) {
		.opening {
			height: auto;
			min-height: 0;
			padding: 120px var(--c-left) 40px;
		}
		.caption {
			position: static;
		}
		.scene,
		.scene.topic,
		.papers,
		.join {
			min-height: 0;
			padding: 96px var(--c-left) 48px;
		}
		.scene .copy {
			position: static;
			width: auto;
			max-width: 720px;
		}
	}
</style>
