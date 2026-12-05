<script lang="ts">
	// Exergy — drawn on steam leaving a roof stack, locked to the footage frame by frame. The band
	// comes out of the stack's mouth (as wide as its bore, its foot on the rim) and rises along the
	// measured centre of the plume (steamTrack.ts), so it sways with the steam and rides the camera's
	// drift. Its width is the exergy still left (the energy is all still there; its quality is not):
	// it narrows, and it cools from an incandescent amber at the mouth to the grey of the air, growing
	// thinner and more transparent until it is part of the steam. At three stations a share peels off
	// sideways as a branch carrying the colour of the band where it leaves. Values illustrative.
	import { clamp01, seg, type Frame } from './motion.js';
	import { FPS, FRAMES, HC, mouth, off, width } from './steamTrack.js';

	let { f, w, h }: { f: Frame; w: number; h: number } = $props();

	/** Bore at the mouth: the stack measures 41.5 px; the band sits just inside its walls. */
	const W0 = 40;
	const TOP = HC[HC.length - 1];
	const M0 = mouth[0];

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

	// Colour along the band (s = 0 at the mouth, 1 at the top), as gradient stops: hot and dense at
	// the mouth, cooling through copper to the air's grey. Opacity falls with it.
	const ramp = [
		{ s: 0, c: [255, 178, 84], a: 1 },
		{ s: 0.12, c: [252, 142, 56], a: 0.97 },
		{ s: 0.3, c: [222, 118, 62], a: 0.86 },
		{ s: 0.5, c: [176, 120, 94], a: 0.66 },
		{ s: 0.74, c: [146, 134, 126], a: 0.44 },
		{ s: 1, c: [150, 152, 156], a: 0.2 }
	] as const;
	function colourAt(s: number): { c: string; a: number } {
		let i = 0;
		while (i < ramp.length - 2 && s > ramp[i + 1].s) i++;
		const a = ramp[i];
		const b = ramp[i + 1];
		const k = clamp01((s - a.s) / (b.s - a.s));
		const c = a.c.map((v, j) => Math.round(v + (b.c[j] - v) * k));
		return { c: `rgb(${c[0]}, ${c[1]}, ${c[2]})`, a: a.a + (b.a - a.a) * k };
	}
	const rgb = (c: readonly number[]) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
	const edgeRamp = [
		{ s: 0, c: 'rgb(255, 236, 205)', a: 0.95 },
		{ s: 0.4, c: 'rgb(255, 255, 255)', a: 0.7 },
		{ s: 1, c: 'rgb(255, 255, 255)', a: 0.32 }
	];
	const glowRamp = [
		{ s: 0, c: 'rgb(255, 168, 80)', a: 0.36 },
		{ s: 0.12, c: 'rgb(255, 150, 70)', a: 0.16 },
		{ s: 0.3, c: 'rgb(230, 140, 90)', a: 0 },
		{ s: 1, c: 'rgb(230, 140, 90)', a: 0 }
	];
	// The inner core: the hottest strip, near white, brightest just out of the bore and gone by the
	// first station (at the rim itself the band stays saturated, so its foot reads against the steam).
	const coreStops = [
		{ s: 0, c: 'rgb(255, 226, 180)', a: 0.25 },
		{ s: 0.05, c: 'rgb(255, 238, 206)', a: 0.8 },
		{ s: 0.12, c: 'rgb(255, 214, 150)', a: 0.5 },
		{ s: 0.24, c: 'rgb(255, 190, 110)', a: 0 },
		{ s: 1, c: 'rgb(255, 190, 110)', a: 0 }
	];

	/** Track state at footage time t: rim (x, y) and the centreline offsets, linearly between frames. */
	function at(t: number) {
		const x = (((t * FPS) % FRAMES) + FRAMES) % FRAMES;
		const i = Math.floor(x);
		const j = (i + 1) % FRAMES;
		const k = x - i;
		const lerp = (a: number, b: number) => a + (b - a) * k;
		return {
			mx: lerp(mouth[i][0], mouth[j][0]),
			my: lerp(mouth[i][1], mouth[j][1]),
			off: HC.map((_, n) => lerp(off[i][n], off[j][n]))
		};
	}

	/** Centreline x offset at height hh (cubic Hermite through the samples, Catmull–Rom slopes). */
	function xAt(o: readonly number[], hh: number): [number, number] {
		const n = HC.length - 1;
		let i = 0;
		while (i < n - 1 && hh > HC[i + 1]) i++;
		const h0 = HC[i];
		const h1 = HC[i + 1];
		const d = h1 - h0;
		const slope = (k: number) =>
			// Zero slope at the rim: the band leaves the mouth straight up.
			k <= 0 ? 0 : k >= n ? (o[n] - o[n - 1]) / (HC[n] - HC[n - 1]) : (o[k + 1] - o[k - 1]) / (HC[k + 1] - HC[k - 1]);
		const m0 = slope(i) * d;
		const m1 = slope(i + 1) * d;
		const u = clamp01((hh - h0) / d);
		const u2 = u * u;
		const u3 = u2 * u;
		const x = (2 * u3 - 3 * u2 + 1) * o[i] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * o[i + 1] + (u3 - u2) * m1;
		const dx = ((6 * u2 - 6 * u) * o[i] + (3 * u2 - 4 * u + 1) * m0 + (-6 * u2 + 6 * u) * o[i + 1] + (3 * u2 - 2 * u) * m1) / d;
		return [x, dx];
	}

	const S = 120;
	type Sample = { s: number; p: readonly [number, number]; n: readonly [number, number]; half: number };

	const t = $derived(f.t);
	const state = $derived(at(t));
	const samples: Sample[] = $derived.by(() => {
		const { mx, my, off: o } = state;
		return Array.from({ length: S + 1 }, (_, i) => {
			const s = i / S;
			const hh = s * TOP;
			const [x, dx] = xAt(o, hh);
			// Upward along the band the tangent is (dx, −1); the normal (1, dx) points to the right.
			const len = Math.hypot(1, dx);
			return { s, p: [mx + x, my - hh] as const, n: [1 / len, dx / len] as const, half: (W0 * q(s)) / 2 };
		});
	});
	const P = (a: readonly (readonly [number, number])[]) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
	const edge = (k: number, scale = 1) =>
		samples.map(({ p, n, half }) => [p[0] + k * n[0] * half * scale, p[1] + k * n[1] * half * scale] as const);
	const edgeL = $derived(edge(-1));
	const edgeR = $derived(edge(1));
	const bandPts = $derived(P([...edgeL, ...[...edgeR].reverse()]));
	// Only the lower third carries a core and a glow: sampling that part alone keeps the blurred
	// area small (the filters re-run whenever the band moves).
	const coreN = Math.round(S * 0.3);
	const corePts = $derived(
		P([...edge(-1, 0.34).slice(0, coreN + 1), ...edge(1, 0.34).slice(0, coreN + 1).reverse()])
	);
	const glowPts = $derived(
		P([...edge(-1, 1.4).slice(0, coreN + 1), ...edge(1, 1.4).slice(0, coreN + 1).reverse()])
	);

	// Branches: a stroke as wide as the share it carries, leaving the band's edge and bending out
	// level to an end that stays put in the frame (it moves with the camera, not with the steam).
	const branches = $derived(
		stations.map((st) => {
			const sm = samples[Math.round(st.s * S)];
			const off2 = (W0 * (q(st.s - 0.03) - st.drop / 2)) / 2;
			const start = [sm.p[0] + st.side * sm.n[0] * off2, sm.p[1] + st.side * sm.n[1] * off2] as const;
			const end = [st.end[0] + state.mx - M0[0], st.end[1] + state.my - M0[1]] as const;
			const width = W0 * st.drop;
			const mx = start[0] + st.side * 70;
			const d = `M${start[0].toFixed(1)} ${start[1].toFixed(1)} C${mx.toFixed(1)} ${start[1].toFixed(1)} ${(end[0] - st.side * 120).toFixed(1)} ${end[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`;
			return { ...st, d, width, start, end, from: colourAt(st.s - 0.02) };
		})
	);

	const dBand = $derived(seg(f.p, 0.04, 0.38));
	const dBranch = (i: number) => seg(f.p, 0.26 + i * 0.1, 0.42 + i * 0.1);
	const dTicks = $derived(seg(f.p, 0.62, 0.74));
	/** How far up the band has grown (fraction of its height); its tip is feathered over 26 px. */
	const FEATHER = 26 / TOP;
	const tipS = $derived((1 + FEATHER) * dBand);
	type Stop = { s: number; c: string; a: number };
	/** Gradient stops cut at the growing tip: full below tipS − FEATHER, fading to 0 at tipS. */
	function cut(stops: readonly Stop[], tip: number): Stop[] {
		if (tip >= 1 + FEATHER) return [...stops];
		const at = (x: number): Stop => {
			let i = 0;
			while (i < stops.length - 2 && x > stops[i + 1].s) i++;
			const a = stops[i];
			const b = stops[i + 1];
			const k = clamp01((x - a.s) / (b.s - a.s));
			return { s: x, c: k < 0.5 ? a.c : b.c, a: a.a + (b.a - a.a) * k };
		};
		const lo = Math.max(0, tip - FEATHER);
		const out = stops.filter((st) => st.s < lo);
		out.push(at(lo), { ...at(Math.min(1, Math.max(lo, tip))), a: 0 });
		return out;
	}
	const fillStops = $derived(cut(ramp.map((r) => ({ s: r.s, c: rgb(r.c), a: r.a })), tipS));
	const edgeStops = $derived(cut(edgeRamp, tipS));
	const coreCut = $derived(cut(coreStops, tipS));
	const glowCut = $derived(cut(glowRamp, tipS));
	/** Everything else (ticks, glow, core) is clipped between the rim and the tip. */
	const tipY = $derived(state.my - TOP * Math.min(1, tipS));

	const tickAt = [0, ...stations.map((s) => s.s + 0.07), 0.995];
	const tickLabel = ['Outlet · 100 %', '66 %', '44 %', '26 %', '10 %'];
	const ticks = $derived(tickAt.map((s) => samples[Math.round(s * S)]));
	/**
	 * Where the three station values sit on wide screens: left of the plume's silhouette at their
	 * height for the whole loop (rim-relative x, the leftmost edge seen, less a margin), so they never
	 * land on bright steam. Leader lines reach them from the band. Phones keep them beside the band.
	 */
	const lerpH = (row: readonly number[], hh: number) => {
		let i = 0;
		while (i < HC.length - 2 && hh > HC[i + 1]) i++;
		const k = clamp01((hh - HC[i]) / (HC[i + 1] - HC[i]));
		return row[i] + (row[i + 1] - row[i]) * k;
	};
	const farX = tickAt.map((s, i) => {
		if (i === 0 || i === tickAt.length - 1) return null;
		const hh = s * TOP;
		let m = Infinity;
		for (let k = 0; k < FRAMES; k++) m = Math.min(m, lerpH(off[k], hh) - 0.75 * lerpH(width[k], hh));
		return m - 12;
	});
	/** Label anchor in clip px → a transform in frame units, so moving labels never re-run layout. */
	const place = (x: number, y: number) => `translate(calc(var(--fw) * ${(x / w).toFixed(5)}), calc(var(--fh) * ${(y / h).toFixed(5)}))`;
</script>

<svg class="ov" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true">
	<defs>
		<linearGradient id="b3v3-ex-fill" gradientUnits="userSpaceOnUse" x1="0" y1={state.my} x2="0" y2={state.my - TOP}>
			{#each fillStops as r, i (i)}
				<stop offset={r.s} stop-color={r.c} stop-opacity={r.a} />
			{/each}
		</linearGradient>
		<linearGradient id="b3v3-ex-core" gradientUnits="userSpaceOnUse" x1="0" y1={state.my} x2="0" y2={state.my - TOP}>
			{#each coreCut as r, i (i)}
				<stop offset={r.s} stop-color={r.c} stop-opacity={r.a} />
			{/each}
		</linearGradient>
		<linearGradient id="b3v3-ex-glow" gradientUnits="userSpaceOnUse" x1="0" y1={state.my} x2="0" y2={state.my - TOP}>
			{#each glowCut as r, i (i)}
				<stop offset={r.s} stop-color={r.c} stop-opacity={r.a} />
			{/each}
		</linearGradient>
		<linearGradient id="b3v3-ex-edge" gradientUnits="userSpaceOnUse" x1="0" y1={state.my} x2="0" y2={state.my - TOP}>
			{#each edgeStops as r, i (i)}
				<stop offset={r.s} stop-color={r.c} stop-opacity={r.a} />
			{/each}
		</linearGradient>
		{#each branches as b, i (b.label)}
			<linearGradient id="b3v3-ex-br{i}" gradientUnits="userSpaceOnUse" x1={b.start[0]} y1="0" x2={b.end[0]} y2="0">
				<stop offset="0" stop-color={b.from.c} stop-opacity={b.from.a} />
				<stop offset="0.55" stop-color="rgb(150, 146, 142)" stop-opacity={b.from.a * 0.55} />
				<stop offset="1" stop-color="rgb(150, 152, 156)" stop-opacity="0.22" />
			</linearGradient>
		{/each}
		<!-- Between the rim (the stack's front wall hides the band's foot) and the growing tip. -->
		<clipPath id="b3v3-ex-rim">
			<rect x="0" y={tipY} width={w} height={Math.max(0, state.my - tipY)} />
		</clipPath>
		<filter id="b3v3-ex-blur" x="-40%" y="-6%" width="180%" height="112%">
			<feGaussianBlur stdDeviation="4" />
		</filter>
		<filter id="b3v3-ex-soft" x="-40%" y="-6%" width="180%" height="112%">
			<feGaussianBlur stdDeviation="3" />
		</filter>
	</defs>

	{#each branches as b, i (b.label)}
		<path class="branch" d={b.d} stroke="url(#b3v3-ex-br{i})" stroke-width={b.width} pathLength="1" style:stroke-dashoffset={1 - dBranch(i)} />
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

	<g clip-path="url(#b3v3-ex-rim)">
		<polygon class="glow" points={glowPts} filter="url(#b3v3-ex-blur)" />
		<polygon class="band" points={bandPts} />
		<polygon class="core" points={corePts} filter="url(#b3v3-ex-soft)" />
		<polyline class="edge" points={P(edgeL)} />
		<polyline class="edge" points={P(edgeR)} />
		{#each ticks as sm, i (i)}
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
	{#each ticks as sm, i (i)}
		{@const fx = farX[i]}
		{#if fx !== null}
			<line
				class="lead"
				x1={state.mx + fx + 6}
				y1={sm.p[1] - sm.n[1] * (sm.half + 10)}
				x2={sm.p[0] - sm.n[0] * (sm.half + 10)}
				y2={sm.p[1] - sm.n[1] * (sm.half + 10)}
				style:opacity={dTicks}
			/>
		{/if}
	{/each}
</svg>

{#each ticks as sm, i (i)}
	{@const fx = farX[i]}
	{@const near = `${place(sm.p[0] - sm.n[0] * (sm.half + 14), sm.p[1] - sm.n[1] * (sm.half + 14))} translate(-100%, -50%)`}
	<span
		class="pct"
		class:big={i === 0}
		class:end={i === ticks.length - 1}
		style:--near={near}
		style:--far={fx === null ? near : `${place(state.mx + fx, sm.p[1] - sm.n[1] * (sm.half + 10))} translate(-100%, -50%)`}
		style:opacity={i === 0 ? clamp01(dBand * 6) : dTicks}>{tickLabel[i]}</span
	>
{/each}
{#each branches as b, i (b.label)}
	<span
		class="loss"
		class:left={b.side < 0}
		style:transform="{place(b.end[0], b.end[1])} {b.side < 0 ? 'translate(calc(-100% - 10px), -50%)' : 'translate(10px, -50%)'}"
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
	.glow {
		fill: url(#b3v3-ex-glow);
	}
	.band {
		fill: url(#b3v3-ex-fill);
	}
	.core {
		fill: url(#b3v3-ex-core);
	}
	.edge {
		fill: none;
		stroke: url(#b3v3-ex-edge);
		stroke-width: 1;
	}
	.tick {
		stroke: #fff;
		stroke-width: 1;
	}
	.branch {
		fill: none;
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
		left: 0;
		top: 0;
		color: #fff;
		font: 400 10.5px/1.2 var(--b-mono);
		letter-spacing: 0.05em;
		text-transform: uppercase;
		white-space: nowrap;
		pointer-events: none;
		will-change: transform;
		text-shadow:
			0 0 2px rgba(0, 0, 0, 0.8),
			0 1px 8px rgba(0, 0, 0, 0.7);
	}
	.pct {
		font-size: 12px;
		transform: var(--far);
	}
	.lead {
		stroke: rgba(255, 255, 255, 0.55);
		stroke-width: 1;
	}
	@media (max-width: 700px) {
		.pct {
			transform: var(--near);
		}
		.lead {
			display: none;
		}
		/* On phones the rim sits under the caption and the top under the header bar. */
		.pct.big,
		.pct.end {
			display: none;
		}
	}
	.pct.big {
		font-size: 13px;
	}
	.loss {
		display: grid;
		gap: 3px;
	}
	.loss.left {
		text-align: right;
	}
	.loss b {
		font-weight: 400;
		font-size: 13px;
	}
</style>
