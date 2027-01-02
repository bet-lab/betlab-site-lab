<script lang="ts">
	// The panel's chart of a new building's week (scenes/ai-mesh.ts): a bar for what it used on each day, and a mark for what was
	// forecast of it. From a few days of its own records the weekend is forecast as busy as the working days, and its two bars stop
	// far short of their marks. Once other buildings have taught it, the marks take the scene's colour and come down on the bars: at
	// once, as what the panel says changes, so that wherever the page stops the two are of one mind.
	import type { Chart } from './types.js';

	let { chart, low = false }: { chart: Extract<Chart, { kind: 'week' }>; /** In the line at the picture's foot: no words of its own. */ low?: boolean } = $props();

	/** The week goes from Monday on: how much later the last of its days begins than the first, of the time each takes. */
	const LATER = { ahead: 2, come: 1.2 } as const;
	const ease = (x: number) => x * x * (3 - 2 * x);
	const on = (v: number, i: number, later: number) => ease(Math.min(Math.max(v * (1 + later) - (later * i) / 6, 0), 1));
	const [ahead, come] = $derived(chart.told ?? [0, 0]);
	const days = $derived(
		chart.real.map((used, i) => {
			const own = chart.own[i];
			const told = chart.turned ? chart.more[i] : own;
			const grown = used * on(come, i, LATER.come);
			// (a forecast far over what was used: the bar stops short of it, and of the first one a trace stays)
			return { word: chart.days[i], own, told, grown, far: own - used > 0.3, seen: on(ahead, i, LATER.ahead) };
		})
	);
</script>

<div class="week" class:low class:taught={chart.turned} aria-hidden="true">
	<!-- (where the values stand in rows under the chart, those name the marks) -->
	{#if !low}<p class="names"><span class="used">{chart.names.real}</span>{#if !chart.shown}<span class="told">{chart.names.line[0]}</span>{/if}</p>{/if}
	<div class="plot">
		{#each days as day, i (i)}
			<div class="day" style:--i={i}>
				{#if day.far}<i class="off" style:bottom="{day.grown * 100}%" style:top="{(1 - day.told) * 100}%" style:opacity={day.seen}></i>{/if}
				<i class="bar" style:height="{day.grown * 100}%"></i>
				{#if day.far && chart.turned}<i class="mark was" style:bottom="{day.own * 100}%"></i>{/if}
				<i class="mark" style:bottom="{day.told * 100}%" style:opacity={day.seen}></i>
			</div>
		{/each}
		<!-- (what was forecast first has its name over what stays of it) -->
		{#if !low && !chart.shown}<p class="first" class:off={!chart.turned} style:bottom="{Math.max(...chart.own.slice(5)) * 100}%">{chart.names.line[1]}</p>{/if}
	</div>
	{#if !low}<p class="days">{#each days as day, i (i)}<span class:end={i > 4}>{day.word}</span>{/each}</p>{/if}
</div>

<style>
	.week {
		color: #fff;
		font-size: 12px;
		line-height: 1;
	}
	p {
		margin: 0;
	}
	.names {
		display: flex;
		gap: 16px;
		margin: 5px 0 10px;
		color: rgb(255 255 255 / 0.9);
		white-space: nowrap;
	}
	.names span::before {
		content: '';
		display: inline-block;
		margin-right: 6px;
	}
	.used::before {
		width: 7px;
		height: 9px;
		border-radius: 1.5px 1.5px 0 0;
		background: rgb(255 255 255 / 0.45);
	}
	.told::before {
		width: 12px;
		height: 2px;
		border-radius: 1px;
		vertical-align: 3px;
		background: rgb(255 255 255 / 0.88);
		transition: background-color 0.3s ease;
	}
	.taught .told::before {
		background: var(--lit);
	}
	.first {
		position: absolute;
		left: calc(100% * 6 / 7);
		translate: -50% 0;
		padding-bottom: 7px;
		color: rgb(255 255 255 / 0.72);
		white-space: nowrap;
		transition: opacity 0.3s ease 0.3s;
	}
	.first.off {
		opacity: 0;
		transition-delay: 0s;
	}
	.plot {
		position: relative;
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		height: var(--plot, 70px);
		border-bottom: 1px solid rgb(255 255 255 / 0.32);
	}
	.day {
		position: relative;
		--down: 0.65s cubic-bezier(0.45, 0, 0.15, 1) calc(var(--i) * 45ms);
	}
	i {
		position: absolute;
		left: 21%;
		right: 21%;
	}
	.bar {
		bottom: 0;
		border-radius: 3px 3px 0 0;
		background: linear-gradient(rgb(255 255 255 / 0.45), rgb(255 255 255 / 0.2));
	}
	/* (from the bar's top, which goes with the page's scroll, to the mark) */
	i.off {
		background: rgb(255 255 255 / 0.1);
		transition: top var(--down);
	}
	/* (whole pixels high: wherever a mark stands, it is as thick as the others) */
	.mark {
		left: 12%;
		right: 12%;
		height: 2px;
		margin-bottom: -1px;
		border-radius: 1px;
		background: rgb(255 255 255 / 0.88);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.5);
		transition:
			bottom var(--down),
			background-color 0.3s ease calc(var(--i) * 45ms);
	}
	.taught .mark {
		background: var(--lit);
	}
	.taught .mark.was {
		background: rgb(255 255 255 / 0.45);
	}
	.days {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		margin-top: 7px;
		text-align: center;
		color: rgb(255 255 255 / 0.66);
	}
	.days .end {
		color: #fff;
		font-weight: 600;
	}
	/* (in the line at the picture's foot, and on a phone with little height, it is as low as the room there is) */
	.low .plot {
		width: clamp(150px, 24vw, 250px);
		height: 32px;
	}
	.low .bar {
		border-radius: 2px 2px 0 0;
	}
	@media (max-width: 900px) and (orientation: portrait) and (max-height: 720px) {
		.week:not(.low) .plot {
			height: 60px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.first,
		.told::before,
		.mark,
		i.off {
			transition: none;
		}
	}
</style>
