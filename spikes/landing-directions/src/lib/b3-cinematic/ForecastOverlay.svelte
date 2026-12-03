<script lang="ts">
	// Probabilistic forecasting — drawn on a facade in falling snow. The plot is registered to the
	// building: its baseline is the floor joint at y=612, its top the joint at y=128, the observed load
	// runs across the glazed bays, "now" sits on the pilaster where the glazing ends (x=836), and the
	// forecast fans out across the blank cladding, whose panel joints (x=990, 1160) are the horizon
	// ticks. With scroll: observed line → now → the fan opens (two quantile bands, sample paths, the
	// median) → a reading at the peak. Values illustrative.
	import Leader from './Leader.svelte';
	import { clamp01, lin, pts, seg, type Frame } from './motion.js';

	let { f, w, h }: { f: Frame; w: number; h: number } = $props();

	const X0 = 330; // clear of the caption, lower left
	const NOW = 836;
	const X1 = 1196; // inside the frame at 16:10 too
	const BASE = 612;
	const TOP = 150;
	const Y = (v: number) => BASE - v * (BASE - TOP);

	// Observed: a smooth load shape across the glazing (illustrative).
	const past: [number, number][] = Array.from({ length: 49 }, (_, i) => {
		const x = i / 48;
		const v = 0.3 + 0.24 * Math.sin(Math.PI * x * 1.3 - 0.2) ** 2 + 0.035 * Math.sin(x * 23) + 0.1 * x;
		return [X0 + (NOW - X0) * x, Y(v)];
	});
	const v0 = (BASE - past[past.length - 1][1]) / (BASE - TOP);

	// Forecast: median, two quantile bands, and sample paths from a seeded random walk.
	const N = 30;
	const fx = (j: number) => NOW + ((X1 - NOW) * j) / N;
	const median = Array.from({ length: N + 1 }, (_, j) => {
		const x = j / N;
		return v0 + 0.27 * Math.sin(Math.PI * x * 0.92) ** 1.4 + 0.03 * x;
	});
	const spread = (j: number) => 0.012 + 0.15 * (j / N) ** 0.8;
	const band = (k: number) => {
		const up = median.map((m, j) => [fx(j), Y(Math.min(1.05, m + k * spread(j)))] as const);
		const lo = median.map((m, j) => [fx(j), Y(Math.max(0, m - k * spread(j)))] as const).reverse();
		return pts([...up, ...lo]);
	};
	const outer = band(1.28);
	const inner = band(0.67);
	const medianPts = pts(median.map((m, j) => [fx(j), Y(m)] as const));

	// Sample paths: smooth, seeded — each a slow wobble whose size follows the spread.
	let seed = 11;
	const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
	const samples = Array.from({ length: 9 }, () => {
		const a = (rnd() - 0.5) * 2.2;
		const b = (rnd() - 0.5) * 0.9;
		const ph = rnd() * Math.PI * 2;
		const path = median.map((m, j) => {
			const x = j / N;
			const z = (a * x + b * Math.sin(ph + x * 5)) * spread(j);
			return [fx(j), Y(Math.max(0, m + z))] as const;
		});
		return pts(path);
	});

	const peakJ = median.indexOf(Math.max(...median));
	const peak = [fx(peakJ), Y(median[peakJ])] as const;

	const dPast = $derived(seg(f.p, 0.04, 0.3));
	const dNow = $derived(seg(f.p, 0.26, 0.36));
	const dFan = $derived(seg(f.p, 0.34, 0.6));
	const dSample = (i: number) => seg(f.p, 0.36 + i * 0.016, 0.56 + i * 0.016);
	const dTicks = $derived(seg(f.p, 0.5, 0.62));
	const tPeak = $derived(lin(f.p, 0.62, 0.82));
</script>

<svg class="ov" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true">
	<defs>
		<clipPath id="b3-fan">
			<rect x={NOW} y="0" width={(X1 - NOW + 4) * dFan} height={h} />
		</clipPath>
	</defs>

	<!-- Horizon ticks on the cladding's panel joints -->
	<g class="ticks" style:opacity={dTicks}>
		{#each [990, 1160] as x (x)}
			<line x1={x} x2={x} y1={BASE - 8} y2={BASE + 8} />
		{/each}
		<line x1={NOW} x2={X1} y1={BASE} y2={BASE} class="axis" />
	</g>

	<!-- Fan -->
	<g clip-path="url(#b3-fan)">
		<polygon class="outer" points={outer} />
		<polygon class="inner" points={inner} />
		{#each samples as s, i (i)}
			<polyline class="sample" points={s} pathLength="1" style:stroke-dashoffset={1 - dSample(i)} />
		{/each}
		<polyline class="median" points={medianPts} />
	</g>

	<!-- Observed -->
	<polyline class="past-under" points={pts(past)} pathLength="1" style:stroke-dashoffset={1 - dPast} />
	<polyline class="past" points={pts(past)} pathLength="1" style:stroke-dashoffset={1 - dPast} />

	<!-- Now -->
	<line class="now" x1={NOW} x2={NOW} y1={TOP - 30} y2={TOP - 30 + (BASE + 20 - TOP + 30) * dNow} />
	<circle class="now-dot" cx={NOW} cy={past[past.length - 1][1]} r={3.5 * dNow} />
</svg>

<div class="tag now-tag" style:left="{(NOW / w) * 100}%" style:top="{((TOP - 30) / h) * 100}%" style:opacity={dNow}>
	Now
</div>
<div class="tag dark q90" style:left="{(X1 / w) * 100}%" style:top="{((BASE - (BASE - TOP) * (median[N] + 1.28 * spread(N))) / h) * 100}%" style:opacity={dTicks}>
	P90
</div>
<div class="tag dark q10" style:left="{(X1 / w) * 100}%" style:top="{((BASE - (BASE - TOP) * (median[N] - 1.28 * spread(N))) / h) * 100}%" style:opacity={dTicks}>
	P10
</div>
<div class="tag dark hz" style:left="{((NOW + 12) / w) * 100}%" style:top="{((BASE + 14) / h) * 100}%" style:opacity={dTicks}>
	Horizon →
</div>
<div class="desk">
	<Leader
		x={peak[0] / w}
		y={peak[1] / h}
		dir="up-right"
		run={40}
		rise={58}
		tone="dark"
		name="Expected peak"
		value="412 kW · P10–P90 352–486"
		t={tPeak}
	/>
</div>
<div class="phone">
	<Leader
		x={peak[0] / w}
		y={peak[1] / h}
		dir="up-left"
		run={20}
		rise={58}
		tone="dark"
		name="Expected peak"
		value="412 kW · P10–P90 352–486"
		t={tPeak}
	/>
</div>
<div class="tag dark obs" style:left="{((X0 + 4) / w) * 100}%" style:top="{((past[0][1] - 16) / h) * 100}%" style:opacity={clamp01(dPast * 4)}>
	Observed
</div>

<style>
	.ov {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.outer {
		fill: rgba(43, 40, 38, 0.1);
	}
	.inner {
		fill: rgba(43, 40, 38, 0.14);
	}
	.sample {
		fill: none;
		stroke: rgba(43, 40, 38, 0.3);
		stroke-width: 0.9;
		stroke-dasharray: 1;
	}
	.median {
		fill: none;
		stroke: var(--b-ink);
		stroke-width: 1.4;
		stroke-dasharray: 4 3;
	}
	.past,
	.past-under {
		fill: none;
		stroke-linejoin: round;
		stroke-linecap: round;
		stroke-dasharray: 1;
	}
	.past-under {
		stroke: rgba(14, 15, 17, 0.32);
		stroke-width: 2.6;
	}
	.past {
		stroke: #fff;
		stroke-width: 1.4;
	}
	.now {
		stroke: var(--b-ink);
		stroke-width: 1;
	}
	.now-dot {
		fill: #fff;
		stroke: var(--b-ink);
		stroke-width: 1.2;
	}
	.ticks line {
		stroke: var(--b-ink);
		stroke-width: 1;
	}
	.ticks .axis {
		stroke: rgba(43, 40, 38, 0.5);
	}

	.tag {
		position: absolute;
		color: #fff;
		font: 400 10.5px/1 var(--b-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		white-space: nowrap;
		pointer-events: none;
		text-shadow: 0 0 3px rgba(0, 0, 0, 0.7);
	}
	.tag.dark {
		color: var(--b-ink);
		text-shadow: 0 0 6px rgba(255, 255, 255, 0.9);
	}
	.now-tag {
		color: var(--b-ink);
		text-shadow: 0 0 6px rgba(255, 255, 255, 0.9);
		transform: translate(8px, -2px);
	}
	.q90,
	.q10 {
		transform: translate(-100%, -50%) translateX(-6px);
	}
	.q90 {
		transform: translate(-100%, -130%);
	}
	.q10 {
		transform: translate(-100%, 40%);
	}
	.obs {
		transform: translateY(-100%);
		color: #fff;
		text-shadow: 0 0 3px rgba(0, 0, 0, 0.8);
	}
	.phone {
		display: none;
	}
	@media (max-width: 700px) {
		.desk {
			display: none;
		}
		.phone {
			display: contents;
		}
	}
</style>
