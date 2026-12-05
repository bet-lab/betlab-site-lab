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

	/**
	 * Room for the readout beside the plume: the window is wide enough that the panel clears the
	 * steam and tall enough that the first stage's words sit below it. Otherwise (phones, tablets,
	 * small windows) the panel is left out and a word on the plume tells what remains.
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

	/** Header switches its wordmark to ink while it sits over a light section. */
	let onLight = $state(false);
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

<div class="b-root" id="top" {@attach toneWatch}>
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
			panel={roomy ? exPanel : undefined}
		>
			{#snippet overlay(f)}
				<SteamExergy {f} w={clips.steam.w} h={clips.steam.h} remainder={!roomy} />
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
