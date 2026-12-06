<script lang="ts">
	// Direction B3 — instruments over footage. Round-1 B's cinematic language (white veil, light
	// grotesque, smoked glass, HUD leaders pinned to objects) carried through a whole landing: one
	// clip per research theme, and on each clip a thin vector drawing locked to the objects in the
	// footage builds itself as you scroll. See notes/b3-cinematic.md for the scroll script.
	import '@fontsource-variable/public-sans/wght.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import { papers, topics } from '#lib/content.js';
	import Header from '#lib/b3-cinematic-v8/Header.svelte';
	import Hero from '#lib/b3-cinematic-v8/Hero.svelte';
	import Intro from '#lib/b3-cinematic-v8/Intro.svelte';
	import TopicScene from '#lib/b3-cinematic-v8/TopicScene.svelte';
	import NetworkOverlay from '#lib/b3-cinematic-v8/NetworkOverlay.svelte';
	import ForecastOverlay from '#lib/b3-cinematic-v8/ForecastOverlay.svelte';
	import TransferOverlay from '#lib/b3-cinematic-v8/TransferOverlay.svelte';
	import SteamExergy from '#lib/b3-cinematic-v8/SteamExergy.svelte';
	import Readout from '#lib/b3-cinematic-v8/Readout.svelte';
	import Work from '#lib/b3-cinematic-v8/Work.svelte';
	import Papers from '#lib/b3-cinematic-v8/Papers.svelte';
	import Join from '#lib/b3-cinematic-v8/Join.svelte';
	import IndexFooter from '#lib/b3-cinematic-v8/IndexFooter.svelte';
	import { clips } from '#lib/b3-cinematic-v8/media.js';
	import { sample, seg } from '#lib/b3-cinematic-v8/motion.js';
	import { headGuard } from '#lib/b3-cinematic-v8/headGuard.js';

	/** The exergy readout takes the red of the coloured steam. */
	// (An sRGB value, the same red as oklch(0.7 0.17 28): the readout mixes it in a custom property, and a
	// colour function an older browser cannot read would leave its fill and legend with nothing.)
	const exAccent = 'rgb(246, 110, 96)';

	const topic = (id: string) => topics.find((t) => t.id === id)!;
	const paperOf = (title: string) => papers.find((p) => p.title.startsWith(title))!;

	/**
	 * Words passing under the clear header thin out just beneath it and are gone before they reach
	 * its type (headGuard.ts). Attached in the browser; the prerendered page is drawn without it.
	 */
	const guard = headGuard({ marks: '.film .label, .film .loss, .film .tag, .join .card .label' });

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

	// Readout traces (illustrative shapes, not data — but for the exergy trace, see below).
	const demand = sample(40, (x) => 0.28 + 0.42 * Math.sin(Math.PI * Math.min(1, x * 1.1)) ** 2 + 0.05 * Math.sin(x * 19));
	const renew = sample(40, (x) => 0.12 + 0.62 * Math.exp(-((x - 0.45) ** 2) / 0.03));
	const density = sample(48, (x) => 0.06 + 0.86 * Math.exp(-((x - 0.5) ** 2) / 0.022));
	const densityMid = density.filter(([x]) => x >= 0.3 && x <= 0.7);
	const densityBase = densityMid.map(([x]) => [x, 0] as const);
	const obs = sample(14, (x) => 0.4 + 0.25 * Math.sin(x * 9) ** 2).map(([x, y]) => [x * 0.36, y] as const);
	const fcMid = (x: number) => 0.52 + 0.3 * Math.sin(Math.PI * Math.min(1, (x - 0.36) * 1.9)) ** 2 - 0.1 * x;
	const fc = sample(32, (x) => x).map(([x]) => [0.36 + x * 0.64, fcMid(0.36 + x * 0.64)] as const);
	const fcUp = fc.map(([x, y]) => [x, Math.min(1, y + 0.03 + 0.14 * (x - 0.36))] as const);
	const fcLo = fc.map(([x, y]) => [x, Math.max(0, y - 0.03 - 0.14 * (x - 0.36))] as const);
	const local = fc.map(([x, y]) => [x, y + 0.16 * Math.sin(x * 23) * (x - 0.36)] as const);
	const energy = sample(10, () => 0.86);
	// Exergy kept along the plume (notes: 60.4 → 38.8 → 21.4 → 8.2 kJ/kg as the exhaust is diluted).
	const steps = [0.2, 0.46, 0.72];
	const drops = [0.357, 0.289, 0.219];
	const exergy = sample(80, (x) => {
		let v = 1;
		steps.forEach((s, i) => (v -= drops[i] * Math.min(1, Math.max(0, (x - s) / 0.05))));
		return 0.86 * v;
	});
</script>

<svelte:head>
	<title>betlab · Building Energy Technology lab</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href="../b3-cinematic/media/city-start.webp" />
</svelte:head>

<div class="b-root" id="top" {@attach toneWatch} {@attach guard} {@attach wordmarkSize}>
	<a class="skip" href="#research">Skip to content</a>
	<Header {onLight} />

	<main>
		<Hero />
		<Intro />

		<TopicScene
			id="network"
			n={1}
			title={topic('network').en}
			line="Heat pumps, ground loops, storage and the grid, designed as one network and run so that renewable supply and demand meet."
			paper={paperOf('Performance evaluation of a geothermal energy wall')}
			clip={clips.pipes}
			fx={0.5}
			fxPhone={0.5}
			hold={5}
		>
			{#snippet overlay(f)}
				<NetworkOverlay {f} w={clips.pipes.w} h={clips.pipes.h} />
			{/snippet}
			{#snippet panel(f)}
				<Readout
					id="net"
					title="Network balance"
					d={seg(f.p, 0.66, 0.9)}
					series={[
						{ kind: 'faint', points: demand, lower: renew },
						{ kind: 'solid', points: demand },
						{ kind: 'dash', points: renew }
					]}
					legend={[
						{ label: 'Demand', kind: 'solid' },
						{ label: 'Renewable supply', kind: 'dash' }
					]}
					rows={[['Storage covers', '18 % of peak']]}
				/>
			{/snippet}
		</TopicScene>

		<TopicScene
			id="probabilistic"
			n={2}
			title={topic('probabilistic').en}
			line="Not one line but a spread of futures: every forecast carries its uncertainty, so design and operation can plan for it."
			paper={paperOf('Impact of occupant behavior')}
			clip={clips.facade}
			fx={0.5}
			fxPhone={0.8}
			hold={3}
			panelSide="left"
		>
			{#snippet overlay(f)}
				<ForecastOverlay {f} w={clips.facade.w} h={clips.facade.h} />
			{/snippet}
			{#snippet panel(f)}
				<Readout
					id="fc"
					title="Distribution at peak"
					d={seg(f.p, 0.66, 0.9)}
					series={[
						{ kind: 'faint', points: densityMid, lower: densityBase },
						{ kind: 'solid', points: density }
					]}
					marker={0.5}
					rows={[
						['P50', '412 kW'],
						['P10–P90', '352–486 kW']
					]}
				/>
			{/snippet}
		</TopicScene>

		<TopicScene
			id="ml"
			n={3}
			title={topic('ml').en}
			line="Models learn from many buildings and carry what they learned to a new one — without moving anyone's raw data."
			paper={paperOf('Privacy-preserving transfer learning')}
			clip={clips.roofs}
			fx={0.5}
			fxPhone={0.56}
			hold={3}
		>
			{#snippet overlay(f)}
				<TransferOverlay {f} w={clips.roofs.w} h={clips.roofs.h} />
			{/snippet}
			{#snippet panel(f)}
				<Readout
					id="ml"
					title="B-05 · load forecast"
					d={seg(f.p, 0.68, 0.92)}
					marker={0.36}
					series={[
						{ kind: 'accent', points: fcUp, lower: fcLo },
						{ kind: 'faint', points: local },
						{ kind: 'solid', points: obs },
						{ kind: 'accent', points: fc }
					]}
					legend={[
						{ label: 'Transferred', kind: 'accent' },
						{ label: 'Local only', kind: 'faint' }
					]}
					rows={[['Error vs. local only', '−31 %']]}
				/>
			{/snippet}
		</TopicScene>

		<TopicScene
			id="exergy"
			n={4}
			title={topic('exergy').en}
			line="Energy is never lost, but its quality is. Exergy shows where useful heat is spent — and where a system can do better."
			paper={paperOf('Dynamic exergy characteristics')}
			clip={clips.steam}
			fx={0.5}
			fxPhone={0.54}
			hold={1.5}
			precise
			liftPhone={110}
		>
			{#snippet overlay(f)}
				<SteamExergy {f} w={clips.steam.w} h={clips.steam.h} />
			{/snippet}
			{#snippet panel(f)}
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
		</TopicScene>

		<Work />
		<Papers />
		<Join />
	</main>
	<IndexFooter />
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
