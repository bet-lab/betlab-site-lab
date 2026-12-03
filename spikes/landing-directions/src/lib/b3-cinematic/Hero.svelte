<script lang="ts">
	// Opening scene: a drone moves in over a downtown. Two HUD labels are pinned to towers with point
	// tracks (they ride the footage as the camera advances), and one thin arc ties two buildings
	// together — the instrument language of the whole page in one frame. As the page scrolls, the
	// film shrinks into an 80px media card while the white chapter rises (round-1 B behaviour).
	import type { Attachment } from 'svelte/attachments';
	import Clip from './Clip.svelte';
	import Leader from './Leader.svelte';
	import NewsCard from './NewsCard.svelte';
	import { clips } from './media.js';
	import { cityTracks as tracks, TRACK_STEP } from './track.js';
	import { clamp01, reducedQuery } from './motion.js';

	const clip = clips.city;
	const HOLD = 4; // loop time of the poster frame
	const LABEL_IN = [0.4, 2.2] as const; // label windows in loop time
	const LABEL_OUT = 7.7;

	let video: HTMLVideoElement | undefined = $state();
	let u = $state(HOLD); // loop time the HUD is drawn for
	let p = $state(0); // film-to-card shrink, 0..1 over the first 0.6 screen
	let reduced = $state(false);

	type Pt = readonly [number, number];
	function at(track: readonly Pt[], time: number): Pt {
		const f = Math.min(track.length - 1.001, Math.max(0, time / TRACK_STEP));
		const i = Math.floor(f);
		const k = f - i;
		const a = track[i];
		const b = track[i + 1];
		return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
	}

	const tower = $derived(at(tracks.tower, u));
	const green = $derived(at(tracks.green, u));
	const fade = $derived(reduced ? 1 : clamp01((LABEL_OUT - u) / 0.35));
	const tA = $derived(reduced ? 1 : clamp01((u - LABEL_IN[0]) / 1.6));
	const tB = $derived(reduced ? 1 : clamp01((u - LABEL_IN[1]) / 1.6));
	const arcT = $derived(reduced ? 1 : clamp01((u - 1.2) / 1.2));

	// Arc from building A to building B (what A learned travels to B), in clip pixels.
	const arc = $derived.by(() => {
		const W = clip.w;
		const H = clip.h;
		const a = [tower[0] * W, tower[1] * H];
		const b = [green[0] * W, green[1] * H];
		const c = [(a[0] + b[0]) / 2 + 60, Math.min(a[1], b[1]) - 40];
		return `M${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
	});

	const run: Attachment<HTMLElement> = (node) => {
		const rq = matchMedia(reducedQuery);
		reduced = rq.matches;
		let raf = 0;
		let onScreen = true;
		const frame = () => {
			const v = video;
			if (v && !v.paused && v.readyState >= 2) u = v.currentTime;
			else if (!reduced && !v) u = 0; // the HUD waits at the head until the film plays
			p = reduced ? 0 : clamp01(scrollY / (innerHeight * 0.6));
			raf = onScreen ? requestAnimationFrame(frame) : 0;
		};
		const io = new IntersectionObserver(([e]) => {
			onScreen = e.isIntersecting;
			if (onScreen && !raf) raf = requestAnimationFrame(frame);
		});
		io.observe(node);
		const onReduced = () => {
			reduced = rq.matches;
			if (reduced) u = HOLD;
		};
		rq.addEventListener('change', onReduced);
		if (reduced) u = HOLD;
		else u = 0;
		raf = requestAnimationFrame(frame);
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			rq.removeEventListener('change', onReduced);
		};
	};
</script>

<section class="hero" style:--p={p} aria-labelledby="b3-hero-title" {@attach run}>
	<div class="card-stage">
		<div class="film">
			<Clip {clip} eager bind:video>
				<svg class="arc" viewBox="0 0 {clip.w} {clip.h}" preserveAspectRatio="none" aria-hidden="true">
					<path d={arc} pathLength="1" style:stroke-dashoffset={1 - arcT} style:opacity={fade} />
				</svg>
				<div class="hud" style:opacity={fade}>
					<Leader
						x={tower[0]}
						y={tower[1]}
						dir="up-left"
						run={56}
						rise={44}
						name="Bldg A · office tower"
						value="Next 6 h · 412 ± 38 kW"
						t={tA}
					/>
					<div class="wide">
						<Leader
							x={green[0]}
							y={green[1]}
							dir="down-left"
							run={36}
							rise={56}
							name="Bldg B · learns from A"
							value="Forecast error −31 %"
							t={tB}
						/>
					</div>
				</div>
			</Clip>
			<div class="shade" aria-hidden="true"></div>
			<div class="grain" aria-hidden="true"></div>
			<div class="whiteout" aria-hidden="true"></div>
		</div>
	</div>

	<div class="hero-ui">
		<div class="hero-copy">
			<h1 id="b3-hero-title">Reading the energy of buildings and cities</h1>
			<a class="hero-button" href="#research">Discover our research</a>
		</div>
		<div class="news">
			<NewsCard />
		</div>
	</div>

	<p class="credit">
		<a href={clip.credit.page} target="_blank" rel="noopener noreferrer"
			><span>Temporary stock footage</span>
			<span>{clip.credit.author}, {clip.credit.license} ↗</span></a
		>
		<span class="hud-note">Annotations illustrative</span>
	</p>
	<p class="sr-only">
		Background film (temporary stock footage): a drone moves in over a downtown of towers. Two
		small labels follow two buildings with illustrative forecast values, and a thin arc runs from
		the first building to the second: what one building's model learned, passed on.
	</p>
</section>

<style>
	.hero {
		position: relative;
		height: 100vh;
		height: 100svh;
		min-height: 600px;
		color: #fff;
	}
	/* The film shrinks into a rounded media card: 8px gutters, 80px corners. */
	.card-stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
		clip-path: inset(
			0 calc(var(--p) * 8px) calc(var(--p) * 8px) calc(var(--p) * 8px) round calc(var(--p) * 80px)
		);
		background: var(--b-night);
	}
	.film {
		--fx: 0.5;
		position: absolute;
		inset: 0;
		transform: scale(calc(1 + var(--p) * 0.04));
		transform-origin: 50% 40%;
	}

	.arc {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.arc path {
		fill: none;
		stroke: rgba(255, 255, 255, 0.82);
		stroke-width: 1;
		stroke-dasharray: 1;
		filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.5));
	}
	.hud {
		position: absolute;
		inset: 0;
	}
	.wide {
		display: contents;
	}

	.shade {
		position: absolute;
		inset: 0;
		background:
			radial-gradient(60% 40% at 0% 0%, rgba(8, 11, 11, 0.45) 0%, rgba(8, 11, 11, 0) 100%),
			linear-gradient(180deg, rgba(8, 11, 11, 0.5) 0%, rgba(8, 11, 11, 0.12) 18%, rgba(8, 11, 11, 0) 30%),
			radial-gradient(120% 80% at 8% 100%, rgba(8, 11, 11, 0.6) 0%, rgba(8, 11, 11, 0) 60%),
			linear-gradient(0deg, rgba(8, 11, 11, 0.6) 0%, rgba(8, 11, 11, 0.2) 40%, rgba(8, 11, 11, 0.04) 70%);
		pointer-events: none;
	}
	.grain {
		position: absolute;
		inset: -60px;
		background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.4 -0.2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
		background-size: 220px 220px;
		opacity: 0.14;
		mix-blend-mode: overlay;
		pointer-events: none;
		animation: grain 0.9s steps(6) infinite;
	}
	@keyframes grain {
		0% {
			transform: translate3d(0, 0, 0);
		}
		20% {
			transform: translate3d(-23px, 14px, 0);
		}
		40% {
			transform: translate3d(17px, -31px, 0);
		}
		60% {
			transform: translate3d(-9px, 27px, 0);
		}
		80% {
			transform: translate3d(29px, 9px, 0);
		}
		100% {
			transform: translate3d(-14px, -18px, 0);
		}
	}
	.whiteout {
		position: absolute;
		inset: 0;
		background: #fff;
		pointer-events: none;
		animation: veil 1.25s cubic-bezier(0.3, 0.6, 0.2, 1) 0.1s both;
	}
	@keyframes veil {
		from {
			opacity: 0.94;
		}
		to {
			opacity: 0;
			visibility: hidden;
		}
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
	.hero-copy {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		opacity: calc(1 - min(1, max(0, (var(--p) - 0.4) / 0.4)));
		transform: translateY(calc(var(--p) * -16px));
	}
	h1 {
		max-width: 560px;
		margin: 0;
		font: 300 52px/1 var(--b-sans);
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
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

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
	@media (prefers-reduced-motion: reduce) {
		.whiteout {
			display: none;
		}
		.grain {
			animation: none;
		}
		.film {
			transform: none;
		}
	}

	@media (max-width: 1100px) {
		.hero-ui {
			left: 48px;
		}
	}
	@media (max-width: 700px) {
		.hero {
			min-height: 560px;
		}
		.hero-ui {
			left: 16px;
			right: 16px;
			bottom: calc(52px + var(--p) * 14px);
			flex-direction: column;
			align-items: stretch;
			gap: 24px;
		}
		h1 {
			font-size: 36px;
			max-width: 340px;
		}
		.hero-button {
			margin-top: 28px;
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
		.wide {
			display: none;
		}
		/* Phone: keep building A and its label in the portrait crop. */
		.film {
			--fx: 0.72;
		}
		.shade {
			background:
				linear-gradient(180deg, rgba(8, 11, 11, 0.62) 0%, rgba(8, 11, 11, 0.28) 12%, rgba(8, 11, 11, 0) 26%),
				linear-gradient(0deg, rgba(8, 11, 11, 0.78) 0%, rgba(8, 11, 11, 0.5) 40%, rgba(8, 11, 11, 0.08) 62%, rgba(8, 11, 11, 0) 74%);
		}
	}
</style>
