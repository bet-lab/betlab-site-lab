<script lang="ts">
	// Direction A3 v2 — the A3 landing with its content structure taken out. One fixed stage, one
	// line drawing that changes three times: a district stands in light, its flows switch on, lines
	// rise from every roof into many possible paths, and the paths gather into one line. One line of
	// text per scene; two doors at the end.
	import '@fontsource-variable/hanken-grotesk';
	import '@fontsource-variable/jetbrains-mono';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import { lab } from '#lib/content.js';
	import Nav from '#lib/a3-instrument-v2/Nav.svelte';
	import Stage from '#lib/a3-instrument-v2/Stage.svelte';
	import Still from '#lib/a3-instrument-v2/Still.svelte';
	import Footer from '#lib/a3-instrument-v2/Footer.svelte';
	import type { Snapshot } from '#lib/a3-instrument-v2/stage.js';

	let reduced = $state(false);
	let mounted = $state(false);
	let snaps = $state<(Snapshot | null)[]>([]);
	let mode = $state<'pending' | 'webgl' | 'none'>('pending');

	// Scroll position and section tops, in screens, for the pinned captions.
	let u = $state(0);
	let tops = $state([0, 1, 2.3, 3.6]);
	const fade = (a: number, b: number, v: number) => {
		const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
		return t * t * (3 - 2 * t);
	};
	// Caption k shows while its scene holds; the outgoing one has left before the next arrives.
	const capOp = (k: number) =>
		fade(tops[k] - 0.62, tops[k] - 0.34, u) * (1 - fade(tops[k + 1] - 0.78, tops[k + 1] - 0.56, u));
	const doorsOp = $derived(fade(tops[3] - 0.12, tops[3] + 0.22, u));
	// The opening line steps back as soon as the page moves, so it never crosses the drawing.
	const heroOp = $derived(1 - fade(0.06, 0.42, u));

	onMount(() => {
		let raf = 0;
		const read = () => {
			raf = 0;
			const vh = window.innerHeight || 1;
			u = window.scrollY / vh;
			const els = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
			if (els.length === 4)
				tops = els.map((e) => (e.getBoundingClientRect().top + window.scrollY) / vh);
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		read();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		const on = () => {
			reduced = mq.matches;
			snaps = [];
		};
		mq.addEventListener('change', on);
		mounted = true;
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			mq.removeEventListener('change', on);
		};
	});

	const scenes = [
		{ k: 1, text: 'Every building is part of a network.', alt: 'The district with its pipes and power lines lit' },
		{ k: 2, text: 'Each one holds many possible futures.', alt: 'Lines rising from every roof and spreading into many paths' }
	];
	const closeLine = 'Read into one forecast, and made better.';
</script>

<svelte:head>
	<title>{lab.name} · A3 v2 · Luminous lines</title>
	<meta
		name="description"
		content="{lab.name} — {lab.fullName}, {lab.school}, {lab.university}. Direction study A3 v2: one line drawing, three changes."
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
					<p class="nogl">Line drawings need WebGL2 · the page reads on without them</p>
				{/if}
				{#if !reduced}
					<div class="caps">
						{#each scenes as s (s.k)}
							{@const o = capOp(s.k)}
							<p class="cap" style:opacity={o} style:translate="0 {((1 - o) * 14).toFixed(1)}px">
								{s.text}
							</p>
						{/each}
					</div>
					<div class="doors pinned" style:opacity={doorsOp} style:translate="0 {((1 - doorsOp) * 14).toFixed(1)}px" style:visibility={doorsOp < 0.02 ? 'hidden' : 'visible'}>
						<h2 id="close-title">{closeLine}</h2>
						<div class="actions">
							<a class="btn primary" href="#research">Research</a>
							<a class="btn secondary" href="#join">Join the lab</a>
						</div>
					</div>
				{/if}
			</div>
			<div class="flow">
				<section class="hero" data-scene="0" aria-labelledby="hero-title">
					<div class="hold" style:opacity={reduced ? 1 : heroOp}>
						<h1 id="hero-title">
							<span>Energy in the built environment,</span>
							<span class="em">made predictable.</span>
						</h1>
						<p class="who">{lab.name} · {lab.fullName} · {lab.university}</p>
					</div>
					{#if reduced}
						<div class="still"><Still snap={snaps[0]} alt="A district drawn in light: buildings, an energy plant and a borehole field" /></div>
					{/if}
				</section>

				{#each scenes as s (s.k)}
					<section class="scene" data-scene={s.k}>
						{#if reduced}
							<div class="hold"><p class="line">{s.text}</p></div>
							<div class="still"><Still snap={snaps[s.k]} alt={s.alt} /></div>
						{/if}
					</section>
				{/each}

				<section id="join" class="close" data-scene="3" aria-label="Join">
					{#if reduced}
						<div class="doors">
							<h2>{closeLine}</h2>
							<div class="actions">
								<a class="btn primary" href="#research">Research</a>
								<a class="btn secondary" href="#join">Join the lab</a>
							</div>
						</div>
						<div class="still"><Still snap={snaps[3]} alt="Many paths gathered into one bright line over the district" /></div>
					{/if}
				</section>
			</div>
		</div>
	</main>
	<Footer />
</div>
<SpikeBadge label="A3 v2" />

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
		--a-rule: rgba(255, 255, 255, 0.1);
		--a-text: #e2e6e9;
		--a-secondary: #9aa3a9;
		--a-muted: #7d878e;
		--a-heat: #ffb547;
		--a-cold: #6f9bff;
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
	.a-root :global([id]) {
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

	/* One stage pinned for the whole page body; the text scrolls over it. */
	.chapter {
		position: relative;
	}
	.stage-pin {
		position: sticky;
		top: 0;
		height: 100svh;
		z-index: 0;
	}
	.flow {
		position: relative;
		z-index: 1;
		margin-top: -100svh;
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

	/* Every line of text sits at the same place: bottom left, on one baseline grid. */
	.hero {
		position: relative;
		height: calc(100svh - 65px);
		min-height: 560px;
	}
	.scene {
		position: relative;
		height: 132svh;
	}
	.hold {
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 0 64px;
	}
	.hero .hold {
		position: absolute;
		left: 0;
		right: 0;
		top: auto;
		bottom: 72px;
	}
	h1 {
		margin: 0;
		max-width: 560px;
		font: 400 44px/48px var(--a-sans);
		color: var(--a-text);
	}
	h1 span {
		display: block;
	}
	h1 .em {
		color: var(--a-heat);
	}
	.who {
		margin: 20px 0 0;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--a-muted);
	}
	.line {
		max-width: 560px;
		margin: 0;
		font: 400 32px/40px var(--a-sans);
		color: var(--a-text);
		text-wrap: balance;
	}

	.close {
		position: relative;
		height: 150svh;
	}
	/* The one caption slot: bottom left, where the opening line sits. */
	.caps {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 72px;
		box-sizing: border-box;
		max-width: 1546px;
		margin: 0 auto;
		padding: 0 64px;
		pointer-events: none;
	}
	.cap {
		position: absolute;
		left: 64px;
		bottom: 0;
		max-width: 560px;
		margin: 0;
		font: 400 32px/40px var(--a-sans);
		color: var(--a-text);
		text-wrap: balance;
		will-change: opacity, translate;
	}
	.doors {
		box-sizing: border-box;
		padding: 0 24px;
		text-align: center;
	}
	.doors.pinned {
		position: absolute;
		left: 0;
		right: 0;
		top: 69%;
		z-index: 2;
	}
	h2 {
		margin: 0 auto;
		max-width: 620px;
		font: 400 32px/40px var(--a-sans);
		color: var(--a-text);
		text-wrap: balance;
	}
	.actions {
		display: flex;
		justify-content: center;
		gap: 8px;
		margin-top: 28px;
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
		transition: background 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.btn.primary {
		font-weight: 500;
		color: var(--a-canvas);
		background: var(--a-text);
	}
	.btn.primary:hover {
		background: #fff;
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

	/* Reduced motion: no pin; each line is followed by a still of its scene. */
	.reduced .stage-pin {
		position: absolute;
		inset: 0 0 auto 0;
		height: 1px;
		overflow: hidden;
	}
	.reduced .flow {
		margin-top: 0;
	}
	.reduced .hero,
	.reduced .scene,
	.reduced .close {
		height: auto;
		min-height: 0;
		padding: 64px 0;
	}
	.reduced .hero .hold {
		position: static;
	}
	.reduced .doors {
		padding-top: 24px;
	}
	.still {
		box-sizing: border-box;
		max-width: 1228px;
		margin: 0 auto;
		padding: 0 64px;
	}

	@media (max-width: 719px) {
		.hold,
		.still {
			padding: 0 16px;
		}
		.caps {
			bottom: 44px;
			padding: 0 16px;
		}
		.cap {
			left: 16px;
			right: 16px;
			font-size: 24px;
			line-height: 30px;
		}
		.hero .hold {
			bottom: 40px;
		}
		h1 {
			font-size: 32px;
			line-height: 36px;
		}
		.who {
			margin-top: 14px;
			font-size: 11px;
		}
		.line {
			font-size: 24px;
			line-height: 30px;
		}
		.doors.pinned {
			top: 60%;
		}
		h2 {
			font-size: 24px;
			line-height: 30px;
		}
		.nogl {
			left: 16px;
			right: 16px;
		}
	}
</style>
