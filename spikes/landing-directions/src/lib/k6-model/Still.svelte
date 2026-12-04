<script lang="ts">
	// The still composition, shown when the visitor asks for reduced motion: nothing is pinned and
	// nothing moves. The same steps are read top to bottom, each with the lens resting on its place.
	// The lens is an SVG circle clip over the same registered images the moving stage uses.
	import { lab } from '#lib/content.js';
	import { PLATES, css, files, toCanvas, type Reading, type Spot } from './plate.js';

	const P = PLATES.land;
	const F = files('land', false);
	const R = P.lens * P.inner[2];

	const steps: { reading: Reading; spot: Spot; line: string }[] = [
		{ reading: 'heat', spot: P.spots.plant, line: 'Read as heat, the model shows where warmth is made, held and lost.' },
		{ reading: 'frame', spot: P.spots.tower, line: 'Read as zones, it becomes the rooms an energy model can run.' },
		{ reading: 'points', spot: P.spots.homes, line: 'Read as signals, every room and machine reports what it is doing.' }
	];
</script>

<div class="still">
	<section class="lead">
		<h1>Every building is doing more than it shows.</h1>
		<p class="lede">
			<span class="lab">{lab.name}</span> is the {lab.fullName} at {lab.university}. We read the energy moving through buildings,
			plants and districts, then model it, forecast it and make it work better.
		</p>
	</section>

	{#each steps as step, i (step.reading)}
		{@const [cx, cy] = toCanvas(P, step.spot)}
		<section class="step">
			<h2>{step.line}</h2>
			<svg viewBox="0 0 {P.w} {P.h}" preserveAspectRatio="xMaxYMax slice" role="img" aria-label="The white model with a round lens over part of it; inside the lens the same model is shown as {step.reading === 'heat' ? 'a heat picture' : step.reading === 'frame' ? 'the lines of its floors and rooms' : 'points of signal'}.">
				<defs>
					<clipPath id="k6-still-{i}"><circle {cx} {cy} r={R} /></clipPath>
				</defs>
				<image href={F.base} width={P.w} height={P.h} />
				<circle cx={cx + 22} cy={cy + 34} r={R + 6} class="shade" />
				<image href={F[step.reading]} width={P.w} height={P.h} clip-path="url(#k6-still-{i})" />
				<circle {cx} {cy} r={R + 4} class="rim" />
			</svg>
		</section>
	{/each}

	<section class="step wide">
		<h2>Open the lens all the way and a district reads as one system you can forecast and improve.</h2>
		<svg viewBox="0 0 {P.w} {P.h}" preserveAspectRatio="xMaxYMax slice" role="img" aria-label="The whole model shown as a heat picture: deep blue surfaces, amber windows and a glowing energy plant." style:background={css(P.flat.heat)}>
			<image href={F.heat} width={P.w} height={P.h} />
		</svg>
	</section>

	<section class="close" id="research">
		<a class="door" href="#top">
			<span class="go">Read the research</span>
			<span class="about">Thermal comfort, building energy systems, renewables, grid interaction and predictive control.</span>
		</a>
		<p class="credit">Generated images</p>
	</section>
</div>

<style>
	.still {
		padding-top: 64px;
		color: var(--k6-ink);
	}
	section {
		padding: clamp(28px, 6vw, 72px) var(--k6-gut) 0;
	}
	h1,
	h2 {
		margin: 0;
		max-width: 18em;
		font-weight: 400;
		letter-spacing: -0.022em;
		line-height: 1.1;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(28px, 4.2vw, 52px);
	}
	h2 {
		font-size: clamp(24px, 3.2vw, 40px);
	}
	.lede {
		margin: 18px 0 0;
		max-width: 36em;
		font-size: clamp(15px, 1.3vw, 18px);
		line-height: 1.5;
		color: var(--k6-ink-2);
	}
	.lab {
		text-transform: none;
	}
	svg {
		display: block;
		width: calc(100% + 2 * var(--k6-gut));
		margin: clamp(16px, 3vw, 32px) calc(-1 * var(--k6-gut)) 0;
		aspect-ratio: 16 / 9;
		background: var(--k6-paper);
	}
	.rim {
		fill: none;
		stroke: #b7b4ae;
		stroke-width: 8;
	}
	.shade {
		fill: none;
		stroke: rgb(0 0 0 / 0.16);
		stroke-width: 14;
		filter: blur(8px);
	}
	.close {
		display: grid;
		max-width: 720px;
		padding-bottom: clamp(40px, 8vw, 96px);
	}
	.door {
		display: grid;
		gap: 8px;
		padding: 22px 0;
		border-top: 1px solid var(--k6-line);
		border-bottom: 1px solid var(--k6-line);
		color: inherit;
		text-decoration: none;
	}
	.go {
		font-size: clamp(28px, 4.2vw, 52px);
		letter-spacing: -0.022em;
		line-height: 1.08;
	}
	.about {
		max-width: 30em;
		font-size: clamp(15px, 1.3vw, 18px);
		line-height: 1.45;
		color: var(--k6-ink-2);
	}
	.credit {
		margin: 22px 0 0;
		font-family: var(--k6-engraved);
		font-stretch: 82%;
		font-size: 12px;
		color: var(--k6-ink-2);
	}
	.door:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 4px;
	}
	@media (max-width: 720px) {
		svg {
			aspect-ratio: 4 / 3;
		}
	}
</style>
