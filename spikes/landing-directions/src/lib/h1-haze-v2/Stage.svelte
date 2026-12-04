<script lang="ts">
	// The stage: four plates and the clearing. Server-rendered as a still composition (every scene a
	// plain section, readable without JS); the engine turns it into one pinned frame when motion is
	// allowed and WebGL is there. See engine.ts.
	import type { Attachment } from 'svelte/attachments';
	import { lab } from '#lib/content.js';
	import { stillFrame } from './camera.js';
	import { startHaze, type Mode } from './engine.js';
	import { MOBILE_QUERY, closing, door, mediaUrl, opening, phoneSize, scenes } from './scenes.js';

	let mode = $state<Mode>('still');
	const run: Attachment<HTMLElement> = (el) => startHaze(el, (m) => (mode = m));
	const last = scenes.length;
</script>

<div class="track" class:live={mode === 'live'} {@attach run}>
	<div class="stage">
		<canvas class="gl" aria-hidden="true"></canvas>
		<canvas class="thread" aria-hidden="true"></canvas>

		{#each scenes as s, i (s.id)}
			{@const d = stillFrame(s.desktop, i)}
			{@const m = stillFrame(s.mobile, i)}
			<section
				class="scene"
				data-scene={i}
				data-side={s.side}
				data-place={s.place}
				data-place-m={s.placeMobile}
				aria-labelledby="haze-line-{i}"
			>
				<picture class="plate">
					<source
						media={MOBILE_QUERY}
						srcset={mediaUrl(s.plate, true)}
						width={phoneSize(s.cut).w}
						height={phoneSize(s.cut).h}
					/>
					<img
						src={mediaUrl(s.plate, false)}
						width="3840"
						height="1920"
						alt={s.alt}
						loading={i === 0 ? 'eager' : 'lazy'}
						fetchpriority={i === 0 ? 'high' : 'auto'}
						decoding="async"
						style:--pan-d={d.pan}
						style:--zoom-d={d.zoom}
						style:--pan-m={m.pan}
						style:--zoom-m={m.zoom}
					/>
				</picture>
				<canvas class="still" aria-hidden="true"></canvas>
				<div class="island">
					{#if i === 0}
						<p class="kicker"><span class="lamp" aria-hidden="true"></span>{lab.fullName}</p>
						<h1 id="haze-line-{i}">{s.line}</h1>
						<p class="sub">{opening.sub}</p>
					{:else}
						<h2 id="haze-line-{i}">{s.line}</h2>
					{/if}
				</div>
			</section>
		{/each}

		<section class="scene doors" id="doors" data-scene={last} aria-labelledby="haze-line-{last}">
			<canvas class="still" aria-hidden="true"></canvas>
			<div class="island">
				<div class="closing">
					<h2 id="haze-line-{last}">{closing.line}</h2>
				</div>
				<div class="door-row">
					<span class="door-node" data-door-node aria-hidden="true"></span>
					<a class="door" data-door href="#top">
						<span class="label">{door.label}</span>
					</a>
					<p class="note">{door.note}</p>
				</div>
			</div>
		</section>

		<div class="hud" aria-hidden="true">
			<div class="rail">
				{#each { length: last + 1 }, i (i)}
					<span data-tick></span>
				{/each}
			</div>
		</div>
		<p class="cue" aria-hidden="true"><span>Scroll</span><i></i></p>
	</div>
</div>

<style>
	.track {
		--gap: 76px;
		position: relative;
		background: var(--fog);
	}
	.stage {
		position: relative;
	}
	canvas {
		display: block;
	}
	.gl,
	.thread,
	.hud,
	.cue {
		display: none;
	}

	/* ── Still composition (default; reduced motion; no WebGL) ───────────────────────────── */
	.scene {
		position: relative;
		min-height: 100svh;
		overflow: hidden;
		background: var(--fog);
	}
	.plate,
	.plate img,
	.still {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	/* Same crop as camera.ts: cover, zoom about the centre, then pan over what the zoom left outside. */
	.plate {
		container-type: size;
		overflow: hidden;
	}
	.plate img {
		--pan: var(--pan-d);
		--zoom: var(--zoom-d);
		--plate: 2;
		object-fit: cover;
		transform: translateX(
				calc((0.5 - var(--pan)) * (var(--zoom) * max(100cqw, var(--plate) * 100cqh) - 100cqw))
			)
			scale(var(--zoom));
	}
	.still {
		z-index: 2;
		pointer-events: none;
	}
	/* Thicker haze along the top edge keeps the navigation readable over any plate. */
	.scene::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 22%;
		z-index: 1;
		background: linear-gradient(rgb(232 235 241 / 0.82), rgb(232 235 241 / 0));
		pointer-events: none;
	}
	.island {
		position: absolute;
		z-index: 3;
		color: var(--ink);
	}
	/* Without the shader, the haze behind the text is a soft CSS blot (not a panel). */
	.island::before {
		content: '';
		position: absolute;
		inset: -90px -140px;
		z-index: -1;
		background: radial-gradient(closest-side, rgb(233 236 241 / 0.78), rgb(233 236 241 / 0.4) 50%, rgb(233 236 241 / 0));
		pointer-events: none;
	}
	[data-side='left'] .island {
		left: var(--gutter);
		max-width: min(36rem, 44vw);
	}
	[data-side='right'] .island {
		left: 58vw;
		right: var(--gutter);
	}
	[data-place='above'] .island {
		bottom: calc(50% + var(--gap));
	}
	[data-place='below'] .island {
		top: calc(50% + var(--gap));
	}

	.kicker {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 18px;
		font: 400 11px/1.4 var(--mono);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-2);
	}
	/* A small light, the same mark the thread leaves where it touches something. */
	.lamp {
		flex: none;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: #fff3dc;
		box-shadow:
			0 0 0 1px rgb(214 128 34 / 0.9),
			0 0 10px 3px rgb(255 168 82 / 0.55);
	}
	h1,
	h2 {
		margin: 0;
		font-weight: 400;
		text-wrap: balance;
	}
	h1 {
		max-width: 11.5em;
		font-size: clamp(34px, 3.75vw, 56px);
		line-height: 1.05;
		letter-spacing: -0.026em;
	}
	h2 {
		max-width: 13em;
		font-size: clamp(26px, 2.5vw, 38px);
		line-height: 1.13;
		letter-spacing: -0.021em;
	}
	.sub {
		margin: 20px 0 0;
		max-width: 25em;
		font-size: 16px;
		line-height: 1.5;
		color: var(--ink-2);
		text-wrap: pretty;
	}

	/* ── Doors ───────────────────────────────────────────────────────────────────────────── */
	.doors {
		background: var(--bright);
	}
	.doors::before {
		display: none;
	}
	.doors .island {
		inset: 0 var(--gutter);
		max-width: none;
	}
	.doors .island::before {
		display: none;
	}
	/* One door, on the middle of the level line: the thread comes in from both edges and gathers at
	   a single light under it (engine.ts). The closing line, the door and its note share one axis. */
	.closing {
		position: absolute;
		left: 0;
		right: 0;
		bottom: calc(50% + 170px);
		text-align: center;
	}
	.closing h2 {
		max-width: none;
		font-size: clamp(18px, 1.5vw, 22px);
		line-height: 1.3;
		letter-spacing: -0.01em;
		color: var(--ink-2);
	}
	.door-row {
		position: absolute;
		inset: 50% 0 auto;
		height: 0;
	}
	.door-node {
		position: absolute;
		left: 50%;
		top: 0;
		width: 0;
		height: 0;
	}
	.door {
		position: absolute;
		left: 50%;
		bottom: 26px;
		translate: -50% 0;
		display: block;
		color: var(--ink);
		text-decoration: none;
		white-space: nowrap;
		pointer-events: auto;
	}
	/* The door is the word alone, centred on the node; the light line under it is its underline.
	   (No arrow beside it: the place, the size and the line say it is the way on.) Pointed at or
	   focused, the word lifts a little off the line. */
	.door .label {
		display: block;
		font-size: clamp(48px, 5.6vw, 84px);
		line-height: 1;
		letter-spacing: -0.032em;
		transition: translate 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.door:hover .label,
	.door:focus-visible .label {
		translate: 0 -6px;
	}
	@media (prefers-reduced-motion: reduce) {
		.door .label {
			transition: none;
		}
	}
	.door:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 10px;
	}
	.note {
		position: absolute;
		left: 50%;
		top: 26px;
		translate: -50% 0;
		margin: 0;
		font-size: 15px;
		line-height: 1.45;
		color: var(--ink-2);
		white-space: nowrap;
	}

	/* ── Live: one pinned frame ──────────────────────────────────────────────────────────── */
	.live {
		height: 550svh;
	}
	.live .stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.live .scene {
		position: absolute;
		inset: 0;
		min-height: 0;
		background: none;
		pointer-events: none;
	}
	.live .scene::before,
	.live .island::before,
	.live .still,
	.live .scene:not([data-scene='0']) .plate {
		display: none;
	}
	.live .gl,
	.live .thread {
		display: block;
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.live .gl {
		z-index: 1;
		opacity: 0;
		transition: opacity 0.7s ease;
	}
	.live .stage:global(.ready) .gl {
		opacity: 1;
	}
	.live .thread {
		z-index: 2;
		pointer-events: none;
	}
	.live .island {
		will-change: opacity, transform;
	}
	.live .scene:not([data-scene='0']) .island {
		opacity: 0;
		visibility: hidden;
	}
	.live .stage .scene.doors .island {
		visibility: visible;
	}
	.live .hud {
		position: absolute;
		right: var(--gutter);
		bottom: 26px;
		z-index: 4;
		display: flex;
		align-items: center;
	}
	.rail {
		display: flex;
		align-items: center;
		gap: 5px;
	}
	.rail span {
		width: 10px;
		height: 1px;
		background: rgb(20 24 28 / 0.34);
		transition:
			width 0.5s cubic-bezier(0.2, 0.7, 0.2, 1),
			background-color 0.5s ease;
	}
	.rail span:global([data-on]) {
		width: 28px;
		background: var(--ink);
	}
	.live .cue {
		position: absolute;
		left: 50%;
		bottom: 22px;
		z-index: 4;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		margin: 0;
		translate: -50% 0;
		font: 400 10px/1 var(--mono);
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--ink-2);
		pointer-events: none;
	}
	.cue i {
		position: relative;
		width: 1px;
		height: 30px;
		background: rgb(20 24 28 / 0.22);
		overflow: hidden;
	}
	.cue i::after {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--ink);
		animation: cue 2.2s cubic-bezier(0.6, 0, 0.3, 1) infinite;
	}
	@keyframes cue {
		0% {
			transform: translateY(-100%);
		}
		60%,
		100% {
			transform: translateY(100%);
		}
	}

	/* ── A phone held sideways ─────────────────────────────────────────────────────────── */
	/* H1 ran the text above the level line up under the navigation at 844×390 (the opening sentence
	   behind the logo, scene kickers and the closing line under it). On short landscape screens the
	   gap to the line is smaller, the opening sits below the line, and the closing comes down. */
	@media (max-height: 520px) and (orientation: landscape) {
		.track {
			--gap: 24px;
		}
		[data-scene='0'] .island {
			top: calc(50% + 20px);
			bottom: auto;
			max-width: min(36rem, 38vw);
		}
		h1 {
			font-size: 28px;
		}
		.sub {
			margin-top: 10px;
			font-size: 14px;
		}
		.closing {
			bottom: calc(50% + 96px);
		}
		.door .label {
			font-size: 44px;
		}
		.door {
			bottom: 22px;
		}
		.note {
			top: 22px;
		}
	}

	/* ── Phones ──────────────────────────────────────────────────────────────────────────── */
	@media (max-width: 700px) and (orientation: portrait) {
		.plate img {
			--pan: var(--pan-m);
			--zoom: var(--zoom-m);
			--plate: 0.6667;
		}
	}
	@media (max-width: 700px) {
		.track {
			--gap: 44px;
		}
		[data-side] .island {
			left: var(--gutter);
			right: var(--gutter);
			max-width: none;
		}
		[data-place-m='above'] .island {
			top: 104px;
			bottom: auto;
		}
		[data-place-m='below'] .island {
			top: auto;
			bottom: max(13svh, 96px);
		}
		.island::before {
			inset: -70px -60px;
		}
		.kicker {
			margin-bottom: 14px;
		}
		h1 {
			font-size: 34px;
			max-width: 9.5em;
		}
		h2 {
			font-size: 27px;
			max-width: 11em;
		}
		.sub {
			margin-top: 14px;
			font-size: 15px;
			max-width: 19em;
		}
		.rail {
			display: none;
		}
		.live .hud {
			bottom: 18px;
		}
		.live .cue {
			bottom: 14px;
		}
		/* The door above the line and its note below it, on the middle of the screen like the
		   desktop. The group sits a little below centre, between the navigation and the bottom
		   edge; the thread settles from the level line down onto the door's line as it comes up
		   (engine.ts). */
		.doors .island {
			--doors-y: 60%;
		}
		.closing {
			bottom: calc(100% - var(--doors-y) + 132px);
		}
		.door-row {
			top: var(--doors-y);
		}
		.door .label {
			font-size: 50px;
		}
		.door {
			bottom: 22px;
		}
		.note {
			top: 22px;
		}
	}
	/* A small phone held sideways (568×320, 640×360): the phone rules above stack the end for a tall
	   screen. Here the closing line, the door and its note sit tight around the level line so the
	   low footer still fits under them at the very end of the page. */
	@media (max-width: 700px) and (max-height: 520px) and (orientation: landscape) {
		.doors .island {
			--doors-y: 50%;
		}
		.closing {
			bottom: calc(100% - var(--doors-y) + 76px);
		}
		.door .label {
			font-size: 40px;
		}
		.door {
			bottom: 16px;
		}
		.note {
			top: 16px;
		}
	}
	/* Short phones held upright (320×480): the end group closes up a little so the low footer still
	   leaves air under the door's note at the very end of the page. */
	@media (max-width: 700px) and (max-height: 540px) and (orientation: portrait) {
		.doors .island {
			--doors-y: 56%;
		}
		.closing {
			bottom: calc(100% - var(--doors-y) + 104px);
		}
		.door .label {
			font-size: 44px;
		}
	}
	/* Very short screens, any width: the end gathers tightly round the level line. */
	@media (max-height: 300px) {
		.doors .island {
			--doors-y: 50%;
		}
		.closing {
			bottom: calc(50% + 54px);
		}
		.closing h2 {
			font-size: 16px;
		}
		.door-row {
			top: 50%;
		}
		.door .label {
			font-size: 32px;
		}
		.door {
			bottom: 12px;
		}
		.note {
			top: 12px;
			font-size: 14px;
		}
	}
</style>
