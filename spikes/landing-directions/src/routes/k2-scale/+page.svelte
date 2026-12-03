<script lang="ts">
	// K2 — From a room to the city. Scrolling is a zoom-out: room → building → block → district →
	// city, each scene shrinking into a small rectangle of the next (Atlas Motion's fixed stage,
	// Until Labs' dots). The stage then folds into a rounded card (T1 Energy) and the zoom is laid
	// flat as a scale map threaded by one line (Marble), ending in a join band and footer.
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource/ibm-plex-mono/400.css';
	import '@fontsource/ibm-plex-mono/500.css';
	import '@fontsource/ibm-plex-mono/600.css';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Header from '#lib/k2-scale/Header.svelte';
	import Stage from '#lib/k2-scale/Stage.svelte';
	import ScaleMap from '#lib/k2-scale/ScaleMap.svelte';
	import Closing from '#lib/k2-scale/Closing.svelte';

	let onLight = $state(false);
	let solid = $state(false);

	$effect(() => {
		let raf = 0;
		const check = () => {
			raf = 0;
			// header sits over the light map once its top passes under the bar
			const map = document.querySelector('.map');
			const join = document.getElementById('join');
			const y = 40;
			const m = map?.getBoundingClientRect();
			const j = join?.getBoundingClientRect();
			onLight = !!m && m.top < y && m.bottom > y && !(j && j.top < y);
			// over dark reading areas (not the pinned photographs) the bar gets its own ground
			const stage = document.querySelector('.stage-sec')?.getBoundingClientRect();
			const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
			solid = !onLight && (!stage || stage.bottom < y || (reduced && scrollY > innerHeight * 0.8));
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(check);
		};
		check();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);

		// smooth wheel scrolling (not under reduced motion); keyboard and touch stay native
		let lenis: { raf: (t: number) => void; destroy: () => void } | null = null;
		let lraf = 0;
		let stop = false;
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
			import('lenis').then(({ default: Lenis }) => {
				if (stop) return;
				lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
				const loop = (t: number) => {
					lenis?.raf(t);
					lraf = requestAnimationFrame(loop);
				};
				lraf = requestAnimationFrame(loop);
			});
		}
		return () => {
			stop = true;
			cancelAnimationFrame(raf);
			cancelAnimationFrame(lraf);
			lenis?.destroy();
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	});
</script>

<svelte:head>
	<title>betlab · K2 — from a room to the city</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — concept study K2: one zoom from a room to the city."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href="media/room-2400.webp" media="(min-width: 760px)" />
	<link rel="preload" as="image" href="media/room-1400.webp" media="(max-width: 759px)" />
</svelte:head>

<div class="k2" id="top">
	<a class="skip" href="#projects">Skip to the work</a>
	<Header {onLight} {solid} />
	<main>
		<Stage />
		<ScaleMap />
		<Closing />
	</main>
	<SpikeBadge label="K2" />
</div>

<style>
	:global(html) {
		background: #0d1417;
	}
	:global(body) {
		margin: 0;
		background: #0d1417;
	}
	.k2 {
		--ink: #0d1417;
		--ink-2: #16222a;
		--bone: #f0e8d8;
		--bone-ink: #142027;
		--bone-ink-2: #46535a;
		--line: rgba(240, 232, 216, 0.16);
		--rule: rgba(20, 32, 39, 0.14);
		--rule-strong: rgba(20, 32, 39, 0.32);
		--heat: #ff6a2b;
		--heat-ink: #b23c0c;
		--gutter: 32px;
		--display: 'Archivo Variable', 'Archivo', system-ui, sans-serif;
		--mono: 'IBM Plex Mono', ui-monospace, monospace;
		font-family: var(--display);
		font-variation-settings: 'wdth' 100;
		color: var(--bone);
		background: var(--ink);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.k2 :global(*),
	.k2 :global(*::before),
	.k2 :global(*::after) {
		box-sizing: border-box;
	}
	.skip {
		position: fixed;
		left: 12px;
		top: -60px;
		z-index: 100;
		padding: 8px 12px;
		background: var(--bone);
		color: var(--bone-ink);
		font-family: var(--mono);
		font-size: 12px;
	}
	.skip:focus {
		top: 12px;
	}
	@media (max-width: 759px) {
		.k2 {
			--gutter: 18px;
		}
	}
</style>
