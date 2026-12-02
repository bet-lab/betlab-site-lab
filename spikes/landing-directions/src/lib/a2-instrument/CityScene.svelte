<script lang="ts">
	// The city stage: a decorative WebGL canvas (aria-hidden) and one reticle that reads a building
	// the day has just passed over. What the picture means is said in text (caption and hour strip).
	import { onMount } from 'svelte';

	let { onclock }: { onclock?: (hour: number) => void } = $props();

	let host: HTMLDivElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let retEl: HTMLDivElement | undefined = $state();
	let tagEl: HTMLSpanElement | undefined = $state();
	let leaderEl: SVGPathElement | undefined = $state();
	let mode = $state<'pending' | 'webgl' | 'fallback'>('pending');

	onMount(() => {
		let stop: (() => void) | undefined;
		let gone = false;
		const forceFallback = new URLSearchParams(window.location.search).has('nogl');
		import('./scene.js').then(({ startScene }) => {
			if (gone || !host || !canvas || !retEl || !tagEl || !leaderEl) return;
			stop = startScene({
				host,
				canvas,
				reticle: { el: retEl, tag: tagEl, leader: leaderEl },
				onClock: (h) => onclock?.(h),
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
		<div class="reticle" bind:this={retEl}>
			<svg class="ring" width="1" height="1">
				<circle class="outer" r="15" />
				<circle class="dot" r="1.8" />
				<path class="ticks" d="M0 -20 V-16 M0 16 V20 M-20 0 H-16 M16 0 H20" />
				<path class="leader" bind:this={leaderEl} d="M10.6 -10.6 L36 -36 H56" />
			</svg>
			<span class="tag"><span bind:this={tagEl}>BLDG</span></span>
		</div>
	</div>
</div>

<style>
	.stage {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	/* The dial and the ground fade into the dark at the edges, canvas only. */
	.stage :global(canvas.field) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
		mask-image: radial-gradient(64% 62% at 50% 52%, #000 70%, transparent 100%);
	}
	.reticles {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.reticle {
		--tx: 56px;
		--ty: -36px;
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
		.tag {
			font-size: 9.5px;
			line-height: 14px;
			letter-spacing: 0.03em;
			padding: 1px 5px;
		}
	}
</style>
