<script lang="ts">
	// The same illustrative city as the WebGL stage, drawn as a flat isometric SVG. Used for the closing
	// plinth (with a ring of the four lens colours) and as the stage fallback when WebGL is missing.
	import { PLINTH, buildings, roads, trees, heatPaths, type Building } from './city-data.js';
	import { palette } from './lenses.js';

	let { ring = false, flows = true, title = 'Illustrative miniature city' }: { ring?: boolean; flows?: boolean; title?: string } = $props();

	const S = 10;
	const C30 = Math.cos(Math.PI / 6);
	const px = (x: number, y: number, z: number): [number, number] => [(x - z) * C30 * S, (x + z) * 0.5 * S - y * S];
	const pts = (list: [number, number, number][]) =>
		list
			.map((p) => px(...p))
			.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`)
			.join(' ');

	const fill: Record<Building['kind'], string> = {
		office: '#dde3e7',
		apartment: '#e6e8e3',
		house: '#eceee9',
		school: '#e2e5ec',
		hospital: '#f3f5f2',
		plant: '#c9d0d5',
		tank: '#d7dde0'
	};
	const shadeHex = (hex: string, k: number) => {
		const n = parseInt(hex.slice(1), 16);
		const r = Math.round(((n >> 16) & 255) * k);
		const g = Math.round(((n >> 8) & 255) * k);
		const b = Math.round((n & 255) * k);
		return `rgb(${r},${g},${b})`;
	};

	type Poly = { d: string; fill: string; stroke?: boolean };

	function boxPolys(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, base: string): Poly[] {
		return [
			{ d: pts([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]), fill: shadeHex(base, 0.86), stroke: true },
			{ d: pts([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]), fill: shadeHex(base, 0.72), stroke: true },
			{ d: pts([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]), fill: base, stroke: true }
		];
	}

	const solids = $derived.by(() => {
		const items: { key: number; polys: Poly[]; circle?: { cx: number; cy: number; r: number; fill: string } }[] = [];
		for (const b of buildings) {
			const x0 = b.x - b.w / 2;
			const x1 = b.x + b.w / 2;
			const z0 = b.z - b.d / 2;
			const z1 = b.z + b.d / 2;
			const polys: Poly[] = [];
			if (b.kind === 'tank') {
				const [cx, cyB] = px(b.x, 0, b.z);
				const [, cyT] = px(b.x, b.h, b.z);
				const rx = 1.2247 * (b.w / 2) * S;
				const ry = 0.7071 * (b.w / 2) * S;
				polys.push({
					d: `M${cx - rx},${cyT} L${cx - rx},${cyB} A${rx},${ry} 0 0 0 ${cx + rx},${cyB} L${cx + rx},${cyT} Z`,
					fill: shadeHex(fill.tank, 0.8),
					stroke: true
				});
				polys.push({ d: `M${cx - rx},${cyT} A${rx},${ry} 0 1 0 ${cx + rx},${cyT} A${rx},${ry} 0 1 0 ${cx - rx},${cyT} Z`, fill: fill.tank, stroke: true });
				items.push({ key: b.x + b.z, polys });
				continue;
			}
			polys.push(...boxPolys(x0, x1, z0, z1, 0, b.h, fill[b.kind]));
			if (b.kind === 'house') {
				const zc = b.z;
				const y = b.h;
				polys.push({ d: pts([[x0, y, z0 - 0.1], [x1, y, z0 - 0.1], [x1, y + 1, zc], [x0, y + 1, zc]]), fill: '#a3aeb9', stroke: true });
				polys.push({ d: pts([[x1, y, z0 - 0.1], [x1, y, z1 + 0.1], [x1, y + 1, zc]]), fill: shadeHex('#eceee9', 0.72), stroke: true });
				polys.push({ d: pts([[x0, y, z1 + 0.1], [x1, y, z1 + 0.1], [x1, y + 1, zc], [x0, y + 1, zc]]), fill: '#8d9aa7', stroke: true });
			}
			if (b.pv) {
				polys.push({ d: pts([[x0 + 0.4, b.h + 0.02, z0 + 0.4], [x1 - 0.4, b.h + 0.02, z0 + 0.4], [x1 - 0.4, b.h + 0.02, z1 - 0.4], [x0 + 0.4, b.h + 0.02, z1 - 0.4]]), fill: '#2c3b5e' });
			}
			items.push({ key: b.x + b.z, polys });
		}
		for (const [x, z, r] of trees) {
			const [cx, cy] = px(x, 0.45 + r, z);
			items.push({ key: x + z, polys: [], circle: { cx, cy, r: r * S * 0.95, fill: r > 0.62 ? '#a5bd9f' : '#90ae98' } });
		}
		return items.sort((a, b) => a.key - b.key);
	});

	const P = PLINTH;
	const plinthTop = pts([[-P, 0, -P], [P, 0, -P], [P, 0, P], [-P, 0, P]]);
	const plinthLeft = pts([[-P, 0, P], [P, 0, P], [P, -1.1, P], [-P, -1.1, P]]);
	const plinthRight = pts([[P, 0, -P], [P, 0, P], [P, -1.1, P], [P, -1.1, -P]]);
	const roadPolys = roads.map((r) => {
		const [x0, z0] = r.from;
		const [x1, z1] = r.to;
		const horiz = z0 === z1;
		return horiz
			? pts([[x0, 0, z0 - 0.7], [x1, 0, z0 - 0.7], [x1, 0, z0 + 0.7], [x0, 0, z0 + 0.7]])
			: pts([[x0 - 0.7, 0, z0], [x0 + 0.7, 0, z0], [x0 + 0.7, 0, z1], [x0 - 0.7, 0, z1]]);
	});
	const flowPaths = heatPaths.map((p) => 'M' + p.map(([x, y, z]) => px(x, y, z).map((v) => v.toFixed(1)).join(',')).join(' L'));

	// Ring of the four lens colours on the ground around the plinth (an ellipse in isometric view).
	const R = 20.5;
	const rx = 1.2247 * R * S;
	const ry = 0.7071 * R * S;
	const [ocx, ocy] = px(0, 0, 0);
	const ringColors = [palette.heat, palette.unc, palette.learn, palette.exHi];
	const arcs = ringColors.map((c, i) => {
		const a0 = (i / 4) * Math.PI * 2 + 0.08;
		const a1 = ((i + 1) / 4) * Math.PI * 2 - 0.08;
		const p0 = [ocx + rx * Math.cos(a0), ocy + ry * Math.sin(a0)];
		const p1 = [ocx + rx * Math.cos(a1), ocy + ry * Math.sin(a1)];
		return { c, d: `M${p0[0].toFixed(1)},${p0[1].toFixed(1)} A${rx},${ry} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`, back: Math.sin((a0 + a1) / 2) < 0 };
	});

	const vb = $derived(ring ? `${-rx - 10} ${ocy - 270} ${2 * rx + 20} ${ry + 270 + 40 + 20}` : `-260 -200 520 420`);
</script>

<svg class="mini" viewBox={vb} role="img" aria-label={title}>
	{#if ring}
		{#each arcs.filter((a) => a.back) as a (a.c)}
			<path class="ring" d={a.d} stroke={a.c} />
		{/each}
	{/if}
	<polygon points={plinthLeft} fill="#3b444a" stroke="#101417" stroke-width="0.6" />
	<polygon points={plinthRight} fill="#2a3136" stroke="#101417" stroke-width="0.6" />
	<polygon points={plinthTop} fill="#dce2da" stroke="#101417" stroke-width="0.6" />
	{#each roadPolys as r, i (i)}
		<polygon points={r} fill="#c9d1ca" />
	{/each}
	{#if flows}
		{#each flowPaths as d, i (i)}
			<path class="flow" {d} />
		{/each}
	{/if}
	{#each solids as s, i (i)}
		{#each s.polys as p, j (j)}
			<path d={p.d.startsWith('M') ? p.d : `M${p.d}Z`} fill={p.fill} stroke={p.stroke ? '#101417' : 'none'} stroke-width="0.6" stroke-linejoin="round" />
		{/each}
		{#if s.circle}
			<circle cx={s.circle.cx} cy={s.circle.cy} r={s.circle.r} fill={s.circle.fill} stroke="#101417" stroke-width="0.6" />
		{/if}
	{/each}
	{#if ring}
		{#each arcs.filter((a) => !a.back) as a (a.c)}
			<path class="ring" d={a.d} stroke={a.c} />
		{/each}
	{/if}
</svg>

<style>
	.mini {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.flow {
		fill: none;
		stroke: #d8435a;
		stroke-width: 1.4;
		stroke-dasharray: 5 7;
		stroke-linecap: round;
		animation: k1-flow 2.4s linear infinite;
	}
	.ring {
		fill: none;
		stroke-width: 3;
		stroke-dasharray: 22 10;
		stroke-linecap: butt;
		animation: k1-ring 3.2s linear infinite;
	}
	@keyframes k1-flow {
		to {
			stroke-dashoffset: -24;
		}
	}
	@keyframes k1-ring {
		to {
			stroke-dashoffset: -64;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flow,
		.ring {
			animation: none;
		}
	}
</style>
