<script lang="ts">
	// What the programme is for, in the words the landing ends on: the three lines of its aim, the pencil's
	// double line under them as on the landing's last window, and beside them the neighbourhood once the work
	// is done.
	import Lines from '../../walk/Lines.svelte';
	import { REVEAL } from '../../walk/copy.js';
	import { ABOUT } from '../../about/facts.js';
	import { walk } from '../../site.js';
	import { SEEN } from './copy.js';
	import { reveal } from './reveal.js';

	let lost = $state(false);
</script>

<section class="body vision" aria-labelledby="vision-head">
	<div class="words" use:reveal>
		<h2 class="side" id="vision-head">{ABOUT.vision.head}</h2>
		<p class="motto"><Lines lines={ABOUT.vision.title} /></p>
		<svg class="double" viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
			<path d="M1 4.6 C 60 3.8, 140 5.2, 239 4" pathLength="1" />
			<path d="M3 9.4 C 70 8.6, 150 10, 236 8.8" pathLength="1" />
		</svg>
		<p class="lead">{REVEAL.lead}</p>
	</div>
	{#if !lost}
		<figure class="pic" use:reveal={120}>
			<img src={walk('d/k6f.webp')} alt={SEEN.vision} width="2560" height="1440" loading="lazy" decoding="async"
				onerror={() => (lost = true)} />
		</figure>
	{/if}
</section>

<style>
	.vision {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(32px, 5vw, 80px);
		align-items: end;
	}
	.words {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}
	.side {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		margin-bottom: 20px;
	}
	.motto {
		font-size: var(--fs-scene);
		font-weight: var(--fw-scene);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
		color: var(--paper-ink);
	}
	.double {
		display: block;
		width: min(240px, 64%);
		height: 12px;
		margin: 22px 0 20px;
		overflow: visible;
	}
	.double path {
		fill: none;
		stroke: var(--pencil);
		stroke-opacity: 0.8;
		stroke-width: 1.2;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	.lead {
		color: var(--paper-ink-2);
	}
	.pic {
		margin: 0;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--paper-rule);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 50%;
		filter: saturate(0.85) brightness(0.92);
	}
	/* drawn as the block comes in */
	:global(.ai-rv) .double path {
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 1200ms cubic-bezier(0.4, 0.1, 0.2, 1) 500ms;
	}
	:global(.ai-rv.ai-in) .double path {
		stroke-dashoffset: 0;
	}
	@media (max-width: 860px) {
		.vision {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 720px) {
		.pic {
			align-self: start;
			aspect-ratio: 4 / 5;
		}
		img {
			object-position: 46% 50%;
		}
	}
</style>
