<script lang="ts">
	// Direction B — cinematic industrial film (primary reference T1 Energy, borrow from Anduril).
	// First screen: full-bleed documentary footage of a geothermal borehole being drilled, a light
	// low-left headline with one glass action, the newest real paper on a glass card at lower right.
	// Scrolling shrinks the film into an 80px rounded card while the white narrative chapter rises.
	import '@fontsource-variable/public-sans/wght.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Header from '#lib/b-cinematic/Header.svelte';
	import Film from '#lib/b-cinematic/Film.svelte';
	import NewsCard from '#lib/b-cinematic/NewsCard.svelte';
	import Narrative from '#lib/b-cinematic/Narrative.svelte';
	import IndexFooter from '#lib/b-cinematic/IndexFooter.svelte';
	import { film } from '#lib/b-cinematic/film.js';

	/** Scroll progress of the film-to-card shrink, 0..1 over the first 0.6 screen. */
	let p = $state(0);
	/** Header sits over the white chapter (wordmark switches to ink). */
	let onLight = $state(false);

	onMount(() => {
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		let raf = 0;
		const update = () => {
			raf = 0;
			const vh = innerHeight;
			p = rq.matches ? 0 : Math.min(1, Math.max(0, scrollY / (vh * 0.6)));
			onLight = vh - scrollY < 64;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		rq.addEventListener('change', onScroll);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			rq.removeEventListener('change', onScroll);
		};
	});
</script>

<svelte:head>
	<title>betlab · B — cinematic industrial film</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — direction study B."
	/>
	<link rel="icon" href="data:," />
	<link
		rel="preload"
		as="image"
		href="media/hero-desktop-start.webp"
		media="(min-aspect-ratio: 4/5) and (prefers-reduced-motion: no-preference)"
	/>
	<link
		rel="preload"
		as="image"
		href="media/hero-mobile-start.webp"
		media="(max-aspect-ratio: 4/5) and (prefers-reduced-motion: no-preference)"
	/>
</svelte:head>

<div class="b-root" id="top">
	<a class="skip" href="#research">Skip to content</a>
	<Header {onLight} />

	<main>
		<section class="hero" style:--p={p} aria-labelledby="b-hero-title">
			<div class="card-stage">
				<Film />
			</div>

			<div class="hero-ui">
				<div class="hero-copy">
					<h1 id="b-hero-title">Building energy research, from the ground up</h1>
					<a class="hero-button" href="#research">Discover our research</a>
				</div>
				<div class="news">
					<NewsCard />
				</div>
			</div>

			<p class="credit">
				<a href={film.credit.page} target="_blank" rel="noopener noreferrer"
					><span>Temporary stock footage</span>
					<span>{film.credit.author}, {film.credit.license} ↗</span></a
				>
				<span class="hud-note">HUD values illustrative</span>
			</p>
		</section>

		<Narrative />
	</main>
	<IndexFooter />

	<SpikeBadge label="B" note="임시 스톡 영상 · HUD 수치는 설명용 가짜" />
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
		/* Lock says rgba(20,20,22,.5); .58 keeps white 14px text ≥ 4.5:1 even over the white rig. */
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

	/* ── First screen ─────────────────────────────────────────────── */
	.hero {
		position: relative;
		height: 100vh;
		height: 100svh;
		min-height: 600px;
		color: #fff;
	}
	/* The film shrinks into a rounded media card: 8px gutters, 80px corners (T1 media panel). */
	.card-stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
		clip-path: inset(
			0 calc(var(--p) * 8px) calc(var(--p) * 8px) calc(var(--p) * 8px) round calc(var(--p) * 80px)
		);
		background: var(--b-night);
	}

	.hero-ui {
		position: absolute;
		left: 120px;
		right: 36px;
		bottom: 96px;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 48px;
		z-index: 2;
	}
	/* As the film shrinks, the promise steps back so it never runs under the fixed header. */
	.hero-copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		opacity: calc(1 - min(1, max(0, (var(--p) - 0.4) / 0.4)));
		transform: translateY(calc(var(--p) * -16px));
	}
	h1 {
		max-width: 520px;
		margin: 0;
		font: 300 52px/1 var(--b-sans);
		letter-spacing: normal;
		text-wrap: balance;
		text-shadow: 0 1px 24px rgba(0, 0, 0, 0.18);
	}
	.hero-button {
		margin-top: 48px;
		display: inline-flex;
		align-items: center;
		padding: 17.5px 22.4px;
		border-radius: 16px;
		background: var(--b-glass);
		-webkit-backdrop-filter: blur(50px);
		backdrop-filter: blur(50px);
		color: #fff;
		font: 400 14px/1 var(--b-sans);
		text-decoration: none;
		transition:
			background-color 0.25s,
			color 0.25s,
			transform 0.25s;
	}
	.hero-button:hover {
		background: #fff;
		color: var(--b-night);
		transform: scale(0.985);
	}
	.hero-button:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
	}

	.credit {
		position: absolute;
		right: 36px;
		bottom: 40px;
		z-index: 2;
		margin: 0;
		display: flex;
		gap: 8px;
		font: 400 10.5px/1.3 var(--b-mono);
		letter-spacing: 0.02em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.8);
	}
	.credit a {
		display: flex;
		gap: 0.6em;
		color: inherit;
		text-decoration: none;
	}
	.credit a span + span::before,
	.hud-note::before {
		content: '· ';
	}
	.credit a:hover {
		color: #fff;
	}
	.credit a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 2px;
	}

	/* Intro: copy settles in as the white veil lifts. */
	@media (prefers-reduced-motion: no-preference) {
		h1,
		.hero-button,
		.news,
		.credit {
			animation: rise 0.9s cubic-bezier(0.2, 0.7, 0.1, 1) both;
		}
		h1 {
			animation-delay: 0.9s;
		}
		.hero-button {
			animation-delay: 1.05s;
		}
		.news {
			animation-delay: 1.2s;
		}
		.credit {
			animation-delay: 1.5s;
		}
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}

	@media (max-width: 1100px) {
		.hero-ui {
			left: 48px;
		}
	}

	/* Phone: the headline stays anchored low over the film; the story card moves under the button. */
	@media (max-width: 700px) {
		.hero {
			min-height: 560px;
		}
		.hero-ui {
			left: 16px;
			right: 16px;
			bottom: 40px;
			flex-direction: column;
			align-items: stretch;
			gap: 24px;
		}
		h1 {
			font-size: 38px;
			max-width: 340px;
		}
		.hero-button {
			margin-top: 28px;
		}
		/* Credit and card step inward as the corners round, so white type never meets the page. */
		.hero-ui {
			bottom: calc(52px + var(--p) * 14px);
		}
		.credit {
			right: calc(16px + var(--p) * 30px);
			bottom: calc(12px + var(--p) * 16px);
			font-size: 9.5px;
			text-align: right;
		}
		.credit a {
			flex-direction: column;
			gap: 1px;
		}
		.credit a span + span::before {
			content: none;
		}
		.hud-note {
			display: none;
		}
	}
</style>
