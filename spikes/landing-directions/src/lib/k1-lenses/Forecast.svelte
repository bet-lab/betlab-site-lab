<script lang="ts">
	// Tiny forecast drawing for the learning lens: observed line, then a median and a widening band.
	// The series is generated from a seed: illustrative shape only, no data.
	import { area, line, curveMonotoneX } from 'd3-shape';

	let { seed = 1, color = '#0b8f7e' }: { seed?: number; color?: string } = $props();

	const W = 132;
	const H = 44;
	const nObs = 18;
	const nFc = 10;

	const series = $derived.by(() => {
		const ys: number[] = [];
		for (let i = 0; i < nObs + nFc; i++) {
			ys.push(0.5 + 0.28 * Math.sin(i * 0.48 + seed) + 0.08 * Math.sin(i * 1.7 + seed * 3));
		}
		return ys;
	});
	const x = (i: number) => (i / (nObs + nFc - 1)) * W;
	const y = (v: number) => H - 4 - v * (H - 8);

	const obs = $derived(
		line<number>()
			.x((_, i) => x(i))
			.y((v) => y(v))
			.curve(curveMonotoneX)(series.slice(0, nObs)) ?? ''
	);
	const fc = $derived(series.slice(nObs - 1).map((v, k) => ({ i: nObs - 1 + k, v, s: 0.03 + k * 0.022 })));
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
	<line x1={x(nObs - 1)} x2={x(nObs - 1)} y1="2" y2={H - 2} stroke="currentColor" stroke-opacity="0.25" stroke-dasharray="2 2" />
	<path d={band} fill={color} fill-opacity="0.22" />
	<path d={obs} fill="none" stroke="currentColor" stroke-width="1.4" />
	<path d={med} fill="none" stroke={color} stroke-width="1.6" stroke-dasharray="3 2" />
</svg>
