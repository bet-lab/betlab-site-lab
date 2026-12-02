<script lang="ts">
	// Specimen for the sticky left lane: one day of the synthetic forecast drawn large and front-on,
	// the copper band of the object under a loupe. Static SVG built from the same toy model.
	import { DAYS, HOURS, NOW_HOUR, anchorBand, makeForecast, makeYear } from './load.js';

	const W = 440;
	const H = 500;
	const pad = { l: 8, r: 44, t: 28, b: 56 };
	const NOW = NOW_HOUR; // hours observed before the forecast is issued (illustrative)

	const year = makeYear();
	const day = DAYS - 1;
	const fc = makeForecast(year, day, 0, 3);
	const obs = year.load[day];
	// same treatment as the object: the band opens out of the observation over the first hour
	anchorBand(fc.q, obs[NOW], NOW, 1);

	const x = (h: number) => pad.l + (h / HOURS) * (W - pad.l - pad.r);
	// front view: load grows upward from the hour axis
	const y = (v: number) => H - pad.b - v * (H - pad.t - pad.b);

	type Pt = readonly [number, number];
	/** Catmull–Rom through points, as cubic Béziers (no leading move when `cont`). */
	function spline(pts: Pt[], cont = false) {
		const n = pts.length;
		const at = (i: number) => pts[Math.max(0, Math.min(n - 1, i))];
		let d = cont ? '' : `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
		if (cont) d += ` L${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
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
		`${curve(hi, NOW, HOURS)}${spline(pts(lo, NOW, HOURS).reverse(), true)} Z`;

	const outer = band(fc.q[0], fc.q[4]);
	const inner = band(fc.q[1], fc.q[3]);
	const median = curve(fc.q[2], NOW, HOURS);
	const observed = curve(obs, 0, NOW);
	const ghosts = [day - 7, day - 6, day - 2, day - 1].map((d) => curve(year.load[d], 0, HOURS));
	const ticks = [0, 6, 12, 18, 24];
	const quant = [
		{ k: 4, t: 'p90' },
		{ k: 2, t: 'p50' },
		{ k: 0, t: 'p10' }
	];
	// keep end labels from colliding
	const ends = quant.map((q) => y(fc.q[q.k][HOURS]));
	for (let i = 1; i < ends.length; i++) ends[i] = Math.max(ends[i], ends[i - 1] + 13);
</script>

<figure class="specimen">
	<svg viewBox="0 0 {W} {H}" role="img" aria-labelledby="c-spec-title c-spec-desc">
		<title id="c-spec-title">One day of synthetic building load with its probabilistic forecast</title>
		<desc id="c-spec-desc">
			Observed load until 13:00, then a forecast drawn as a median line inside 25–75 and 10–90
			percent bands. Earlier days are drawn faintly behind it. Synthetic, illustrative data.
		</desc>
		{#each ghosts as g, i (i)}
			<path class="ghost" d={g} />
		{/each}
		<path class="band10" d={outer} />
		<path class="band25" d={inner} />
		<path class="median" d={median} />
		<path class="obs" d={observed} />
		<line class="now" x1={x(NOW)} x2={x(NOW)} y1={pad.t} y2={H - pad.b} />
		<text class="lab" x={x(NOW) - 6} y={pad.t + 4} text-anchor="end">observed</text>
		<text class="lab" x={x(NOW) + 6} y={pad.t + 4}>forecast, issued 13:00</text>
		<line class="rule" x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} />
		{#each ticks as t (t)}
			<line class="tick" x1={x(t)} x2={x(t)} y1={H - pad.b} y2={H - pad.b + 5} />
			<text class="lab" x={x(t)} y={H - pad.b + 19} text-anchor="middle">{String(t).padStart(2, '0')}</text>
		{/each}
		{#each quant as q, i (q.k)}
			<text class="lab" x={W - pad.r + 8} y={ends[i] + 4}>{q.t}</text>
		{/each}
		<text class="lab" x={pad.l} y={H - 8}>hour of day · load, normalised</text>
	</svg>
	<figcaption>synthetic data · illustrative</figcaption>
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
