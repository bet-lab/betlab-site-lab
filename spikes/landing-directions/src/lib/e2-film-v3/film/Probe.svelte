<script lang="ts">
	// A point that goes along the picture with the page's scroll, and what is told of it (types.ts, Probe). The words keep
	// their place, so they can be read while their values change, and a hairline goes from the edge of them nearest the
	// point to its rim. The panel reads the same values out.
	import type { Probe } from './types.js';

	let { probe, upright, part }: { probe: Probe; upright: boolean; part: readonly number[] } = $props();

	/** The frame and the words as they are laid out (px). */
	let w = $state(0);
	let h = $state(0);
	let bw = $state(0);
	let bh = $state(0);
	/** How far the words keep from the frame's sides, and the hairline from the words. */
	const SIDE = 20;
	const GAP = 9;
	/** A window lower than this has the area's words level with the middle of the picture. */
	const LOW = 600;
	/** The point's own size: it grows with the type. */
	const r = $derived(Math.max(4.2, w * 0.0031));

	const inFrame = ([x, y]: readonly [number, number]) => [((x - part[0]) / part[2]) * w, ((y - part[1]) / part[3]) * h];
	const point = $derived(inFrame(probe.at));
	const box = $derived.by(() => {
		const [x, y] = inFrame(probe.words[upright ? 'tall' : h < LOW ? 'low' : 'at']);
		return [Math.max(SIDE, Math.min(x, w - bw - SIDE)), Math.min(y, h - bh)];
	});
	/** Where the hairline leaves the words, and where it meets the point's rim. */
	const from = $derived([Math.min(Math.max(point[0], box[0] - GAP), box[0] + bw + GAP), Math.min(Math.max(point[1], box[1] - GAP * 0.6), box[1] + bh + GAP * 0.6)]);
	const far = $derived(Math.hypot(point[0] - from[0], point[1] - from[1]));
	const to = $derived([0, 1].map((i) => point[i] + ((from[i] - point[i]) * (r + 2.5)) / Math.max(far, r + 2.5)));
</script>

<div class="all" bind:clientWidth={w} bind:clientHeight={h}>
	{#if w && bw}
		<svg width={w} height={h}>
			<line class="under" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
			<line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
			<circle cx={point[0]} cy={point[1]} {r} />
		</svg>
	{/if}
	<div class="words" style:left="{box[0]}px" style:top="{box[1]}px" bind:clientWidth={bw} bind:clientHeight={bh}>
		{#each probe.rows as [name, value] (name)}<span>{name}</span><b>{value}</b>{/each}
	</div>
</div>

<style>
	.all,
	svg {
		position: absolute;
		inset: 0;
	}
	svg {
		overflow: visible;
	}
	line {
		stroke: rgb(255 255 255 / 0.92);
		stroke-width: 1;
	}
	.under {
		stroke: rgb(8 11 14 / 0.3);
		stroke-width: 3;
	}
	circle {
		fill: #fff;
		stroke: rgb(13 18 22 / 0.8);
		stroke-width: 1;
	}
	/* (the type of the frame's other words on the picture: FilmScene's .marks) */
	.words {
		position: absolute;
		display: grid;
		grid-template-columns: auto auto;
		gap: 0.22em 0.55em;
		color: #fff;
		font-size: clamp(13px, 1.12vw, 17px);
		line-height: 1.2;
		font-weight: 480;
		white-space: nowrap;
		text-shadow:
			0 0 1px rgb(8 11 14 / 0.5),
			0 1px 3px rgb(8 11 14 / 0.6),
			0 0 14px rgb(8 11 14 / 0.55);
	}
	b {
		font-weight: 620;
		font-variant-numeric: tabular-nums;
		text-align: end;
	}
</style>
