<script lang="ts">
	// Zone 01 — renewable energy network as a systems schematic: solar field, plant room,
	// ground loop, and five buildings on a shared supply and return main. Illustrative.
	import { zones } from './geo.js';

	let {
		ink = false,
		on = false,
		dim = false,
		p = 'k4'
	}: { ink?: boolean; on?: boolean; dim?: boolean; p?: string } = $props();
	const z = zones.network;

	const buildings = [
		{ x: 800, y: 130, w: 240, h: 230, bx: 920, up: true },
		{ x: 1150, y: 90, w: 300, h: 290, bx: 1300, up: true },
		{ x: 1600, y: 150, w: 280, h: 230, bx: 1740, up: true },
		{ x: 860, y: 740, w: 320, h: 240, bx: 1020, up: false },
		{ x: 1420, y: 720, w: 400, h: 300, bx: 1620, up: false }
	];
	const holes = [200, 340, 480].flatMap((x) => [920, 1010, 1100].map((y) => ({ x, y })));
	const chevrons = [740, 1100, 1480, 1880];
</script>

<g class="zone" class:ink class:on class:dim transform="translate({z.x} {z.y})">
	<!-- tap from the service main -->
	<path class="t dr" pathLength="1" d="M -50 600 H 140" style="--i:0" />

	<!-- solar field -->
	<rect class="m dr" pathLength="1" x="140" y="90" width="520" height="210" style="--i:1" />
	{#each [0, 1, 2, 3, 4] as r (r)}
		<rect
			class="f"
			x="164"
			y={112 + r * 36}
			width="472"
			height="20"
			fill="url(#{p}-panel)"
			style="--i:{2 + r}"
		/>
	{/each}
	<path class="m dr" pathLength="1" d="M 390 300 V 380 M 410 300 V 380" style="--i:3" />

	<!-- plant room -->
	<rect class="k dr" pathLength="1" x="140" y="380" width="520" height="420" style="--i:2" />
	<rect class="m dr" pathLength="1" x="190" y="440" width="160" height="120" style="--i:4" />
	<path class="t dr" pathLength="1" d="M 190 560 L 350 440" style="--i:5" />
	<text class="lbl" x="270" y="610" text-anchor="middle">HP</text>
	<rect class="m dr" pathLength="1" x="420" y="450" width="90" height="200" style="--i:5" />
	<ellipse class="m dr" pathLength="1" cx="465" cy="450" rx="45" ry="14" style="--i:6" />
	<text class="lbl" x="465" y="700" text-anchor="middle">TES</text>
	{#each [500, 600] as py, i (py)}
		<circle class="m dr" pathLength="1" cx="580" cy={py} r="24" style="--i:{6 + i}" />
		<path class="m dr" pathLength="1" d="M 568 {py - 14} L 596 {py} L 568 {py + 14} Z" style="--i:{7 + i}" />
	{/each}
	<path
		class="t dr"
		pathLength="1"
		d="M 350 480 H 420 M 350 520 H 420 M 510 500 H 556 M 510 600 H 556 M 604 500 V 520 H 660 M 604 600 V 560 H 660"
		style="--i:7"
	/>
	<text class="tag" x="160" y="780">PLANT</text>

	<!-- ground loop: 3 × 3 boreholes and headers -->
	<path class="m dr" pathLength="1" d="M 290 800 V 1100 M 310 800 V 1100" style="--i:6" />
	{#each [920, 1010, 1100] as hy, i (hy)}
		<path class="t dr" pathLength="1" d="M 180 {hy} H 500" style="--i:{7 + i}" />
	{/each}
	{#each holes as h, i (i)}
		<circle class="m dr" pathLength="1" cx={h.x} cy={h.y} r="18" style="--i:{8 + (i % 5)}" />
		<path class="t" d="M {h.x - 11} {h.y - 11} L {h.x + 11} {h.y + 11} M {h.x + 11} {h.y - 11} L {h.x - 11} {h.y + 11}" />
	{/each}
	<text class="tag" x="540" y="1140">GHE × 9 · ILLUSTRATIVE</text>

	<!-- supply / return main -->
	<path class="k dr" pathLength="1" d="M 660 520 H 1990" style="--i:5" />
	<path class="m dr dash" pathLength="1" d="M 660 560 H 1990" style="--i:6" />
	<path class="m dr" pathLength="1" d="M 1990 500 V 580" style="--i:9" />
	{#each chevrons as cx (cx)}
		<path class="m" d="M {cx} 508 L {cx + 14} 520 L {cx} 532" />
		<path class="t" d="M {cx + 14} 548 L {cx} 560 L {cx + 14} 572" />
	{/each}

	<!-- buildings and their branches -->
	{#each buildings as b, i (i)}
		{@const top = b.up ? b.y + b.h : b.y}
		<path
			class="m dr"
			pathLength="1"
			d="M {b.bx - 12} 520 V {top} M {b.bx + 12} 560 V {top}"
			style="--i:{8 + i}"
		/>
		<path
			class="m"
			d="M {b.bx - 26} {b.up ? 470 : 600} L {b.bx + 2} {b.up ? 450 : 620} L {b.bx + 2} {b.up ? 470 : 600} L {b.bx - 26} {b.up ? 450 : 620} Z"
		/>
		<rect class="k dr" pathLength="1" x={b.x} y={b.y} width={b.w} height={b.h} style="--i:{9 + i}" />
		<rect
			class="f"
			x={b.x + 14}
			y={b.y + 14}
			width={b.w - 28}
			height={b.h - 28}
			fill="url(#{p}-hatch)"
			style="--i:{10 + i}"
		/>
		<rect
			class="m dr solid"
			pathLength="1"
			x={b.bx - 34}
			y={b.up ? b.y + b.h - 54 : b.y + 14}
			width="68"
			height="40"
			style="--i:{11 + i}"
		/>
		<path
			class="t"
			d="M {b.bx - 26} {b.up ? b.y + b.h - 34 : b.y + 34} l 10 -10 l 10 20 l 10 -20 l 10 20 l 10 -20 l 10 10"
		/>
		<text class="tag" x={b.x + 16} y={b.y + 38}>B{i + 1}</text>
	{/each}

	{#if ink}
		<!-- moving flow: supply outwards, return back -->
		<path class="flow" d="M 660 520 H 1990" />
		<path class="flow rev" d="M 1990 560 H 660" />
		{#each buildings as b, i (i)}
			<path class="flow" d="M {b.bx - 12} 520 V {b.up ? b.y + b.h : b.y}" />
		{/each}
		<path class="flow" d="M 300 1100 V 800" />
	{/if}
</g>
