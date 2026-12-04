<script lang="ts">
	// The stage: four photographs and their text. Server-rendered as a still page (every scene a plain
	// section with its photograph, readable without JS); the engine pins it and turns it into one
	// travelling camera through clouds of dots when motion is allowed and WebGL2 is there.
	import type { Attachment } from 'svelte/attachments';
	import { startDots, type Mode } from './engine.js';
	import { MOBILE_QUERY, copy, door, mediaUrl, photos } from './scenes.js';

	let mode = $state<Mode>('still');
	const run: Attachment<HTMLElement> = (el) => startDots(el, (m) => (mode = m));
	const last = photos.length - 1;
	const size = (name: string) => (name.endsWith('-m.webp') ? [1520, 2688] : name.startsWith('s1') || name.startsWith('s4') ? [2880, 1620] : [2688, 1520]);
</script>

<div class="track" class:live={mode === 'live'} {@attach run}>
	<div class="stage">
		<canvas class="gl" aria-hidden="true"></canvas>

		{#each photos as ph, i (ph.d)}
			{@const [dw, dh] = size(ph.d)}
			<section
				class="scene"
				id={i === last ? 'close' : undefined}
				data-scene={i}
				data-shape={ph.m ? 'tall' : 'wide'}
				aria-labelledby="dots-line-{i}"
			>
				<picture class="photo">
					{#if ph.m}
						<source media={MOBILE_QUERY} srcset={mediaUrl(ph.m)} width="1520" height="2688" />
					{/if}
					<img
						src={mediaUrl(ph.d)}
						width={dw}
						height={dh}
						alt={ph.alt}
						loading={i === 0 ? 'eager' : 'lazy'}
						fetchpriority={i === 0 ? 'high' : 'auto'}
						decoding="async"
					/>
				</picture>
				<div class="island">
					{#if i === 0}
						<h1 id="dots-line-{i}">{copy.opening}</h1>
						<p class="sub">{copy.sub}</p>
					{:else if i === last}
						<h2 id="dots-line-{i}">{copy.closing}</h2>
						<a class="door" data-door href="#top">{door.label}</a>
					{:else}
						<h2 id="dots-line-{i}">{copy.lines[i]}</h2>
					{/if}
				</div>
			</section>
		{/each}

		<span class="cue" aria-hidden="true"><i></i></span>
	</div>
</div>

<style>
	.track {
		position: relative;
		background: var(--bg);
	}
	.stage {
		position: relative;
	}
	.gl,
	.cue {
		display: none;
	}

	/* ── Still page (default; reduced motion; no WebGL2) ─────────────────────────────────── */
	.scene {
		position: relative;
		min-height: 100svh;
		overflow: hidden;
		background: var(--bg);
	}
	/* The still page ends on the closing scene and the footer together in one screen: the scene is
	   one screen less the footer, so the closing sentence and its link are on screen at the end. */
	.track:not(.live) [data-scene='3'] {
		/* never so short that the closing sentence and its link are cut off */
		min-height: max(calc(100svh - var(--foot, 0px)), 12.5rem);
	}
	/* The shorter frame crops the photograph: crop from the street, keep the sky the text sits on. */
	.track:not(.live) [data-scene='3'] .photo img {
		object-position: 50% 30%;
	}
	@media (orientation: portrait) and (max-width: 520px) {
		.track:not(.live) [data-scene='3'] .photo img {
			object-position: 50% 0%;
		}
	}
	.photo,
	.photo img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.photo img {
		display: block;
		object-fit: cover;
	}
	/* A soft dark band under the navigation keeps it readable over any sky. */
	.scene::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 140px;
		z-index: 2;
		background: linear-gradient(rgb(2 9 27 / 0.55), rgb(2 9 27 / 0));
		pointer-events: none;
	}
	.island {
		position: absolute;
		z-index: 3;
		color: var(--ink);
	}
	[data-scene='0'] .island {
		left: 63vw;
		right: var(--gutter);
		top: 21vh;
		max-width: 31rem;
	}
	[data-scene='1'] .island {
		left: var(--gutter);
		top: 20vh;
		max-width: min(27rem, 34vw);
	}
	[data-scene='2'] .island {
		left: 64vw;
		right: var(--gutter);
		top: 16vh;
		max-width: 27rem;
	}
	/* the closing sits in the V of sky between the two rooflines of the street */
	[data-scene='3'] .island {
		left: 27vw;
		right: var(--gutter);
		top: 15vh;
	}

	h1,
	h2 {
		margin: 0;
		font-family: var(--display);
		font-stretch: 112%;
		font-weight: 300;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(30px, 2.9vw, 44px);
		line-height: 1.1;
		letter-spacing: -0.02em;
	}
	h2 {
		font-size: clamp(24px, 2.2vw, 34px);
		line-height: 1.16;
		letter-spacing: -0.018em;
	}
	.sub {
		margin: 22px 0 0;
		max-width: 27em;
		font-size: 16px;
		line-height: 1.55;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	[data-scene='3'] h2 {
		max-width: 15em;
		font-size: clamp(28px, 2.6vw, 40px);
	}
	/* One door, set under the sentence it answers: the sentence and the door are one block. */
	.door {
		display: inline-flex;
		align-items: center;
		height: 54px;
		margin-top: 32px;
		padding: 0 30px;
		border: 1px solid rgb(242 239 230 / 0.6);
		border-radius: 999px;
		color: var(--ink);
		font-family: var(--display);
		font-stretch: 112%;
		font-size: 17px;
		font-weight: 400;
		letter-spacing: -0.01em;
		text-decoration: none;
		transition:
			background-color 0.3s cubic-bezier(0.4, 0, 0.2, 1),
			color 0.3s cubic-bezier(0.4, 0, 0.2, 1),
			border-color 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.door:hover {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--bg);
	}
	.door:active {
		border-color: var(--accent);
	}
	.door:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}

	/* ── Live stage ─────────────────────────────────────────────────────────────────────── */
	/* 1 + END screens of track: the stage stays pinned for END screens (scenes.ts). The track runs on
	   by the footer's height and the footer is pulled up over that run: past the end the stage stays
	   pinned and the footer rises over the bottom of the closing photograph, so the closing sentence
	   and its link never move (the engine leaves that run out of the scroll timeline). */
	.live {
		height: calc(6.3 * 100svh + var(--foot, 0px));
		margin-bottom: calc(-1 * var(--foot, 0px));
	}
	.live .stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		background: var(--bg);
	}
	.live .gl {
		display: block;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.45s ease;
	}
	.live .stage:global(.ready) .gl {
		opacity: 1;
	}
	.live .scene {
		position: absolute;
		inset: 0;
		min-height: 0;
		background: none;
		pointer-events: none;
	}
	.live .scene::before {
		display: none;
	}
	.live [data-scene='1'] .photo,
	.live [data-scene='2'] .photo {
		display: none;
	}
	.live .photo {
		z-index: 1;
	}
	.live [data-scene='3'] .photo {
		opacity: 0;
	}
	/* same as TOP_ANCHOR_QUERY in scenes.ts (the engine moves the cloud to match) */
	@media (orientation: portrait) and (max-width: 520px) {
		.live [data-scene='3'] .photo img {
			object-position: 50% 0%;
		}
	}
	.live .island {
		pointer-events: auto;
		will-change: opacity, transform;
	}
	.live .stage::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 130px;
		z-index: 2;
		background: linear-gradient(rgb(2 9 27 / 0.5), rgb(2 9 27 / 0));
		pointer-events: none;
	}
	.live .cue {
		display: block;
		position: absolute;
		left: 50%;
		bottom: 28px;
		z-index: 3;
		width: 1px;
		height: 44px;
		overflow: hidden;
		background: rgb(242 239 230 / 0.18);
	}
	.live .cue i {
		position: absolute;
		inset: 0;
		background: var(--ink);
		transform: translateY(-100%);
		animation: cue 2.4s cubic-bezier(0.6, 0, 0.3, 1) infinite;
	}
	@keyframes cue {
		0% {
			transform: translateY(-100%);
		}
		55%,
		100% {
			transform: translateY(100%);
		}
	}

	/* ── Phones (portrait) ──────────────────────────────────────────────────────────────── */
	@media (orientation: portrait) and (max-width: 820px) {
		[data-scene] .island {
			left: var(--gutter);
			right: var(--gutter);
			max-width: 26rem;
		}
		[data-scene='0'] .island {
			top: 12svh;
		}
		[data-scene='1'] .island,
		[data-scene='2'] .island {
			top: 13svh;
		}
		[data-scene='3'] .island {
			top: 14svh;
		}
		h1 {
			font-size: 28px;
			line-height: 1.12;
		}
		h2 {
			font-size: 24px;
		}
		[data-scene='3'] h2 {
			font-size: 28px;
		}
		.sub {
			margin-top: 16px;
			font-size: 15px;
		}
		.door {
			height: 50px;
			margin-top: 26px;
			padding: 0 24px;
			font-size: 16px;
		}
		/* Still page: the wide photographs are not stretched over a tall screen; they sit in a 4:5
		   frame under their line. */
		.track:not(.live) [data-shape='wide'] {
			display: flex;
			flex-direction: column;
			min-height: 0;
			padding: 14svh 0 56px;
		}
		.track:not(.live) [data-shape='wide'] .island {
			order: -1;
			position: relative;
			inset: auto;
			margin: 0 var(--gutter) 28px;
		}
		.track:not(.live) [data-shape='wide'] .photo {
			position: relative;
			display: block;
			aspect-ratio: 4 / 5;
			height: auto;
		}
		.track:not(.live) [data-scene='1'] .photo img {
			object-position: 24% 50%;
		}
		.track:not(.live) [data-scene='2'] .photo img {
			object-position: 70% 50%;
		}
	}

	/* Short portrait windows: the closing sentence and its link step down a size, so they keep clear
	   of the footer that rises at the end (the other scenes are unchanged). */
	@media (max-height: 600px) and (orientation: portrait) {
		[data-scene='3'] .island {
			top: max(12svh, 80px);
		}
		[data-scene='3'] h2 {
			font-size: 24px;
		}
		.door {
			height: 44px;
			margin-top: 20px;
			padding: 0 20px;
			font-size: 15px;
		}
	}

	@media (max-height: 420px) and (orientation: portrait) {
		[data-scene='3'] h2 {
			font-size: 20px;
		}
		.door {
			height: 40px;
			margin-top: 14px;
			padding: 0 18px;
			font-size: 14px;
		}
	}
	@media (max-height: 340px) and (orientation: portrait) {
		[data-scene='3'] .island {
			top: 76px;
		}
		[data-scene='3'] h2 {
			font-size: 18px;
		}
		.door {
			height: 38px;
			margin-top: 12px;
		}
	}

	/* ── Phones held sideways ───────────────────────────────────────────────────────────── */
	@media (max-height: 520px) and (orientation: landscape) {
		[data-scene] .island {
			top: 76px;
		}
		[data-scene='0'] .island {
			left: 66vw;
		}
		[data-scene='2'] .island {
			left: 60vw;
		}
		h1 {
			font-size: 21px;
		}
		h2,
		[data-scene='3'] h2 {
			font-size: 21px;
		}
		.sub {
			margin-top: 10px;
			font-size: 12.5px;
			line-height: 1.45;
		}
		.door {
			height: 42px;
			margin-top: 16px;
			padding: 0 18px;
			font-size: 15px;
		}
		.live .cue {
			display: none;
		}
	}

	/* Short landscape windows: the closing scene of the still page is exactly one screen less the
	   footer (the island fits it there), and a very short window steps the closing down a size. */
	@media (max-height: 520px) and (orientation: landscape) {
		.track:not(.live) [data-scene='3'] {
			min-height: calc(100svh - var(--foot, 0px));
		}
	}
	@media (max-height: 360px) and (orientation: landscape) {
		[data-scene='3'] .island {
			top: 58px;
		}
		[data-scene='3'] h2 {
			font-size: 17px;
		}
		.door {
			height: 32px;
			margin-top: 8px;
			padding: 0 16px;
			font-size: 13px;
		}
	}
	@media (max-height: 260px) and (orientation: landscape) {
		[data-scene='3'] .island {
			top: 57px;
		}
		.door {
			height: 30px;
			margin-top: 6px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.door {
			transition: none;
		}
	}
</style>
