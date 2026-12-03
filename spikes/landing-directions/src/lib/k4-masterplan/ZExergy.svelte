<script lang="ts">
	// Zone 04 — exergy as a flow band: the band narrows at each step (exergy destroyed peels off
	// downwards) and its colour cools from high to low quality. Widths are illustrative.
	import { zones } from './geo.js';

	let {
		ink = false,
		on = false,
		dim = false,
		p = 'k4'
	}: { ink?: boolean; on?: boolean; dim?: boolean; p?: string } = $props();
	const z = zones.exergy;

	const TOP = 170;
	const stages = [120, 560, 960, 1360, 1760];
	const END = 2010;
	const widths = [440, 350, 280, 215, 150];
	const names = ['SOURCE', 'HP', 'TES', 'DIST', 'ROOM'];
	const RAMP = 150;

	/** band width at x */
	const wAt = (x: number) => {
		let w = widths[0];
		for (let i = 1; i < stages.length; i++) {
			const t = Math.min(1, Math.max(0, (x - stages[i]) / RAMP));
			const e = t * t * (3 - 2 * t);
			if (x >= stages[i]) w = widths[i - 1] + (widths[i] - widths[i - 1]) * e;
		}
		return w;
	};
	const xs: number[] = [];
	for (let x = stages[0]; x <= END; x += 10) xs.push(x);
	const bandPath =
		`M ${stages[0]} ${TOP} H ${END} V ${TOP + wAt(END)} ` +
		xs
			.slice()
			.reverse()
			.map((x) => `L ${x} ${(TOP + wAt(x)).toFixed(1)}`)
			.join(' ') +
		' Z';
	const bottomEdge = 'M ' + xs.map((x) => `${x} ${(TOP + wAt(x)).toFixed(1)}`).join(' L ');
	const streams = [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.92].map(
		(f) => 'M ' + xs.map((x) => `${x} ${(TOP + f * wAt(x)).toFixed(1)}`).join(' L ')
	);
	const losses = stages.slice(1).map((sx, i) => {
		const lw = widths[i] - widths[i + 1];
		const y0 = TOP + widths[i + 1] + lw / 2;
		const ex = sx + 250;
		return {
			lw,
			d: `M ${sx - 20} ${y0} C ${sx + 120} ${y0} ${ex} ${y0 + 160} ${ex} ${y0 + 330} V 1100`,
			ex
		};
	});
</script>

<g class="zone" class:ink class:on class:dim transform="translate({z.x} {z.y})">
	<path class="t dr" pathLength="1" d="M 2170 380 H 2060" style="--i:0" />

	<!-- stage lines -->
	{#each stages as sx, i (sx)}
		<path class="t dr dash" pathLength="1" d="M {sx} 90 V 1130" style="--i:{1 + i}" />
		<rect class="field-fill m dr" pathLength="1" x={sx - 6} y="58" width={names[i].length * 17 + 24} height="40" style="--i:{2 + i}" />
		<text class="tag" x={sx + 6} y="86">{names[i]}</text>
	{/each}

	<!-- exergy destroyed, peeling off at each step -->
	{#each losses as l, i (i)}
		<path class="loss f" d={l.d} stroke-width={l.lw} style="--i:{6 + i}" />
		<path class="t dr" pathLength="1" d={l.d} style="--i:{6 + i}" />
		<path class="m" d="M {l.ex - l.lw / 2} 1100 H {l.ex + l.lw / 2} M {l.ex} 1100 v 30" />
	{/each}

	<!-- the band -->
	<path class="f band" d={bandPath} fill="url(#{p}-quality)" style="--i:4" />
	{#each streams as d, i (i)}
		<path class="stream dr" pathLength="1" {d} style="--i:{5 + (i % 4)}" />
	{/each}
	<path class="k dr" pathLength="1" d="M {stages[0]} {TOP} H {END}" style="--i:3" />
	<path class="k dr" pathLength="1" d={bottomEdge} style="--i:4" />
	<path class="k dr" pathLength="1" d="M {stages[0]} {TOP} V {TOP + widths[0]} M {END} {TOP} V {TOP + widths[4]}" style="--i:5" />

	{#if ink}
		{#each streams as d, i (i)}
			{#if i % 2 === 0}
				<path class="flow dark" {d} />
			{/if}
		{/each}
	{/if}
</g>
