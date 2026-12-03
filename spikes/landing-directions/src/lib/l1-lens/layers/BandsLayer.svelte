<script lang="ts">
	// Probabilistic reading: a forecast laid along a floor slab of the facade. Outside the lens it
	// is one hairline (what a single forecast says); inside, the same line opens into its bands.
	import Overlay from '../Overlay.svelte';
	import LensTag from '../LensTag.svelte';
	import { at, lerp, smooth } from '../geom.js';
	import type { View } from '../types.js';

	let { view }: { view: View } = $props();

	// the spandrel the forecast runs along (u0, v0, u1, v1), measured on the photo; phones use the
	// spandrel one floor up, which stays above the text
	const slab = $derived<[number, number, number, number]>(
		view.mobile ? [0.08, 0.318, 0.75, 0.36] : [0.05, 0.645, 0.68, 0.712]
	);

	const NOW = 0.3;
	const N = 90;
	// one illustrative series: a daily-load-like wave, a little noisy before "now"
	const wave = (u: number) =>
		Math.sin(u * 15.5) * 0.018 + Math.sin(u * 5.1 + 0.6) * 0.012 + (u < NOW ? Math.sin(u * 61) * 0.004 : 0);

	const T = $derived(view.T);
	const spread = $derived(smooth(-0.2, 0.32, T));
	const inner = $derived(smooth(0.25, 0.5, T));

	const geo = $derived.by(() => {
		const c = view.cover;
		const [u0, v0, u1, v1] = slab;
		const mid = (u: number) => lerp(v0, v1, (u - u0) / (u1 - u0)) + wave(u);
		const pt = (u: number, dv: number) => at(c, u, mid(u) + dv);
		const half = (u: number, k: number) => (u <= NOW ? 0 : Math.pow((u - NOW) / (u1 - NOW), 0.75) * k + 0.004);
		const line = (us: number[], dv: (u: number) => number) =>
			us.map((u, i) => `${i ? 'L' : 'M'}${pt(u, dv(u)).join(' ')}`).join('');
		const past = Array.from({ length: N + 1 }, (_, i) => lerp(u0, NOW, i / N));
		const fut = Array.from({ length: N + 1 }, (_, i) => lerp(NOW, u1, i / N));
		const band = (k: number) => {
			const top = line(fut, (u) => -half(u, k * spread));
			const bot = fut
				.slice()
				.reverse()
				.map((u) => `L${pt(u, half(u, k * spread)).join(' ')}`)
				.join('');
			return top + bot + 'Z';
		};
		const [nx, ny] = pt(NOW, 0);
		const dy = 0.2 * c.h;
		return {
			past: line(past, () => 0),
			median: line(fut, () => 0),
			outer: band(0.135),
			mid: band(0.062),
			now: { x: nx, y: ny, dy }
		};
	});
</script>

<Overlay {view}>
	{#snippet outside()}
		<path class="hair" d={geo.past} />
		<path class="hair dash" d={geo.median} />
		<path class="now" d="M{geo.now.x} {geo.now.y - geo.now.dy}V{geo.now.y + geo.now.dy}" />
		<text class="lbl" x={geo.now.x + 6} y={geo.now.y - geo.now.dy + 10}>now</text>
		{#if view.lenses[0]}
			<LensTag
				lens={view.lenses[0]}
				w={view.w}
				prefer="left"
				lines={['FORECAST BAND · lit windows', 'p10–p90 · p25–p75 · median', 'illustrative']}
			/>
		{/if}
	{/snippet}
	{#snippet inside()}
		<path class="band outer" d={geo.outer} />
		<path class="band mid" d={geo.mid} style:opacity={inner} />
		<path class="edge" d={geo.outer} />
		<path class="obs" d={geo.past} />
		<path class="med" d={geo.median} />
	{/snippet}
</Overlay>

<style>
	.hair {
		fill: none;
		stroke: rgba(242, 240, 235, 0.55);
		stroke-width: 1;
	}
	.hair.dash {
		stroke-dasharray: 3 4;
	}
	.now {
		stroke: rgba(242, 240, 235, 0.5);
		stroke-width: 1;
	}
	.lbl {
		font: 400 11px/1 var(--mono);
		fill: rgba(242, 240, 235, 0.85);
		letter-spacing: 0.03em;
	}
	.band.outer {
		fill: rgba(255, 196, 120, 0.26);
	}
	.band.mid {
		fill: rgba(255, 196, 120, 0.42);
	}
	.edge {
		fill: none;
		stroke: rgba(255, 214, 160, 0.75);
		stroke-width: 1;
	}
	.obs {
		fill: none;
		stroke: #f4f2ee;
		stroke-width: 1.5;
	}
	.med {
		fill: none;
		stroke: #fff3e2;
		stroke-width: 1.5;
	}
</style>
