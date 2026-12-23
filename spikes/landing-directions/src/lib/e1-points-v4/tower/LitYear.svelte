<script lang="ts">
	// A year written in lit windows, small: five by seven of them a digit. When the year changes, each window that
	// changes goes on or off in its own moment. `panes`: drawn as large windows with their frames, over a still of
	// the facade.
	import { own, writes, YEAR } from './windows.js';

	let { year, panes = false }: { year: number; panes?: boolean } = $props();

	const cells = Array.from({ length: YEAR.w * YEAR.h }, (_, n) => ({ x: n % YEAR.w, y: Math.floor(n / YEAR.w) })).filter((c) => c.x % 6 !== 5);
</script>

{#if panes}
	<svg viewBox="0 0 {YEAR.w} {YEAR.h}" preserveAspectRatio="none" aria-hidden="true">
		{#each cells as c (`${c.x} ${c.y}`)}
			{#if writes(year, c.x, c.y)}
				<path
					d="M{c.x + 0.147} {c.y + 0.262}h.17v.5h-.17zM{c.x + 0.339} {c.y + 0.262}h.336v.5h-.336zM{c.x + 0.697} {c.y + 0.262}h.165v.5h-.165z"
					fill={['#f3cf98', '#efc27f', '#f6dcb2', '#eab672'][Math.floor(own(c.x, c.y, 1) * 4)]}
				/>
			{/if}
		{/each}
	</svg>
{:else}
	<svg class="small" viewBox="0 0 {YEAR.w * 3} {YEAR.h * 3}" aria-hidden="true">
		{#each cells as c (`${c.x} ${c.y}`)}
			<rect class:on={writes(year, c.x, c.y)} x={c.x * 3} y={c.y * 3} width="2.2" height="2.2" style:--d="{Math.round(own(c.x, c.y, 2) * 260)}ms" style:--k={0.82 + 0.18 * own(c.x, c.y, 3)} />
		{/each}
	</svg>
{/if}

<style>
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}
	rect {
		fill: var(--unlit, rgb(235 230 220 / 0.09));
		transition: fill 0.16s var(--d);
	}
	rect.on {
		fill: color-mix(in srgb, var(--lit, #f4c987) calc(var(--k) * 100%), var(--lit-2, #e79f4f));
	}
	@media (prefers-reduced-motion: reduce) {
		rect {
			transition: none;
		}
	}
</style>
