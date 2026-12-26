<script lang="ts">
	// The page's opening standing still, for a visitor who asked for less motion, a browser that runs no script, or when the
	// stage's pictures do not come: after the wall in its five parts (Stage.svelte's own) the whole building, drawn on and
	// done, and the neighbourhood under its paper. Always in the page and fetched only where it is seen.
	import Lines from '../walk/Lines.svelte';
	import Phrases from '../Phrases.svelte';
	import { ALONG, HOUSE, NAMES, TOWN } from './copy.js';
	import { media } from './pictures.js';
	import { H, W } from './space.js';

	let { on }: { on: boolean } = $props();
</script>

<div class="still" class:on>
	<div class="pair">
		<figure>
			<img src={media('s/house-sheet')} alt={HOUSE.alt.sheet} width="2064" height="1186" loading="lazy" decoding="async" />
			<figcaption>
				<h2><Lines lines={HOUSE.title} /></h2>
				<p><Lines lines={HOUSE.note} /></p>
			</figcaption>
		</figure>
		<figure>
			<img src={media('s/house-new')} alt={HOUSE.alt.done} width="2064" height="1186" loading="lazy" decoding="async" />
			<figcaption><p class="done"><Phrases of={HOUSE.done} /></p></figcaption>
		</figure>
	</div>
	<section class="town" aria-labelledby="gr-town">
		<div class="say">
			<h2 id="gr-town"><Lines lines={TOWN.title} /></h2>
			<p><Phrases of={TOWN.lead} /></p>
		</div>
		<div class="hill"><img src={media('s/town')} alt={TOWN.alt.sheet} width="2720" height="1530" loading="lazy" decoding="async" /></div>
		<ul>
			{#each ALONG as k (k)}
				<li style:left="{(NAMES[k].at[0] / W) * 100}%" style:top="{(NAMES[k].at[1] / H) * 100}%"><b>{NAMES[k].name}</b><span>{NAMES[k].work}</span></li>
			{/each}
		</ul>
	</section>
</div>

<style>
	.still {
		display: none;
	}
	.on {
		display: block;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.still {
			display: block;
		}
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		grid-template-rows: auto auto;
		column-gap: clamp(14px, 1.6vw, 24px);
		padding: clamp(40px, 6vw, 88px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(56px, 7vw, 104px);
		background: var(--ground);
		color: var(--ink);
	}
	/* the first lines under the two pictures stand on one line */
	figure {
		display: grid;
		grid-row: span 2;
		grid-template-rows: subgrid;
		margin: 0;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
	}
	figcaption {
		align-self: first baseline;
		margin-top: 22px;
	}
	h2 {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	figcaption p {
		margin-top: 14px;
		color: var(--ink-2);
	}
	figcaption .done {
		margin-top: 0;
		font-size: clamp(17px, calc(12px + 0.56vw), 21px);
		font-weight: var(--fw-ui);
		letter-spacing: -0.012em;
		line-height: 1.56;
		color: var(--ink);
	}
	.town {
		position: relative;
		color: var(--paper-ink);
	}
	.say {
		position: absolute;
		z-index: 1;
		left: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		top: clamp(32px, 4.6vw, 84px);
		width: min(560px, 100% - 2 * var(--pad));
	}
	.say p {
		margin-top: 14px;
	}
	/* the hillside goes over into the paper the page goes on upon */
	.hill {
		position: relative;
	}
	.hill::after {
		content: '';
		position: absolute;
		inset: auto 0 0 0;
		height: 15%;
		background: linear-gradient(180deg, rgb(239 236 229 / 0), var(--paper));
	}
	ul {
		list-style: none;
		padding: 0;
	}
	li {
		display: flex;
		flex-direction: column;
		line-height: 1.36;
	}
	li b {
		font-size: 15px;
		font-weight: var(--fw-item);
	}
	li span {
		font-size: 13px;
	}
	@media (min-width: 1081px) {
		li {
			position: absolute;
			transform: translateY(-100%);
			width: max-content;
			text-shadow:
				0 0 3px rgb(240 237 229),
				0 0 6px rgb(240 237 229),
				0 0 12px rgb(240 237 229),
				0 0 20px rgb(240 237 229);
		}
	}
	/* too small for the names to stand on their roofs: they are listed under the picture, from the left to the right */
	@media (max-width: 1080px) {
		.say {
			position: static;
			padding: 44px var(--pad) 26px;
		}
		.hill::after {
			display: none;
		}
		ul {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
			gap: 16px 20px;
			padding: 24px var(--pad) 0;
		}
	}
	@media (max-width: 720px) {
		.pair {
			grid-template-columns: minmax(0, 1fr);
			padding-inline: 0;
		}
		figure + figure {
			margin-top: 40px;
		}
		figcaption {
			padding-inline: var(--pad);
		}
		.pair img {
			aspect-ratio: 5 / 4;
			object-fit: cover;
			object-position: 82% 50%;
		}
	}
</style>
