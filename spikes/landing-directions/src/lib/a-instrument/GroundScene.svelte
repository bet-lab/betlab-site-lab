<script lang="ts">
	// The ground field stage: a decorative WebGL canvas (aria-hidden) plus drifting reticles.
	// What the picture means is said in text (the figure caption and the readout strip).
	import { onMount } from 'svelte';
	import { RETICLES, type SeasonState } from './field.js';

	let { onseason }: { onseason?: (s: SeasonState) => void } = $props();

	let host: HTMLDivElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let retEls: HTMLDivElement[] = $state([]);
	let tagEls: HTMLSpanElement[] = $state([]);
	let leaderEls: SVGPathElement[] = $state([]);
	let mode = $state<'pending' | 'webgl' | 'fallback'>('pending');

	onMount(() => {
		let stop: (() => void) | undefined;
		let gone = false;
		const forceFallback = new URLSearchParams(window.location.search).has('nogl');
		import('./scene.js').then(({ startScene }) => {
			if (gone || !host || !canvas) return;
			stop = startScene({
				host,
				canvas,
				reticles: RETICLES.map((spec, i) => ({
					spec,
					el: retEls[i],
					tag: tagEls[i],
					leader: leaderEls[i]
				})),
				onSeason: (s) => onseason?.(s),
				onMode: (m) => (mode = m),
				forceFallback
			});
		});
		return () => {
			gone = true;
			stop?.();
		};
	});
</script>

<div class="stage" bind:this={host} data-mode={mode}>
	<canvas class="field" bind:this={canvas} aria-hidden="true"></canvas>
	<div class="reticles" aria-hidden="true">
		{#each RETICLES as r, i (r.id)}
			<div
				class="reticle"
				class:wide-only={r.wideOnly}
				style:z-index={RETICLES.length - i}
				bind:this={retEls[i]}
			>
				<svg class="ring" width="1" height="1">
					<circle class="outer" r="15" />
					<circle class="dot" r="1.8" />
					<path class="ticks" d="M0 -20 V-16 M0 16 V20 M-20 0 H-16 M16 0 H20" />
					<path class="leader" bind:this={leaderEls[i]} d="M19 0 H48" />
				</svg>
				<span class="tag"><span bind:this={tagEls[i]}>{r.label}</span></span>
			</div>
		{/each}
	</div>
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	/* Trails fade into the dark at the sides and bottom (Modal-style radial mask), canvas only. */
	.stage :global(canvas.field) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		mask-image: radial-gradient(120% 96% at 50% 42%, #000 58%, transparent 100%);
	}
	.reticles {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.reticle {
		--tx: 48px;
		--ty: 0px;
		position: absolute;
		left: 0;
		top: 0;
		width: 0;
		height: 0;
		opacity: 0;
		will-change: transform;
	}
	.ring {
		position: absolute;
		left: 0;
		top: 0;
		overflow: visible;
		fill: none;
		stroke: var(--a-text);
		stroke-width: 1;
	}
	.outer {
		stroke-dasharray: 2 2.6;
		stroke-opacity: 0.9;
	}
	.dot {
		fill: var(--a-heat);
		stroke: none;
	}
	.leader {
		stroke-opacity: 0.55;
	}
	.tag {
		position: absolute;
		left: 0;
		top: 0;
		transform: translate(var(--tx), calc(var(--ty) - 50%));
		padding: 2px 6px;
		white-space: nowrap;
		font: 400 10.5px/16px var(--a-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		font-variant-numeric: tabular-nums;
		color: var(--a-text);
		background: rgba(5, 8, 11, 0.8);
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 4px;
	}
	.reticle:global(.left) .tag {
		transform: translate(calc(var(--tx) - 100%), calc(var(--ty) - 50%));
	}
	@media (max-width: 719px) {
		.wide-only {
			display: none;
		}
		.tag {
			font-size: 9.5px;
			line-height: 14px;
			letter-spacing: 0.03em;
			padding: 1px 5px;
		}
	}
</style>
