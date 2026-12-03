<script lang="ts">
	// ML reading: transfer learning as a small data network between real towers. Three source
	// towers open as small structure lenses, each with its own load trace; their links meet in one
	// shared model, and one link carries it to the new tower, whose lens draws its forecast.
	import Overlay from '../Overlay.svelte';
	import LensTag from '../LensTag.svelte';
	import { at, lerp, smooth } from '../geom.js';
	import type { View } from '../types.js';

	let { view }: { view: View } = $props();

	type P = [number, number];
	type Link = { from: P; c1: P; c2: P; t0: number };

	const T = $derived(view.T);
	const m = $derived(view.mobile);

	// photo-normalised geometry; phones see only the middle towers, so A and D come in from the edges
	const node = $derived<P>(m ? [0.5, 0.17] : [0.41, 0.25]);
	const target: P = [0.614, 0.31];
	// links leave from each source's roof and meet in the sky; none crosses a tower
	const links = $derived<Link[]>(
		m
			? [
					{ from: [0.4, 0.44], c1: [0.43, 0.32], c2: [0.45, 0.2], t0: -0.5 },
					{ from: [0.543, 0.466], c1: [0.543, 0.34], c2: [0.53, 0.26], t0: -0.3 },
					{ from: [0.5, 0.808], c1: [0.47, 0.6], c2: [0.48, 0.32], t0: -0.1 }
				]
			: [
					{ from: [0.187, 0.457], c1: [0.187, 0.32], c2: [0.29, 0.25], t0: -0.5 },
					{ from: [0.53, 0.466], c1: [0.53, 0.36], c2: [0.47, 0.25], t0: -0.3 },
					{ from: [0.5, 0.808], c1: [0.43, 0.8], c2: [0.4, 0.52], t0: -0.1 }
				]
	);
	// source traces sit on each tower's face, inside its lens
	const traces = $derived<{ u0: number; u1: number; v: number; ph: number }[]>(
		m
			? [{ u0: 0.5, u1: 0.59, v: 0.5, ph: 1.3 }]
			: [
					{ u0: 0.13, u1: 0.245, v: 0.64, ph: 0 },
					{ u0: 0.49, u1: 0.6, v: 0.64, ph: 1.3 },
					{ u0: 0.665, u1: 0.775, v: 0.81, ph: 2.4 }
				]
	);

	const load = (x: number, ph: number) =>
		Math.sin(x * Math.PI * 4 + ph) * 0.45 + Math.sin(x * Math.PI * 9 + ph * 2) * 0.18;

	const geo = $derived.by(() => {
		const c = view.cover;
		const p = (q: P) => at(c, q[0], q[1]);
		const N = p(node);
		const linkD = links.map((l) => {
			const [a, b, cc] = [p(l.from), p(l.c1), p(l.c2)];
			return `M${a.join(' ')}C${b.join(' ')} ${cc.join(' ')} ${N.join(' ')}`;
		});
		const tg = p(target);
		const outD = `M${N.join(' ')}C${p([node[0] + 0.08, node[1]]).join(' ')} ${p([target[0] - 0.05, target[1]]).join(' ')} ${tg.join(' ')}`;
		const traceD = traces.map((t) => {
			const pts = Array.from({ length: 49 }, (_, i) => {
				const x = i / 48;
				return at(c, lerp(t.u0, t.u1, x), t.v - load(x, t.ph) * 0.03);
			});
			return pts.map((q, i) => `${i ? 'L' : 'M'}${q[0]} ${q[1]}`).join('');
		});
		// the new tower's forecast, on its glass face: past (measured, short) then forecast
		const fx0 = 0.622;
		const fx1 = 0.735;
		const fNow = 0.655;
		const fv = 0.44;
		const series = (x0: number, x1: number, n: number, off = 0) =>
			Array.from({ length: n + 1 }, (_, i) => {
				const u = lerp(x0, x1, i / n);
				const x = (u - fx0) / (fx1 - fx0);
				return at(c, u, fv - load(x, 0.7) * 0.07 + off);
			});
		const path = (pts: P[]) => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0]} ${q[1]}`).join('');
		const up = series(fNow, fx1, 40, -0.012);
		const dn = series(fNow, fx1, 40, 0.012).reverse();
		return {
			N,
			tg,
			linkD,
			outD,
			traceD,
			past: path(series(fx0, fNow, 16)),
			fut: path(series(fNow, fx1, 40)),
			band: path(up) + dn.map((q) => `L${q[0]} ${q[1]}`).join('') + 'Z',
			base: [at(c, fx0, fv + 0.08), at(c, fx1, fv + 0.08)] as [P, P],
			plate: [at(c, fx0 - 0.012, fv - 0.1), at(c, fx1 + 0.012, fv + 0.105)] as [P, P],
			nowX: at(c, fNow, fv)[0]
		};
	});

	const nodeOn = $derived(smooth(-0.3, -0.05, T));
	const outOn = $derived(smooth(0.15, 0.42, T));
	const fcOn = $derived(smooth(0.45, 0.72, T));
	const sources = $derived(view.lenses.slice(1));
</script>

<Overlay {view} reticle={-1}>
	{#snippet outside()}
		{#each geo.linkD as d, i (i)}
			{@const k = smooth(links[i].t0, links[i].t0 + 0.3, T)}
			<path class="link" {d} pathLength="1" stroke-dasharray="1 1" stroke-dashoffset={1 - k} />
			<path
				class="pulse"
				{d}
				pathLength="1"
				stroke-dasharray="0.006 0.994"
				stroke-dashoffset={-((view.time * 0.22 + i * 0.31) % 1)}
				style:opacity={k > 0.98 ? 1 : 0}
			/>
		{/each}
		<path class="link strong" d={geo.outD} pathLength="1" stroke-dasharray="1 1" stroke-dashoffset={1 - outOn} />
		<path
			class="pulse warm"
			d={geo.outD}
			pathLength="1"
			stroke-dasharray="0.012 0.988"
			stroke-dashoffset={-((view.time * 0.35) % 1)}
			style:opacity={outOn > 0.98 ? 1 : 0}
		/>
		<g class="node" style:opacity={nodeOn}>
			<circle class="halo" cx={geo.N[0]} cy={geo.N[1]} r={10 + 4 * nodeOn} />
			<circle class="core" cx={geo.N[0]} cy={geo.N[1]} r="3.5" />
			<text x={geo.N[0] + 18} y={geo.N[1] - 4}>shared model</text>
			<text class="dim" x={geo.N[0] + 18} y={geo.N[1] + 11}
				>learned from 3 buildings</text
			>
		</g>
		{#each sources as l, i (i)}
			{#if l.open > 0.4}
				<text class="src" x={l.x} y={l.y + l.r * l.open + 22} text-anchor="middle" style:opacity={(l.open - 0.4) / 0.6}
					>source {i + 1}</text
				>
			{/if}
		{/each}
		{#if view.lenses[0]}
			<LensTag
				lens={view.lenses[0]}
				w={view.w}
				angle={-50}
				lines={['NEW BUILDING · little data', 'forecast with the shared model', 'illustrative']}
			/>
		{/if}
	{/snippet}
	{#snippet inside()}
		{#each geo.traceD as d, i (i)}
			<path class="trace" {d} />
		{/each}
		<g style:opacity={fcOn}>
			<rect
				class="plate"
				x={geo.plate[0][0]}
				y={geo.plate[0][1]}
				width={geo.plate[1][0] - geo.plate[0][0]}
				height={geo.plate[1][1] - geo.plate[0][1]}
			/>
			<path class="axis" d="M{geo.base[0].join(' ')}L{geo.base[1].join(' ')}" />
			<path class="axis" d="M{geo.nowX} {geo.base[0][1]}v-{(geo.base[0][1] - geo.tg[1]) * 0.9}" />
			<path class="fband" d={geo.band} />
			<path class="past" d={geo.past} />
			<path class="fut" d={geo.fut} pathLength="1" stroke-dasharray="1 1" stroke-dashoffset={1 - fcOn} />
		</g>
	{/snippet}
</Overlay>

<style>
	.link {
		fill: none;
		stroke: rgba(242, 240, 235, 0.82);
		stroke-width: 1.25;
	}
	.link.strong {
		stroke: #ffb46e;
		stroke-width: 1.5;
	}
	.plate {
		fill: rgba(8, 9, 10, 0.74);
	}
	.pulse {
		fill: none;
		stroke: #ffffff;
		stroke-width: 3;
		stroke-linecap: round;
	}
	.pulse.warm {
		stroke: #ffe2bd;
	}
	.node .halo {
		fill: none;
		stroke: rgba(242, 240, 235, 0.5);
		stroke-width: 1;
	}
	.node .core {
		fill: #f4f2ee;
	}
	.node text,
	.src {
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.03em;
		fill: rgba(242, 240, 235, 0.95);
		paint-order: stroke;
		stroke: rgba(8, 9, 10, 0.5);
		stroke-width: 3px;
	}
	.node text.dim {
		fill: rgba(242, 240, 235, 0.68);
	}
	.trace {
		fill: none;
		stroke: rgba(160, 214, 255, 0.95);
		stroke-width: 1.25;
	}
	.axis {
		fill: none;
		stroke: rgba(242, 240, 235, 0.45);
		stroke-width: 1;
	}
	.fband {
		fill: rgba(255, 180, 110, 0.3);
	}
	.past {
		fill: none;
		stroke: #f4f2ee;
		stroke-width: 1.75;
	}
	.fut {
		fill: none;
		stroke: #ffb46e;
		stroke-width: 2;
	}
</style>
