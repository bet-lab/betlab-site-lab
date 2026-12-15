<script lang="ts">
	// The five pieces of glass side by side. Every window is cut the same way from its plate, so the
	// beam runs through all five at one height; each window leads to its field.
	import { FIELDS } from '../content.js';
	import { plate } from '../world.js';
	import Crop from './Crop.svelte';
	import Name from './Name.svelte';
	import { getSite } from './nav.js';
	import { scrollBox } from './scroll.js';

	const site = getSite();

	/** The same width of plate around each piece of glass, from the floor to the top of the wall. */
	const around = (id: (typeof FIELDS)[number]['plate']) => {
		const p = plate(id);
		const mid = (p.entry + p.exit) / 2 - p.c + 0.5;
		return { x0: mid - 0.25, x1: mid + 0.25, y0: 0, y1: 1 };
	};
</script>

<!-- The list scrolls in a box of its own, so it stays a list when the box becomes a region. -->
<div class="row" {@attach scrollBox('Fields')}>
	<ul class="strip">
		{#each FIELDS as f (f.slug)}
			<li>
				<a href={site.fieldHref(f)}>
					<span class="win"><Crop id={f.plate} focus={around(f.plate)} sizes="(min-width: 860px) 20vw, 34vw" /></span>
					<span class="name"><Name text={f.name} /></span>
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	.strip {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		margin: 0;
		padding: 0;
		list-style: none;
	}
	a {
		display: block;
		color: var(--text-2);
		text-decoration: none;
		transition: color 0.2s ease;
	}
	.win {
		--r: 0.86;
		display: block;
		-webkit-mask-image:
			linear-gradient(to right, transparent, #000 16%, #000 84%, transparent),
			linear-gradient(to bottom, transparent 22%, #000 60%, #000 92%, transparent);
		mask-image:
			linear-gradient(to right, transparent, #000 16%, #000 84%, transparent),
			linear-gradient(to bottom, transparent 22%, #000 60%, #000 92%, transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
		transition: filter 0.3s ease;
	}
	.name {
		display: block;
		margin-top: 14px;
		padding: 0 12px;
		font-size: 14.5px;
		font-weight: 500;
		line-height: 1.3;
		text-align: center;
		text-wrap: balance;
	}
	a:hover {
		color: var(--text);
	}
	a:hover .win {
		filter: brightness(1.12);
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 2px;
		border-radius: 2px;
	}
	/* On a narrow screen the row scrolls sideways under the finger (and, focused, under the arrow
	   keys). Each window is wide enough for "Probabilistic forecasting" on one line at 360px. */
	@media (max-width: 859.98px) {
		/* Room over the windows and under the names for the rings of the focus (the row's and a
		   window's), taken back from the space around the row. */
		.row {
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			scrollbar-width: none;
			padding: 4px 0 8px;
			margin: -4px 0 -8px;
		}
		.row::-webkit-scrollbar {
			display: none;
		}
		.row:focus-visible {
			outline: 2px solid #fff;
			outline-offset: -2px;
		}
		.strip {
			grid-template-columns: repeat(5, 45vw);
			width: max-content;
			/* Never closer to an end than the ring of a focused window. */
			padding: 0 max(4px, var(--gutter) - 4vw);
		}
		li {
			scroll-snap-align: center;
		}
		.win {
			--r: 0.72;
		}
		.name {
			font-size: 13.5px;
			padding: 0 4px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		a,
		.win {
			transition: none;
		}
	}
</style>
