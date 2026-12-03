<script lang="ts">
	// The crisp layer that draws over a settled swarm. Strokes use pathLength=1 so each one draws
	// in by its own delay (d0) as the chapter's --draw goes 0 -> 1; labels fade in after their stroke.
	import type { Vec } from './figure.js';

	let { vec, w, h }: { vec: Vec; w: number; h: number } = $props();
</script>

<svg class="vec" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true">
	{#each vec.strokes as s, i (i)}
		<path d={s.d} class={s.kind} pathLength={s.kind === 'dash' ? undefined : 1} style="--d0:{s.d0}" />
	{/each}
	{#each vec.marks as m, i (i)}
		<circle cx={m.x} cy={m.y} r={m.r} class:fill={m.fill} style="--d0:{m.d0}" />
	{/each}
	{#each vec.labels as l, i (i)}
		<text x={l.x} y={l.y} text-anchor={l.a ?? 'start'} class={l.kind ?? 'note'} style="--d0:{l.d0}">{l.t}</text>
	{/each}
</svg>

<style>
	.vec {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		z-index: 3;
		pointer-events: none;
		overflow: visible;
		opacity: var(--out, 1);
	}
	path {
		fill: none;
		stroke: #16181a;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1 1;
		stroke-dashoffset: clamp(0, calc(1 - (var(--draw, 1) - var(--d0)) * 2.6), 1);
	}
	path.main {
		stroke-width: 1.1px;
	}
	path.aux {
		stroke-width: 0.85px;
		stroke-opacity: 0.62;
	}
	path.fine {
		stroke-width: 0.7px;
		stroke-opacity: 0.38;
	}
	/* dashed strokes cannot also use the dash trick: they fade and slide in instead */
	path.dash {
		stroke-width: 0.85px;
		stroke-opacity: calc(0.6 * clamp(0, (var(--draw, 1) - var(--d0)) * 3, 1));
		stroke-dasharray: 3 4;
		stroke-dashoffset: 0;
	}
	circle {
		fill: none;
		stroke: #16181a;
		stroke-width: 1px;
		opacity: clamp(0, calc((var(--draw, 1) - var(--d0)) * 4), 1);
	}
	circle.fill {
		fill: #16181a;
	}
	text {
		font: 400 10.5px/1 'Red Hat Mono Variable', ui-monospace, monospace;
		letter-spacing: 0.01em;
		fill: #3d3d38;
		opacity: clamp(0, calc((var(--draw, 1) - var(--d0)) * 5), 1);
		paint-order: stroke;
		stroke: rgba(243, 239, 230, 0.85);
		stroke-width: 3px;
		stroke-linejoin: round;
	}
	text.num {
		fill: #16181a;
		font-weight: 500;
	}
</style>
