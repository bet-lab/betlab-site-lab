<script lang="ts">
	// Zone 03 — machine-learning forecasting and control as an exploded axonometric: floors pulled
	// apart, sensors on each floor, leaders into a model, a control line back to the roof plant,
	// and a dashed transfer to the next building. Illustrative.
	import { iso, pts, zones } from './geo.js';

	let { ink = false, on = false, dim = false }: { ink?: boolean; on?: boolean; dim?: boolean } = $props();
	const z = zones.ml;

	const O: [number, number] = [520, 620];
	const L = 420;
	const D = 300;
	const at = (x: number, y: number, zz: number) => iso(x, y, zz, O[0], O[1]);
	const levels = [0, 170, 340, 510];
	const slab = (zz: number) => [at(0, 0, zz), at(L, 0, zz), at(L, D, zz), at(0, D, zz)];
	const edge = (zz: number) => [at(L, 0, zz), at(L, D, zz), at(0, D, zz), at(0, D, zz - 16), at(L, D, zz - 16), at(L, 0, zz - 16)];
	const rooms = (zz: number, k: number) => {
		const a = at(L * (0.38 + k * 0.05), 0, zz);
		const b = at(L * (0.38 + k * 0.05), D, zz);
		const c = at(0, D * 0.5, zz);
		const d = at(L * (0.38 + k * 0.05), D * 0.5, zz);
		return `M ${a.join(' ')} L ${b.join(' ')} M ${c.join(' ')} L ${d.join(' ')}`;
	};
	const sensorXY: [number, number][] = [
		[90, 70],
		[300, 220],
		[250, 90]
	];
	const sensors = levels.flatMap((zz, li) =>
		sensorXY.map(([x, y], si) => ({ p: at(x, y, zz + 4), li, si }))
	);

	const layers = [
		{ x: 1200, n: 6 },
		{ x: 1340, n: 8 },
		{ x: 1480, n: 8 },
		{ x: 1620, n: 3 }
	];
	const node = (li: number, i: number) => {
		const n = layers[li].n;
		return [layers[li].x, 420 + (i - (n - 1) / 2) * 74] as [number, number];
	};
	const edges: string[] = [];
	for (let li = 0; li < layers.length - 1; li++) {
		for (let a = 0; a < layers[li].n; a++) {
			for (let b = 0; b < layers[li + 1].n; b++) {
				const p = node(li, a);
				const q = node(li + 1, b);
				edges.push(`M ${p[0]} ${p[1]} L ${q[0]} ${q[1]}`);
			}
		}
	}
	const edgePath = edges.join(' ');
	const leader = (s: (typeof sensors)[number], k: number) => {
		const [sx, sy] = s.p;
		const [nx, ny] = node(0, Math.floor(k / 2));
		return `M ${sx} ${sy} C ${sx + 260} ${sy} ${nx - 260} ${ny} ${nx - 12} ${ny}`;
	};

	const roof = at(L * 0.62, D * 0.32, 510);
	const box = (x0: number, y0: number, w: number, d: number, h: number, zz: number) => {
		const c = (x: number, y: number, k: number) => iso(x, y, k, x0, y0);
		return {
			top: pts([c(0, 0, zz + h), c(w, 0, zz + h), c(w, d, zz + h), c(0, d, zz + h)]),
			side: pts([c(w, 0, zz + h), c(w, d, zz + h), c(0, d, zz + h), c(0, d, zz), c(w, d, zz), c(w, 0, zz)])
		};
	};
	const unit = box(roof[0], roof[1] + 510, 90, 70, 60, 510);
	const out = node(3, 1);
	const ctrl = `M ${out[0] + 12} ${out[1]} H 1780 V 60 H ${roof[0]} V ${roof[1] - 60}`;
	const next = box(1720, 900, 220, 160, 180, 0);
	const nextFloors = [60, 120].map((k) => {
		const c = (x: number, y: number) => iso(x, y, k, 1720, 900);
		return `M ${c(0, 160).join(' ')} L ${c(220, 160).join(' ')} L ${c(220, 0).join(' ')}`;
	});
</script>

<g class="zone" class:ink class:on class:dim transform="translate({z.x} {z.y})">
	<path class="t dr" pathLength="1" d="M 1080 -50 V 120" style="--i:0" />

	<!-- explosion guides at the corners -->
	{#each [[0, 0], [L, 0], [L, D], [0, D]] as c, i (i)}
		<path
			class="t dr dash"
			pathLength="1"
			d="M {at(c[0], c[1], 0).join(' ')} L {at(c[0], c[1], 510).join(' ')}"
			style="--i:{1 + i}"
		/>
	{/each}

	<!-- floors, bottom to top -->
	{#each levels as zz, li (zz)}
		<polygon class="field-fill k dr" pathLength="1" points={pts(slab(zz))} style="--i:{2 + li * 2}" />
		<polyline class="m dr" pathLength="1" points={pts(edge(zz))} style="--i:{3 + li * 2}" />
		<path class="t dr" pathLength="1" d={rooms(zz, li)} style="--i:{4 + li * 2}" />
	{/each}

	<!-- roof plant -->
	<polygon class="field-fill m dr" pathLength="1" points={unit.side} style="--i:11" />
	<polygon class="field-fill k dr" pathLength="1" points={unit.top} style="--i:11" />

	<!-- sensor leaders into the model -->
	{#each sensors as s, k (k)}
		<path class="t dr" pathLength="1" d={leader(s, k)} style="--i:{10 + (k % 6)}" />
	{/each}
	{#each sensors as s, k (k)}
		<circle class="field-fill pinline dr" pathLength="1" cx={s.p[0]} cy={s.p[1]} r="11" style="--i:{9 + (k % 4)}" />
		<path class="pinline" d="M {s.p[0] - 18} {s.p[1]} h 36 M {s.p[0]} {s.p[1] - 18} v 36" />
	{/each}

	<!-- model -->
	<rect class="m dr dash" pathLength="1" x="1140" y="80" width="540" height="680" style="--i:12" />
	<text class="tag" x="1160" y="122">MODEL</text>
	<path class="faint dr" pathLength="1" d={edgePath} style="--i:13" />
	{#each layers as l, li (li)}
		{#each Array.from({ length: l.n }, (_, i) => i) as i (i)}
			{@const n = node(li, i)}
			<rect class="field-fill m dr" pathLength="1" x={n[0] - 10} y={n[1] - 10} width="20" height="20" style="--i:{13 + li}" />
		{/each}
	{/each}

	<!-- control back to the roof -->
	<path class="k dr" pathLength="1" d={ctrl} style="--i:15" />
	<path class="solid-line" d="M {roof[0] - 12} {roof[1] - 84} l 12 24 l 12 -24 Z" />

	<!-- transfer to the next building -->
	<path class="m dr dash" pathLength="1" d="M 1410 760 V 840 H 1660" style="--i:16" />
	<path class="solid-line" d="M 1660 828 l 24 12 l -24 12 Z" />
	<polygon class="field-fill m dr" pathLength="1" points={next.side} style="--i:16" />
	<polygon class="field-fill k dr" pathLength="1" points={next.top} style="--i:17" />
	{#each nextFloors as d, i (i)}
		<path class="t dr" pathLength="1" {d} style="--i:{17 + i}" />
	{/each}
	<text class="tag" x="1880" y="1120">B′</text>

	{#if ink}
		<path class="flow" d={ctrl} />
		{#each sensors.filter((_, k) => k % 3 === 0) as s, k (k)}
			<path class="flow slow" d={leader(s, k * 3)} />
		{/each}
	{/if}
</g>
