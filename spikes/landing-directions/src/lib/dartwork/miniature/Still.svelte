<script lang="ts">
	// The scene without motion: the same model and the same words, one after another down the
	// page. Shown when the reader asks for reduced motion, or when the scene cannot be drawn.
	import { media } from './media.js';
	import { LAND, PORT } from './plate.js';
	import Crop from './Crop.svelte';
	import { services, site } from './copy.js';

	const [research, systems, solutions] = services;
	const TALL = '(max-aspect-ratio: 9/10)';
</script>

<section class="open" aria-label="What we do">
	<div class="words" data-under>
		<h1>{site.tagline}</h1>
		<p class="intro">{site.intro}</p>
		<p class="doors">
			<a class="solid" href="#contact">Start a project</a>
			<a class="plain" href="#products">See the products</a>
		</p>
	</div>
	<picture data-under>
		<source media={TALL} srcset={media(PORT.still)} width="1120" height="1868" />
		<img src={media(LAND.still)} width="2048" height="1280" alt={site.modelAlt} fetchpriority="high" />
	</picture>
</section>

<section class="part">
	<div class="text" data-under>
		<h2>{research.name}</h2>
		<p>{research.lines[0]} {research.lines[1]}</p>
	</div>
	<div class="pair" data-under>
		<Crop
			src={LAND.still}
			plate={LAND}
			view={[60, 1000, 1700, 2330]}
			alt="A drilling rig stands over a single test borehole in a staked survey field."
		/>
		<Crop
			src={LAND.still}
			plate={LAND}
			view={[1380, 640, 2640, 1662]}
			alt="A glass pavilion with test rigs and racks of computers, a weather mast beside it."
		/>
	</div>
</section>

<section class="part">
	<div class="text" data-under>
		<h2>{systems.name}</h2>
		<p>{systems.lines[0]} {systems.lines[1]}</p>
	</div>
	<div class="one" data-under>
		<Crop
			src={LAND.still}
			plate={LAND}
			view={[2380, 40, 4050, 1700]}
			alt="A five-storey office building with heat pumps on its roof; copper pipes run from its plant room down into a row of boreholes."
		/>
	</div>
</section>

<section class="part last">
	<div class="text" data-under>
		<h2>{solutions.name}</h2>
		<p>{solutions.lines[0]} {solutions.lines[1]}</p>
		<p class="doors"><a class="plain" href="#products">See the products</a></p>
	</div>
</section>

<style>
	section {
		background: var(--mn-stage);
		padding-inline: var(--mn-gut);
	}
	.open {
		padding-top: clamp(112px, 16.5svh, 168px);
	}
	.words {
		max-width: 44rem;
	}
	h1 {
		max-width: 11.4em;
		margin: 0;
		font-size: clamp(2.125rem, 3.9vw, 4rem);
		font-weight: 430;
		line-height: 1.04;
		letter-spacing: -0.03em;
		text-wrap: balance;
	}
	.intro {
		max-width: 27rem;
		margin: 26px 0 0;
	}
	p {
		margin: 18px 0 0;
		font-size: clamp(1.0625rem, 1.3vw, 1.25rem);
		line-height: 1.5;
		color: var(--mn-ink-2);
		text-wrap: pretty;
	}
	.doors {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
		margin-top: 30px;
		font-size: 1rem;
		line-height: 1.2;
		color: var(--mn-ink);
	}
	picture {
		display: block;
	}
	picture img {
		display: block;
		width: min(100%, 1500px);
		height: auto;
		margin: clamp(8px, 2vw, 32px) 0 0 auto;
	}
	.part {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(24px, 5vw, 80px);
		align-items: start;
		padding-block: clamp(56px, 8vw, 120px);
	}
	.part.last {
		padding-bottom: clamp(72px, 10vw, 150px);
	}
	h2 {
		margin: 0;
		font-size: clamp(1.75rem, 2.5vw, 2.5rem);
		font-weight: 440;
		line-height: 1.08;
		letter-spacing: -0.024em;
	}
	.text {
		max-width: 26rem;
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
		gap: clamp(12px, 2vw, 28px);
		align-items: end;
	}
	.one {
		max-width: 620px;
	}
	.solid {
		display: inline-flex;
		align-items: center;
		min-height: 46px;
		padding: 0 22px;
		border-radius: 4px;
		background: var(--mn-ink);
		color: var(--mn-paper);
		font-weight: 520;
		text-decoration: none;
	}
	.solid:hover {
		background: var(--mn-copper-deep);
	}
	.plain {
		padding: 6px 0;
		color: inherit;
		font-weight: 520;
		text-decoration: underline;
		text-decoration-color: var(--mn-copper);
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.3em;
	}
	.plain:hover {
		text-decoration-color: currentColor;
	}
	@media (max-width: 760px) {
		.part {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
