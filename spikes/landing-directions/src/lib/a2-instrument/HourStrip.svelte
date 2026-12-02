<script lang="ts">
	// Hour readout under the city: a 00–24 ruler whose amber afterglow mirrors the sweep in the
	// picture, the hour shown, and the illustrative flag. Kept to one line on desktop.
	import { formatHour, TRAIL } from './field.js';

	let { hour }: { hour: number } = $props();

	const TICKS = Array.from({ length: 25 }, (_, i) => i);
	const LABELS = [0, 6, 12, 18, 24];
	const trailH = TRAIL * 24;

	function phase(h: number) {
		if (h < 5.5 || h >= 21.5) return 'Night';
		if (h < 9.5) return 'Morning';
		if (h < 15.5) return 'Midday';
		return 'Evening';
	}

	// Amber that is brightest at the cursor and fades over the hours behind it (wraps past 00).
	function afterglow(h: number) {
		const stops: [number, number][] = [];
		for (let x = 0; x <= 24; x++) {
			const since = (((h - x) % 24) + 24) % 24;
			stops.push([x, since < trailH ? Math.pow(1 - since / trailH, 1.15) : 0]);
		}
		stops.push([h - 0.001, 1], [h + 0.001, 0]);
		stops.sort((a, b) => a[0] - b[0]);
		const parts = stops.map(
			([x, a]) => `rgba(255, 181, 71, ${(a * 0.9).toFixed(3)}) ${((x / 24) * 100).toFixed(2)}%`
		);
		return `linear-gradient(90deg, ${parts.join(', ')})`;
	}

	const pct = $derived(`${((hour / 24) * 100).toFixed(2)}%`);
	const track = $derived(afterglow(hour));
</script>

<div class="strip">
	<div class="ruler" aria-hidden="true">
		<span class="track" style:background={track}></span>
		{#each TICKS as t (t)}
			<span class="tick" class:major={t % 6 === 0} style:left="{(t / 24) * 100}%"></span>
		{/each}
		<span class="cursor" style:left={pct}></span>
		{#each LABELS as l (l)}
			<span class="label" class:first={l === 0} class:last={l === 24} style:left="{(l / 24) * 100}%"
				>{String(l).padStart(2, '0')}</span
			>
		{/each}
	</div>
	<p class="now">
		<span class="time">{formatHour(hour)}</span>
		<span class="word">{phase(hour)}</span>
	</p>
	<p class="flag">Synthetic data · illustrative</p>
</div>

<style>
	.strip {
		display: grid;
		grid-template-columns: minmax(280px, 440px) auto 1fr;
		align-items: center;
		gap: 32px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		color: var(--a-muted);
	}
	p {
		margin: 0;
	}
	.ruler {
		position: relative;
		height: 34px;
	}
	.track {
		position: absolute;
		left: 0;
		right: 0;
		top: 8px;
		height: 2px;
		background-color: rgba(255, 255, 255, 0.1);
	}
	.tick {
		position: absolute;
		top: 6px;
		width: 1px;
		height: 6px;
		margin-left: -0.5px;
		background: rgba(255, 255, 255, 0.22);
	}
	.tick.major {
		top: 4px;
		height: 10px;
		background: rgba(255, 255, 255, 0.42);
	}
	.cursor {
		position: absolute;
		top: 1px;
		width: 1px;
		height: 16px;
		margin-left: -0.5px;
		background: var(--a-text);
		box-shadow: 0 0 8px rgba(255, 181, 71, 0.8);
	}
	.label {
		position: absolute;
		top: 16px;
		transform: translateX(-50%);
		font-size: 10.5px;
		line-height: 16px;
	}
	.label.first {
		transform: none;
	}
	.label.last {
		transform: translateX(-100%);
	}
	.now {
		display: flex;
		gap: 10px;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.time {
		color: var(--a-text);
	}
	.word {
		color: var(--a-heat);
	}
	.flag {
		justify-self: end;
		color: var(--a-secondary);
	}
	@media (max-width: 719px) {
		.strip {
			grid-template-columns: auto 1fr;
			row-gap: 4px;
			column-gap: 12px;
			font-size: 10.5px;
			line-height: 16px;
		}
		.ruler {
			grid-column: 1 / -1;
		}
	}
</style>
