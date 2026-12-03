<script lang="ts">
	// Machine-learning forecasting: transfer learning as a data network between buildings, drawn on a
	// straight-down aerial of a downtown block. Four source roofs are outlined exactly on their
	// parapets; a straight link leaves each roof edge for a shared model at the crossroads; one link
	// carries what it learned to a new building (amber), whose forecast appears in the readout.
	// Crisp straight lines, one accent, two labels, no numbers.
	import Leader from './Leader.svelte';
	import { along, clamp01, sample, seg, type Frame } from './motion.js';

	let { f, w, h }: { f: Frame; w: number; h: number } = $props();

	type Rect = { id: string; x: number; y: number; w: number; h: number };
	const r = (id: string, x0: number, y0: number, x1: number, y1: number): Rect => ({
		id,
		x: x0,
		y: y0,
		w: x1 - x0,
		h: y1 - y0
	});
	// Roof parapets in clip pixels (1280×720), read off the frame.
	const sources: Rect[] = [
		r('B-01', 398, 46, 604, 221),
		r('B-02', 114, 253, 598, 347),
		r('B-03', 646, 237, 1124, 341),
		r('B-04', 913, 448, 1119, 551)
	];
	// (The long roof at 177–605 × 446–541 is left out: it sits under the caption.)
	const target = r('B-05', 653, 447, 874, 555);
	const NODE = [631, 386] as const;

	/** Where the segment from the rect's centre toward `q` leaves the rect. */
	function exitPoint(b: Rect, q: readonly [number, number]): [number, number] {
		const cx = b.x + b.w / 2;
		const cy = b.y + b.h / 2;
		const dx = q[0] - cx;
		const dy = q[1] - cy;
		const tx = dx ? b.w / 2 / Math.abs(dx) : Infinity;
		const ty = dy ? b.h / 2 / Math.abs(dy) : Infinity;
		const t = Math.min(tx, ty);
		return [cx + dx * t, cy + dy * t];
	}
	const links = sources.map((b) => [exitPoint(b, NODE), [NODE[0], NODE[1]]] as const);
	const tIn = exitPoint(target, NODE);
	const transfer = [[NODE[0], NODE[1]], tIn] as const;

	const dRoof = (i: number) => seg(f.p, 0.02 + i * 0.04, 0.2 + i * 0.04);
	const dLink = (i: number) => seg(f.p, 0.26 + i * 0.03, 0.4 + i * 0.03);
	const dNode = $derived(seg(f.p, 0.44, 0.54));
	const dTransfer = $derived(seg(f.p, 0.54, 0.66));
	const dTarget = $derived(seg(f.p, 0.6, 0.72));
	const live = $derived(seg(f.p, 0.42, 0.5));
	const tL = (i: number) => clamp01((f.p - (0.5 + i * 0.16)) / 0.26);

	const lerp = (a: readonly [number, number], b: readonly [number, number], k: number) =>
		[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] as const;
	const xferEnd = $derived(lerp(transfer[0], transfer[1], dTransfer));
	// Shape only (illustrative): the new building's first forecast.
	const forecast = sample(28, (x) => 0.32 + 0.34 * Math.sin(Math.PI * Math.min(1, x * 1.08)) ** 2 + 0.03 * Math.sin(x * 15));
	const perim = (b: Rect) => `M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}Z`;
</script>

<svg class="ov" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true">
	{#each sources as b, i (b.id)}
		<path class="roof" d={perim(b)} pathLength="1" style:stroke-dashoffset={1 - dRoof(i)} />
		{#each [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]] as c, k (k)}
			<rect class="corner" x={c[0] - 2} y={c[1] - 2} width="4" height="4" style:opacity={dRoof(i)} />
		{/each}
	{/each}

	{#each links as [a, b], i (i)}
		{@const e = lerp(a, b, dLink(i))}
		<line class="link" x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} />
		<circle class="port" cx={a[0]} cy={a[1]} r={3 * dLink(i)} />
		<circle
			class="sig"
			cx={along([a, b], (f.clock * 0.42 + i * 0.21) % 1)[0]}
			cy={along([a, b], (f.clock * 0.42 + i * 0.21) % 1)[1]}
			r="2.4"
			style:opacity={live}
		/>
	{/each}

	<!-- Shared model at the crossroads -->
	<g transform="translate({NODE[0]} {NODE[1]})" style:opacity={dNode}>
		<circle class="ring" r={22 * dNode} style:transform="rotate({f.clock * 12}deg)" />
		<circle class="core" r={8 * dNode} />
	</g>

	<!-- Transfer to the new building -->
	<line class="link xfer" x1={transfer[0][0]} y1={transfer[0][1]} x2={xferEnd[0]} y2={xferEnd[1]} />
	{#each [0, 0.5] as k (k)}
		{@const q = along(transfer, (f.clock * 0.5 + k) % 1)}
		<circle class="sig xfer" cx={q[0]} cy={q[1]} r="2.6" style:opacity={dTarget} />
	{/each}
	<rect
		class="target-fill"
		x={target.x}
		y={target.y}
		width={target.w}
		height={target.h}
		style:opacity={dTarget}
	/>
	<path class="roof target" d={perim(target)} pathLength="1" style:stroke-dashoffset={1 - dTarget} />
</svg>

<Leader
	x={(NODE[0] - 16) / w}
	y={(NODE[1] + 16) / h}
	dir="down-left"
	run={30}
	rise={14}
	name="Shared model"
	note={false}
	t={tL(0)}
/>
<div class="desk">
	<Leader
		x={(target.x + target.w / 2) / w}
		y={(target.y + target.h) / h}
		dir="down-left"
		run={24}
		rise={44}
		name="New building · forecast"
		trace={forecast}
		t={tL(1)}
	/>
</div>

<style>
	.ov {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.roof {
		fill: none;
		stroke: #fff;
		stroke-width: 1.2;
		stroke-dasharray: 1;
		filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.55));
	}
	.corner {
		fill: #fff;
	}
	.link {
		stroke: rgba(255, 255, 255, 0.9);
		stroke-width: 1;
		filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.7));
	}
	.port {
		fill: #0e0f11;
		stroke: #fff;
		stroke-width: 1;
	}
	.sig {
		fill: #fff;
		filter: drop-shadow(0 0 3px rgba(255, 255, 255, 0.8));
	}
	.ring {
		fill: rgba(14, 15, 17, 0.35);
		stroke: #fff;
		stroke-width: 1;
		stroke-dasharray: 2 4;
		transform-box: fill-box;
		transform-origin: center;
	}
	.core {
		fill: #fff;
	}
	.xfer,
	.target {
		stroke: var(--b-accent);
	}
	.link.xfer {
		stroke-width: 1.5;
	}
	.sig.xfer {
		fill: var(--b-accent);
		filter: drop-shadow(0 0 4px var(--b-accent));
	}
	.roof.target {
		stroke-width: 1.6;
	}
	.target-fill {
		fill: color-mix(in srgb, var(--b-accent) 16%, transparent);
	}
	.desk {
		display: contents;
	}
	@media (max-width: 700px) {
		.desk {
			display: none;
		}
	}
</style>
