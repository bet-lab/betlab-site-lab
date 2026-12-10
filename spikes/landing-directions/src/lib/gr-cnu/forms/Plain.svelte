<script lang="ts">
	// The stage told without motion, for a visitor who asked for less of it or a browser whose canvas
	// cannot draw: each form stands still on a band of its own backdrop colour, with its words beside
	// it, and the row of five closes the run.
	import Lines from './Lines.svelte';
	import { OPEN, OPEN_ALT, REVEAL, SCENES, SITE } from './copy.js';
	import { still } from './media.js';
	import { STILL } from './tones.js';

	const LIGHT = new Set([0, 3, 4, 5]);
</script>

<div class="plain" data-tone="plaster">
	<section class="band" style:--g={STILL[0]} class:dark={LIGHT.has(0)}>
		<div class="txt">
			<h1 class="head-type"><Lines lines={OPEN.head} /></h1>
			<p>{OPEN.note}</p>
		</div>
		<img src={still(0, 960)} alt={OPEN_ALT} width="960" height="960" />
	</section>
	{#each SCENES as s, i (s.name)}
		<section class="band" style:--g={STILL[i + 1]} class:dark={LIGHT.has(i + 1)}>
			<div class="txt">
				<h2 class="head-type"><Lines lines={s.head} /></h2>
				<p>{s.body}</p>
			</div>
			<img src={still(i + 1, 960)} alt={s.alt} width="960" height="960" loading="lazy" />
		</section>
	{/each}
	<section class="reveal">
		<h2 class="head-type"><Lines lines={REVEAL.head} /></h2>
		<p class="mark"><span class="nm">{SITE.name}</span><span class="hm">{SITE.home}</span></p>
		<ul class="row">
			{#each SCENES as s, i (s.name)}
				<li><img src={still(i + 1, 480)} alt="" width="480" height="480" loading="lazy" /><span>{s.name}</span></li>
			{/each}
		</ul>
	</section>
</div>

<style>
	.plain {
		padding-top: var(--head);
	}
	.band {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		align-items: center;
		gap: 40px;
		padding: 0 var(--gut);
		background: var(--g);
		color: #f6f4f0;
	}
	.band.dark {
		color: #0d0c0b;
	}
	.band img {
		display: block;
		width: 100%;
		max-width: 720px;
		height: auto;
		justify-self: end;
		/* the photograph's backdrop runs out into the band's */
		-webkit-mask-image:
			linear-gradient(to right, transparent, #000 14%, #000 88%, transparent),
			linear-gradient(to bottom, transparent, #000 10%, #000 92%, transparent);
		mask-image:
			linear-gradient(to right, transparent, #000 14%, #000 88%, transparent),
			linear-gradient(to bottom, transparent, #000 10%, #000 92%, transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
	}
	.txt {
		max-width: 30em;
		padding: 48px 0;
	}
	h1,
	h2 {
		margin: 0;
		font-size: var(--fs-scene);
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.txt p {
		margin: 18px 0 0;
	}
	.reveal {
		padding: 96px var(--gut) 104px;
		text-align: center;
		background: var(--plaster);
	}
	.reveal h2 {
		font-size: var(--fs-reveal);
	}
	.mark {
		margin: 24px 0 40px;
		display: grid;
		gap: 2px;
		line-height: 1.4;
	}
	.nm {
		font-size: 19px;
		font-weight: var(--fw-mark);
	}
	.hm {
		font-size: var(--fs-small);
	}
	.row {
		list-style: none;
		margin: 0 auto;
		padding: 0;
		max-width: 1120px;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 16px;
	}
	.row li {
		display: grid;
		gap: 12px;
		font-size: var(--fs-small);
	}
	.row img {
		display: block;
		width: 100%;
		height: auto;
	}
	@media (max-width: 899.98px) {
		.band {
			grid-template-columns: 1fr;
			gap: 0;
		}
		.band img {
			justify-self: center;
			order: -1;
		}
		.txt {
			padding: 0 0 44px;
		}
		.row {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
