<script lang="ts">
	// Specimen for the sticky left lane: one building lifted out of the plan and drawn large — its
	// load so far today, then the posterior predictive band. Static SVG from the same toy model.
	import { HOURS, anchorBand, gauss, loadShape, mulberry32, posterior } from './district.js';

	const W = 440;
	const H = 500;
	const pad = { l: 8, r: 44, t: 28, b: 56 };
	const NOW = 13; // illustrative issue hour

	const shape = loadShape('office', 212);
	const rand = mulberry32(5);
	const obs = Array.from(shape, (v) => Math.max(0.03, v * 0.96 + gauss(rand) * 0.025));
	const fc = posterior(shape, 7, 212);
	anchorBand(fc, obs[NOW], NOW, 1);
	const ghosts = [11, 12, 13, 14].map((s) => loadShape('office', s));

	const x = (h: number) => pad.l + (h / HOURS) * (W - pad.l - pad.r);
	const y = (v: number) => H - pad.b - v * (H - pad.t - pad.b);

	type Pt = readonly [number, number];
	/** Catmull–Rom through points, as cubic Béziers (`cont` joins onto the current path). */
	function spline(pts: Pt[], cont = false) {
		const n = pts.length;
		const at = (i: number) => pts[Math.max(0, Math.min(n - 1, i))];
		let d = `${cont ? 'L' : 'M'}${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
		for (let i = 0; i < n - 1; i++) {
			const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
			const c1x = p1[0] + (p2[0] - p0[0]) / 6;
			const c1y = p1[1] + (p2[1] - p0[1]) / 6;
			const c2x = p2[0] - (p3[0] - p1[0]) / 6;
			const c2y = p2[1] - (p3[1] - p1[1]) / 6;
			d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
		}
		return d;
	}
	const pts = (vals: ArrayLike<number>, from: number, to: number): Pt[] =>
		Array.from({ length: to - from + 1 }, (_, i) => [x(from + i), y(vals[from + i])] as const);
	const curve = (vals: ArrayLike<number>, from: number, to: number) => spline(pts(vals, from, to));
	const band = (lo: ArrayLike<number>, hi: ArrayLike<number>) =>
		`${curve(hi, NOW, HOURS)} ${spline(pts(lo, NOW, HOURS).reverse(), true)} Z`;

	const outer = band(fc[0], fc[4]);
	const inner = band(fc[1], fc[3]);
	const median = curve(fc[2], NOW, HOURS);
	const observed = curve(obs, 0, NOW);
	const ghostPaths = ghosts.map((g) => curve(g, 0, HOURS));
	const ticks = [0, 6, 12, 18, 24];
</script>

<figure class="specimen">
	<svg viewBox="0 0 {W} {H}" role="img" aria-labelledby="c2-spec-title c2-spec-desc">
		<title id="c2-spec-title">One building's load today with its posterior predictive band</title>
		<desc id="c2-spec-desc">
			Load observed until 13:00, then a forecast drawn as a median line inside 25–75 and 10–90
			percent bands; neighbouring buildings of the same kind are drawn faintly behind. Synthetic,
			illustrative data.
		</desc>
		{#each ghostPaths as g, i (i)}
			<path class="ghost" d={g} />
		{/each}
		<path class="band10" d={outer} />
		<path class="band25" d={inner} />
		<path class="median" d={median} />
		<path class="obs" d={observed} />
		<line class="now" x1={x(NOW)} x2={x(NOW)} y1={pad.t} y2={H - pad.b} />
		<text class="lab" x={x(NOW) - 6} y={pad.t + 4} text-anchor="end">today</text>
		<text class="lab" x={x(NOW) + 6} y={pad.t + 4}>forecast</text>
		<line class="rule" x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} />
		{#each ticks as t (t)}
			<line class="tick" x1={x(t)} x2={x(t)} y1={H - pad.b} y2={H - pad.b + 5} />
			<text class="lab" x={x(t)} y={H - pad.b + 19} text-anchor="middle">{String(t).padStart(2, '0')}</text>
		{/each}
	</svg>
	<figcaption>one building of many · synthetic data · illustrative</figcaption>
</figure>

<style>
	.specimen {
		margin: 0;
		width: min(100%, 440px);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.rule {
		stroke: var(--c-ink);
		stroke-width: 1;
	}
	.tick {
		stroke: var(--c-ink);
		stroke-width: 0.75;
	}
	.ghost {
		fill: none;
		stroke: rgba(11, 11, 11, 0.2);
		stroke-width: 0.75;
	}
	.band10 {
		fill: rgba(180, 96, 47, 0.15);
	}
	.band25 {
		fill: rgba(180, 96, 47, 0.3);
	}
	.median {
		fill: none;
		stroke: rgba(180, 96, 47, 0.9);
		stroke-width: 1.5;
	}
	.obs {
		fill: none;
		stroke: var(--c-ink);
		stroke-width: 1.5;
	}
	.now {
		stroke: var(--c-ink);
		stroke-width: 0.5;
		stroke-dasharray: 2 3;
	}
	.lab {
		font: 400 11px var(--c-mono);
		fill: var(--c-paragraph);
	}
	figcaption {
		margin-top: 10px;
		font: 400 12px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		color: var(--c-paragraph);
	}
</style>
