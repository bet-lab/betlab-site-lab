<script lang="ts">
	// Instrument readout under the field: the month the picture is showing, what the building asks of
	// the ground, and the temperature colour scale. All of it describes synthetic, illustrative data.
	import type { SeasonState } from './field.js';

	let { season }: { season: SeasonState } = $props();

	const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
	const REGIME = {
		heating: { word: 'Heating', note: 'ground gives heat · columns cool' },
		cooling: { word: 'Cooling', note: 'ground takes heat · columns warm' },
		shoulder: { word: 'Shoulder', note: 'ground recovers' }
	} as const;
	const regime = $derived(REGIME[season.regime]);
</script>

<div class="strip" data-regime={season.regime}>
	<ol class="months" aria-label="Month shown in the illustration">
		{#each MONTHS as m, i (m)}
			<li class:on={i === season.month} aria-current={i === season.month ? 'true' : undefined}>{m}</li>
		{/each}
	</ol>
	<p class="regime" aria-live="off">
		<span class="swatch" aria-hidden="true"></span>
		<span class="word">{regime.word}</span>
		<span class="note">{regime.note}</span>
	</p>
	<div class="legend">
		<span class="scale" aria-hidden="true"></span>
		<span class="ticks"><span>6</span><span>16</span><span>26 °C</span></span>
		<span class="flag">Synthetic data · illustrative</span>
	</div>
</div>

<style>
	.strip {
		--tone: var(--a-secondary);
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 24px;
		font: 400 12px/20px var(--a-mono);
		letter-spacing: 0.03em;
		color: var(--a-muted);
		text-transform: uppercase;
	}
	.strip[data-regime='heating'] {
		--tone: var(--a-cold);
	}
	.strip[data-regime='cooling'] {
		--tone: var(--a-heat);
	}
	.months {
		display: flex;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.months li {
		position: relative;
		transition: color 0.2s ease;
	}
	.months li.on {
		color: var(--tone);
	}
	.months li.on::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -3px;
		height: 1px;
		background: currentColor;
	}
	.regime {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		min-width: 0;
		white-space: nowrap;
	}
	.swatch {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--tone);
		box-shadow: 0 0 10px var(--tone);
		transition:
			background 0.4s ease,
			box-shadow 0.4s ease;
	}
	.word {
		color: var(--a-text);
	}
	.note {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.legend {
		display: grid;
		grid-template-columns: 120px auto;
		grid-template-rows: auto auto;
		column-gap: 12px;
		align-items: center;
	}
	.scale {
		grid-row: 1;
		height: 4px;
		border-radius: 4px;
		background: linear-gradient(
			90deg,
			var(--a-cold) 0%,
			#8a96a3 46%,
			var(--a-heat) 72%,
			var(--a-hot) 100%
		);
	}
	.ticks {
		grid-row: 2;
		grid-column: 1;
		display: flex;
		justify-content: space-between;
		font-size: 10.5px;
		line-height: 16px;
		text-transform: none;
	}
	.flag {
		grid-row: 1 / span 2;
		grid-column: 2;
		color: var(--a-secondary);
	}
	@media (max-width: 719px) {
		.strip {
			grid-template-columns: 1fr auto;
			row-gap: 6px;
			column-gap: 12px;
			font-size: 10.5px;
			line-height: 16px;
		}
		.months {
			grid-column: 1 / -1;
			justify-content: space-between;
			gap: 0;
		}
		.note {
			display: none;
		}
		.legend {
			grid-template-columns: 64px auto;
		}
		.ticks {
			display: none;
		}
		.scale {
			grid-row: 1 / span 2;
		}
	}
</style>
