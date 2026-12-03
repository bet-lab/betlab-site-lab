<script lang="ts">
	// Direction B3 v2 — instruments over footage, stripped to design and impact. Three cuts graded as one
	// film; on each, a few thin vector annotations lock onto the objects in the footage. No topic
	// chapters, papers, software or projects: one opening line, one line per scene, two doors.
	// See notes/b3-cinematic-v2.md.
	import '@fontsource-variable/public-sans/wght.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Header from '#lib/b3-cinematic-v2/Header.svelte';
	import Hero from '#lib/b3-cinematic-v2/Hero.svelte';
	import Scene from '#lib/b3-cinematic-v2/Scene.svelte';
	import TransferOverlay from '#lib/b3-cinematic-v2/TransferOverlay.svelte';
	import ExergyOverlay from '#lib/b3-cinematic-v2/ExergyOverlay.svelte';
	import Doors from '#lib/b3-cinematic-v2/Doors.svelte';
	import { clips } from '#lib/b3-cinematic-v2/media.js';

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
	<title>betlab · B3 v2 — instruments over footage</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — direction study B3 v2."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href="media/city-start.webp" />
</svelte:head>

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
		>
			{#snippet overlay(f)}
				<ExergyOverlay {f} w={clips.steam.w} h={clips.steam.h} />
			{/snippet}
		</Scene>

		<Doors />
	</main>

	<SpikeBadge label="B3 v2" note="임시 스톡 영상 · 주석은 설명용" />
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
