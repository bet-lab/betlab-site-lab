<script lang="ts">
	// Small line drawings of the four figures (and the software marks). They draw themselves when
	// `drawn` turns true; dots sit where the big figures' dots end up.
	import type { TopicId } from '#lib/content.js';

	let { kind, drawn = true, delay = 0 }: { kind: TopicId | 'tmhp' | 'dts' | 'enex' | 'ref'; drawn?: boolean; delay?: number } =
		$props();
</script>

<svg class="glyph" class:drawn viewBox="0 0 120 72" aria-hidden="true" style:--d="{delay}ms">
	{#if kind === 'network'}
		<path class="ink" pathLength="1" d="M6 34 H114 M6 40 H114" />
		<path class="thin" pathLength="1" d="M22 18 V34 M54 18 V34 M86 18 V34 M34 40 V56 M66 40 V56 M98 40 V56" />
		<circle class="ink" pathLength="1" cx="54" cy="12" r="6" />
		<rect class="ink" pathLength="1" x="14" y="7" width="16" height="10" rx="1" />
		<rect class="ink" pathLength="1" x="82" y="4" width="8" height="14" rx="4" />
		<g class="dots">
			<circle cx="40" cy="34" r="1.8" /><circle cx="72" cy="34" r="1.8" /><circle cx="100" cy="40" r="1.8" class="c" />
			<circle cx="34" cy="50" r="1.6" class="c" /><circle cx="66" cy="46" r="1.6" />
		</g>
	{:else if kind === 'probabilistic'}
		<path class="band" d="M58 36 C72 30 84 22 98 16 L98 58 C84 50 72 42 58 38 Z" />
		<path class="ink" pathLength="1" d="M4 40 C14 30 22 46 32 38 S48 30 58 37" />
		<path class="accent" pathLength="1" d="M58 37 C70 34 84 40 98 36" />
		<path class="thin" pathLength="1" d="M104 10 V64" />
		<g class="dots">
			{#each [0, 1, 2, 3, 4, 5, 6, 7, 8] as i (i)}
				{#each Array(Math.round(5 * Math.exp(-0.5 * ((i - 4) / 1.6) ** 2))) as _, k (k)}
					<circle cx={108 + k * 3.2} cy={23 + i * 3.6} r="1.2" class="c" />
				{/each}
			{/each}
		</g>
	{:else if kind === 'ml'}
		<path class="ink" pathLength="1" d="M8 66 V34 H38 V66 M80 66 V26 H112 V66" />
		<path class="accent" pathLength="1" d="M23 30 C30 6 88 6 96 22" />
		<path class="cool" pathLength="1" d="M76 48 C86 40 94 54 104 44 S112 46 116 44" />
		<g class="dots">
			{#each [0, 1, 2, 3] as j (j)}
				{#each [0, 1, 2] as i (i)}
					<circle cx={15 + i * 8} cy={42 + j * 6} r={0.8 + ((i + j) % 3) * 0.7} class={(i + j) % 3 === 2 ? 'c' : ''} />
				{/each}
			{/each}
		</g>
	{:else if kind === 'exergy'}
		<path class="ink" pathLength="1" d="M4 18 C40 16 60 22 116 30 M4 50 C30 50 50 44 116 36" />
		<path class="thin" pathLength="1" d="M34 48 C40 58 48 62 56 68 M64 42 C72 52 78 60 86 68" />
		<g class="dots">
			<circle cx="14" cy="34" r="2" style="fill:#a23d1c" /><circle cx="30" cy="28" r="1.8" style="fill:#a23d1c" />
			<circle cx="52" cy="36" r="1.8" style="fill:#c07a35" /><circle cx="76" cy="33" r="1.6" style="fill:#d0954a" />
			<circle cx="100" cy="33" r="1.4" style="fill:#8c9aa5" />
		</g>
	{:else if kind === 'tmhp'}
		<path class="ink" pathLength="1" d="M30 14 H90 V58 H30 Z" />
		<circle class="accent" pathLength="1" cx="30" cy="36" r="8" />
		<path class="thin" pathLength="1" d="M86 30 L94 42 M94 30 L86 42" />
		<g class="dots"><circle cx="60" cy="14" r="1.8" class="c" /><circle cx="60" cy="58" r="1.8" /></g>
	{:else if kind === 'dts'}
		<path class="ink" pathLength="1" d="M4 44 C14 30 22 50 34 40 S52 26 62 38" />
		<path class="cool" pathLength="1" d="M62 38 C74 30 86 48 100 36 S112 34 116 36" />
		<path class="thin" pathLength="1" d="M62 12 V64" />
	{:else if kind === 'enex'}
		<path class="ink" pathLength="1" d="M4 16 C50 18 70 26 116 30 M4 56 C40 54 70 42 116 40" />
		<path class="thin" pathLength="1" d="M60 46 C66 56 70 62 76 68" />
	{:else}
		<path class="thin" pathLength="1" d="M10 18 H110 M10 36 H110 M10 54 H110" />
		<path class="accent" pathLength="1" d="M92 12 L97 22 L108 6 M92 30 L97 40 L108 24" />
		<g class="dots"><circle cx="16" cy="12" r="1.6" /><circle cx="16" cy="30" r="1.6" /><circle cx="16" cy="48" r="1.6" class="c" /></g>
	{/if}
</svg>

<style>
	.glyph {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	path,
	circle,
	rect {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.glyph > path:not(.band),
	.glyph > rect,
	.glyph > circle {
		stroke-dasharray: 1 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 1.4s cubic-bezier(0.6, 0.05, 0.2, 1) var(--d);
	}
	.drawn > path:not(.band),
	.drawn > rect,
	.drawn > circle {
		stroke-dashoffset: 0;
	}
	.ink {
		stroke: #141412;
		stroke-width: 1.1;
	}
	.thin {
		stroke: rgba(20, 20, 18, 0.5);
		stroke-width: 0.9;
	}
	.accent {
		stroke: #a8662b;
		stroke-width: 1.2;
	}
	.cool {
		stroke: #3f5d74;
		stroke-width: 1.2;
	}
	.band {
		fill: rgba(168, 102, 43, 0.1);
		opacity: 0;
		transition: opacity 0.8s ease calc(var(--d) + 600ms);
	}
	.drawn .band {
		opacity: 1;
	}
	.dots circle {
		fill: #141412;
		stroke: none;
		opacity: 0;
		transform: translateY(-6px);
		transform-box: fill-box;
		transition:
			opacity 0.5s ease calc(var(--d) + 700ms),
			transform 0.7s cubic-bezier(0.3, 1.4, 0.5, 1) calc(var(--d) + 700ms);
	}
	.dots circle.c {
		fill: #a8662b;
	}
	.drawn .dots circle {
		opacity: 1;
		transform: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.glyph > path,
		.glyph > rect,
		.glyph > circle,
		.band,
		.dots circle {
			transition: none;
		}
	}
</style>
