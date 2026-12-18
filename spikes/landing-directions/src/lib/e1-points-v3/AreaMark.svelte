<script lang="ts" module>
	// The small sign of a research area. Every sign is drawn in a 24 × 16 box and fills about the same
	// part of it (about 14 high, 14–19 wide), with dots of one size set at one pitch, so the five read as one
	// set: equal dots stacked into a normal distribution, a net of buildings, the same dots losing their
	// size as they go, a loop that keeps going round, and a house drawn in dots with the air inside. Each
	// dot: x, y, radius, strength.
	import type { TopicId } from '#lib/site/topics.js';

	type Dot = [number, number, number, number];
	// columns of equal dots on a pitch of 3.6, each stacked from the bottom row up
	const stack = (heights: number[]): Dot[] =>
		heights.flatMap((h, i) => Array.from({ length: h }, (_, k): Dot => [12 + (i - (heights.length - 1) / 2) * 3.6, 13.4 - k * 3.6, 1.4, 1]));
	const ring: Dot[] = Array.from({ length: 8 }, (_, i) => {
		const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
		return [12 + 5.6 * Math.cos(a), 8 + 5.6 * Math.sin(a), 1.35, i < 5 ? 1 : 0.5];
	});
	// a house on a pitch of 3.1: the roof, the walls and the floor, as [column, row] from the top left
	const house: [number, number][] = [
		[2, 0],
		[1, 1],
		[3, 1],
		[0, 2],
		[4, 2],
		[0, 3],
		[4, 3],
		[0, 4],
		[1, 4],
		[2, 4],
		[3, 4],
		[4, 4]
	];
	const signs: Record<TopicId, { dots: Dot[]; lines?: [number, number, number, number][] }> = {
		// a histogram of equal dots in the shape of a normal distribution: 1, 3, 4, 3, 1
		probabilistic: { dots: stack([1, 3, 4, 3, 1]) },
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
		// a grid that keeps its dots but not their size: the energy stays, its worth goes
		exergy: {
			dots: [1.6, 1.25, 0.9, 0.55].flatMap((r, i) => [3.8, 8, 12.2].map((y): Dot => [5.7 + i * 4.2, y, r, 1]))
		},
		renewable: { dots: ring },
		// a house drawn in dots, and the air in the room under its roof
		environment: {
			dots: [...house.map(([i, j]): Dot => [12 + (i - 2) * 3.1, 1.8 + j * 3.1, 1.25, 1]), [12, 11.1, 1.25, 0.5]]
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
