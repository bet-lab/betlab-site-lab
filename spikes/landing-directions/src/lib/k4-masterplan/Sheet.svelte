<script lang="ts">
	// The whole masterplan sheet as one SVG in world coordinates (4800 × 3400). The camera is the
	// viewBox. Each zone exists twice: a faint pencil underlay that is always there, and an ink
	// layer that draws itself (stroke-dashoffset on pathLength=1) when the camera arrives.
	import { H, W, band, trunk, zoneMeta, zones } from './geo.js';
	import ZNetwork from './ZNetwork.svelte';
	import ZUncertainty from './ZUncertainty.svelte';
	import ZLearning from './ZLearning.svelte';
	import ZExergy from './ZExergy.svelte';
	import Band from './Band.svelte';

	type Drawn = {
		network: boolean;
		probabilistic: boolean;
		ml: boolean;
		exergy: boolean;
		sched: boolean;
		reg: boolean;
		frame: boolean;
	};

	let {
		viewBox = `0 0 ${W} ${H}`,
		p = 'k4',
		drawn,
		site = false,
		focus = '',
		activePaper = -1,
		still = false,
		svg = $bindable(),
		trunkEl = $bindable(),
		tipEl = $bindable(),
		label
	}: {
		viewBox?: string;
		p?: string;
		drawn: Drawn;
		site?: boolean;
		focus?: string;
		activePaper?: number;
		still?: boolean;
		svg?: SVGSVGElement;
		trunkEl?: SVGPathElement;
		tipEl?: SVGCircleElement;
		label: string;
	} = $props();

	const cols = 'ABCDEFGH';
	const colW = (W - 240) / 8;
	const rowH = (H - 240) / 6;
	const zoneList = [
		['network', zones.network],
		['probabilistic', zones.probabilistic],
		['ml', zones.ml],
		['exergy', zones.exergy]
	] as const;
	/** while the camera holds on one part, the other parts recede */
	const holding = $derived(focus !== '' && focus !== 'overview' && focus !== 'site');
	const dim = (id: string) => holding && focus !== id;
	const sitePlots = [
		{ x: 190, y: 190, w: 4420, h: 2500 },
		band.software,
		band.projects,
		band.register,
		band.people,
		band.join
	];
</script>

<svg
	bind:this={svg}
	class="k4-sheet"
	class:still
	{viewBox}
	preserveAspectRatio="xMidYMid slice"
	role="img"
	aria-label={label}
>
	<defs>
		<pattern id="{p}-hatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
			<path d="M 0 0 V 16" class="pat" />
		</pattern>
		<pattern id="{p}-hatch-wide" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
			<path d="M 0 0 V 30" class="pat" />
		</pattern>
		<pattern id="{p}-cross" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
			<path d="M 0 0 V 22 M 0 0 H 22" class="pat" />
		</pattern>
		<pattern id="{p}-dots" width="18" height="18" patternUnits="userSpaceOnUse">
			<circle cx="9" cy="9" r="2.2" class="pat-dot" />
		</pattern>
		<pattern id="{p}-panel" width="18" height="20" patternUnits="userSpaceOnUse">
			<path d="M 2 0 V 20" class="pat" />
		</pattern>
		<linearGradient id="{p}-quality" x1="120" x2="2010" y1="0" y2="0" gradientUnits="userSpaceOnUse">
			<stop offset="0" stop-color="#ffb45e" />
			<stop offset="0.35" stop-color="#f3c77e" />
			<stop offset="0.7" stop-color="#b9d3a2" />
			<stop offset="1" stop-color="#8fc7b3" />
		</linearGradient>
	</defs>

	<!-- the sheet -->
	<rect class="paper" x="60" y="60" width={W - 120} height={H - 120} />
	<g class="frame" class:on={drawn.frame}>
		<rect class="k dr" pathLength="1" x="120" y="120" width={W - 240} height={H - 240} style="--i:0" />
		<rect class="t dr" pathLength="1" x="80" y="80" width={W - 160} height={H - 160} style="--i:1" />
		{#each Array.from({ length: 8 }, (_, i) => i) as i (i)}
			<text class="ref" x={120 + colW * (i + 0.5)} y="110" text-anchor="middle">{cols[i]}</text>
			<text class="ref" x={120 + colW * (i + 0.5)} y={H - 88} text-anchor="middle">{cols[i]}</text>
			{#if i > 0}
				<path class="t" d="M {120 + colW * i} 80 V 120 M {120 + colW * i} {H - 120} V {H - 80}" />
			{/if}
		{/each}
		{#each Array.from({ length: 6 }, (_, i) => i) as i (i)}
			<text class="ref" x="100" y={120 + rowH * (i + 0.5) + 8} text-anchor="middle">{i + 1}</text>
			<text class="ref" x={W - 100} y={120 + rowH * (i + 0.5) + 8} text-anchor="middle">{i + 1}</text>
			{#if i > 0}
				<path class="t" d="M 80 {120 + rowH * i} H 120 M {W - 120} {120 + rowH * i} H {W - 80}" />
			{/if}
		{/each}
		<!-- zone titles on the sheet -->
		{#each zoneList as [id, r] (id)}
			<text class="zno" x={r.x} y={r.y - 22}>{zoneMeta[id].no}</text>
			<text class="tag" x={r.x + 104} y={r.y - 26}>{zoneMeta[id].kind.toUpperCase()}</text>
			<path class="t" d="M {r.x} {r.y - 8} H {r.x + r.w}" />
		{/each}
	</g>

	<!-- pencil underlay: the whole plan, faint -->
	<g class="ghost" aria-hidden="true">
		<ZNetwork {p} />
		<ZUncertainty {p} />
		<ZLearning />
		<ZExergy {p} />
		<Band {p} />
		<path class="trunk-ghost" d={trunk} />
	</g>

	<!-- ink: draws itself on arrival -->
	<g class="inked" aria-hidden="true">
		<ZNetwork {p} ink on={drawn.network} dim={dim('network')} />
		<ZUncertainty {p} ink on={drawn.probabilistic} dim={dim('probabilistic')} />
		<ZLearning ink on={drawn.ml} dim={dim('ml')} />
		<ZExergy {p} ink on={drawn.exergy} dim={dim('exergy')} />
		<Band
			{p}
			ink
			sched={drawn.sched}
			reg={drawn.reg}
			active={activePaper}
			dimSched={dim('schedule')}
			dimReg={dim('register')}
		/>
		<path bind:this={trunkEl} class="trunk" d={trunk} />
		<circle bind:this={tipEl} class="tip" r="16" cx="170" cy="140" />
	</g>

	<!-- site map: the same sheet read as the site's sections -->
	<g class="site" class:on={site} aria-hidden="true">
		{#each sitePlots as r, i (i)}
			<rect
				class="plot"
				x={r.x - 14}
				y={r.y - 14}
				width={r.w + 28}
				height={r.h + 28}
				pathLength="1"
				style="--i:{i}"
			/>
		{/each}
	</g>
</svg>

<style>
	.k4-sheet {
		display: block;
		width: 100%;
		height: 100%;
		fill: none;
		stroke: var(--k4-line);
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.paper {
		fill: var(--k4-field);
		stroke: none;
	}
	.k4-sheet :global(text) {
		fill: var(--k4-line);
		stroke: none;
	}
	.k4-sheet :global(.lbl) {
		font: 600 30px var(--k4-sans);
		fill-opacity: 0.9;
	}
	.k4-sheet :global(.tag) {
		font: 500 22px var(--k4-mono);
		letter-spacing: 0.06em;
		fill-opacity: 0.8;
	}
	.k4-sheet :global(.tag.sm) {
		font-size: 18px;
	}
	.k4-sheet :global(.name) {
		font: 600 25px var(--k4-sans);
		letter-spacing: -0.01em;
	}
	.k4-sheet :global(.cell) {
		font: 400 21px var(--k4-mono);
		fill-opacity: 0.86;
	}
	.k4-sheet :global(.ref) {
		font: 500 24px var(--k4-mono);
		fill-opacity: 0.6;
	}
	.k4-sheet :global(.zno) {
		font: 400 64px var(--k4-sans);
		letter-spacing: -0.04em;
		fill-opacity: 0.55;
	}

	.k4-sheet :global(.k) {
		stroke-width: 3.2;
		stroke-opacity: 0.92;
	}
	.k4-sheet :global(.m) {
		stroke-width: 2.2;
		stroke-opacity: 0.64;
	}
	.k4-sheet :global(.t) {
		stroke-width: 1.5;
		stroke-opacity: 0.38;
	}
	.k4-sheet :global(.faint) {
		stroke-width: 1;
		stroke-opacity: 0.16;
	}
	.k4-sheet :global(.pat) {
		stroke: var(--k4-line);
		stroke-width: 1.4;
		stroke-opacity: 0.32;
	}
	.k4-sheet :global(.pat-dot) {
		fill: var(--k4-line);
		fill-opacity: 0.4;
		stroke: none;
	}
	.k4-sheet :global(.field-fill) {
		fill: var(--k4-field);
	}
	.k4-sheet :global(.pinline) {
		stroke: var(--k4-pin);
		stroke-width: 2.8;
		stroke-opacity: 1;
	}
	.k4-sheet :global(.pin-solid) {
		fill: var(--k4-pin);
		stroke: none;
	}
	.k4-sheet :global(.solid-line) {
		fill: var(--k4-line);
		fill-opacity: 0.75;
		stroke: none;
	}
	.k4-sheet :global(.loss) {
		stroke: var(--k4-line);
		stroke-opacity: 0.12;
		stroke-linecap: butt;
	}
	.k4-sheet :global(.stream) {
		stroke: var(--k4-field);
		stroke-width: 1.6;
		stroke-opacity: 0.4;
	}
	.k4-sheet :global(.dash) {
		stroke-dasharray: 10 12;
	}
	.k4-sheet :global(.dash-long) {
		stroke-dasharray: 30 10 4 10;
	}

	/* pencil underlay */
	.ghost {
		opacity: 0.22;
	}
	.trunk-ghost {
		stroke: var(--k4-line);
		stroke-width: 2;
		stroke-dasharray: 6 14;
		stroke-opacity: 0.8;
	}

	/* ink draws itself */
	.k4-sheet :global(.zone.ink .dr:not(.dash):not(.dash-long)),
	.frame .dr {
		stroke-dasharray: 1 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 1.6s cubic-bezier(0.55, 0, 0.25, 1) calc(var(--i, 0) * 75ms);
	}
	.k4-sheet :global(.zone.ink.on .dr:not(.dash):not(.dash-long)),
	.frame.on .dr {
		stroke-dashoffset: 0;
	}
	.k4-sheet :global(.zone.ink .dash),
	.k4-sheet :global(.zone.ink .dash-long),
	.k4-sheet :global(.zone.ink > :not(.dr)),
	.k4-sheet :global(.zone.ink .row),
	.frame > :not(.dr) {
		opacity: 0;
		transition: opacity 0.9s ease calc(var(--i, 0) * 75ms + 500ms);
	}
	.k4-sheet :global(.zone.ink.on .dash),
	.k4-sheet :global(.zone.ink.on .dash-long),
	.k4-sheet :global(.zone.ink.on > :not(.dr)),
	.k4-sheet :global(.zone.ink.on .row),
	.frame.on > :not(.dr) {
		opacity: 1;
	}
	.k4-sheet :global(.zone.ink .field-fill) {
		fill-opacity: 0;
		transition: fill-opacity 0.6s ease calc(var(--i, 0) * 75ms + 300ms);
	}
	.k4-sheet :global(.zone.ink.on .field-fill) {
		fill-opacity: 1;
	}
	.k4-sheet :global(.zone.ink .f) {
		opacity: 0;
		transition: opacity 1.2s ease calc(var(--i, 0) * 75ms + 700ms);
	}
	.k4-sheet :global(.zone.ink.on .f) {
		opacity: 1;
	}

	/* moving flow, only on a drawn zone */
	.k4-sheet :global(.flow) {
		stroke: var(--k4-pin);
		stroke-width: 3.4;
		stroke-dasharray: 8 36;
		animation: k4-flow 1.5s linear infinite;
	}
	.k4-sheet :global(.flow.rev) {
		stroke-opacity: 0.6;
	}
	.k4-sheet :global(.flow.slow) {
		animation-duration: 3.2s;
	}
	.k4-sheet :global(.flow.dark) {
		stroke: var(--k4-field);
		stroke-opacity: 0.65;
		stroke-width: 2.6;
		animation-duration: 2.4s;
	}
	.k4-sheet :global(.zone:not(.on) .flow),
	.k4-sheet :global(.zone.dim .flow) {
		display: none;
	}
	.k4-sheet :global(.zone.ink) {
		transition: opacity 0.8s ease;
	}
	.k4-sheet :global(.zone.ink.dim) {
		opacity: 0.42;
	}
	@keyframes k4-flow {
		to {
			stroke-dashoffset: -44;
		}
	}

	.trunk {
		stroke: var(--k4-pin);
		stroke-width: 4;
		stroke-dasharray: 0 99999;
	}
	.tip {
		fill: var(--k4-pin);
		stroke: var(--k4-field);
		stroke-width: 6;
	}

	/* register row in focus */
	.k4-sheet :global(.row.hot .cell) {
		fill: var(--k4-pin);
		fill-opacity: 1;
	}
	.k4-sheet :global(.hot-bg) {
		fill: var(--k4-pin);
		fill-opacity: 0.12;
		stroke: none;
	}

	/* site map overlay */
	.plot {
		stroke: var(--k4-pin);
		stroke-width: 3;
		stroke-dasharray: 1 1;
		stroke-dashoffset: 1;
		fill: var(--k4-pin);
		fill-opacity: 0;
		transition:
			stroke-dashoffset 1.4s cubic-bezier(0.55, 0, 0.25, 1) calc(var(--i, 0) * 120ms),
			fill-opacity 0.8s ease calc(var(--i, 0) * 120ms + 600ms);
	}
	.site.on .plot {
		stroke-dashoffset: 0;
		fill-opacity: 0.05;
	}

	.still,
	.still :global(*) {
		transition: none !important;
		animation: none !important;
	}
</style>
