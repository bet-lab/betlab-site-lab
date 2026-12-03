<script lang="ts">
	// One scene: a footage card docks to full bleed as it arrives, then its instrument drawing (the
	// `overlay` snippet, drawn in clip pixels) locks onto the footage with scroll while the film keeps
	// playing. One line lower left, an index and a hairline ruler along the bottom, nothing else.
	// Under reduced motion nothing is pinned and the drawing is complete.
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import Clip from './Clip.svelte';
	import { reducedQuery, scrollState, seg, type Frame, type ScrollState } from './motion.js';
	import type { Clip as ClipT } from './media.js';

	let {
		id,
		n,
		of,
		kicker,
		line,
		clip,
		fx = 0.5,
		fxPhone = fx,
		overlay,
		panel,
		panelSide = 'right',
		shade = 'left',
		hold = clip.duration / 2
	}: {
		id: string;
		n: number;
		of: number;
		/** Small mono label above the line (a verb, not a topic title). */
		kicker: string;
		line: string;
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
	} = $props();

	const PIN = 0.6; // pinned range in screens (section height 160vh − one viewport)
	let s = $state<ScrollState>({ enter: 0, p: 0, exit: 0 });
	let video: HTMLVideoElement | undefined = $state();
	let t = $state(0);
	let clock = $state(0);
	/** Drawing progress: starts as the card docks, completes ~0.1 screen before the pin releases. */
	const draw = $derived(Math.min(1, Math.max(0, (s.enter + PIN * s.p - 0.72) / 0.78)));
	const frame = $derived<Frame>({ p: draw, t, clock });

	/** Footage time and a free clock, ticking only while the scene is on screen. */
	const tick: Attachment<HTMLElement> = (node) => {
		const rq = matchMedia(reducedQuery);
		let raf = 0;
		const t0 = performance.now();
		const loop = () => {
			clock = (performance.now() - t0) / 1000;
			const v = video;
			if (rq.matches) t = hold;
			else if (v && v.readyState >= 2) t = v.currentTime;
			raf = requestAnimationFrame(loop);
		};
		if (rq.matches) t = hold;
		const io = new IntersectionObserver(([e]) => {
			cancelAnimationFrame(raf);
			raf = e.isIntersecting && !rq.matches ? requestAnimationFrame(loop) : 0;
		});
		io.observe(node);
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
		};
	};
	const dock = $derived(seg(s.enter, 0.5, 1));
	const cap = $derived(seg(s.enter, 0.62, 1));
	const ticks = Array.from({ length: 41 }, (_, i) => i);
</script>

<section
	class="scene"
	{id}
	aria-labelledby="{id}-title"
	data-tone="dark"
	{@attach scrollState((v) => (s = v))}
	style:--dock={dock}
	style:--fx-desk={fx}
	style:--fx-phone={fxPhone}
>
	<div class="stage" {@attach tick}>
		<div class="card">
			<div class="film">
				<Clip {clip} bind:video>{@render overlay(frame)}</Clip>
			</div>
			<div class="shade {shade}" aria-hidden="true"></div>
		</div>

		{#if panel}
			<div class="panel {panelSide}">{@render panel(frame)}</div>
		{/if}

		<div class="caption" style:--cap={cap}>
			<p class="eyebrow"><i aria-hidden="true"></i>{kicker}</p>
			<h2 id="{id}-title">{line}</h2>
		</div>

		<div class="ruler" aria-hidden="true" style:--cap={cap}>
			<span class="idx">{String(n).padStart(2, '0')} / {String(of).padStart(2, '0')}</span>
			<span class="ticks">
				{#each ticks as i (i)}
					<i class:major={i % 10 === 0} class:on={i / 40 <= draw + 0.001}></i>
				{/each}
			</span>
			<a class="credit" href={clip.credit.page} target="_blank" rel="noopener noreferrer" tabindex="-1"
				>Temporary stock · {clip.credit.author} · annotations illustrative</a
			>
		</div>
	</div>
</section>

<style>
	.scene {
		--fx: var(--fx-desk);
		position: relative;
		height: 160vh;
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
	/* Arrives as an inset rounded card and docks to full bleed over the last half screen. */
	.card {
		position: absolute;
		inset: 0;
		overflow: hidden;
		clip-path: inset(
			calc((1 - var(--dock)) * 8px) calc((1 - var(--dock)) * 8px) 0 calc((1 - var(--dock)) * 8px)
				round calc((1 - var(--dock)) * 48px)
		);
		background: #000;
	}
	.film {
		position: absolute;
		inset: 0;
		transform: scale(calc(1.04 - var(--dock) * 0.04));
		transform-origin: 50% 60%;
	}
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.shade.left {
		background:
			linear-gradient(180deg, rgba(8, 11, 11, 0.42) 0%, rgba(8, 11, 11, 0) 22%),
			radial-gradient(70% 60% at 0% 100%, rgba(8, 11, 11, 0.7) 0%, rgba(8, 11, 11, 0) 70%),
			linear-gradient(0deg, rgba(8, 11, 11, 0.5) 0%, rgba(8, 11, 11, 0) 30%);
	}
	.shade.low {
		background:
			linear-gradient(180deg, rgba(8, 11, 11, 0.36) 0%, rgba(8, 11, 11, 0) 20%),
			linear-gradient(0deg, rgba(8, 11, 11, 0.66) 0%, rgba(8, 11, 11, 0.22) 26%, rgba(8, 11, 11, 0) 42%);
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
		bottom: 104px;
		z-index: 2;
		max-width: 560px;
		opacity: var(--cap);
		transform: translateY(calc((1 - var(--cap)) * 16px));
	}
	.eyebrow {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font: 400 11px/1 var(--b-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgba(255, 255, 255, 0.82);
	}
	.eyebrow i {
		width: 6px;
		height: 6px;
		background: currentColor;
	}
	h2 {
		margin: 16px 0 0;
		font: 300 36px/1.1 var(--b-sans);
		letter-spacing: -0.005em;
		text-wrap: balance;
		text-shadow: 0 1px 20px rgba(0, 0, 0, 0.25);
	}

	/* Bottom rail: index · ruler (fills with the drawing) · credit, on one 12px baseline. */
	.ruler {
		position: absolute;
		left: 120px;
		right: 36px;
		bottom: 40px;
		z-index: 2;
		display: flex;
		align-items: flex-end;
		gap: 16px;
		opacity: var(--cap);
		font: 400 10.5px/1 var(--b-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.idx {
		color: #fff;
		min-width: 4.5em;
	}
	.ticks {
		display: flex;
		align-items: flex-end;
		gap: 5px;
		height: 10px;
	}
	.ticks i {
		width: 1px;
		height: 5px;
		background: rgba(255, 255, 255, 0.3);
		transition: background-color 0.2s;
	}
	.ticks i.major {
		height: 10px;
	}
	.ticks i.on {
		background: #fff;
	}
	.credit {
		margin-left: auto;
		color: rgba(255, 255, 255, 0.72);
		text-decoration: none;
	}
	.credit:hover {
		color: #fff;
	}

	@media (max-width: 1100px) {
		.caption,
		.ruler {
			left: 48px;
		}
	}
	@media (max-width: 700px) {
		.scene {
			--fx: var(--fx-phone);
			height: 160svh;
		}
		.panel {
			display: none;
		}
		.shade.left,
		.shade.low {
			background:
				linear-gradient(180deg, rgba(8, 11, 11, 0.5) 0%, rgba(8, 11, 11, 0) 16%),
				linear-gradient(0deg, rgba(8, 11, 11, 0.8) 0%, rgba(8, 11, 11, 0.5) 24%, rgba(8, 11, 11, 0) 42%);
		}
		.caption {
			left: 16px;
			right: 16px;
			bottom: 72px;
		}
		h2 {
			margin-top: 12px;
			font-size: 28px;
		}
		.ruler {
			left: 16px;
			right: 16px;
			bottom: 24px;
			flex-wrap: wrap;
			row-gap: 10px;
		}
		.ticks {
			gap: 3px;
		}
		.credit {
			flex-basis: 100%;
			margin-left: 0;
			font-size: 9px;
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
