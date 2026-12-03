<script lang="ts">
	// Direction A3 — luminous lines and 3D. Round-1 A's dark instrument language (navy-black canvas,
	// light drawn in fine lines, small monospaced readouts) extended to a whole landing: one fixed
	// three.js stage whose line drawing turns into a different instrument scene for each research
	// theme — a district, its network, a forecast's distribution, a transfer-learning network and a
	// Grassmann band — under panels that scroll past it.
	import '@fontsource-variable/hanken-grotesk';
	import '@fontsource-variable/jetbrains-mono';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import { lab, papers, topics, type TopicId } from '#lib/content.js';
	import Nav from '#lib/a3-instrument/Nav.svelte';
	import Stage from '#lib/a3-instrument/Stage.svelte';
	import Still from '#lib/a3-instrument/Still.svelte';
	import TopicCard from '#lib/a3-instrument/TopicCard.svelte';
	import Work from '#lib/a3-instrument/Work.svelte';
	import Papers from '#lib/a3-instrument/Papers.svelte';
	import Join from '#lib/a3-instrument/Join.svelte';
	import type { Snapshot } from '#lib/a3-instrument/stage.js';

	let reduced = $state(false);
	let mounted = $state(false);
	let snaps = $state<(Snapshot | null)[]>([]);
	let mode = $state<'pending' | 'webgl' | 'none'>('pending');

	onMount(() => {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		const on = () => {
			reduced = mq.matches;
			snaps = [];
		};
		mq.addEventListener('change', on);
		mounted = true;
		return () => mq.removeEventListener('change', on);
	});

	const copy: Record<TopicId, { line: string; rows: [string, string][]; side: 'left' | 'right'; short: string }> = {
		network: {
			short: 'Networks',
			line: 'Heat pumps, ground loops, rooftop solar and the grid already form one network. We design it, and control it, as one.',
			rows: [
				['Supply / return', '45 / 35 °C'],
				['Boreholes', '9 × 150 m'],
				['PV feed-in', '120 kW']
			],
			side: 'left'
		},
		probabilistic: {
			short: 'Uncertainty',
			line: 'No building uses exactly what was forecast. We say how far off a forecast can be, so a design or a controller can plan for it.',
			rows: [
				['Point forecast', '412 kW'],
				['P10 – P90', '358 – 471 kW'],
				['Cases', '9 buildings']
			],
			side: 'right'
		},
		ml: {
			short: 'Learning',
			line: 'What many buildings have learned can travel to a new one, so a building with little data of its own still forecasts well.',
			rows: [
				['Sources', '6 · anonymized'],
				['Target history', 'little or none'],
				['Shared', 'model, not data']
			],
			side: 'left'
		},
		exergy: {
			short: 'Exergy',
			line: 'Energy is never used up; its quality is. Exergy shows where the useful part of a supply is lost, and how much.',
			rows: [
				['Exergy in', '100 %'],
				['Destroyed', '29 · 18 · 14 %'],
				['Delivered', '39 %']
			],
			side: 'right'
		}
	};
	const paperFor = (t: TopicId) => papers.find((p) => p.topic === t);
</script>

<svelte:head>
	<title>{lab.name} · A3 · Luminous lines</title>
	<meta
		name="description"
		content="{lab.name} — {lab.fullName}, {lab.school}, {lab.university}. Direction study A3: one line drawing that becomes each research theme."
	/>
	<meta name="theme-color" content="#05080b" />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="a-root" class:reduced id="top" data-mode={mode}>
	<a class="skip" href="#main">Skip to content</a>
	<Nav />
	<main id="main">
		<div class="chapter">
			<div class="stage-pin">
				{#if mounted}
					{#key reduced}
						<Stage {reduced} onsnaps={(s) => (snaps = s)} onmode={(m) => (mode = m)} />
					{/key}
				{/if}
				{#if mode === 'none'}
					<p class="nogl">Line drawings need WebGL2 · the text reads on without them</p>
				{/if}
			</div>
			<div class="flow">
				<section class="hero" data-scene="0" aria-labelledby="hero-title">
					<div class="hero-inner">
						<div class="promise">
							<h1 id="hero-title">
								<span>Energy in the built environment,</span>
								<span class="em">made predictable.</span>
							</h1>
							<p class="support">
								{lab.name} uses data science, Bayesian statistics and machine learning to design, forecast and control
								the energy systems of buildings and cities.
							</p>
							<div class="actions">
								<a class="btn primary" href="#research">Explore research</a>
								<a class="btn secondary" href="#join">Join the lab</a>
							</div>
						</div>
						{#if reduced}
							<Still snap={snaps[0]} alt="A district drawn in light: buildings, an energy plant and a borehole field" />
						{/if}
						<div class="hero-foot">
							<span>Fig. 0 — one district, drawn in light</span>
							<span class="m">8 buildings · 1 plant · 9 boreholes · illustrative</span>
						</div>
					</div>
				</section>

				<section id="research" class="intro" data-scene="1" aria-labelledby="research-title">
					<div class="intro-card">
						<p class="eyebrow"><span class="num">01</span> Research</p>
						<h2 id="research-title">One district, four ways to read it.</h2>
						<p class="lede">
							The same buildings and plant, read as a network to design and run, as a forecast with its uncertainty, as
							data that other buildings can learn from, and as a flow of useful energy.
						</p>
						<ol class="index">
							{#each topics as t, i (t.id)}
								<li>
									<a href="#{t.id}">
										<span class="n">{String(i + 1).padStart(2, '0')}</span>
										<span class="t">{t.en}</span>
									</a>
								</li>
							{/each}
						</ol>
						{#if reduced}
							<Still snap={snaps[1]} alt="The district with the four research themes marked" />
						{/if}
					</div>
				</section>

				{#each topics as t, i (t.id)}
					{@const c = copy[t.id]}
					<TopicCard
						id={t.id}
						scene={i + 2}
						index={String(i + 1).padStart(2, '0')}
						title={t.en}
						line={c.line}
						rows={c.rows}
						paper={paperFor(t.id)}
						side={c.side}
						{reduced}
						snap={snaps[i + 2]}
					/>
				{/each}
			</div>
		</div>
		<Work {reduced} />
		<Papers {reduced} />
		<Join {reduced} />
	</main>
</div>
<SpikeBadge label="A3" />

<style>
	:global(html:has(.a-root)) {
		background: #05080b;
		color-scheme: dark;
	}
	:global(body:has(.a-root)) {
		margin: 0;
	}
	.a-root {
		--a-canvas: #05080b;
		--a-band: #0d1114;
		--a-rule: rgba(255, 255, 255, 0.1);
		--a-text: #e2e6e9;
		--a-secondary: #9aa3a9;
		--a-muted: #7d878e;
		--a-heat: #ffb547;
		--a-cold: #6f9bff;
		--a-hot: #ff6a3d;
		--a-sans: 'Hanken Grotesk Variable', 'Hanken Grotesk', ui-sans-serif, system-ui, sans-serif;
		--a-mono: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
		min-height: 100vh;
		background: var(--a-canvas);
		color: var(--a-text);
		font-family: var(--a-sans);
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
	}
	.a-root :global(:focus-visible) {
		outline: 2px solid var(--a-heat);
		outline-offset: 2px;
	}
	.a-root :global(::selection) {
		background: rgba(255, 181, 71, 0.35);
		color: #fff;
	}
	.a-root :global(section[id]) {
		scroll-margin-top: 65px;
	}
	.skip {
		position: absolute;
		left: 16px;
		top: -48px;
		z-index: 60;
		padding: 6px 12px;
		font: 500 14px/24px var(--a-sans);
		color: var(--a-canvas);
		background: var(--a-text);
		border-radius: 48px;
		text-decoration: none;
	}
	.skip:focus {
		top: 14px;
	}

	/* The chapter: the stage is pinned for the whole chapter; the sections scroll over it. */
	.chapter {
		position: relative;
	}
	.stage-pin {
		position: sticky;
		top: 0;
		height: 100svh;
		z-index: 0;
	}
	.nogl {
		position: absolute;
		right: 64px;
		bottom: 40px;
		margin: 0;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		color: var(--a-muted);
	}
	.flow {
		position: relative;
		z-index: 1;
		margin-top: -100svh;
	}
	.reduced .stage-pin {
		position: absolute;
		inset: 0 0 auto 0;
		height: 1px;
		overflow: hidden;
	}
	.reduced .flow {
		margin-top: 0;
	}

	.hero {
		position: relative;
		height: calc(100svh - 65px);
		min-height: 600px;
	}
	.hero-inner {
		box-sizing: border-box;
		height: 100%;
		max-width: 1546px;
		margin: 0 auto;
		padding: 0 64px 36px;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
	}
	.promise {
		max-width: 520px;
		margin-bottom: 9svh;
	}
	h1 {
		margin: 0;
		font: 400 44px/48px var(--a-sans);
		letter-spacing: normal;
		color: var(--a-text);
	}
	h1 span {
		display: block;
		text-wrap: balance;
	}
	h1 .em {
		color: var(--a-heat);
	}
	.support {
		max-width: 403px;
		margin: 16px 0 0;
		font: 400 16px/1.5 var(--a-sans);
		color: var(--a-secondary);
	}
	.actions {
		display: flex;
		gap: 8px;
		margin-top: 32px;
	}
	.btn {
		display: inline-flex;
		align-items: center;
		height: 36px;
		box-sizing: border-box;
		padding: 6px 16px;
		font: 400 14px/24px var(--a-sans);
		border-radius: 48px;
		text-decoration: none;
		transition:
			background 0.15s cubic-bezier(0.4, 0, 0.2, 1),
			color 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.btn.primary {
		font-weight: 500;
		color: var(--a-canvas);
		background: var(--a-text);
		box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.05);
	}
	.btn.primary:hover {
		background: #ffffff;
	}
	.btn.secondary {
		color: var(--a-text);
		background: rgba(255, 255, 255, 0.05);
		box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07);
		backdrop-filter: blur(6px);
		-webkit-backdrop-filter: blur(6px);
	}
	.btn.secondary:hover {
		background: rgba(255, 255, 255, 0.1);
	}
	.hero-foot {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding-top: 14px;
		border-top: 1px solid var(--a-rule);
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--a-secondary);
	}
	.hero-foot .m {
		color: var(--a-muted);
	}

	.intro {
		position: relative;
		height: 125svh;
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 0 64px;
	}
	.intro-card {
		position: sticky;
		top: calc(65px + 13svh);
		width: 420px;
	}
	.eyebrow {
		margin: 0 0 16px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--a-muted);
	}
	.num {
		color: var(--a-heat);
		margin-right: 8px;
	}
	h2 {
		margin: 0;
		font: 400 36px/42px var(--a-sans);
		color: var(--a-text);
		text-wrap: balance;
	}
	.lede {
		margin: 16px 0 0;
		font: 400 16px/24px var(--a-sans);
		color: var(--a-secondary);
	}
	.index {
		margin: 28px 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--a-rule);
	}
	.index a {
		display: grid;
		grid-template-columns: 36px 1fr;
		padding: 10px 0;
		border-bottom: 1px solid var(--a-rule);
		text-decoration: none;
		font: 400 15px/22px var(--a-sans);
		color: var(--a-text);
		transition: color 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.index a:hover {
		color: #fff;
	}
	.index .n {
		font: 400 12px/22px var(--a-mono);
		color: var(--a-heat);
	}

	.reduced .hero {
		height: auto;
		min-height: 0;
	}
	.reduced .hero-inner {
		padding-top: 72px;
	}
	.reduced .promise {
		margin-bottom: 0;
	}
	.reduced .hero-foot {
		margin-top: 32px;
	}
	.reduced .intro {
		height: auto;
		padding-top: 64px;
		padding-bottom: 32px;
	}
	.reduced .intro-card {
		position: static;
		width: auto;
		max-width: 1100px;
		margin: 0 auto;
	}
	.reduced .intro-card > :not(:global(figure)) {
		max-width: 560px;
	}
	.reduced .hero-inner > :global(figure) {
		max-width: 1100px;
	}

	@media (max-width: 719px) {
		.hero-inner {
			padding: 0 16px 24px;
		}
		.promise {
			margin-bottom: 4svh;
		}
		h1 {
			font-size: 32px;
			line-height: 36px;
		}
		.support {
			font-size: 15px;
			line-height: 22px;
		}
		.actions {
			margin-top: 22px;
		}
		.hero-foot {
			flex-direction: column;
			gap: 0;
			font-size: 11px;
			line-height: 18px;
		}
		.intro {
			padding: 0 16px;
		}
		.intro-card {
			top: 44svh;
			width: auto;
			padding: 16px;
			background: rgba(5, 8, 11, 0.8);
			border: 1px solid var(--a-rule);
			border-radius: 7px;
			backdrop-filter: blur(10px);
			-webkit-backdrop-filter: blur(10px);
		}
		h2 {
			font-size: 24px;
			line-height: 30px;
		}
		.lede {
			display: none;
		}
		.index {
			margin-top: 14px;
		}
		.index a {
			padding: 7px 0;
			font-size: 14px;
			line-height: 20px;
		}
		.reduced .intro-card {
			background: none;
			border: 0;
			padding: 0;
		}
		.reduced .lede {
			display: block;
		}
	}
</style>
