<script lang="ts">
	// Direction B3 v9 — B3 v2 (instruments over footage, stripped to design and impact) with its second
	// scene drawn on the steam itself: the film's frame is drawn again with the steam coloured by its
	// exergy, red out of the stack and spent to grey as it mixes into the air. A small readout beside
	// it tells what is left.
	// See notes/b3-cinematic-v9.md (the frame, the scene) and notes/b3-cinematic-v2.md (the rest).
	import '@fontsource-variable/public-sans/wght.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import Header from '#lib/b3-cinematic-v9/Header.svelte';
	import Hero from '#lib/b3-cinematic-v9/Hero.svelte';
	import Scene from '#lib/b3-cinematic-v9/Scene.svelte';
	import TransferOverlay from '#lib/b3-cinematic-v9/TransferOverlay.svelte';
	import SteamExergy from '#lib/b3-cinematic-v9/SteamExergy.svelte';
	import Readout from '#lib/b3-cinematic-v9/Readout.svelte';
	import Doors from '#lib/b3-cinematic-v9/Doors.svelte';
	import { clips } from '#lib/b3-cinematic-v9/media.js';
	import { sample, seg, type Frame } from '#lib/b3-cinematic-v9/motion.js';
	import { rim } from '#lib/b3-cinematic-v9/steamRim.js';
	import { headGuard } from '#lib/b3-cinematic-v9/headGuard.js';

	/**
	 * The word at the stack's mouth has to stay clear of the scene's line: where its right edge and
	 * its middle come nearest the line over the loop (the camera drifts), as fractions of the clip —
	 * the word is centred 34 clip px left of the rim and 8 px above it (SteamExergy) — and its width
	 * on screen.
	 */
	const mouthWord = {
		x: (Math.min(...rim.map(([x]) => x)) - 34) / clips.steam.w,
		y: (Math.max(...rim.map(([, y]) => y)) - 8) / clips.steam.h,
		reach: 80
	};

	/**
	 * Room for the readout beside the plume: the window is wide enough that the panel clears the
	 * steam and tall enough that the first stage's words sit below it. Otherwise (phones, tablets,
	 * small windows) the panel's two figures stand as words at the upper left, without the box.
	 */
	let roomy = $state(true);
	$effect(() => {
		const on = () => (roomy = innerWidth > 700 && innerHeight >= 680 && innerWidth >= 680 + 0.72 * innerHeight);
		on();
		addEventListener('resize', on);
		return () => removeEventListener('resize', on);
	});

	/** The readout takes the red of the coloured steam (an sRGB value: it feeds a custom property). */
	const exAccent = 'rgb(246, 110, 96)';
	// Energy stays level; exergy steps down along the plume (60.4 → 38.8 → 21.4 → 8.2 kJ/kg, see the notes).
	const energy = sample(10, () => 0.86);
	const steps = [0.2, 0.46, 0.72];
	const drops = [0.357, 0.289, 0.219];
	const exergy = sample(80, (x) => {
		let v = 1;
		steps.forEach((s, i) => (v -= drops[i] * Math.min(1, Math.max(0, (x - s) / 0.05))));
		return 0.86 * v;
	});

	/**
	 * Words passing under the clear header thin out just beneath it and are gone before they reach
	 * its type (headGuard.ts). Attached in the browser; the prerendered page is drawn without it.
	 */
	const guard = headGuard({ marks: '.film .label, .film .loss' });

	/** Header switches its wordmark to ink while it sits over a light section. */
	let onLight = $state(false);
	/**
	 * Header wordmark height to compare: `?wm=26` (px, 14–40, on wide screens; narrow screens take
	 * nine tenths of it, not below 14). For choosing a size; goes once one is chosen.
	 */
	const wordmarkSize: Attachment<HTMLElement> = (root) => {
		const px = Number(new URLSearchParams(location.search).get('wm'));
		if (!(px >= 14 && px <= 40)) return;
		root.style.setProperty('--wm', `${px}px`);
		root.style.setProperty('--wm-s', `${Math.max(14, Math.round(px * 0.9))}px`);
	};

	const toneWatch: Attachment<HTMLElement> = (root) => {
		let raf = 0;
		const update = () => {
			raf = 0;
			let light = false;
			for (const el of root.querySelectorAll<HTMLElement>('[data-tone]')) {
				const r = el.getBoundingClientRect();
				if (r.top <= 64 && r.bottom > 64) light = el.dataset.tone === 'light';
			}
			onLight = light;
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	};
</script>

<svelte:head>
	<title>betlab — Building Energy Technology lab</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — reading the energy of buildings and cities."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href="../b3-cinematic-v2/media/city-start.webp" />
</svelte:head>

{#snippet exPanel(f: Frame)}
	<div style:--b-accent={exAccent}>
		<Readout
			id="ex"
			title="Energy vs. exergy"
			d={seg(f.p, 0.66, 0.9)}
			series={[
				{ kind: 'accent', points: exergy, lower: exergy.map(([x]) => [x, 0] as const) },
				{ kind: 'solid', points: energy }
			]}
			legend={[
				{ label: 'Energy', kind: 'solid' },
				{ label: 'Exergy', kind: 'accent' }
			]}
			rows={[
				['Energy kept', '100 %'],
				['Exergy kept', '14 %']
			]}
		/>
	</div>
{/snippet}

{#snippet exKept(f: Frame)}
	<dl class="kept" style:opacity={seg(f.p, 0.66, 0.9)}>
		<div><dt>Energy kept</dt><dd>100 %</dd></div>
		<div><dt>Exergy kept</dt><dd class="ex" style:color={exAccent}>14 %</dd></div>
	</dl>
{/snippet}

<div class="b-root" id="top" {@attach toneWatch} {@attach guard} {@attach wordmarkSize}>
	<a class="skip" href="#doors">Skip to content</a>
	<Header {onLight} />

	<main>
		<Hero />

		<Scene
			id="learn"
			n={1}
			of={2}
			kicker="Across buildings"
			line="What one building learns, the next one uses."
			clip={clips.roofs}
			fxPhone={0.5}
			hold={3}
		>
			{#snippet overlay(f)}
				<TransferOverlay {f} w={clips.roofs.w} h={clips.roofs.h} />
			{/snippet}
		</Scene>

		<Scene
			id="improve"
			n={2}
			of={2}
			kicker="Inside the heat"
			line="Energy is kept. Its quality is not."
			clip={clips.steam}
			fxPhone={0.56}
			hold={1.5}
			precise
			clear={mouthWord}
			panel={roomy ? exPanel : exKept}
			panelCompact={!roomy}
		>
			{#snippet overlay(f)}
				<SteamExergy {f} w={clips.steam.w} h={clips.steam.h} compact={!roomy} />
			{/snippet}
		</Scene>

		<Doors />
	</main>
</div>

<style>
	:global(body:has(.b-root)) {
		margin: 0;
		background: #ffffff;
	}
	.b-root {
		--b-canvas: #ffffff;
		--b-ink: #2b2826;
		--b-muted: #5f5955;
		--b-chalk: #f0eee8;
		--b-night: #0e0f11;
		--b-accent: #e7b787;
		--b-glass: rgba(20, 20, 22, 0.58);
		--b-sans: 'Public Sans Variable', 'Public Sans', system-ui, sans-serif;
		--b-mono: 'Spline Sans Mono Variable', 'Spline Sans Mono', ui-monospace, monospace;

		min-height: 100vh;
		background: var(--b-canvas);
		color: var(--b-ink);
		font-family: var(--b-sans);
		-webkit-font-smoothing: antialiased;
	}
	/* Words thin out over a band under the header; see headGuard.ts. */
	:global(.b-root [data-hg-on]) {
		--hg-y0: calc(var(--hg-e) - var(--hg-t));
		-webkit-mask-image: linear-gradient(
			180deg,
			rgb(0 0 0 / calc(1 - var(--hg-g))) var(--hg-y0),
			rgb(0 0 0 / calc(1 - var(--hg-g) * 0.62)) calc(var(--hg-y0) + var(--hg-l) * 0.5),
			#000 calc(var(--hg-y0) + var(--hg-l))
		);
		mask-image: linear-gradient(
			180deg,
			rgb(0 0 0 / calc(1 - var(--hg-g))) var(--hg-y0),
			rgb(0 0 0 / calc(1 - var(--hg-g) * 0.62)) calc(var(--hg-y0) + var(--hg-l) * 0.5),
			#000 calc(var(--hg-y0) + var(--hg-l))
		);
	}
	/* The block that holds a link with keyboard focus inside the band is left whole (headGuard marks it). */
	:global(.b-root [data-hg-on][data-hg-keep]) {
		-webkit-mask-image: none;
		mask-image: none;
	}
	:global(.b-root [data-hg-a]:not([data-hg-glass])),
	:global(.b-root [data-hg-a][data-hg-glass] > *) {
		filter: opacity(var(--hg-a));
	}
	/* The readout's two figures as words (no box), where the panel has no room. */
	.kept {
		position: relative;
		display: grid;
		gap: 5px;
		margin: 0;
		color: #fff;
		font: 400 10.5px/1.2 var(--b-mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		white-space: nowrap;
		text-shadow:
			0 0 1px rgba(0, 0, 0, 0.9),
			0 0 4px rgba(0, 0, 0, 0.55),
			0 0 10px rgba(0, 0, 0, 0.45),
			0 1px 20px rgba(0, 0, 0, 0.4);
	}
	.kept::before {
		content: '';
		position: absolute;
		inset: -24px -36px;
		z-index: -1;
		background: radial-gradient(
			closest-side,
			rgba(8, 11, 11, 0.42) 0%,
			rgba(8, 11, 11, 0.34) 30%,
			rgba(8, 11, 11, 0.18) 56%,
			rgba(8, 11, 11, 0.06) 80%,
			rgba(8, 11, 11, 0) 100%
		);
	}
	.kept div {
		display: grid;
		grid-template-columns: auto 46px;
		column-gap: 18px;
		align-items: baseline;
	}
	.kept dt {
		color: rgba(255, 255, 255, 0.78);
	}
	.kept dd {
		margin: 0;
		font-size: 13px;
		text-align: right;
	}
	.skip {
		position: fixed;
		top: 8px;
		left: 50%;
		z-index: 60;
		padding: 10px 14px;
		border-radius: 12px;
		background: var(--b-night);
		color: #fff;
		font: 400 14px/1 var(--b-sans);
		text-decoration: none;
		transform: translate(-50%, -140%);
		transition: transform 0.2s;
	}
	.skip:focus-visible {
		transform: translate(-50%, 0);
		outline: 2px solid #fff;
		outline-offset: 2px;
	}
</style>
