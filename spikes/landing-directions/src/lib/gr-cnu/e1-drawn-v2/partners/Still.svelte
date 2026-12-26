<script lang="ts">
	// The page standing still, for a visitor who asked for less motion, a browser that runs no script, or when the stage's
	// pictures do not come: after the first screen (Stage.svelte's own) the four of them from nearby, and the same front on
	// the evening after the work. Always in the page and fetched only where it is seen.
	import Phrases from '../Phrases.svelte';
	import { LAST, PLACES } from './copy.js';
	import { media } from './pictures.js';
	import { WHO } from './space.js';

	let { on }: { on: boolean } = $props();
</script>

<div class="still" class:on>
	<ul>
		{#each WHO as who (who)}
			{@const p = PLACES[who]}
			<li>
				<img src={media(`s/${who}`)} alt={p.alt} width="1452" height="968" loading="lazy" decoding="async" />
				<div class="say">
					<h2><Phrases of={p.name} /></h2>
					<p><Phrases of={p.does} /></p>
					<p><b>{p.way.name}</b><Phrases of={p.way.line} /></p>
				</div>
			</li>
		{/each}
	</ul>
	<img class="evening" src={media('s/eve')} alt={LAST.alt} width="2160" height="1269" loading="lazy" decoding="async" />
</div>

<style>
	.still {
		display: none;
		background: var(--ground);
		color: var(--ink);
	}
	.on {
		display: block;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.still {
			display: block;
		}
	}
	img {
		display: block;
		width: 100%;
		height: auto;
	}
	ul {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: clamp(44px, 5vw, 76px) clamp(16px, 2vw, 28px);
		list-style: none;
		margin: 0;
		padding: clamp(48px, 6vw, 88px) max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad))) clamp(56px, 7vw, 104px);
	}
	.say {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px clamp(16px, 2vw, 28px);
		margin-top: 20px;
	}
	h2 {
		grid-column: 1 / -1;
		font-size: clamp(20px, calc(12px + 0.9vw), 26px);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	p {
		color: var(--ink-2);
	}
	b {
		display: block;
		font-weight: var(--fw-item);
		color: var(--ink);
	}
	/* the picture and all the words of the two side by side each on one line, also where one of them has more to say */
	@media (min-width: 721px) and (max-width: 1000px) {
		ul {
			row-gap: 0;
		}
		li {
			display: grid;
			grid-row: span 4;
			grid-template-rows: subgrid;
		}
		li:nth-child(n + 3) {
			margin-top: clamp(44px, 5vw, 76px);
		}
		.say {
			grid-row: span 3;
			grid-template: subgrid / minmax(0, 1fr);
			row-gap: 0;
		}
		.say p {
			margin-top: 10px;
		}
	}
	@media (max-width: 720px) {
		ul,
		.say {
			grid-template-columns: minmax(0, 1fr);
		}
		ul {
			padding-inline: 0;
		}
		.say {
			padding-inline: var(--pad);
		}
		.evening {
			aspect-ratio: 5 / 6;
			object-fit: cover;
			object-position: 13% 50%;
		}
	}
</style>
