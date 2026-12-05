<script lang="ts">
	// Exergy — drawn on steam leaving a roof stack, locked to the footage frame by frame. The band is
	// one bundle of strands (exergyGeometry.ts): it comes out of the stack's mouth as wide as the bore
	// and rises along the measured centre of the plume (steamTrack.ts). At three stations the outermost
	// strand on one side peels away and rises into the air, where it dissolves; what stays narrows to
	// the top and melts into the steam. One outline, one fill: no seams where a strand leaves.
	// It cools from an incandescent amber at the mouth to the grey of the air. Values illustrative.
	import { clamp01, seg, type Frame } from './motion.js';
	import {
		DEFAULT,
		W0,
		build,
		layoutFor,
		parseVariant,
		pathOf,
		pointsOf,
		trackAt,
		type P,
		type Variant
	} from './exergyGeometry.js';

	let { f, w, h }: { f: Frame; w: number; h: number } = $props();

	// Display options come from the page address on the client (the prerendered page is the default).
	let v = $state<Variant>(DEFAULT);
	let phone = $state(false);
	$effect(() => {
		v = parseVariant(location.search);
		const mq = matchMedia('(max-width: 700px)');
		const on = () => (phone = mq.matches);
		on();
		mq.addEventListener('change', on);
		return () => mq.removeEventListener('change', on);
	});

	type Stop = { s: number; c: string; a: number };
	const rgb = (c: readonly number[]) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
	const stops = (r: readonly { s: number; c: readonly number[]; a: number }[]): Stop[] => r.map((x) => ({ s: x.s, c: rgb(x.c), a: x.a }));

	// Colour along the band's height (s = 0 at the mouth, 1 at the top). A strand takes the colour of
	// the height it passes, so it leaves in the bundle's colour and cools as it rises.
	const HEAT = {
		a: {
			fill: stops([
				{ s: 0, c: [255, 178, 84], a: 1 },
				{ s: 0.12, c: [252, 142, 56], a: 0.97 },
				{ s: 0.3, c: [222, 118, 62], a: 0.86 },
				{ s: 0.5, c: [176, 120, 94], a: 0.66 },
				{ s: 0.74, c: [146, 134, 126], a: 0.44 },
				{ s: 1, c: [150, 152, 156], a: 0.2 }
			]),
			// The inner core: the hottest strip, near white, brightest just out of the bore.
			core: stops([
				{ s: 0, c: [255, 226, 180], a: 0.25 },
				{ s: 0.05, c: [255, 238, 206], a: 0.8 },
				{ s: 0.12, c: [255, 214, 150], a: 0.5 },
				{ s: 0.19, c: [255, 190, 110], a: 0 },
				{ s: 1, c: [255, 190, 110], a: 0 }
			]),
			glow: stops([
				{ s: 0, c: [255, 168, 80], a: 0.36 },
				{ s: 0.12, c: [255, 150, 70], a: 0.14 },
				{ s: 0.19, c: [230, 140, 90], a: 0 },
				{ s: 1, c: [230, 140, 90], a: 0 }
			]),
			coreW: 0.34,
			glowW: 1.4,
			blur: [4, 3]
		},
		b: {
			fill: stops([
				{ s: 0, c: [255, 232, 186], a: 1 },
				{ s: 0.07, c: [255, 206, 110], a: 1 },
				{ s: 0.17, c: [255, 158, 52], a: 0.97 },
				{ s: 0.32, c: [232, 104, 42], a: 0.88 },
				{ s: 0.5, c: [178, 82, 58], a: 0.7 },
				{ s: 0.72, c: [140, 112, 104], a: 0.46 },
				{ s: 1, c: [150, 152, 156], a: 0.2 }
			]),
			core: stops([
				{ s: 0, c: [255, 246, 228], a: 0.55 },
				{ s: 0.04, c: [255, 252, 240], a: 0.95 },
				{ s: 0.11, c: [255, 236, 190], a: 0.7 },
				{ s: 0.19, c: [255, 200, 120], a: 0 },
				{ s: 1, c: [255, 200, 120], a: 0 }
			]),
			glow: stops([
				{ s: 0, c: [255, 196, 110], a: 0.62 },
				{ s: 0.08, c: [255, 170, 80], a: 0.4 },
				{ s: 0.19, c: [240, 130, 70], a: 0 },
				{ s: 1, c: [240, 130, 70], a: 0 }
			]),
			coreW: 0.44,
			glowW: 2,
			blur: [7, 3]
		}
	} as const;
	const heat = $derived(HEAT[v.heat]);

	const layout = $derived(layoutFor(v.fan, phone));
	const total = $derived(Math.max(layout.top, ...layout.stations.map((x) => x.s * layout.top + 1.3 * Math.hypot(x.end[0], x.end[1]))));
	/** How far the flow has come out of the mouth, in clip px along it. */
	const dGrow = $derived(seg(f.p, 0.04, 0.56));
	const grow = $derived(dGrow >= 1 ? Infinity : total * dGrow);
	const tr = $derived(trackAt(f.t, v));
	const g = $derived(build(tr, layout, grow, heat.coreW, heat.glowW));
	const d = $derived(pathOf(g.outline));
	const edgeD = $derived(v.edge ? g.edge.map(pathOf).join('') : '');

	/** Gradient stops cut at a growing tip (fraction of the band's height): fading over 26 px. */
	function cut(list: readonly Stop[], tip: number, feather: number): Stop[] {
		if (tip >= 1 + feather) return [...list];
		const at = (x: number): Stop => {
			let i = 0;
			while (i < list.length - 2 && x > list[i + 1].s) i++;
			const a = list[i];
			const b = list[i + 1];
			const k = clamp01((x - a.s) / (b.s - a.s));
			return { s: x, c: k < 0.5 ? a.c : b.c, a: a.a + (b.a - a.a) * k };
		};
		const lo = Math.max(0, tip - feather);
		const out = list.filter((x) => x.s < lo);
		out.push(at(lo), { ...at(Math.min(1, Math.max(lo, tip))), a: 0 });
		return out;
	}
	const tipS = $derived(Math.min(grow, layout.top) / layout.top);
	const coreCut = $derived(cut(heat.core, tipS, 26 / layout.top));
	const glowCut = $derived(cut(heat.glow, tipS, 26 / layout.top));
	const corePts = $derived(pointsOf(g.core));
	const glowPts = $derived(pointsOf(g.glow));

	/** Label anchor in clip px → a transform in frame units, so moving labels never re-run layout. */
	const place = (x: number, y: number) => `translate(calc(var(--fw) * ${(x / w).toFixed(5)}), calc(var(--fh) * ${(y / h).toFixed(5)}))`;

	// Branch labels sit just past the strand's end, in line with its heading.
	const losses = $derived(
		g.strands.map((q) => {
			const L = q.s[q.s.length - 1];
			const dir: P = [Math.cos(q.endPhi), -Math.sin(q.endPhi)];
			const side = q.station.side;
			const anchor: P = [q.end[0] + dir[0] * 4, q.end[1] + dir[1] * 4];
			const shown = grow === Infinity ? 1 : clamp01((grow - q.hb - 0.72 * L) / (0.28 * L));
			return { ...q.station, anchor, side, shown };
		})
	);
	const foot = $derived(g.samples.find((x) => x.h >= 0)!);
	const outlet = $derived<P>([foot.p[0] - W0 / 2 - 12, foot.p[1] - 2]);

	/** Where a name breaks on phones (two short lines keep it beside its strand). */
	const lines = (name: string) => (name === 'Mixing with air' ? ['Mixing', 'with air'] : name === 'Cooling to ambient' ? ['Cooling to', 'ambient'] : [name]);

	// Optional: what remains beside the bundle after each station, and at the top.
	const dTicks = $derived(seg(f.p, 0.62, 0.74));
	const tickText = ['66 %', '44 %', '26 %'];
	const ticks = $derived.by(() => {
		if (!v.ticks) return [];
		const out: { text: string; at: P; left: boolean }[] = [];
		const near = (hh: number) => g.samples.reduce((a, b) => (Math.abs(b.h - hh) < Math.abs(a.h - hh) ? b : a));
		g.strands.forEach((q, i) => {
			const sm = near(q.hb + 30);
			const left = q.station.side > 0;
			const k = left ? sm.lo - 10 : sm.hi + 10;
			out.push({ text: tickText[i], at: [sm.p[0] + sm.n[0] * k, sm.p[1] + sm.n[1] * k], left });
		});
		const tp = near(layout.top - 24);
		const left = layout.stations[layout.stations.length - 1].side > 0;
		const k = left ? tp.lo - 10 : tp.hi + 10;
		out.push({ text: '10 %', at: [tp.p[0] + tp.n[0] * k, tp.p[1] + tp.n[1] * k], left });
		return out;
	});
</script>

<svg class="ov" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true">
	<defs>
		<linearGradient id="b3v4-ex-fill" gradientUnits="userSpaceOnUse" x1="0" y1={tr.my} x2="0" y2={tr.my - layout.top}>
			{#each heat.fill as r, i (i)}
				<stop offset={r.s} stop-color={r.c} stop-opacity={r.a} />
			{/each}
		</linearGradient>
		<linearGradient id="b3v4-ex-core" gradientUnits="userSpaceOnUse" x1="0" y1={tr.my} x2="0" y2={tr.my - layout.top}>
			{#each coreCut as r, i (i)}
				<stop offset={r.s} stop-color={r.c} stop-opacity={r.a} />
			{/each}
		</linearGradient>
		<linearGradient id="b3v4-ex-glow" gradientUnits="userSpaceOnUse" x1="0" y1={tr.my} x2="0" y2={tr.my - layout.top}>
			{#each glowCut as r, i (i)}
				<stop offset={r.s} stop-color={r.c} stop-opacity={r.a} />
			{/each}
		</linearGradient>
		<linearGradient id="b3v4-ex-edge" gradientUnits="userSpaceOnUse" x1="0" y1={tr.my} x2="0" y2={tr.my - layout.top}>
			<stop offset="0" stop-color="rgb(255, 236, 205)" stop-opacity="0.8" />
			<stop offset="0.4" stop-color="rgb(255, 255, 255)" stop-opacity="0.55" />
			<stop offset="1" stop-color="rgb(255, 255, 255)" stop-opacity="0.3" />
		</linearGradient>
		{#each g.fades as fd, i (i)}
			<linearGradient id="b3v4-ex-fd{i}" gradientUnits="userSpaceOnUse" x1={fd.from[0]} y1={fd.from[1]} x2={fd.to[0]} y2={fd.to[1]}>
				<stop offset="0" stop-color="#000" stop-opacity="0" />
				<stop offset="0.5" stop-color="#000" stop-opacity="0.32" />
				<stop offset="1" stop-color="#000" stop-opacity="1" />
			</linearGradient>
		{/each}
		<!-- Ends dissolve: white keeps the band, the dark ramps take it away towards each end. -->
		<mask id="b3v4-ex-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
			<rect x="0" y="0" width={w} height={h} fill="#fff" />
			{#each g.fades as fd, i (i)}
				<polygon points={pointsOf(fd.poly)} fill="url(#b3v4-ex-fd{i})" />
			{/each}
		</mask>
		<!-- Above the rim only: the stack's front wall hides the band's foot. -->
		<clipPath id="b3v4-ex-rim">
			<rect x="0" y="0" width={w} height={Math.max(0, tr.my)} />
		</clipPath>
		<filter id="b3v4-ex-blur" x="-60%" y="-10%" width="220%" height="120%">
			<feGaussianBlur stdDeviation={heat.blur[0]} />
		</filter>
		<filter id="b3v4-ex-soft" x="-40%" y="-6%" width="180%" height="112%">
			<feGaussianBlur stdDeviation={heat.blur[1]} />
		</filter>
	</defs>

	<!-- Nothing is drawn before the flow has left the mouth: the starting section alone would show above the rim. -->
	{#if dGrow > 0}
		<g clip-path="url(#b3v4-ex-rim)">
			{#if g.glow.length}
				<polygon class="glow" points={glowPts} filter="url(#b3v4-ex-blur)" />
			{/if}
			<g mask="url(#b3v4-ex-mask)">
				<path class="band" {d} />
				{#if v.edge}
					<path class="edge" d={edgeD} />
				{/if}
			</g>
			{#if g.core.length}
				<polygon class="core" points={corePts} filter="url(#b3v4-ex-soft)" />
			{/if}
		</g>
	{/if}
</svg>

<p class="sr-only">
	Exergy along the plume: 100 % at the outlet; mixing with air takes 34 %, dilution 22 % and cooling
	to ambient 18 %; the remaining 26 % thins to 10 % at the top.
</p>

<span class="pct big" aria-hidden="true" style:transform="{place(outlet[0], outlet[1])} translate(-100%, -50%)" style:opacity={clamp01(dGrow * 6)}
	>Outlet · 100 %</span
>
{#each ticks as tk (tk.text)}
	<span
		class="pct"
		aria-hidden="true"
		style:transform="{place(tk.at[0], tk.at[1])} {tk.left ? 'translate(-100%, -50%)' : 'translate(0, -50%)'}"
		style:opacity={dTicks}>{tk.text}</span
	>
{/each}
{#each losses as b (b.label)}
	<span
		class="loss"
		class:left={b.side < 0}
		aria-hidden="true"
		style:transform="{place(b.anchor[0], b.anchor[1])} {b.side < 0 ? 'translate(-100%, -50%)' : 'translate(0, -50%)'}"
		style:opacity={b.shown}
	>
		<span>
			{#each lines(b.label) as ln, i (i)}<span class="ln" class:sp={i > 0}>{ln}</span>{/each}
		</span><b>{b.pct}</b>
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
		fill: url(#b3v4-ex-glow);
	}
	.band {
		fill: url(#b3v4-ex-fill);
	}
	.core {
		fill: url(#b3v4-ex-core);
	}
	.edge {
		fill: none;
		stroke: url(#b3v4-ex-edge);
		stroke-width: 1;
		stroke-linejoin: round;
		stroke-linecap: round;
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
		/* A soft shade of its own, so a name over bright steam still reads (no box, no line). */
		text-shadow:
			0 0 1px rgba(0, 0, 0, 0.9),
			0 0 4px rgba(0, 0, 0, 0.55),
			0 0 10px rgba(0, 0, 0, 0.45),
			0 1px 20px rgba(0, 0, 0, 0.4);
	}
	.pct {
		font-size: 12px;
	}
	.pct.big {
		font-size: 13px;
	}
	.loss {
		display: grid;
		gap: 3px;
	}
	/* A soft shade under the name, no edge (it reads where the strand dissolves into bright steam). */
	.loss::before {
		content: '';
		position: absolute;
		inset: -26px -40px;
		z-index: -1;
		background: radial-gradient(
			closest-side,
			rgba(8, 11, 11, 0.4) 0%,
			rgba(8, 11, 11, 0.34) 28%,
			rgba(8, 11, 11, 0.2) 52%,
			rgba(8, 11, 11, 0.08) 74%,
			rgba(8, 11, 11, 0.02) 90%,
			rgba(8, 11, 11, 0) 100%
		);
	}
	.loss.left {
		text-align: right;
	}
	.loss b {
		font-weight: 400;
		font-size: 13px;
	}
	.sp::before {
		content: ' ';
		white-space: pre;
	}
	@media (max-width: 700px) {
		/* A narrow slice of the clip: names wrap onto two lines to stay beside their strands. */
		.loss {
			font-size: 10px;
			gap: 2px;
		}
		.ln {
			display: block;
		}
		.sp::before {
			content: none;
		}
		.loss b {
			font-size: 12px;
		}
		.pct.big {
			font-size: 10.5px;
		}
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
