<script lang="ts">
	// The page standing still, for a visitor who asked for less motion, a browser that runs no script, or when the stage's
	// pictures do not come: after the first screen (Stage.svelte's own) the building the ways end at, with its floor
	// coloured in, on the page's paper. Always in the page and fetched only where it is seen.
	import Place from './Place.svelte';
	import { PLACE } from './copy.js';
	import { media } from './pictures.js';
	import { HERE, SHEETS, WAYS, bent } from './space.js';

	let { on }: { on: boolean } = $props();

	const { at } = SHEETS.d.at(-1)!;
	const line = (points: readonly (readonly [number, number])[]) => points.map((p) => p.join(',')).join(' ');
</script>

<div class="still" class:on>
	<div class="say"><Place /></div>
	<div class="pic">
		<img src={media('d/near')} alt={PLACE.alt} width="3200" height="2036" loading="lazy" decoding="async" />
		<svg viewBox="{at.x} {at.y} {at.w} {at.h}" aria-hidden="true">
			{#each HERE.d.floor as f, i (i)}<polygon points={line(f)} />{/each}
			{#each WAYS as way (way)}<path d={bent(HERE.d.ways[way])} />{/each}
		</svg>
	</div>
</div>

<style>
	.still {
		display: none;
		background: var(--paper);
		color: var(--paper-ink);
	}
	.on {
		display: grid;
	}
	@media (scripting: none), (prefers-reduced-motion: reduce) {
		.still {
			display: grid;
		}
	}
	.still {
		grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
		align-items: center;
		column-gap: 24px;
		padding: clamp(28px, 4vw, 56px) max(0px, calc((100% - var(--max)) / 2)) 0 max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
	}
	.pic {
		position: relative;
		overflow: hidden;
		isolation: isolate;
		background: var(--paper);
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		mix-blend-mode: multiply;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		mix-blend-mode: multiply;
		fill: none;
		stroke: var(--lamp-deep);
		stroke-linecap: round;
		stroke-linejoin: round;
		/* the ways end where the drawing does (space.ts, ENDS) */
		mask-image: linear-gradient(90deg, transparent 9.7%, #000 22.4%, #000 82.4%, transparent 98.8%), linear-gradient(transparent 0, #000 10.5%, #000 78%, transparent 99%);
		mask-composite: intersect;
	}
	polygon {
		fill: var(--lamp-deep);
		fill-opacity: 0.62;
		stroke: none;
	}
	path {
		stroke-width: 4px;
		vector-effect: non-scaling-stroke;
	}
	@media (max-width: 860px) {
		.still {
			grid-template-columns: minmax(0, 1fr);
			padding-right: 0;
		}
		.say {
			padding: 12px var(--pad) 0 0;
		}
		.pic {
			margin-left: calc(-1 * var(--pad));
		}
	}
</style>
