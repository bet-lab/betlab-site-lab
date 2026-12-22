<script lang="ts">
	// The programme's aim over the building it is about. A sheet of tracing paper is taped to an old front; the
	// pencil marks what comes away (broken lines) and what is new (whole ones); then the mended front comes up
	// under the lines, and stays. The words stand from the start. With less motion asked for the sheet is there,
	// drawn. All of it is CSS, so it plays without the page's script; the script only holds the pencil until the
	// pictures have come.
	import PartTabs from '../../PartTabs.svelte';
	import Lines from '../../walk/Lines.svelte';
	import Plate from './Plate.svelte';
	import { OPEN, mine } from './copy.js';
	import { arrived } from './drawn.js';
	import { GONE, NEW, PAPER } from './opening.js';
	import { H, W, clip, longest, type Quad } from './pencil.js';

	let sheet = $state<HTMLElement>();
	let held = $state(false);

	$effect(() => {
		const box = sheet?.closest('.box');
		if (!box) return;
		held = true;
		arrived(box).then(() => (held = false));
	});

	/** A tape across each corner of the sheet. */
	const tapes = ([a, b, c, d]: Quad) =>
		(
			[
				[a[0] + 8, a[1] + 6, -38],
				[b[0] - 8, b[1] + 6, 38],
				[c[0] - 8, c[1] - 6, -38],
				[d[0] + 8, d[1] - 6, 38]
			] as const
		).map(([x, y, r]) => `translate(${x} ${y}) rotate(${r})`);
	const points = (q: Quad) => q.map((p) => p.join(',')).join(' ');
</script>

<section class="open" aria-labelledby="aj-title">
	<div class="tabs"><PartTabs /></div>
	<div class="stage">
		<Plate fx={0.8} fy={0.42} cut={330} top={46}>
			<img class="whole" src={mine('old-d')} alt={OPEN.alt.old} width="2560" height="1440" loading="lazy" fetchpriority="high" />
			<img class="cut" src={mine('old-p')} alt={OPEN.alt.old} width="1080" height="1350" loading="lazy" fetchpriority="high" />
			<div class="sheet" class:held bind:this={sheet} style:--clip-d={clip(PAPER.d)} style:--clip-p={clip(PAPER.p)}>
				<div class="on">
					<div class="mended">
						<img class="whole" src={mine('new-d')} alt={OPEN.alt.sheet} width="2560" height="1440" loading="lazy" />
						<img class="cut" src={mine('new-p')} alt={OPEN.alt.sheet} width="1080" height="1350" loading="lazy" />
					</div>
					<div class="veil"></div>
					<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
						<g class="gone">
							{#each GONE as s, i (i)}<path d={s.d} style:--i={i} />{/each}
						</g>
						<g class="new">
							{#each NEW as s, i (i)}<path d={s.d} style:--i={i} style:--l="{longest(s.d)}px" />{/each}
						</g>
					</svg>
				</div>
				<svg class="edge" viewBox="0 0 {W} {H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
					{#each [PAPER.d, PAPER.p] as q, n (n)}
						<g class={n ? 'cut' : 'whole'}>
							<polygon points={points(q)} />
							{#each tapes(q) as t (t)}<rect x="-26" y="-7" width="52" height="14" transform={t} />{/each}
						</g>
					{/each}
				</svg>
			</div>
		</Plate>
		<div class="shade"></div>
	</div>
	<div class="say">
		<h1 id="aj-title"><Lines lines={OPEN.title} /></h1>
		<p>{OPEN.lead}</p>
	</div>
</section>

<style>
	.open {
		position: relative;
		display: grid;
		padding-top: var(--head-h);
		background: var(--ground);
		color: var(--ink);
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
	}
	.open > * {
		grid-area: 1 / 1;
	}
	.stage {
		position: relative;
		height: calc(100svh - var(--head-h));
		min-height: max(580px, 100vw / 2.3);
	}
	/* the part's tabs over the evening sky, in the ground's light ink */
	.tabs {
		position: relative;
		z-index: 2;
		align-self: start;
		padding-inline: var(--side);
		--paper-ink: var(--ink);
		--paper-ink-3: rgb(238 240 242 / 0.86);
		--paper-rule: transparent;
		--lamp-deep: var(--glow);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.4), 0 1px 14px rgb(5 9 14 / 0.6);
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	.say {
		position: relative;
		z-index: 2;
		align-self: end;
		box-sizing: content-box;
		width: clamp(340px, 38vw, 548px);
		padding: 0 0 clamp(36px, 7.4svh, 72px) var(--side);
		text-shadow: 0 1px 2px rgb(5 9 14 / 0.35), 0 1px 18px rgb(5 9 14 / 0.5);
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.say p {
		margin-top: 20px;
		max-width: 33em;
		color: rgb(238 240 242 / 0.92);
	}
	.shade {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(180deg, rgb(7 12 19 / 0.62), rgb(7 12 19 / 0) 132px),
			linear-gradient(0deg, var(--ground), rgb(11 20 32 / 0) 9%),
			radial-gradient(66% 92% at 2% 94%, rgb(7 12 19 / 0.9), rgb(7 12 19 / 0.7) 38%, rgb(7 12 19 / 0) 74%);
	}

	/* the sheet: everything in it is cut to the paper's edge */
	.sheet,
	.on,
	.mended,
	.veil,
	.sheet svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.on {
		clip-path: var(--clip-d);
	}
	.mended img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}
	/* the paper lets the light through: what is drawn on it is a shade lighter than the evening round it */
	.mended img {
		filter: brightness(1.14) saturate(0.96);
	}
	.mended .cut,
	.edge .cut {
		display: none;
	}
	.veil {
		background: #efece5;
		opacity: 0.24;
	}
	.sheet svg {
		overflow: visible;
	}
	.edge polygon {
		fill: none;
		stroke: rgb(255 255 255 / 0.62);
		stroke-width: calc(var(--u) * 1px);
	}
	.edge rect {
		fill: rgb(214 201 166 / 0.86);
	}
	.gone,
	.new {
		fill: none;
		stroke: #20252b;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.new {
		stroke-width: calc(var(--pen) * 1.6);
		stroke-opacity: 0.88;
	}
	.gone {
		stroke-width: calc(var(--pen) * 1.3);
		stroke-opacity: 0.8;
	}
	.gone path {
		stroke-dasharray: calc(var(--pen) * 6) calc(var(--pen) * 5);
	}
	.new path {
		stroke-dasharray: var(--l) 4000px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.sheet {
			animation: lay 700ms 350ms ease both;
		}
		.mended {
			animation: come 2000ms 3200ms ease-in-out both;
		}
		.veil {
			animation: clear 2100ms 3400ms ease-in-out both;
		}
		.gone path {
			animation: come 420ms calc(900ms + var(--i) * 28ms) ease both;
		}
		.new path {
			animation: draw 850ms calc(1500ms + var(--i) * 78ms) cubic-bezier(0.4, 0.1, 0.3, 1) both;
		}
		.sheet.held,
		.sheet.held * {
			animation-play-state: paused;
		}
	}
	@keyframes lay {
		from {
			opacity: 0;
		}
	}
	@keyframes come {
		from {
			opacity: 0;
		}
	}
	@keyframes clear {
		from {
			opacity: 0.66;
		}
	}
	@keyframes draw {
		from {
			stroke-dashoffset: var(--l);
		}
	}

	/* a phone on its side: low enough that the aim is on the first screen */
	@media (max-height: 560px) {
		.stage {
			min-height: 420px;
		}
	}
	/* a screen nearer a square: the whole picture first, the words under it */
	@media (max-aspect-ratio: 5/4) {
		.open {
			grid-template-rows: auto auto;
			/* what must be read on the first screen beside the picture: the words, and on a phone the tabs too */
			--words: 268px;
		}
		.stage {
			height: clamp(300px, 100svh - var(--head-h) - var(--words), 100vw * 9 / 16);
			min-height: 0;
		}
		.say {
			grid-area: 2 / 1;
			width: auto;
			padding: 26px var(--side) 0;
			text-shadow: none;
		}
		.say p {
			margin-top: 14px;
			max-width: 38em;
			color: var(--ink-2);
		}
		.shade {
			background: linear-gradient(180deg, rgb(7 12 19 / 0.62), rgb(7 12 19 / 0) 110px);
		}
	}
	@media (max-width: 720px) and (orientation: portrait) {
		.open {
			grid-template-rows: auto auto auto;
		}
		.tabs {
			text-shadow: none;
			--paper-ink-3: var(--ink-3);
			padding-bottom: 10px;
		}
		.stage {
			grid-area: 2 / 1;
			height: clamp(300px, 100svh - var(--head-h) - var(--words), 106vw);
		}
		.say {
			grid-area: 3 / 1;
			padding-top: 24px;
		}
		.shade {
			display: none;
		}
		.on {
			clip-path: var(--clip-p);
		}
		.mended .whole,
		.edge .whole {
			display: none;
		}
		.mended .cut {
			display: block;
			inset: 0 auto 0 calc(var(--at) * 100%);
			width: calc(var(--piece) * 100%);
		}
		.edge .cut {
			display: inline;
		}
	}
</style>
