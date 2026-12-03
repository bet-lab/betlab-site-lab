<script lang="ts">
	// One building seen through one lens, as a tiny isometric drawing: the mark each paper plate carries.
	import type { TopicId } from '#lib/content.js';
	import { palette } from './lenses.js';

	let { topic, uid }: { topic: TopicId; uid: string } = $props();

	const S = 8;
	const C = Math.cos(Math.PI / 6);
	const p = (x: number, y: number, z: number) => [100 + (x - z) * C * S, 84 + (x + z) * 0.5 * S - y * S];
	const poly = (pts: [number, number, number][]) => 'M' + pts.map((q) => p(...q).map((v) => v.toFixed(1)).join(',')).join(' L') + ' Z';
	const cube = (x: number, z: number, w: number, d: number, h: number) => ({
		top: poly([[x - w / 2, h, z - d / 2], [x + w / 2, h, z - d / 2], [x + w / 2, h, z + d / 2], [x - w / 2, h, z + d / 2]]),
		left: poly([[x - w / 2, 0, z + d / 2], [x + w / 2, 0, z + d / 2], [x + w / 2, h, z + d / 2], [x - w / 2, h, z + d / 2]]),
		right: poly([[x + w / 2, 0, z - d / 2], [x + w / 2, 0, z + d / 2], [x + w / 2, h, z + d / 2], [x + w / 2, h, z - d / 2]])
	});
	const line = (pts: [number, number, number][]) => 'M' + pts.map((q) => p(...q).map((v) => v.toFixed(1)).join(',')).join(' L');

	const a = cube(-2.2, -1, 2.4, 2.4, 4.2);
	const b = cube(2.6, 1.6, 2.2, 2.2, 2.4);
	const ens = [0.72, 0.86, 1.14, 1.3].map((k) => cube(0, 0, 3, 3, 3.6 * k));
	const dots = Array.from({ length: 34 }, (_, i) => {
		const r = Math.sqrt((i + 0.5) / 34) * 1.1;
		const th = i * 2.39996;
		const q = p(Math.cos(th) * r * 0.8, 5.6 + Math.sin(th) * r * 1.2, Math.sin(th) * r * 0.5);
		return { x: q[0], y: q[1], r: 1.6 - r * 0.6 };
	});
	const [ax, ay] = p(-2.2, 4.4, -1);
	const [bx, by] = p(2.6, 2.6, 1.6);
	const arc = `M${ax},${ay} Q${(ax + bx) / 2},${Math.min(ay, by) - 34} ${bx},${by}`;
</script>

<svg viewBox="0 0 200 140" width="200" height="140" aria-hidden="true" class="glyph">
	{#if topic === 'exergy'}
		<defs>
			<linearGradient id="exg-{uid}" x1="0" x2="1">
				<stop offset="0" stop-color={palette.exHi} />
				<stop offset="1" stop-color={palette.exLo} />
			</linearGradient>
		</defs>
	{/if}
	<path d={poly([[-6, 0, -6], [6, 0, -6], [6, 0, 6], [-6, 0, 6]])} class="ground" />
	{#if topic === 'network'}
		{#each [a, b] as c, i (i)}
			<path d={c.left} class="ghost" /><path d={c.right} class="ghost" /><path d={c.top} class="ghost" />
		{/each}
		<path d={line([[-4.6, 0, 2.6], [-0.4, 0, 2.6], [-0.4, 0, 0.8], [2.6, 0, 0.8]])} class="flow" stroke={palette.heat} />
		<path d={arc} class="arc" stroke={palette.power} />
	{:else if topic === 'probabilistic'}
		{#each ens as c, i (i)}
			<path d={c.top} class="ens" stroke={palette.unc} />
			<path d={c.left} class="ens" stroke={palette.unc} />
			<path d={c.right} class="ens" stroke={palette.unc} />
		{/each}
		{#each dots as d, i (i)}
			<circle cx={d.x} cy={d.y} r={d.r} fill={palette.unc} opacity="0.8" />
		{/each}
	{:else if topic === 'ml'}
		<path d={a.left} fill={palette.learn} opacity="0.75" /><path d={a.right} fill={palette.learn} /><path d={a.top} fill="#5fbfae" />
		<path d={a.left} class="edge" /><path d={a.right} class="edge" /><path d={a.top} class="edge" />
		<path d={b.left} class="ghost" /><path d={b.right} class="ghost" /><path d={b.top} class="ghost" />
		<path d={arc} class="arc" stroke={palette.learn} />
	{:else}
		<path d={poly([[-6, 0, -1.2], [6, 0, -1.2], [6, 0, 1.2], [-6, 0, 1.2]])} fill="url(#exg-{uid})" />
		{#each [a, b] as c, i (i)}
			<path d={c.left} class="ghost" /><path d={c.right} class="ghost" /><path d={c.top} class="ghost" />
		{/each}
	{/if}
</svg>

<style>
	.glyph {
		display: block;
	}
	.ground {
		fill: rgba(237, 240, 235, 0.06);
		stroke: rgba(237, 240, 235, 0.35);
		stroke-width: 0.8;
	}
	.ghost {
		fill: rgba(237, 240, 235, 0.08);
		stroke: rgba(237, 240, 235, 0.85);
		stroke-width: 0.9;
		stroke-linejoin: round;
	}
	.edge {
		fill: none;
		stroke: rgba(237, 240, 235, 0.85);
		stroke-width: 0.9;
		stroke-linejoin: round;
	}
	.ens {
		fill: none;
		stroke-width: 0.9;
		opacity: 0.8;
	}
	.flow {
		fill: none;
		stroke-width: 2;
		stroke-dasharray: 3 3;
	}
	.arc {
		fill: none;
		stroke-width: 1.6;
		stroke-dasharray: 4 3;
	}
</style>
