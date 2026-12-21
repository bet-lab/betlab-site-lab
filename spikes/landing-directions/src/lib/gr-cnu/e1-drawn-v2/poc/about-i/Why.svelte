<script lang="ts">
	// Why the programme was set up: the reason in one paragraph, then the neighbourhood as it is now, wide,
	// under a sheet of tracing paper on which a pencil follows two of its old houses — and beside it how many
	// of the region's homes are that old, as three figures with a pencil line each (read from the plan's file;
	// without it the picture stands alone).
	import Sheet from '../../walk/Sheet.svelte';
	import { WIDE, cover, region } from '../../walk/media.js';
	import { ABOUT, PRIVATE } from '../../about/facts.js';
	import { walk } from '../../site.js';
	import { SEEN, STATS_UNIT } from './copy.js';
	import { K1, OLD } from './old.js';
	import { reveal } from './reveal.js';

	/** how far across the picture the box holds when it is narrower than the picture: the two houses */
	const FX = 0.27;
	const why = ABOUT.why.lines.map((l) => l.line).join(' ');
	const stats = PRIVATE?.stats;

	let bw = $state(0);
	let bh = $state(0);
	let lost = $state(false);
	const part = $derived(bw > 0 && bh > 0 ? cover(WIDE, K1, bw, bh, FX) : region(WIDE, K1));
</script>

<section class="body why" aria-labelledby="why-head">
	<div class="intro" use:reveal>
		<h2 id="why-head">{ABOUT.why.head}</h2>
		<p>{why}</p>
	</div>
	<div class="row" class:alone={!stats || lost}>
		{#if !lost}
			<figure class="shot" bind:clientWidth={bw} bind:clientHeight={bh} use:reveal>
				<img src={walk('d/k1.webp')} alt={SEEN.why} width="2560" height="1440" loading="lazy" decoding="async"
					style:object-position="{FX * 100}% 50%" onerror={() => (lost = true)} />
				<Sheet sheet={OLD} still {part} px={bw || 1440} />
			</figure>
		{/if}
		{#if stats}
			<div class="stats" use:reveal={180}>
				<h3>{stats.label}</h3>
				<ul>
					{#each stats.items as s (s.region)}
						<li>
							<span class="region">{s.region}</span>
							<span class="v num">{s.value}<span class="unit">{STATS_UNIT}</span></span>
							<span class="bar">
								<svg viewBox="0 0 100 8" preserveAspectRatio="none" style:width="{Math.min(100, s.value)}%" aria-hidden="true">
									<path d="M0.5 4.6 C 28 3.6, 62 5.2, 99.5 3.8" />
								</svg>
							</span>
						</li>
					{/each}
				</ul>
				<p class="src">{stats.note} · {stats.source}</p>
			</div>
		{/if}
	</div>
</section>

<style>
	.intro {
		max-width: 44em;
	}
	h2 {
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
		color: var(--ink);
	}
	.intro p {
		margin-top: 16px;
		max-width: var(--measure);
		color: var(--ink-2);
	}
	.row {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: clamp(28px, 4vw, 64px);
		align-items: end;
		margin-top: clamp(32px, 4vw, 56px);
	}
	.row.alone {
		grid-template-columns: minmax(0, 1fr);
	}
	.shot {
		position: relative;
		margin: 0;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		background: var(--ground-2);
	}
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		filter: saturate(0.85) brightness(0.9);
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		letter-spacing: 0;
		line-height: 1.5;
		padding-bottom: 12px;
		border-bottom: 1px solid var(--ink-3);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		display: grid;
		margin-top: clamp(18px, 2vw, 26px);
	}
	.region {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
	}
	.v {
		margin-top: 2px;
		font-size: var(--fs-reveal);
		font-weight: 300;
		line-height: 1.15;
		color: var(--ink);
	}
	.v .unit {
		margin-left: 1px;
		font-size: var(--fs-body);
		font-weight: var(--fw-body);
		color: var(--ink-2);
	}
	/* the whole of the homes as a dotted line, and the old ones drawn over it in pencil */
	.bar {
		position: relative;
		display: block;
		height: 8px;
		margin-top: 10px;
	}
	.bar::before {
		content: '';
		position: absolute;
		inset: 50% 0 auto;
		border-top: 1px dotted rgb(238 240 242 / 0.26);
	}
	.bar svg {
		position: absolute;
		left: 0;
		top: 0;
		height: 8px;
		overflow: visible;
	}
	.bar path {
		fill: none;
		stroke: #ece5d6;
		stroke-opacity: 0.82;
		stroke-width: 1.6;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	/* drawn from the left as the block comes in */
	:global(.ai-rv) .bar svg {
		transform: scaleX(0);
		transform-origin: 0 50%;
		transition: transform 1400ms cubic-bezier(0.4, 0.1, 0.2, 1) 400ms;
	}
	:global(.ai-rv) li:nth-child(2) .bar svg {
		transition-delay: 620ms;
	}
	:global(.ai-rv) li:nth-child(3) .bar svg {
		transition-delay: 840ms;
	}
	:global(.ai-rv.ai-in) .bar svg {
		transform: none;
	}
	.src {
		margin-top: clamp(22px, 2.4vw, 30px);
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	@media (max-width: 960px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
		}
		.stats {
			max-width: 34em;
		}
	}
	@media (max-width: 720px) {
		.shot {
			aspect-ratio: 4 / 5;
		}
	}
</style>
