<script lang="ts">
	// Exergy — drawn on steam leaving a roof stack. A band starts exactly at the stack's mouth, as wide
	// as the stack, and rises with the plume. Its width is the exergy still left (the energy is all
	// still there; its quality is not), so it narrows, and its colour cools from amber to grey. At three
	// stations a share peels off sideways as a straight-ended branch: what mixing and dilution destroy.
	// Thin edges, ticks at the stations, four numbers. Values illustrative.
	import { clamp01, seg, type Frame } from './motion.js';

	let { f, w, h }: { f: Frame; w: number; h: number } = $props();

	const W0 = 42; // stack width at the mouth (x 626–668)
	// Plume centreline (clip px), sampled as a Catmull–Rom spline.
	const C: [number, number][] = [
		[647, 548],
		[668, 470],
		[694, 400],
		[712, 300],
		[716, 200],
		[706, 100],
		[694, 34]
	];
	function spline(s: number): [number, number] {
		const n = C.length - 1;
		const x = Math.min(n - 1e-6, Math.max(0, s * n));
		const i = Math.floor(x);
		const t = x - i;
		const p0 = C[Math.max(0, i - 1)];
		const p1 = C[i];
		const p2 = C[i + 1];
		const p3 = C[Math.min(n, i + 2)];
		const k = (a: number, b: number, c: number, d: number) =>
			0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
		return [k(p0[0], p1[0], p2[0], p3[0]), k(p0[1], p1[1], p2[1], p3[1])];
	}

	// Stations: where a share leaves, which side, and how much (fraction of the outlet exergy).
	const stations = [
		{ s: 0.2, side: 1, drop: 0.34, end: [968, 486], label: 'Mixing with air', pct: '−34 %' },
		{ s: 0.46, side: -1, drop: 0.22, end: [402, 318], label: 'Dilution', pct: '−22 %' },
		{ s: 0.72, side: -1, drop: 0.18, end: [420, 150], label: 'Cooling to ambient', pct: '−18 %' }
	] as const;
	const smooth = (t: number) => t * t * (3 - 2 * t);
	/** Remaining exergy fraction along the band (smooth steps at the stations). */
	function q(s: number) {
		let v = 1;
		for (const st of stations) v -= st.drop * smooth(clamp01((s - st.s) / 0.06));
		return v - 0.16 * smooth(clamp01((s - 0.86) / 0.14));
	}

	const S = 120;
	const samples = Array.from({ length: S + 1 }, (_, i) => {
		const s = i / S;
		const p = spline(s);
		const a = spline(Math.max(0, s - 0.004));
		const b = spline(Math.min(1, s + 0.004));
		const dx = b[0] - a[0];
		const dy = b[1] - a[1];
		const len = Math.hypot(dx, dy) || 1;
		const nx = -dy / len;
		const ny = dx / len;
		const half = (W0 * q(s)) / 2;
		return { s, p, n: [nx, ny] as const, half };
	});
	const edgeL = samples.map(({ p, n, half }) => [p[0] - n[0] * half, p[1] - n[1] * half] as const);
	const edgeR = samples.map(({ p, n, half }) => [p[0] + n[0] * half, p[1] + n[1] * half] as const);
	const P = (a: readonly (readonly [number, number])[]) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
	const bandPts = P([...edgeL, ...[...edgeR].reverse()]);

	// Branches: a stroke as wide as the share it carries, leaving the band's edge and bending out level.
	const branches = stations.map((st) => {
		const i0 = Math.round(st.s * S);
		const sm = samples[i0];
		// Start at the edge the share leaves from, centred on what it carries.
		const off = (W0 * (q(st.s - 0.03) - st.drop / 2)) / 2;
		const start = [sm.p[0] + st.side * sm.n[0] * off, sm.p[1] + st.side * sm.n[1] * off] as const;
		const width = W0 * st.drop;
		const mx = start[0] + st.side * 70;
		const d = `M${start[0].toFixed(1)} ${start[1].toFixed(1)} C${mx.toFixed(1)} ${start[1].toFixed(1)} ${(st.end[0] - st.side * 120).toFixed(1)} ${st.end[1]} ${st.end[0]} ${st.end[1]}`;
		return { ...st, d, width, start };
	});

	const dBand = $derived(seg(f.p, 0.04, 0.38));
	const dBranch = (i: number) => seg(f.p, 0.26 + i * 0.1, 0.42 + i * 0.1);
	const dTicks = $derived(seg(f.p, 0.62, 0.74));
	const top = $derived(548 - (548 - 20) * dBand);

	const tickAt = [0, ...stations.map((s) => s.s + 0.07), 0.995];
	const tickLabel = ['Outlet · 100 %', '66 %', '44 %', '26 %', '10 %'];
</script>

<svg class="ov" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true">
	<defs>
		<linearGradient id="b3-ex-grad" gradientUnits="userSpaceOnUse" x1="0" y1="548" x2="0" y2="30">
			<stop offset="0" stop-color="#e7b787" stop-opacity="0.78" />
			<stop offset="0.45" stop-color="#cdb7a0" stop-opacity="0.6" />
			<stop offset="1" stop-color="#9a9a9a" stop-opacity="0.32" />
		</linearGradient>
		<clipPath id="b3-ex-clip">
			<rect x="0" y={top} width={w} height={h} />
		</clipPath>
	</defs>

	{#each branches as b, i (b.label)}
		<path class="branch" d={b.d} stroke-width={b.width} pathLength="1" style:stroke-dashoffset={1 - dBranch(i)} />
		<path class="branch-edge" d={b.d} pathLength="1" style:stroke-dashoffset={1 - dBranch(i)} />
		<line
			class="cap"
			x1={b.end[0]}
			x2={b.end[0]}
			y1={b.end[1] - b.width / 2}
			y2={b.end[1] + b.width / 2}
			style:opacity={clamp01(dBranch(i) * 4 - 3)}
		/>
	{/each}

	<g clip-path="url(#b3-ex-clip)">
		<polygon class="band" points={bandPts} />
		<polyline class="edge" points={P(edgeL)} />
		<polyline class="edge" points={P(edgeR)} />
		{#each tickAt as s, i (i)}
			{@const sm = samples[Math.round(s * S)]}
			<line
				class="tick"
				x1={sm.p[0] - sm.n[0] * (sm.half + 10)}
				y1={sm.p[1] - sm.n[1] * (sm.half + 10)}
				x2={sm.p[0] + sm.n[0] * sm.half}
				y2={sm.p[1] + sm.n[1] * sm.half}
				style:opacity={dTicks}
			/>
		{/each}
	</g>
	<line class="mouth" x1="626" x2="668" y1="548" y2="548" />
</svg>

{#each tickAt as s, i (i)}
	{@const sm = samples[Math.round(s * S)]}
	<span
		class="pct"
		class:big={i === 0}
		style:left="{((sm.p[0] - sm.n[0] * (sm.half + 14)) / w) * 100}%"
		style:top="{((sm.p[1] - sm.n[1] * (sm.half + 14)) / h) * 100}%"
		style:opacity={i === 0 ? clamp01(dBand * 6) : dTicks}>{tickLabel[i]}</span
	>
{/each}
{#each branches as b, i (b.label)}
	<span
		class="loss"
		class:left={b.side < 0}
		style:left="{(b.end[0] / w) * 100}%"
		style:top="{(b.end[1] / h) * 100}%"
		style:opacity={clamp01(dBranch(i) * 3 - 2)}
	>
		<span>{b.label}</span><b>{b.pct}</b>
	</span>
{/each}


<style>
	.ov {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.band {
		fill: url(#b3-ex-grad);
	}
	.edge {
		fill: none;
		stroke: rgba(255, 255, 255, 0.85);
		stroke-width: 1;
	}
	.mouth {
		stroke: #fff;
		stroke-width: 1.5;
	}
	.tick {
		stroke: #fff;
		stroke-width: 1;
	}
	.branch {
		fill: none;
		stroke: rgba(150, 150, 150, 0.42);
		stroke-linecap: butt;
		stroke-dasharray: 1;
	}
	.branch-edge {
		fill: none;
		stroke: rgba(255, 255, 255, 0.7);
		stroke-width: 1;
		stroke-dasharray: 1;
	}
	.cap {
		stroke: #fff;
		stroke-width: 1;
	}
	.pct,
	.loss {
		position: absolute;
		color: #fff;
		font: 400 10.5px/1.2 var(--b-mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		white-space: nowrap;
		pointer-events: none;
		text-shadow:
			0 0 2px rgba(0, 0, 0, 0.8),
			0 1px 8px rgba(0, 0, 0, 0.7);
	}
	.pct {
		transform: translate(-100%, -50%);
		font-size: 12px;
	}
	.pct.big {
		font-size: 13px;
	}
	.loss {
		display: grid;
		gap: 3px;
		transform: translate(10px, -50%);
	}
	.loss.left {
		transform: translate(calc(-100% - 10px), -50%);
		text-align: right;
	}
	.loss b {
		font-weight: 400;
		font-size: 13px;
	}
</style>
