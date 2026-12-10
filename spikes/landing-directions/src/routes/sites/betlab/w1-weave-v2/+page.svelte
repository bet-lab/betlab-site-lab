<script lang="ts">
	// Direction W1 v2 — from facade to fabric, a revision of W1 (which stays at /w1-weave/). Small
	// white markers on the windows of a sunlit facade let out coloured threads; on the wall beside it
	// a loom weaves them, pick by pick, into a cloth whose pattern is each window's record
	// (illustrative). Other rooms send threads too; the cloth fills the screen and carries the two
	// doors. One pinned stage, then a small footer. See notes/w1-weave-v2.md.
	import '@fontsource-variable/newsreader/opsz.css';
	import '@fontsource-variable/instrument-sans/wght.css';
	import '@fontsource-variable/red-hat-mono/wght.css';
	import Header from '#lib/w1-weave-v2/Header.svelte';
	import Stage from '#lib/w1-weave-v2/Stage.svelte';
	import Footer from '#lib/w1-weave-v2/Footer.svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { T } from '#lib/w1-weave-v2/layout.js';

	let tone = $state<'photo' | 'wall' | 'paper'>('photo');
	const motion = new MediaQuery('prefers-reduced-motion: reduce', false);
	const reduced = $derived(motion.current);

	// Smooth wheel scrolling (not for reduced motion; touch and keys stay native).
	$effect(() => {
		if (reduced) return;
		let lenis: { destroy: () => void; reset: () => void } | null = null;
		let gone = false;
		import('lenis').then(({ default: Lenis }) => {
			if (gone) return;
			lenis = new Lenis({ lerp: 0.11, smoothWheel: true, autoRaf: true });
		});
		// The board's flow view is about to scroll the page itself: the glide gives way (it would carry
		// the page back).
		const giveWay = () => lenis?.reset();
		window.addEventListener('flow:scroll', giveWay);
		return () => {
			gone = true;
			window.removeEventListener('flow:scroll', giveWay);
			lenis?.destroy();
		};
	});
</script>

<svelte:head>
	<title>betlab — Building Energy Technology lab</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — from facade to fabric."
	/>
	<link rel="icon" href="data:," />
	<link
		rel="preload"
		as="image"
		type="image/avif"
		href="../w1-weave/media/facade-wide.avif"
		media="(min-width: 900px) and (min-aspect-ratio: 102/100), (max-height: 559px) and (min-aspect-ratio: 102/100)"
	/>
</svelte:head>

<div class="w-root" id="top">
	<a class="skip" href="#doors">Skip to the doors</a>
	<Header tone={reduced ? 'paper' : tone} />

	<main>
		{#if reduced}
			<div class="stills">
				<Stage still={0} eager label="Facade" />
				<Stage still={1.06} line={0} label="Threads leave the windows" />
				<Stage still={2.05} line={1} label="The facade woven into cloth" />
				<Stage still={T.weaveB[1]} line={2} label="Other rooms join the cloth" />
				<Stage still={T.pin} label="Doors" doorsId="doors" />
			</div>
		{:else}
			<div class="w-track" style:height="calc(100svh * {1 + T.pin})">
				<Stage eager doorsId="doors" ontone={(t) => (tone = t)} />
			</div>
		{/if}
	</main>

	<Footer />
</div>

<style>
	:global(body:has(.w-root)) {
		margin: 0;
		background: #efe9de;
	}
	:global(html.lenis) {
		height: auto;
	}
	:global(.lenis.lenis-smooth) {
		scroll-behavior: auto !important;
	}
	.w-root {
		--w-wall: #f3eee5;
		--w-wall-2: #ebe4d8;
		--w-paper: #faf7f1;
		--w-ink: #23262f;
		--w-muted: #67625a;
		--w-margin: clamp(40px, 5.5vw, 104px);
		--w-serif: 'Newsreader Variable', 'Newsreader', Georgia, serif;
		--w-sans: 'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif;
		--w-mono: 'Red Hat Mono Variable', 'Red Hat Mono', ui-monospace, monospace;

		min-height: 100vh;
		background: linear-gradient(180deg, var(--w-wall-2), #efe9de);
		color: var(--w-ink);
		font-family: var(--w-sans);
		-webkit-font-smoothing: antialiased;
	}
	@media (max-width: 899px) and (min-height: 560px), (max-aspect-ratio: 102/100) {
		.w-root {
			--w-margin: 16px;
		}
	}
	.w-track {
		position: relative;
	}
	.skip {
		position: absolute;
		left: 16px;
		top: -60px;
		z-index: 80;
		padding: 10px 14px;
		background: var(--w-ink);
		color: #fff;
		font: 500 14px/1 var(--w-sans);
		text-decoration: none;
	}
	.skip:focus {
		top: 16px;
	}
</style>
