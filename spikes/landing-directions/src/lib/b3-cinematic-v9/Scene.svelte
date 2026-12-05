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
		panelCompact = false,
		shade = 'left',
		hold = clip.duration / 2,
		precise = false,
		clear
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
		/** The readout is a few words, not a box: upper left on the caption's line, kept on phones too. */
		panelCompact?: boolean;
		shade?: 'left' | 'low';
		/** Loop time of the poster frame (the reduced-motion still). */
		hold?: number;
		/**
		 * Read the footage time of the frame on screen (requestVideoFrameCallback where available) and
		 * report 0 while the start still is what shows. For drawings traced frame by frame.
		 */
		precise?: boolean;
		/**
		 * Something in the picture that has to stay clear of the line (the word at the foot of a
		 * drawing, two short rows): its right edge and its middle as fractions across and down the
		 * clip, and how far it reaches to the left of that edge (px). The film sits at a fixed share of the stage's height
		 * while the caption keeps its size, so in a short window it would slide onto the line: where
		 * it would also stand over the line's width, the film is raised by what is missing. Where that
		 * uncovers a strip at the bottom, the strip is closed with the scene's dark.
		 */
		clear?: { x: number; y: number; reach: number };
	} = $props();

	const PIN = 0.6; // pinned range in screens (section height 160vh − one viewport)
	let s = $state<ScrollState>({ enter: 0, p: 0, exit: 0 });
	let video: HTMLVideoElement | undefined = $state();
	/** True once the film has faded in over its start still. */
	let playing = $state(false);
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
	class:raise={clear !== undefined}
	style:--ar={clip.w / clip.h}
	style:--cx={clear?.x}
	style:--cy={clear?.y}
	style:--reach={clear ? `${clear.reach}px` : undefined}
>
	<div class="stage" {@attach tick}>
		<div class="card">
			<div class="film">
				<Clip {clip} bind:video bind:playing>{@render overlay(frame)}</Clip>
			</div>
			{#if clear !== undefined}
				<div class="lift" aria-hidden="true"></div>
			{/if}
			<div class="shade {shade}" aria-hidden="true"></div>
		</div>

		{#if panel}
			<div class="panel {panelSide}" class:compact={panelCompact}>{@render panel(frame)}</div>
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
		</div>
	</div>
</section>

<style>
	.scene {
		--fx: var(--fx-desk);
		--lift: 0px;
		--gap: 0px;
		/* From the stage's foot up to where the thing's middle has to be: the rail and the line
		   (144px), air (about 16px at the nearest frame), half the thing's height (the eyebrow is
		   short and stands to the left of it). */
		--room: 176px;
		/* How far across the stage the line runs: its left, its width, a word's space. */
		--line-end: 688px;
		position: relative;
		height: 160vh;
	}
	/* The film fills the stage (covering; centred up and down, --fx across), so the thing's middle
	   sits at stage / 2 + (cy − 0.5) · film height and its left edge at --left. --below is how far
	   that is under where it has to be; the film is raised by that, but only as far as the thing
	   stands over the line's width (twice the overlap, so the raise comes in without a jump as a
	   window narrows). --gap is what of the raise the film cannot cover with what it has below the
	   stage. Lengths of the viewport, not of a container: the words inside the film read the same
	   --lift. */
	.scene.raise {
		--sh: max(100svh, 560px);
		--film-h: max(var(--sh), calc(100vw / var(--ar)));
		--film-w: max(100vw, calc(var(--sh) * var(--ar)));
		--left: calc((100vw - var(--film-w)) * var(--fx) + var(--film-w) * var(--cx) - var(--reach));
		--below: max(0px, calc(var(--film-h) * (var(--cy) - 0.5) - var(--sh) * 0.5 + var(--room)));
		--lift: min(var(--below), max(0px, calc((var(--line-end) - var(--left)) * 2)));
		--gap: max(0px, calc(var(--lift) - (var(--film-h) - var(--sh)) * 0.5));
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
		transform: translateY(calc(-1 * var(--lift))) scale(calc(1.04 - var(--dock) * 0.04));
		transform-origin: 50% 60%;
	}
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	/* Closes the strip under a raised film: the scene's dark up to the film's edge, then fading.
	   Nothing where there is no gap (every stop at 0). */
	.lift {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: calc(var(--gap) * 3.5);
		background: linear-gradient(0deg, #080b0b 0, #080b0b calc(var(--gap) * 1.15), rgba(8, 11, 11, 0) 100%);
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
	.panel.compact {
		top: 108px;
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

	/* Bottom rail: index · ruler (fills with the drawing), on one 12px baseline. */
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

	@media (max-width: 1100px) {
		.scene {
			--line-end: 616px;
		}
		.panel.compact,
		.caption,
		.ruler {
			left: 48px;
		}
	}
	@media (max-width: 700px) {
		.scene {
			--fx: var(--fx-phone);
			/* The line fills the width in two rows, closer to the foot, and the eyebrow stands under
			   the thing as well: the room is counted to the eyebrow's top (157px). */
			--room: 187px;
			--line-end: 200vw;
			height: 160svh;
		}
		.panel {
			display: none;
		}
		.panel.compact {
			display: block;
			top: 100px;
			left: 16px;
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
