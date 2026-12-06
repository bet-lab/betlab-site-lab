<script lang="ts">
	// D3 — the D2 stream, made the whole landing. A harbour city at dusk stands as a photograph,
	// turns into fine dots within the first third of a screen, and the dots lift into a stream that
	// lives in depth: a river that bends past the camera, three strands braiding towards you, a wide
	// sheet of light, and finally everything converging on the two doors. One line per scene.
	import '@fontsource-variable/onest';
	import '@fontsource-variable/red-hat-mono';
	import { onMount } from 'svelte';
	import GlassNav from '#lib/d3-nature/GlassNav.svelte';
	import Stage, { T, sstep } from '#lib/d3-nature/Stage.svelte';
	import { PHOTO } from '#lib/d3-nature/photo.js';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav } from '#lib/content.js';

	// scene lines: [fade in from, fully in, fully out by] in screens of scroll
	const lines = [
		{ id: 'river', text: 'Buildings, cities and their energy, read as one stream.', at: [0.7, 0.85, 1.3] },
		{ id: 'braid', text: 'Many signals, braided into models that learn.', at: [1.7, 1.85, 2.25] },
		{ id: 'sheet', text: 'Forecasts that carry their own uncertainty.', at: [2.65, 2.8, 3.2] }
	] as const;
	const anchorIds = [...nav.map((n) => n.id), 'join', 'en', 'ko'];

	let reduced = $state(false);
	let mounted = $state(false);
	let s = $state(0);
	let pin: HTMLElement;

	const show = (a: readonly [number, number, number]) =>
		sstep(a[0], a[1], s) * (1 - sstep(a[2] - 0.12, a[2], s));
	const openOut = $derived(1 - sstep(0.12, 0.32, s));
	const endIn = $derived(sstep(T.toConverge[1] - 0.1, T.toConverge[1] + 0.25, s));

	onMount(() => {
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let raf = 0;
		const read = () => {
			raf = 0;
			const vh = window.innerHeight || 1;
			s = Math.max(0, -pin.getBoundingClientRect().top) / vh;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		read();
		mounted = true;
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	});
</script>

<svelte:head>
	<title>betlab — Building Energy Technology lab</title>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href={PHOTO.small} imagesrcset="{PHOTO.small} 1400w, {PHOTO.large} 2400w" imagesizes="108vw" fetchpriority="high" />
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — a dusk city turns into fine dots that travel as one stream."
	/>
</svelte:head>

<div class="page" id="top" class:reduced>
	<GlassNav compact={s > 0.05} />

	<main>
		<section class="pin" bind:this={pin} aria-labelledby="d3-line">
			<div class="sticky">
				<Stage {s} {reduced} />
				<div class="scrim" aria-hidden="true"></div>

				<h1 id="d3-line" class="opening" style:opacity={reduced ? 1 : openOut}>
					Every lit window is a data point.
				</h1>
				<p class="hint" style:opacity={reduced ? 1 : openOut}>
					<span class="paren">(</span> Scroll <span class="paren">)</span>
				</p>

				{#if mounted && !reduced}
					{#each lines as l, i (l.id)}
						<p class="scene" style:opacity={show(l.at)} style:transform="translateY({(1 - show(l.at)) * 12}px)">
							<span class="n">({String(i + 1).padStart(2, '0')})</span>
							{l.text}
						</p>
					{/each}
				{/if}

				<div class="end" class:on={reduced || endIn > 0.5} style:opacity={reduced ? 1 : endIn}>
					<p class="end-line">Buildings and cities that use energy better.</p>
					<div class="doors">
						<a class="door primary" href="#research">Research</a>
						<a class="door" href="#join">Join</a>
					</div>
				</div>

				<p class="stock">Photograph: {PHOTO.credit}</p>
			</div>
		</section>

		{#if reduced}
			<section class="still-lines" aria-label="Scenes">
				{#each lines as l, i (l.id)}
					<p class="scene-static"><span class="n">({String(i + 1).padStart(2, '0')})</span> {l.text}</p>
				{/each}
				<p class="end-line">Buildings and cities that use energy better.</p>
				<div class="doors still">
					<a class="door primary" href="#research">Research</a>
					<a class="door" href="#join">Join</a>
				</div>
			</section>
		{/if}
	</main>

	<footer class="foot">
		<p class="mark"><Wordmark size="s" label="betlab" /></p>
		<p class="aff">{lab.fullName} · {lab.school}, {lab.university}</p>
		<!-- the menu's pages do not exist in the spike; these targets keep its fragment links valid -->
		<div class="anchors" aria-hidden="true">
			{#each anchorIds as id (id)}
				<span {id}></span>
			{/each}
		</div>
	</footer>
</div>

<style>
	.page {
		--cream: #f5f1e8;
		--ink: #141412;
		--night: #0b0e14;
		--warm: #e0a25e;
		--ease: cubic-bezier(0.4, 0.25, 0.2, 1);
		--display: 'Onest Variable', system-ui, sans-serif;
		--mono: 'Red Hat Mono Variable', ui-monospace, monospace;
		background: var(--night);
		color: var(--cream);
		font: 400 16px/24px var(--display);
	}
	:global(html),
	:global(body) {
		margin: 0;
		background: #0b0e14;
	}

	/* 100 + T.end (4.2) screens */
	.pin {
		position: relative;
		height: 520svh;
	}
	.sticky {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		isolation: isolate;
	}
	.scrim {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to top, rgba(6, 8, 12, 0.55) 0%, rgba(6, 8, 12, 0.2) 22%, rgba(6, 8, 12, 0) 40%),
			linear-gradient(to bottom, rgba(6, 8, 12, 0.28) 0%, rgba(6, 8, 12, 0) 15%);
	}

	.opening {
		position: absolute;
		left: 50%;
		bottom: 88px;
		transform: translateX(-50%);
		width: min(1100px, calc(100% - 32px));
		margin: 0;
		text-align: center;
		font: 500 52px/1 var(--display);
		letter-spacing: -0.028em;
		text-wrap: balance;
		text-shadow: 0 2px 28px rgba(6, 8, 12, 0.35);
		animation: rise 0.9s var(--ease) 0.25s backwards;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translate(-50%, 12px);
		}
	}
	.hint {
		position: absolute;
		left: 50%;
		bottom: 46px;
		transform: translateX(-50%);
		margin: 0;
		font: 400 13px/1 var(--mono);
		letter-spacing: 0.04em;
		color: rgba(245, 241, 232, 0.86);
	}
	.paren {
		color: var(--warm);
	}

	.scene {
		position: absolute;
		left: max(32px, 5vw);
		bottom: 72px;
		margin: 0;
		max-width: 19ch;
		font: 500 34px/1.12 var(--display);
		letter-spacing: -0.022em;
		text-wrap: balance;
		text-shadow: 0 2px 24px rgba(6, 8, 12, 0.55);
		pointer-events: none;
		will-change: opacity, transform;
	}
	.n {
		display: block;
		margin-bottom: 14px;
		font: 400 12px/1 var(--mono);
		letter-spacing: 0.06em;
		color: var(--warm);
	}

	.end {
		position: absolute;
		left: 50%;
		top: 60%;
		transform: translateX(-50%);
		width: min(720px, calc(100% - 32px));
		text-align: center;
		pointer-events: none;
	}
	.end.on {
		pointer-events: auto;
	}
	.end-line {
		margin: 0 0 28px;
		font: 500 32px/1.12 var(--display);
		letter-spacing: -0.022em;
		text-wrap: balance;
		text-shadow: 0 2px 24px rgba(6, 8, 12, 0.6);
	}
	.doors {
		display: flex;
		justify-content: center;
		gap: 12px;
	}
	.door {
		display: inline-flex;
		align-items: center;
		height: 44px;
		padding: 0 28px;
		border-radius: 22px;
		font: 500 16px/1 var(--display);
		text-decoration: none;
		color: var(--cream);
		background: rgba(255, 255, 255, 0.1);
		border: 1px solid rgba(245, 241, 232, 0.24);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		transition:
			background-color 0.3s var(--ease),
			transform 0.3s var(--ease);
	}
	.door.primary {
		background: var(--cream);
		color: var(--ink);
		border-color: var(--cream);
		box-shadow: 0 6px 30px rgba(224, 162, 94, 0.22);
	}
	.door:hover {
		transform: translateY(-1px);
	}
	.door:focus-visible {
		outline: 2px solid var(--cream);
		outline-offset: 4px;
	}

	.stock {
		position: absolute;
		right: 12px;
		bottom: 10px;
		margin: 0;
		font: 400 10.5px/1.2 var(--mono);
		color: rgba(245, 241, 232, 0.72);
	}

	.foot {
		position: relative;
		padding: 40px max(16px, 5vw) 64px;
		border-top: 1px solid rgba(245, 241, 232, 0.12);
		display: flex;
		flex-wrap: wrap;
		gap: 8px 24px;
		align-items: baseline;
	}
	.foot .mark {
		display: flex;
		align-items: flex-start;
		height: 20px;
		margin: 0;
	}
	.foot .mark :global(svg) {
		height: var(--wordmark-s);
		/* a hair below the old line's baseline, so the footer keeps its height in both engines */
		margin-top: 0.3px;
	}
	/* the logo is wider than the old word; where the line is tight it takes the gap, so the address
	   wraps at the width it always did */
	@media (min-width: 700px) and (max-width: 800px) {
		.foot .mark {
			margin-right: -10.3px;
		}
	}
	.aff {
		margin: 0;
		font: 400 12px/1.5 var(--mono);
		color: rgba(245, 241, 232, 0.7);
	}
	.anchors {
		height: 0;
		overflow: hidden;
	}

	@media (max-width: 640px) {
		.opening {
			bottom: 80px;
			font-size: clamp(32px, 9.4vw, 42px);
			line-height: 1.02;
		}
		.hint {
			bottom: 44px;
			font-size: 12px;
		}
		.scene {
			left: 16px;
			right: 16px;
			bottom: 56px;
			max-width: none;
			font-size: 26px;
		}
		.end {
			top: 58%;
		}
		.end-line {
			font-size: 26px;
		}
		.stock {
			font-size: 9.5px;
			max-width: 56%;
			text-align: right;
		}
	}

	/* reduced motion: the photograph, the opening line; then the lines and doors in order */
	.reduced .pin {
		height: auto;
	}
	.reduced .sticky {
		position: relative;
		height: 100svh;
	}
	.reduced .end {
		display: none;
	}
	.still-lines {
		padding: 96px max(16px, 5vw) 40px;
		display: grid;
		gap: 40px;
	}
	.doors.still {
		justify-content: flex-start;
	}
	.scene-static {
		margin: 0;
		max-width: 22ch;
		font: 500 30px/1.15 var(--display);
		letter-spacing: -0.02em;
	}
	@media (prefers-reduced-motion: reduce) {
		.opening {
			animation: none;
		}
	}
</style>
