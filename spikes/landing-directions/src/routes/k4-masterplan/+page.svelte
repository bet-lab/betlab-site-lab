<script lang="ts">
	// K4 — the lab's plan as one large drawing; scrolling moves a camera over it.
	// Notes and scroll script: notes/k4-masterplan.md.
	import '@fontsource-variable/manrope/wght.css';
	import '@fontsource-variable/jetbrains-mono/wght.css';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import { lab, papers, software, topics, type TopicId } from '#lib/content.js';
	type Topic = (typeof topics)[number];
	import { band, textSide, zoneMeta, zones, type CamId, type Rect } from '#lib/k4-masterplan/geo.js';
	import Header from '#lib/k4-masterplan/Header.svelte';
	import Stage from '#lib/k4-masterplan/Stage.svelte';
	import Sheet from '#lib/k4-masterplan/Sheet.svelte';
	import Footer from '#lib/k4-masterplan/Footer.svelte';

	let reduced = $state(false);
	let track: HTMLElement | undefined = $state();
	let active: CamId = $state('overview');
	let activePaper = $state(-1);

	$effect(() => {
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		const on = () => (reduced = mq.matches);
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	});

	const navFor: Partial<Record<CamId, string>> = {
		network: 'research',
		probabilistic: 'research',
		ml: 'research',
		exergy: 'research',
		schedule: 'software',
		register: 'publications'
	};
	const current = $derived(reduced ? '' : (navFor[active] ?? ''));

	const lede: Record<TopicId, string> = {
		network:
			'Ground loops, heat pumps, storage and solar, shared between buildings and designed and run as one network.',
		probabilistic:
			'Forecasts and design values that carry their spread, so that a decision can weigh what is not known.',
		ml: 'Models that learn load and temperature from sensors, stay readable, and carry what they learn to the next building.',
		exergy:
			'Not only how much energy moves, but how useful it is, and where along the chain that usefulness is lost.'
	};
	const latest = (id: TopicId) =>
		papers.filter((p) => p.topic === id).sort((a, b) => b.year - a.year)[0];
	const label = (t: TopicId) => topics.find((x) => x.id === t)?.en ?? t;

	const allDrawn = {
		frame: true,
		network: true,
		probabilistic: true,
		ml: true,
		exergy: true,
		sched: true,
		reg: true
	};
	const vb = (r: Rect, pad = 40) => `${r.x - pad} ${r.y - pad} ${r.w + pad * 2} ${r.h + pad * 2}`;
	const figLabel =
		'Masterplan drawing (illustrative). The same sheet as the animated version, shown still.';

	// favicon: the header mark
	const favicon =
		'data:image/svg+xml,' +
		encodeURIComponent(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22"><rect width="22" height="22" fill="#0f4a3c"/><path d="M4 15 H9 V7 H13 V15 H18" fill="none" stroke="#f2f1e3" stroke-width="1.6"/><rect x="15" y="4" width="3" height="3" fill="#ff8a4c"/></svg>'
		);
</script>

<svelte:head>
	<title>betlab · K4 masterplan</title>
	<meta
		name="description"
		content="betlab, {lab.fullName}, {lab.school}, {lab.university}. The lab's plan as one drawing."
	/>
	<link rel="icon" href={favicon} />
</svelte:head>

{#snippet titleBlock()}
	<div class="tblock">
		<div class="tb-main">
			<p class="eb"><i></i>BL-00 · Masterplan · sheet 01 of 01</p>
			<h1 id="k4-h1">One sheet for buildings, cities and their energy.</h1>
		</div>
		<div class="tb-say">
			<p>
				{lab.name} brings data science, Bayesian statistics and AI to buildings, cities and their energy
				systems. Four research zones, one plan.
			</p>
			<a class="key" href="#research">
				<span>Walk the sheet</span>
				<span class="sq" aria-hidden="true">
					<svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 1 V11 M2 7 L6 11 L10 7" fill="none" stroke="currentColor" stroke-width="1.6" /></svg>
				</span>
			</a>
		</div>
		<dl class="tb-data">
			<div><dt>Drawn by</dt><dd>{lab.fullName}</dd></div>
			<div><dt>School</dt><dd>{lab.school}, {lab.university}</dd></div>
			<div><dt>Scale</dt><dd>NTS · illustrative</dd></div>
			<div><dt>Zones</dt><dd>01 – 04</dd></div>
		</dl>
	</div>
{/snippet}

{#snippet topicPocket(t: Topic)}
	{@const m = zoneMeta[t.id]}
	{@const p = latest(t.id)}
	<div class="pocket">
		<p class="eb"><i></i>Zone {m.no} · {m.kind} · grid {m.grid}</p>
		<h2>{t.en}</h2>
		<p class="lede">{lede[t.id]}</p>
		{#if p}
			<div class="cite">
				<p class="k">Latest from this zone</p>
				<p class="ct">{p.title}</p>
				<p class="cv">
					{p.venue}, {p.year}{#if p.doi}
						· <a href="https://doi.org/{p.doi}">doi:{p.doi}</a>{/if}
				</p>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet sitePocket()}
	<div class="pocket">
		<p class="eb"><i></i>Site plan · the whole sheet</p>
		<h2>Pull back, and the plan is the site.</h2>
		<p class="lede">
			The same drawing, read as a map of everything here: four research zones, project parcels, a
			schedule of our software, a register of papers, the people, and the way in.
		</p>
		<ol class="sitelist">
			<li><a href="#research"><span>01</span>Research</a></li>
			<li><a href="#projects"><span>02</span>Projects</a></li>
			<li><a href="#software"><span>03</span>Software</a></li>
			<li><a href="#publications"><span>04</span>Publications</a></li>
			<li><a href="#people"><span>05</span>People</a></li>
			<li><a href="#join"><span>06</span>Join</a></li>
		</ol>
	</div>
{/snippet}

{#snippet schedulePocket()}
	<div class="pocket">
		<p class="eb"><i></i>Equipment schedule · grid A6–C6</p>
		<h2>Software</h2>
		<p class="lede">Open-source tools from the lab, each with its own documentation.</p>
		<ul class="tags">
			{#each software as s, i (s)}
				<li>
					<span class="tagno">SW-{i + 1}</span>
					<a href="https://bet-lab.github.io/{s}/">{s}<span class="arr" aria-hidden="true">↗</span></a>
				</li>
			{/each}
		</ul>
		<div class="sub" id="projects">
			<p class="eb"><i></i>Project parcels · placeholder</p>
			<p class="lede sm">
				Three parcels are reserved on the sheet. Public project pages are not ready yet, so nothing is
				drawn inside them.
			</p>
		</div>
	</div>
{/snippet}

{#snippet registerPocket()}
	<div class="pocket wide">
		<p class="eb"><i></i>Drawing register · grid D6–F6</p>
		<h2>Publications</h2>
		<p class="lede">Recent journal papers, each pinned to the zone it belongs to.</p>
		<ol class="register">
			{#each papers as p, i (p.title)}
				<li data-paper={i} class:hot={activePaper === i}>
					<span class="pno">P-{String(i + 1).padStart(2, '0')}</span>
					<span class="pbody">
						<span class="pt">{p.title}</span>
						<span class="pv"
							>{p.venue}, {p.year}{#if p.doi}
								· <a href="https://doi.org/{p.doi}">doi</a>{/if}</span
						>
					</span>
					<span class="pz" title={label(p.topic)}>Z{zoneMeta[p.topic].no}</span>
				</li>
			{/each}
		</ol>
	</div>
{/snippet}

<div class="k4" id="top">
	<a class="skip" href="#main">Skip to content</a>
	<Header {current} />

	<main id="main">
		{#if !reduced}
			<div class="track" bind:this={track}>
				<Stage root={track} bind:active bind:activePaper />
				<div class="chapters">
					<section class="ch ch-open" data-cam="overview" aria-labelledby="k4-h1">
						{@render titleBlock()}
					</section>
					{#each topics as t, i (t.id)}
						<section
							class="ch"
							class:right={textSide[t.id] === 'right'}
							data-cam={t.id}
							id={i === 0 ? 'research' : `zone-${t.id}`}
						>
							{@render topicPocket(t)}
						</section>
					{/each}
					<section class="ch ch-site" data-cam="site" id="sitemap">
						{@render sitePocket()}
					</section>
					<section class="ch right" data-cam="schedule" id="software">
						{@render schedulePocket()}
					</section>
					<section class="ch ch-reg" data-cam="register" id="publications">
						{@render registerPocket()}
					</section>
				</div>
			</div>
		{:else}
			<div class="still">
				<section class="st-open">
					<figure class="fig full">
						<Sheet p="r0" drawn={allDrawn} still label={figLabel} />
					</figure>
					{@render titleBlock()}
				</section>
				{#each topics as t, i (t.id)}
					<section class="st" id={i === 0 ? 'research' : `zone-${t.id}`}>
						<figure class="fig">
							<Sheet p="r{i + 1}" viewBox={vb(zones[t.id])} drawn={allDrawn} still label={figLabel} />
						</figure>
						{@render topicPocket(t)}
					</section>
				{/each}
				<section class="st" id="sitemap">
					<figure class="fig">
						<Sheet p="r5" drawn={allDrawn} site still label={figLabel} />
					</figure>
					{@render sitePocket()}
				</section>
				<section class="st" id="software">
					<figure class="fig">
						<Sheet
							p="r6"
							viewBox={vb({ x: band.software.x, y: band.software.y, w: 2120, h: 420 })}
							drawn={allDrawn}
							still
							label={figLabel}
						/>
					</figure>
					{@render schedulePocket()}
				</section>
				<section class="st" id="publications">
					<figure class="fig">
						<Sheet p="r7" viewBox={vb(band.register)} drawn={allDrawn} still label={figLabel} />
					</figure>
					{@render registerPocket()}
				</section>
			</div>
		{/if}
	</main>
	<!-- with motion, the footer rises over the last screen of the stage while the drawing breaks
	     into dark blocks above its edge -->
	<div class="foot" class:over={!reduced}><Footer /></div>
</div>
<SpikeBadge label="K4" note="그림 속 수치·배치는 설명용(illustrative), 프로젝트는 placeholder" />

<style>
	:global(html) {
		background: #0a3a2f;
	}
	:global(body) {
		margin: 0;
		background: #0a3a2f;
	}
	.k4 {
		--k4-field: #0f4a3c;
		--k4-field-2: #1d6655;
		--k4-table: #0a3a2f;
		--k4-night: #0b1411;
		--k4-line: #e6efd9;
		--k4-text: #f2f1e3;
		--k4-text-2: rgba(242, 241, 227, 0.8);
		--k4-pin: #ff9b5f;
		--k4-sans: 'Manrope Variable', 'Manrope', system-ui, sans-serif;
		--k4-mono: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;

		position: relative;
		background: var(--k4-table);
		color: var(--k4-text);
		font: 500 16px/1.55 var(--k4-sans);
		-webkit-font-smoothing: antialiased;
	}
	.skip {
		position: absolute;
		left: 8px;
		top: -60px;
		z-index: 80;
		padding: 10px 14px;
		background: var(--k4-text);
		color: var(--k4-field);
		font: 600 14px/1 var(--k4-sans);
	}
	.skip:focus {
		top: 8px;
	}
	a {
		color: inherit;
	}
	a:focus-visible {
		outline: 2px solid var(--k4-pin);
		outline-offset: 3px;
	}

	/* the stage stays; chapters scroll over it */
	.track {
		position: relative;
	}
	.chapters {
		position: relative;
		margin-top: -100svh;
		pointer-events: none;
	}
	.ch {
		position: relative;
		min-height: 175svh;
		box-sizing: border-box;
		padding: 50svh 0 0 28px;
		scroll-margin-top: -40svh;
	}
	.ch.right {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		padding: 50svh 28px 0 0;
	}
	.ch-open {
		min-height: 100svh;
		padding: 0;
		display: flex;
		align-items: flex-end;
	}
	.ch-site {
		min-height: 160svh;
	}
	.ch-reg {
		min-height: 0;
		padding-top: 50svh;
		padding-bottom: 100svh;
	}
	.pocket,
	.tblock {
		pointer-events: auto;
	}

	/* title block on the first screen */
	.tblock {
		display: grid;
		grid-template-columns: 1.55fr 1fr 1fr;
		flex: 1;
		min-width: 0;
		margin: 0 28px 24px;
		background: var(--k4-field);
		border: 1px solid rgba(242, 241, 227, 0.4);
	}
	.tblock > * {
		margin: 0;
		padding: 22px 24px;
		border-right: 1px solid rgba(242, 241, 227, 0.22);
	}
	.tblock > :last-child {
		border-right: 0;
	}
	.eb {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 18px;
		font: 500 11px/1.2 var(--k4-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k4-pin);
	}
	.eb i {
		flex: none;
		width: 5px;
		height: 5px;
		background: currentColor;
	}
	h1 {
		margin: 0;
		max-width: 17ch;
		font: 400 clamp(34px, 3.4vw, 50px) / 1.02 var(--k4-sans);
		letter-spacing: -0.035em;
	}
	.tb-say p {
		margin: 0 0 20px;
		font: 500 15px/1.5 var(--k4-sans);
		color: var(--k4-text-2);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 22px;
		height: 42px;
		padding: 3px 3px 3px 14px;
		box-sizing: border-box;
		background: var(--k4-text);
		color: var(--k4-field);
		border-radius: 2px;
		text-decoration: none;
		font: 600 13px/1 var(--k4-sans);
	}
	.key .sq {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		background: var(--k4-field);
		color: var(--k4-pin);
		border-radius: 1px;
	}
	.tb-data {
		display: grid;
		grid-template-columns: 1fr 1fr;
		padding: 0 !important;
	}
	.tb-data div {
		padding: 14px 16px;
		border-bottom: 1px solid rgba(242, 241, 227, 0.16);
		border-right: 1px solid rgba(242, 241, 227, 0.16);
	}
	.tb-data div:nth-child(2n) {
		border-right: 0;
	}
	.tb-data div:nth-last-child(-n + 2) {
		border-bottom: 0;
	}
	dt {
		margin-bottom: 6px;
		font: 500 10px/1 var(--k4-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(242, 241, 227, 0.72);
	}
	dd {
		margin: 0;
		font: 500 13px/1.35 var(--k4-sans);
	}

	/* chapter text pockets */
	.pocket {
		width: min(420px, 34vw);
		padding: 24px 26px 26px;
		background: rgba(15, 74, 60, 0.9);
		border: 1px solid rgba(242, 241, 227, 0.22);
		backdrop-filter: blur(6px);
	}
	.pocket.wide {
		width: min(460px, 36vw);
	}
	.pocket h2 {
		margin: 0 0 16px;
		font: 400 clamp(30px, 3vw, 44px) / 1.04 var(--k4-sans);
		letter-spacing: -0.03em;
		text-wrap: balance;
	}
	.lede {
		margin: 0 0 22px;
		font: 500 16px/1.55 var(--k4-sans);
		color: var(--k4-text-2);
	}
	.lede.sm {
		font-size: 14px;
		margin: 0;
	}
	.cite {
		padding-top: 16px;
		border-top: 1px solid rgba(242, 241, 227, 0.22);
	}
	.cite p {
		margin: 0;
	}
	.k {
		margin-bottom: 8px !important;
		font: 500 10.5px/1 var(--k4-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(242, 241, 227, 0.72);
	}
	.ct {
		font: 600 14px/1.4 var(--k4-sans);
	}
	.cv {
		margin-top: 6px !important;
		font: 500 12.5px/1.4 var(--k4-sans);
		color: var(--k4-text-2);
	}
	.sitelist {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0;
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid rgba(242, 241, 227, 0.22);
	}
	.sitelist a,
	.tags li {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 0;
		border-bottom: 1px solid rgba(242, 241, 227, 0.22);
		text-decoration: none;
		font: 600 14px/1.2 var(--k4-sans);
	}
	.sitelist span,
	.tagno {
		font: 500 10.5px/1 var(--k4-mono);
		color: var(--k4-pin);
		letter-spacing: 0.06em;
	}
	.tags {
		margin: 0 0 24px;
		padding: 0;
		list-style: none;
		border-top: 1px solid rgba(242, 241, 227, 0.22);
	}
	.tagno {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 24px;
		border: 1px solid rgba(255, 138, 76, 0.7);
	}
	.tags a {
		display: inline-flex;
		gap: 6px;
		text-decoration: none;
		font: 500 15px/1.2 var(--k4-mono);
	}
	.tags a:hover {
		color: var(--k4-pin);
	}
	.arr {
		color: var(--k4-pin);
	}
	.sub {
		padding-top: 4px;
		scroll-margin-top: 30svh;
	}

	.register {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid rgba(242, 241, 227, 0.22);
	}
	.register li {
		display: grid;
		grid-template-columns: 44px 1fr 34px;
		gap: 10px;
		padding: 12px 6px;
		border-bottom: 1px solid rgba(242, 241, 227, 0.22);
		transition: background 0.25s;
	}
	.register li.hot {
		background: rgba(255, 138, 76, 0.14);
	}
	.pno,
	.pz {
		font: 500 10.5px/1.6 var(--k4-mono);
		color: var(--k4-pin);
	}
	.pz {
		text-align: right;
		color: var(--k4-text-2);
	}
	.pbody {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.pt {
		font: 600 13.5px/1.38 var(--k4-sans);
	}
	.pv {
		font: 500 12px/1.4 var(--k4-sans);
		color: var(--k4-text-2);
	}

	.foot {
		position: relative;
		z-index: 5;
	}
	.foot.over {
		margin-top: -100svh;
	}

	/* reduced motion: a still, ordered reading */
	.still {
		padding: 80px 28px 40px;
	}
	.st-open {
		display: flex;
		flex-direction: column;
		gap: 0;
	}
	.st-open .tblock {
		margin: 0;
	}
	.fig {
		margin: 0;
		background: var(--k4-field);
		border: 1px solid rgba(242, 241, 227, 0.22);
		aspect-ratio: 2120 / 1180;
	}
	.fig.full {
		aspect-ratio: 4800 / 3400;
		width: min(100%, calc(78vh * 4800 / 3400));
		margin: 0 auto 16px;
	}
	.st {
		display: grid;
		grid-template-columns: 1fr 1.6fr;
		gap: 24px;
		align-items: start;
		margin-top: 64px;
	}
	.st .fig {
		order: 2;
	}
	.st .pocket {
		width: auto;
	}

	@media (max-width: 759px) {
		.ch,
		.ch.right {
			min-height: 165svh;
			padding: 60svh 0 0;
			display: block;
		}
		.ch-open {
			min-height: 100svh;
			padding: 0;
			display: flex;
		}
		.ch-reg {
			min-height: 0;
			padding-top: 58svh;
			padding-bottom: 100svh;
		}
		.pocket,
		.pocket.wide {
			width: auto;
			margin: 0 10px;
			padding: 20px 18px 22px;
			background: rgba(15, 74, 60, 0.96);
		}
		.tblock {
			grid-template-columns: 1fr 1fr;
			margin: 0 10px 12px;
		}
		.tb-main {
			grid-column: 1 / -1;
			border-right: 0 !important;
			border-bottom: 1px solid rgba(242, 241, 227, 0.22);
			padding: 18px !important;
		}
		.tb-say {
			grid-column: 1 / -1;
			border-right: 0 !important;
			padding: 16px 18px !important;
		}
		.tb-say p {
			font-size: 14px;
			margin-bottom: 14px;
		}
		.tb-data {
			display: none !important;
		}
		h1 {
			font-size: 30px;
		}
		.eb {
			margin-bottom: 12px;
		}
		.still {
			padding: 72px 16px 32px;
		}
		.st {
			grid-template-columns: 1fr;
		}
		.st .fig {
			order: 0;
		}
	}
</style>
