<script lang="ts">
	// The light draws the field's work on the floor in front of the glass, as it passes.
	// White is what was measured, amber is what was computed. Drawn in plate pixels (2864 × 1618).
	// The stage sets --t: 0 when the light reaches the left end of the drawing, 1/TAIL when it
	// reaches the right end, and on to 1 over a moment after that, so a new reading arrives after the
	// light has gone by.
	import type { PlateId } from './world.js';

	/** c: the centre of the plate in the world. */
	let { id, c }: { id: PlateId; c: number } = $props();

	const TAIL = 1.35;
	const PW = 2864;
	const Y0 = 1352;
	const Y1 = 1462;
	const mid = (Y0 + Y1) / 2;

	type Pt = [number, number];
	const f3 = (v: number) => v.toFixed(3);
	const path = (pts: Pt[]) => {
		// Catmull–Rom through the points, as cubic Béziers.
		let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
		for (let i = 0; i < pts.length - 1; i++) {
			const p0 = pts[Math.max(0, i - 1)];
			const p1 = pts[i];
			const p2 = pts[i + 1];
			const p3 = pts[Math.min(pts.length - 1, i + 2)];
			const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
			const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
			d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
		}
		return d;
	};
	const band = (xs: number[], ys: (x: number) => number, half: (x: number) => number) => {
		const top = path(xs.map((x) => [x, ys(x) - half(x)] as Pt));
		const back = xs.map((x) => [x, ys(x) + half(x)] as Pt).reverse();
		const bottom = path(back);
		return `${top}L${back[0][0].toFixed(1)},${back[0][1].toFixed(1)}${bottom.slice(bottom.indexOf('C'))}Z`;
	};
	const range = (x0: number, x1: number, n: number) =>
		Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1));

	/** A cheap repeatable scatter: the same points on every visit. */
	const rand = (seed: number) => {
		let v = seed;
		return () => {
			v = (v * 16807) % 2147483647;
			return (v - 1) / 2147483646;
		};
	};

	// ---- Probabilistic forecasting: measured points, then a forecast band that tightens as points arrive.
	const F = { x0: 846, now: 1330, x1: 1960 };
	const wave = (x: number) => mid - 4 + 20 * Math.sin((x - 846) / 120) + 9 * Math.sin((x - 846) / 47 + 1.3);
	const seen = range(F.x0, F.now, 15).map((x, i) => [x, wave(x) + (i % 3 === 1 ? 5 : i % 3 === 2 ? -4 : 0)] as Pt);
	const ahead = range(F.now, F.x1, 12);
	const fcLine = path(ahead.map((x) => [x, wave(x)] as Pt));
	const spread = (x: number) => 4 + ((x - F.now) / (F.x1 - F.now)) * 46;
	const wideBand = band(ahead, wave, spread);
	const tightBand = band(ahead, wave, (x) => 3 + (spread(x) - 4) * 0.42);
	const arriving = range(F.now + 44, F.x1 - 30, 9).map((x, i) => [x, wave(x) + (i % 2 ? 6 : -5)] as Pt);

	// ---- Model predictive control: stored heat so far, a plan ahead between limits, re-planned after a new reading.
	const M = { x0: 760, now: 1330, next: 1520, x1: 2104, hi: 1352, lo: 1486 };
	/** Smooth (cosine) interpolation through [s, dy] keys, s from 0 to 1. */
	const keyed = (keys: [number, number][]) => (s: number) => {
		let k = 0;
		while (k < keys.length - 2 && s > keys[k + 1][0]) k++;
		const [s0, y0] = keys[k];
		const [s1, y1] = keys[k + 1];
		const t = Math.min(1, Math.max(0, (s - s0) / (s1 - s0)));
		return y0 + (y1 - y0) * (1 - Math.cos(Math.PI * t)) / 2;
	};
	// Sits a little lower than the other traces, clear of the tank's feet.
	const soc = (x: number) => mid + 12 + 30 * Math.cos((x - 760) / 150) - 8 * Math.sin((x - 760) / 61);
	const nowY = soc(M.now);
	const pastPts = range(M.x0, M.now, 16).map((x) => [x, soc(x)] as Pt);
	// Store heat ahead of the expensive hours, then spend it.
	const plan1 = keyed([[0, 0], [0.18, -22], [0.4, -36], [0.62, -24], [0.82, 10], [1, 34]]);
	const plan1Pts = range(M.now, M.x1, 26).map((x) => [x, nowY + plan1((x - M.now) / (M.x1 - M.now))] as Pt);
	// The next reading comes in below the plan (more was drawn than expected) ...
	const reach = (M.next - M.now) / (M.x1 - M.now);
	const newPast = range(M.now, M.next, 7).map((x) => {
		const s = (x - M.now) / (M.x1 - M.now);
		return [x, nowY + plan1(s) + 26 * Math.pow(s / reach, 1.3)] as Pt;
	});
	const startY = newPast[newPast.length - 1][1];
	// ... so the plan is redrawn from there: charge again, and spend it later.
	const plan2 = keyed([[0, 0], [0.2, -24], [0.45, -36], [0.68, -22], [0.86, 6], [1, 26]]);
	const plan2Pts = range(M.next, M.x1, 22).map((x) => [x, startY + plan2((x - M.next) / (M.x1 - M.next))] as Pt);

	// ---- Thermodynamics · Heat transfer: counterflow, the hot stream falls as the cold one rises.
	const H = { x0: 830, x1: 2032 };
	const ex = (x: number) => 1 - Math.exp(-((x - H.x0) / (H.x1 - H.x0)) * 1.6);
	const norm = ex(H.x1);
	const cold = (x: number) => 1458 - (ex(x) / norm) * 70;
	const hot = (x: number) => 1404 - (ex(x) / norm) * 48;
	const coldD = path(range(H.x0, H.x1, 18).map((x) => [x, cold(x)] as Pt));
	const hotD = path(range(H.x0, H.x1, 18).map((x) => [x, hot(x)] as Pt));
	const ends: Pt[] = [
		[H.x0, cold(H.x0)],
		[H.x1, cold(H.x1)],
		[H.x0, hot(H.x0)],
		[H.x1, hot(H.x1)]
	];

	// ---- Machine learning · AI: labelled samples where data exists, a boundary learned between
	// them, then new samples where there was none, each falling on its side of the boundary.
	const L = { x0: 900, data: 1440, x1: 1975 };
	const edge = (x: number) => 1428 + 20 * Math.sin((x - 900) / 170) + 7 * Math.sin((x - 900) / 63 + 0.7);
	const sample = (x0: number, x1: number, n: number, seed: number) => {
		const r = rand(seed);
		return Array.from({ length: n }, (_, i) => {
			const x = x0 + ((x1 - x0) * (i + 0.15 + r() * 0.7)) / n;
			const above = r() < 0.5;
			const off = 12 + r() * 30;
			return { x, y: edge(x) + (above ? -off : off), above };
		});
	};
	const known = sample(L.x0 + 10, L.data, 22, 7);
	const fresh = sample(L.data + 70, L.x1 - 10, 9, 23);
	const edgeD = path(range(L.x0, L.x1, 24).map((x) => [x, edge(x)] as Pt));

	// ---- Molecular chemistry: how much each candidate structure takes up as the pressure rises;
	// the one that holds the most stays, and measurements land on it.
	const C = { x0: 960, x1: 1960, base: 1512 };
	const uptake = (amount: number, k: number) => (x: number) => {
		const p = (x - C.x0) / (C.x1 - C.x0);
		return C.base - (amount * p) / (k + p);
	};
	// Clear of the spheres and the small spectra they throw on the floor.
	const best = uptake(124, 0.3);
	const others = [uptake(84, 0.55), uptake(50, 0.04)];
	const curve = (f: (x: number) => number) => path(range(C.x0, C.x1, 22).map((x) => [x, f(x)] as Pt));
	const measured = [0.08, 0.2, 0.35, 0.52, 0.7, 0.9].map((s, i) => {
		const x = C.x0 + (C.x1 - C.x0) * s;
		return [x, best(x) + (i % 2 ? 4 : -3)] as Pt;
	});

	/** Where the drawing begins and ends on the plate, in plate pixels. */
	const SPAN: Partial<Record<PlateId, [number, number]>> = {
		forecast: [F.x0, F.x1],
		mpc: [M.x0, M.x1],
		heat: [H.x0, H.x1],
		ml: [L.x0, L.x1],
		mol: [C.x0, C.x1]
	};
	const span = $derived(SPAN[id] ?? [0, PW]);
	/** The world positions the light crosses the drawing between. */
	const wa = $derived(c - 0.5 + span[0] / PW);
	const wb = $derived(c - 0.5 + span[1] / PW);
	/** The value of --t at which the light reaches plate pixel x. */
	const u = (x: number) => (x - span[0]) / (span[1] - span[0]) / TAIL;

	// After the light has left the piece (--t from 1/TAIL to 1).
	const LATE = 1 / TAIL;
	const late = (s: number) => f3(LATE + (1 - LATE) * s);
</script>

<svg
	class="trace"
	data-trace
	data-a={wa.toFixed(4)}
	data-b={wb.toFixed(4)}
	data-tail={TAIL}
	viewBox="0 0 2864 1618"
	preserveAspectRatio="none"
	aria-hidden="true"
>
	{#if id === 'forecast'}
		<path class="area wide" d={wideBand} style:--in={f3(u(F.now + 120))} style:--out={late(0.18)} />
		<path class="area tight" d={tightBand} style:--in={late(0.18)} />
		<path class="calc draw" pathLength="1" d={fcLine} style:--from={f3(u(F.now))} style:--to={f3(u(F.x1))} />
		<line class="now" x1={F.now} x2={F.now} y1={Y0 - 10} y2={Y1 + 10} style:--at={f3(u(F.now))} />
		{#each seen as [x, y], i (i)}
			<circle class="dot seen" cx={x} cy={y} r="5.5" style:--at={f3(u(x))} />
		{/each}
		{#each arriving as [x, y], i (i)}
			<circle class="dot seen" cx={x} cy={y} r="5.5" style:--at={late(0.1 + i * 0.09)} />
		{/each}
	{:else if id === 'mpc'}
		<line class="limit" x1={M.x0} x2={M.x1} y1={M.hi} y2={M.hi} style:--at={f3(u(M.x0))} />
		<line class="limit" x1={M.x0} x2={M.x1} y1={M.lo} y2={M.lo} style:--at={f3(u(M.x0))} />
		<path class="meas draw" pathLength="1" d={path(pastPts)} style:--from={f3(u(M.x0))} style:--to={f3(u(M.now))} />
		<g class="old" style:--out={late(0.05)}>
			<path class="calc draw" pathLength="1" d={path(plan1Pts)} style:--from={f3(u(M.now))} style:--to={f3(u(M.x1))} />
			{#each plan1Pts as [x, y], i (i)}
				<circle class="dot step" cx={x} cy={y} r="4" style:--at={f3(u(x))} />
			{/each}
		</g>
		<path class="meas draw" pathLength="1" d={path(newPast)} style:--from={late(0.05)} style:--to={late(0.35)} />
		<path class="calc draw" pathLength="1" d={path(plan2Pts)} style:--from={late(0.35)} style:--to={late(0.95)} />
		{#each plan2Pts as [x, y], i (i)}
			<circle class="dot step" cx={x} cy={y} r="4" style:--at={late(0.35 + (i / plan2Pts.length) * 0.6)} />
		{/each}
	{:else if id === 'heat'}
		<path class="calc draw hot" pathLength="1" d={hotD} style:--from={f3(u(H.x0))} style:--to={f3(u(H.x1))} />
		<path class="calc draw cold" pathLength="1" d={coldD} style:--from={f3(u(H.x0))} style:--to={f3(u(H.x1))} />
		{#each ends as [x, y], i (i)}
			<circle class="dot seen" cx={x} cy={y} r="6.5" style:--at={f3(u(x))} />
		{/each}
	{:else if id === 'ml'}
		<path class="calc draw" pathLength="1" d={edgeD} style:--from={f3(u(L.x0))} style:--to={f3(u(L.x1))} />
		{#each known as s, i (i)}
			<circle class="dot sample" class:above={s.above} cx={s.x} cy={s.y} r="7" style:--at={f3(u(s.x))} />
		{/each}
		{#each fresh as s, i (i)}
			<circle class="dot sample" class:above={s.above} cx={s.x} cy={s.y} r="7" style:--at={late(0.1 + i * 0.085)} />
		{/each}
	{:else if id === 'mol'}
		<g class="old" style:--out={late(0.08)}>
			{#each others as f, i (i)}
				<path class="calc draw thin" pathLength="1" d={curve(f)} style:--from={f3(u(C.x0))} style:--to={f3(u(C.x1))} />
			{/each}
		</g>
		<path class="calc draw" pathLength="1" d={curve(best)} style:--from={f3(u(C.x0))} style:--to={f3(u(C.x1))} />
		{#each measured as [x, y], i (i)}
			<circle class="dot seen" cx={x} cy={y} r="6" style:--at={late(0.2 + i * 0.12)} />
		{/each}
	{/if}
</svg>

<style>
	.trace {
		--t: 0;
		position: absolute;
		z-index: 1;
		inset: var(--pt) 0 auto 0;
		width: 100%;
		height: var(--hp);
		overflow: visible;
		pointer-events: none;
	}
	.draw {
		fill: none;
		stroke-linecap: round;
		stroke-dasharray: 1 1;
		stroke-dashoffset: clamp(0, calc(1 - (var(--t) - var(--from)) / (var(--to) - var(--from))), 1);
	}
	.calc {
		stroke: #f0a050;
		stroke-width: 3.6;
	}
	.meas {
		stroke: #f6f1e8;
		stroke-width: 3;
	}
	.hot {
		stroke-width: 4;
	}
	.cold {
		opacity: 0.62;
	}
	.dot {
		opacity: clamp(0, calc((var(--t) - var(--at)) * 30), 1);
	}
	.seen {
		fill: #f6f1e8;
	}
	.step {
		fill: #f0a050;
	}
	/* Two kinds of sample: filled on one side of the boundary, open on the other. */
	.sample {
		fill: none;
		stroke: #f6f1e8;
		stroke-width: 2.6;
	}
	.sample.above {
		fill: #f6f1e8;
		stroke: none;
	}
	.thin {
		stroke-width: 2.6;
	}
	.old {
		opacity: calc(1 - clamp(0, (var(--t) - var(--out)) * 12, 0.74));
	}
	.area {
		fill: #f0a050;
		stroke: none;
	}
	.wide {
		opacity: calc(clamp(0, (var(--t) - var(--in)) * 6, 1) * (0.22 - clamp(0, (var(--t) - var(--out)) * 1.2, 0.22)));
	}
	.tight {
		opacity: calc(clamp(0, (var(--t) - var(--in)) * 5, 1) * 0.28);
	}
	.now {
		stroke: #f6f1e8;
		stroke-width: 2;
		opacity: calc(clamp(0, (var(--t) - var(--at)) * 20, 1) * 0.5);
	}
	.limit {
		stroke: #f6f1e8;
		stroke-width: 2;
		stroke-dasharray: 4 10;
		opacity: calc(clamp(0, (var(--t) - var(--at)) * 10, 1) * 0.34);
	}
</style>
