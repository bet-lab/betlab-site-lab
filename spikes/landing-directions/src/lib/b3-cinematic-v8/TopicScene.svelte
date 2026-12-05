<script lang="ts">
	// One research theme as a pinned scene: a footage card docks to full bleed as it arrives, then the
	// theme's instrument drawing (the `overlay` snippet, drawn in clip pixels) builds up with scroll
	// while the film keeps playing. Caption lower left, the theme's real paper lower right, a hairline
	// progress ruler along the bottom. Under reduced motion nothing is pinned and the drawing is complete.
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Clip from './Clip.svelte';
	import { reducedQuery, scrollState, seg, type Frame, type ScrollState } from './motion.js';
	import type { Clip as ClipT } from './media.js';
	import type { Paper } from '#lib/content.js';

	let {
		id,
		n,
		title,
		line,
		paper,
		clip,
		fx = 0.5,
		fxPhone = fx,
		overlay,
		panel,
		panelSide = 'right',
		shade = 'left',
		hold = clip.duration / 2,
		precise = false,
		liftPhone = 0
	}: {
		id: string;
		n: number;
		title: string;
		line: string;
		paper: Paper;
		clip: ClipT;
		fx?: number;
		fxPhone?: number;
		overlay: Snippet<[Frame]>;
		/** Optional readout, placed upper right in viewport space (hidden on phones). */
		panel?: Snippet<[Frame]>;
		panelSide?: 'left' | 'right';
		shade?: 'left' | 'low';
		/** Loop time of the poster frame (the reduced-motion still). */
		hold?: number;
		/**
		 * Read the footage time of the frame on screen (requestVideoFrameCallback where available) and
		 * report 0 while the start still is what shows. For overlays traced frame by frame.
		 */
		precise?: boolean;
		/**
		 * Phones only: raise the film by this many px (the drawing's foot would sit under the caption).
		 * The strip it uncovers at the bottom is closed with the scene's dark.
		 */
		liftPhone?: number;
	} = $props();

	const PIN = 0.8; // pinned range in screens (section height 180vh − one viewport)
	let s = $state<ScrollState>({ enter: 0, p: 0, exit: 0 });
	let video: HTMLVideoElement | undefined = $state();
	/** True once the film has faded in over its start still. */
	let playing = $state(false);
	let t = $state(0);
	let clock = $state(0);
	/** Drawing progress: starts while the card docks, completes ~0.15 screen before the pin releases. */
	const draw = $derived(Math.min(1, Math.max(0, (s.enter + PIN * s.p - 0.75) / 0.9)));
	const frame = $derived<Frame>({ p: draw, t, clock });

	/** Footage time and a free clock, ticking only while the scene is on screen. */
	const tick: Attachment<HTMLElement> = (node) => {
		const rq = matchMedia(reducedQuery);
		let raf = 0;
		const t0 = performance.now();
		// Precise mode: the media time of the frame actually presented, kept by a video-frame callback.
		let shown = -1;
		let vfcOn: HTMLVideoElement | undefined;
		let vfc = 0;
		const onFrame = (_now: number, meta: { mediaTime: number }) => {
			shown = meta.mediaTime;
			if (vfcOn) vfc = vfcOn.requestVideoFrameCallback(onFrame);
		};
		const follow = (v: HTMLVideoElement | undefined) => {
			if (v === vfcOn) return;
			if (vfcOn && vfc) vfcOn.cancelVideoFrameCallback(vfc);
			vfcOn = v;
			vfc = 0;
			shown = -1;
			if (v && 'requestVideoFrameCallback' in v) vfc = v.requestVideoFrameCallback(onFrame);
		};
		const loop = () => {
			clock = (performance.now() - t0) / 1000;
			const v = video;
			if (rq.matches) t = hold;
			else if (precise) {
				follow(v);
				if (!v || !playing || v.readyState < 2) t = 0;
				else t = shown >= 0 && !v.seeking ? shown : v.currentTime;
			} else if (v && v.readyState >= 2) t = v.currentTime;
			raf = requestAnimationFrame(loop);
		};
		if (rq.matches) t = hold;
		// The loop runs while the scene is on screen and motion is allowed. Both can change while the
		// other stays as it is (the motion setting switched with the scene in view), so each change
		// decides again: under reduced motion the still's time, otherwise the film's.
		let inView = false;
		const sync = () => {
			cancelAnimationFrame(raf);
			raf = 0;
			if (rq.matches) {
				// The film is taken away under reduced motion: let go of its frame callback now.
				follow(undefined);
				t = hold;
			} else if (inView) raf = requestAnimationFrame(loop);
			// Off screen nothing reads the film's time: let go of the frame callback until it is back.
			else follow(undefined);
		};
		const io = new IntersectionObserver(([e]) => {
			inView = e.isIntersecting;
			sync();
		});
		io.observe(node);
		rq.addEventListener('change', sync);
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			rq.removeEventListener('change', sync);
			follow(undefined);
		};
	};
	const dock = $derived(seg(s.enter, 0.5, 1));
	const cap = $derived(seg(s.enter, 0.62, 1));
	const href = $derived(paper.doi ? `https://doi.org/${paper.doi}` : undefined);
	const ticks = Array.from({ length: 41 }, (_, i) => i);
</script>

<section
	class="scene"
	{id}
	aria-labelledby="{id}-title"
	data-tone="dark"
	data-hg-host="stage"
	{@attach scrollState((v) => (s = v))}
	style:--dock={dock}
	style:--fx-desk={fx}
	style:--fx-phone={fxPhone}
	style:--lift="{liftPhone}px"
>
	<div class="stage" {@attach tick}>
		<div class="card">
			<div class="film">
				<Clip {clip} bind:video bind:playing>{@render overlay(frame)}</Clip>
			</div>
			{#if liftPhone}
				<div class="lift" aria-hidden="true"></div>
			{/if}
			<div class="shade {shade}" aria-hidden="true"></div>
		</div>

		{#if panel}
			<div class="words" data-hg="stage">
				<div class="panel {panelSide}">{@render panel(frame)}</div>
			</div>
		{/if}

		<div class="words" data-hg="stage">
			<div class="caption" style:--cap={cap}>
				<p class="eyebrow"><i aria-hidden="true"></i>Research {String(n).padStart(2, '0')} / 04</p>
				<h2 id="{id}-title">{title}</h2>
				<p class="line">{line}</p>
			</div>

			<div class="ruler" aria-hidden="true" style:--cap={cap}>
				<span class="ticks">
					{#each ticks as i (i)}
						<i class:major={i % 10 === 0} class:on={i / 40 <= draw + 0.001}></i>
					{/each}
				</span>
			</div>
		</div>

		{#if href}
			<a class="paper" {href} target="_blank" rel="noopener noreferrer" style:--cap={cap} data-hg>
				<span class="eyebrow"><i aria-hidden="true"></i>Paper · {paper.venue} {paper.year}</span>
				<span class="title">{paper.title}</span>
				<span class="arrow" aria-hidden="true">↗</span>
				<span class="sr-only">(opens the DOI page in a new tab)</span>
			</a>
		{:else}
			<p class="paper" style:--cap={cap} data-hg>
				<span class="eyebrow"><i aria-hidden="true"></i>Paper · {paper.venue} {paper.year}</span>
				<span class="title">{paper.title}</span>
			</p>
		{/if}
	</div>
</section>

<style>
	.scene {
		--fx: var(--fx-desk);
		position: relative;
		height: 180vh;
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		min-height: 560px;
		overflow: hidden;
		color: #fff;
	}
	/* Arrives as an inset rounded card and docks to full bleed in the last ~0.45 screen. */
	.card {
		position: absolute;
		inset: 0;
		overflow: hidden;
		clip-path: inset(
			calc((1 - var(--dock)) * 14px) calc((1 - var(--dock)) * 14px) 0 calc((1 - var(--dock)) * 14px)
				round calc((1 - var(--dock)) * 32px)
		);
		background: #000;
	}
	.film {
		position: absolute;
		inset: 0;
		transform: scale(calc(1.05 - var(--dock) * 0.05));
		transform-origin: 50% 60%;
	}
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.lift {
		display: none;
	}
	.shade.left {
		background:
			linear-gradient(180deg, rgba(8, 11, 11, 0.42) 0%, rgba(8, 11, 11, 0) 22%),
			radial-gradient(70% 60% at 0% 100%, rgba(8, 11, 11, 0.72) 0%, rgba(8, 11, 11, 0) 70%),
			linear-gradient(0deg, rgba(8, 11, 11, 0.55) 0%, rgba(8, 11, 11, 0) 34%);
	}
	.shade.low {
		background:
			linear-gradient(180deg, rgba(8, 11, 11, 0.36) 0%, rgba(8, 11, 11, 0) 20%),
			linear-gradient(0deg, rgba(8, 11, 11, 0.7) 0%, rgba(8, 11, 11, 0.25) 26%, rgba(8, 11, 11, 0) 42%);
	}

	/* The scene's words sit on layers over the film, each one mask wide (see headGuard.ts). */
	.words {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
	}
	.words > * {
		pointer-events: auto;
	}
	.panel {
		position: absolute;
		top: 112px;
		right: 36px;
		z-index: 2;
	}
	.panel.left {
		right: auto;
		left: 120px;
	}
	.caption {
		position: absolute;
		left: 120px;
		bottom: 112px;
		z-index: 2;
		max-width: 470px;
		opacity: var(--cap);
		transform: translateY(calc((1 - var(--cap)) * 22px));
	}
	.eyebrow {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font: 400 12px/1.3 var(--b-mono);
		letter-spacing: 0.01em;
		text-transform: uppercase;
	}
	.eyebrow i {
		width: 7px;
		height: 7px;
		background: currentColor;
	}
	h2 {
		margin: 20px 0 0;
		font: 300 40px/1.05 var(--b-sans);
		text-wrap: balance;
		text-shadow: 0 1px 20px rgba(0, 0, 0, 0.25);
	}
	.line {
		margin: 18px 0 0;
		max-width: 400px;
		font: 400 16px/1.45 var(--b-sans);
		color: rgba(255, 255, 255, 0.86);
		text-shadow: 0 1px 12px rgba(0, 0, 0, 0.4);
	}

	.paper {
		position: absolute;
		right: 36px;
		bottom: 96px;
		z-index: 2;
		display: grid;
		gap: 8px;
		width: 360px;
		box-sizing: border-box;
		margin: 0;
		padding: 16px 44px 16px 18px;
		border-radius: 16px;
		background: var(--b-glass);
		-webkit-backdrop-filter: blur(25px);
		backdrop-filter: blur(25px);
		color: #fff;
		text-decoration: none;
		opacity: var(--cap);
		transform: translateY(calc((1 - var(--cap)) * 22px));
		transition: background-color 0.25s;
	}
	a.paper:hover {
		background: rgba(20, 20, 22, 0.74);
	}
	a.paper:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
	}
	.paper .title {
		font: 400 14px/1.3 var(--b-sans);
		letter-spacing: 0.01em;
	}
	.paper .eyebrow {
		font-size: 11px;
	}
	.arrow {
		position: absolute;
		top: 14px;
		right: 16px;
		font: 400 14px/1 var(--b-sans);
	}

	.ruler {
		position: absolute;
		left: 120px;
		right: 36px;
		bottom: 40px;
		z-index: 2;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
		opacity: var(--cap);
	}
	.ticks {
		display: flex;
		align-items: flex-end;
		gap: 5px;
		height: 12px;
	}
	.ticks i {
		width: 1px;
		height: 6px;
		background: rgba(255, 255, 255, 0.32);
		transition: background-color 0.2s;
	}
	.ticks i.major {
		height: 12px;
	}
	.ticks i.on {
		background: #fff;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	@media (max-width: 1100px) {
		.caption,
		.ruler {
			left: 48px;
		}
	}
	@media (max-width: 700px) {
		.scene {
			height: 180svh;
		}
		.scene {
			--fx: var(--fx-phone);
		}
		.panel {
			display: none;
		}
		.film {
			transform: translateY(calc(-1 * var(--lift))) scale(calc(1.05 - var(--dock) * 0.05));
		}
		.lift {
			display: block;
			position: absolute;
			left: 0;
			right: 0;
			bottom: 0;
			height: calc(var(--lift) + 120px);
			background: linear-gradient(0deg, #080b0b 0, #080b0b calc(var(--lift) + 8px), rgba(8, 11, 11, 0) 100%);
			pointer-events: none;
		}
		.shade.left,
		.shade.low {
			background:
				linear-gradient(180deg, rgba(8, 11, 11, 0.5) 0%, rgba(8, 11, 11, 0) 16%),
				linear-gradient(0deg, rgba(8, 11, 11, 0.86) 0%, rgba(8, 11, 11, 0.6) 30%, rgba(8, 11, 11, 0) 50%);
		}
		.caption {
			left: 16px;
			right: 16px;
			bottom: 148px;
		}
		h2 {
			margin-top: 14px;
			font-size: 30px;
		}
		.line {
			margin-top: 12px;
			font-size: 14.5px;
		}
		.paper {
			left: 16px;
			right: 16px;
			bottom: 52px;
			width: auto;
			padding: 12px 40px 12px 14px;
			gap: 4px;
		}
		.paper .title {
			font-size: 12.5px;
			display: -webkit-box;
			-webkit-line-clamp: 2;
			line-clamp: 2;
			-webkit-box-orient: vertical;
			overflow: hidden;
		}
		.ruler {
			left: 16px;
			right: 16px;
			bottom: 18px;
		}
		.ticks {
			gap: 3px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.scene {
			height: auto;
		}
		.stage {
			position: relative;
		}
	}
</style>
