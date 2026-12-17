<script lang="ts" module>
	// The small sign of a research area: a few dots doing what that area's place does on the landing.
	// The past runs up to now and the forecast widens and fades from there, buildings join into a net, heat
	// rises and thins, a loop keeps going round, air bends over a roof. Each dot: x, y, radius, strength (in a
	// 24 × 16 box).
	import type { TopicId } from '#lib/site/topics.js';

	type Dot = [number, number, number, number];
	const ring: Dot[] = Array.from({ length: 8 }, (_, i) => {
		const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
		return [12 + 5.6 * Math.cos(a), 8 + 5.6 * Math.sin(a), 1.35, i < 5 ? 1 : 0.5];
	});
	const signs: Record<TopicId, { dots: Dot[]; lines?: [number, number, number, number][] }> = {
		// the past as dots up to now, then the forecast as a cloud of dots that widens and fades the further it goes
		probabilistic: {
			dots: [
				[2, 11.4, 1.2, 1],
				[4.9, 10.2, 1.2, 1],
				[7.8, 10.8, 1.2, 1],
				[10.8, 9.2, 1.25, 1],
				[13.9, 9, 1.1, 0.92],
				[16.3, 7.2, 1, 0.7],
				[17, 10.7, 1, 0.72],
				[19.1, 4.9, 0.95, 0.5],
				[19.8, 8.5, 1, 0.82],
				[19.3, 12.1, 0.95, 0.5],
				[22.6, 2.5, 0.9, 0.3],
				[21.9, 6.5, 0.95, 0.55],
				[22.8, 9.9, 0.95, 0.62],
				[22.1, 13.7, 0.9, 0.32]
			]
		},
		ai: {
			dots: [
				[4, 4.6, 1.5, 1],
				[4, 11.4, 1.5, 1],
				[12, 2.4, 1.5, 1],
				[12, 8, 1.5, 1],
				[12, 13.6, 1.5, 1],
				[20, 4.6, 1.5, 1],
				[20, 11.4, 1.5, 1]
			],
			lines: [
				[4, 4.6, 12, 2.4],
				[4, 4.6, 12, 8],
				[4, 11.4, 12, 8],
				[4, 11.4, 12, 13.6],
				[12, 2.4, 20, 4.6],
				[12, 8, 20, 4.6],
				[12, 8, 20, 11.4],
				[12, 13.6, 20, 11.4]
			]
		},
		exergy: {
			dots: [
				[3.4, 13.6, 1.9, 1],
				[7.6, 12, 1.7, 0.9],
				[11.4, 9.8, 1.5, 0.78],
				[14.8, 7.3, 1.35, 0.64],
				[17.9, 4.9, 1.2, 0.5],
				[20.8, 2.6, 1.1, 0.38]
			]
		},
		renewable: { dots: ring },
		environment: {
			dots: [
				[1.8, 9.6, 1.2, 1],
				[5.2, 8.6, 1.2, 1],
				[8.4, 6.2, 1.2, 1],
				[12, 4.6, 1.2, 1],
				[15.6, 6.2, 1.2, 1],
				[18.8, 8.6, 1.2, 1],
				[22.2, 9.6, 1.2, 1],
				[12, 11.6, 2.5, 0.5]
			]
		}
	};
</script>

<script lang="ts">
	// `lit` gives the sign the colour of what is chosen; `live` also sets its dots going.
	let { area, lit = false, live = false }: { area: TopicId; lit?: boolean; live?: boolean } = $props();
	const sign = $derived(signs[area]);
</script>

<svg class="mark" class:lit={lit || live} class:live viewBox="0 0 24 16" width="24" height="16" aria-hidden="true" data-area={area}>
	{#if sign.lines}
		{#each sign.lines as [x1, y1, x2, y2], i (i)}
			<line {x1} {y1} {x2} {y2} />
		{/each}
	{/if}
	{#each sign.dots as [cx, cy, r, a], i (i)}
		<circle {cx} {cy} {r} style:--a={a} style:--i={i} />
	{/each}
</svg>

<style>
	.mark {
		flex: none;
		display: inline-block;
		vertical-align: -0.16em;
		overflow: visible;
		color: var(--ink-3);
		transition: color 0.25s;
	}
	circle {
		fill: currentColor;
		opacity: var(--a);
	}
	line {
		stroke: currentColor;
		stroke-width: 0.55;
		opacity: 0.5;
	}
	/* the sign of the area in use: its dots take the light in turn, slowly */
	.lit {
		color: var(--amber);
	}
	.live circle {
		animation: e1v3-turn 2.8s calc(var(--i) * 0.14s) ease-in-out infinite;
	}
	@keyframes e1v3-turn {
		0%,
		100% {
			opacity: var(--a);
		}
		45% {
			opacity: calc(var(--a) * 0.42);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.live circle {
			animation: none;
		}
	}
</style>
