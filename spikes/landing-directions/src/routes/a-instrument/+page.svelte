<script lang="ts">
	// Direction A — dark instrument. Modal's first-screen recipe (centred quiet promise above a
	// luminous glyph object) with betlab's own subject: the ground under a building, read as an instrument.
	import '@fontsource-variable/hanken-grotesk';
	import '@fontsource-variable/jetbrains-mono';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import { lab } from '#lib/content.js';
	import Nav from '#lib/a-instrument/Nav.svelte';
	import GroundScene from '#lib/a-instrument/GroundScene.svelte';
	import SeasonStrip from '#lib/a-instrument/SeasonStrip.svelte';
	import Research from '#lib/a-instrument/Research.svelte';
	import Footer from '#lib/a-instrument/Footer.svelte';
	import type { SeasonState } from '#lib/a-instrument/field.js';

	let season: SeasonState = $state({ month: 7, regime: 'cooling' });
</script>

<svelte:head>
	<title>{lab.name} · Building energy, made predictable</title>
	<meta
		name="description"
		content="{lab.name} — {lab.fullName}, {lab.school}, {lab.university}. Direction A spike."
	/>
	<meta name="theme-color" content="#05080b" />
	<link rel="icon" href="data:," />
</svelte:head>

<div class="a-root" id="top">
	<a class="skip" href="#main">Skip to content</a>
	<Nav />
	<main id="main">
		<section class="hero" aria-labelledby="hero-title">
			<div class="glow" data-regime={season.regime} aria-hidden="true">
				<span class="cold"></span>
				<span class="warm"></span>
			</div>
			<div class="promise">
				<h1 id="hero-title">
					<span>The physics of building energy,</span>
					<span class="em">made predictable.</span>
				</h1>
				<p class="support">
					{lab.name} models how buildings trade heat with the ground, the air and the grid — and builds
					open tools that forecast it.
				</p>
				<div class="actions">
					<a class="btn primary" href="#research">Explore research</a>
					<a class="btn secondary" href="#join">Join the lab</a>
				</div>
			</div>
			<figure class="figure">
				<GroundScene onseason={(s) => (season = s)} />
				<div class="readout">
					<SeasonStrip {season} />
				</div>
				<figcaption class="sr-only">
					Illustration with synthetic data: a block of ground, 150 metres deep, under a building with
					nine borehole heat exchangers. In the heating season the ground around each pipe cools; in
					the cooling season it warms. The months cycle from January to December.
				</figcaption>
			</figure>
		</section>
		<Research />
	</main>
	<Footer />
</div>
<SpikeBadge label="A · dark instrument" />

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
		--a-stage: #0b0e11;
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

	.hero {
		position: relative;
		min-height: max(640px, calc(100svh - 65px));
		display: flex;
		flex-direction: column;
		overflow: hidden;
		/* Bottom atmosphere: low, cool lift under the object. */
		background: radial-gradient(50% 70% at 50% 100%, rgba(22, 30, 40, 0.75) 0%, rgba(22, 30, 40, 0) 100%);
	}
	.glow {
		position: absolute;
		left: 50%;
		top: 58%;
		width: min(1100px, 120vw);
		height: 62%;
		transform: translate(-50%, -50%);
		pointer-events: none;
	}
	.glow span {
		position: absolute;
		inset: 0;
		border-radius: 50%;
		filter: blur(40px);
		opacity: 0;
		transition: opacity 1.6s ease;
	}
	.glow .cold {
		background: radial-gradient(closest-side, rgba(111, 155, 255, 0.16), rgba(111, 155, 255, 0));
	}
	.glow .warm {
		background: radial-gradient(closest-side, rgba(255, 181, 71, 0.15), rgba(255, 181, 71, 0));
	}
	.glow[data-regime='heating'] .cold,
	.glow[data-regime='cooling'] .warm {
		opacity: 1;
	}
	.promise {
		position: relative;
		z-index: 2;
		padding: 56px 24px 0;
		text-align: center;
	}
	h1 {
		margin: 0 auto;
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
		margin: 16px auto 0;
		font: 400 16px/1.5 var(--a-sans);
		color: var(--a-secondary);
	}
	.actions {
		display: flex;
		justify-content: center;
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
	.figure {
		position: relative;
		flex: 1 1 auto;
		min-height: 420px;
		margin: 12px 0 0;
	}
	.readout {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 2;
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 0 64px 40px;
	}

	@media (max-width: 719px) {
		.promise {
			padding: 36px 16px 0;
		}
		h1 {
			max-width: 340px;
			font-size: 32px;
			line-height: 36px;
		}
		.support {
			max-width: 340px;
			font-size: 15px;
			line-height: 22px;
		}
		.actions {
			margin-top: 24px;
		}
		.figure {
			min-height: 380px;
			margin-top: 4px;
		}
		.readout {
			padding: 0 16px 40px;
		}
		.glow {
			top: 56%;
			height: 50%;
		}
	}
</style>
