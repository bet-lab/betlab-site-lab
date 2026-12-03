<script lang="ts">
	// Tiny forecast drawing for the learning lens: observed line, then a median and a widening band.
	// The series is generated from a seed: illustrative shape only, no data.
	import { area, line, curveMonotoneX } from 'd3-shape';

	let { seed = 1, color = '#0b8f7e' }: { seed?: number; color?: string } = $props();

	const W = 156;
	const H = 46;
	const nObs = 18;
	const nFc = 10;

	const series = $derived.by(() => {
		const ys: number[] = [];
		for (let i = 0; i < nObs + nFc; i++) ys.push(0.5 + 0.26 * Math.sin(i * 0.48 + seed) + 0.07 * Math.sin(i * 1.7 + seed * 3));
		return ys;
	});
	const x = (i: number) => 2 + (i / (nObs + nFc - 1)) * (W - 4);
	const y = (v: number) => H - 8 - v * (H - 14);
	const now = $derived(x(nObs - 1));

	const obs = $derived(
		line<number>()
			.x((_, i) => x(i))
			.y((v) => y(v))
			.curve(curveMonotoneX)(series.slice(0, nObs)) ?? ''
	);
	const fc = $derived(series.slice(nObs - 1).map((v, k) => ({ i: nObs - 1 + k, v, s: 0.02 + k * 0.024 })));
	const med = $derived(
		line<{ i: number; v: number }>()
			.x((d) => x(d.i))
			.y((d) => y(d.v))
			.curve(curveMonotoneX)(fc) ?? ''
	);
	const band = $derived(
		area<{ i: number; v: number; s: number }>()
			.x((d) => x(d.i))
			.y0((d) => y(d.v - d.s))
			.y1((d) => y(d.v + d.s))
			.curve(curveMonotoneX)(fc) ?? ''
	);
</script>

<svg viewBox="0 0 {W} {H}" width={W} height={H} aria-hidden="true">
	<line x1="0" x2={W} y1={H - 4.5} y2={H - 4.5} stroke="currentColor" stroke-opacity="0.22" stroke-width="0.75" />
	{#each [0, 4, 8, 12, 16, 20, 24] as k (k)}
		<line x1={x(k)} x2={x(k)} y1={H - 4.5} y2={H - 2.5} stroke="currentColor" stroke-opacity="0.3" stroke-width="0.75" />
	{/each}
	<line x1={now} x2={now} y1="3" y2={H - 4.5} stroke="currentColor" stroke-opacity="0.35" stroke-width="0.75" stroke-dasharray="1.5 1.5" />
	<path d={band} fill={color} fill-opacity="0.2" />
	<path d={obs} fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
	<path d={med} fill="none" stroke={color} stroke-width="1.4" stroke-dasharray="3 2" />
	<circle cx={now} cy={y(series[nObs - 1])} r="1.8" fill="currentColor" /></svg>
