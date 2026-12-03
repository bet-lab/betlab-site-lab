<script lang="ts">
	// A label pinned to an object in the footage (Anduril HUD borrow): a ringed dot on the object,
	// a thin elbow leader, a typed name, and optionally a small trace that draws itself (no numbers),
	// with an `illustrative` note. Everything is driven by one reveal number `t` (0..1), so scroll or
	// video time can play it forward and back.
	import { clamp01, typed } from './motion.js';

	let {
		x,
		y,
		dir = 'up-right',
		run = 40,
		rise = 36,
		name,
		value = '',
		t,
		tone = 'light',
		note = true,
		trace
	}: {
		/** Anchor in fractions of the footage frame. */
		x: number;
		y: number;
		dir?: 'up-left' | 'up-right' | 'down-left' | 'down-right';
		run?: number;
		rise?: number;
		name: string;
		value?: string;
		t: number;
		tone?: 'light' | 'dark';
		note?: boolean;
		/** Normalised points (x 0..1, y 0..1 bottom to top) of a small trace under the name. */
		trace?: readonly (readonly [number, number])[];
	} = $props();

	const TW = 112;
	const TH = 26;
	const tracePts = $derived(
		trace ? trace.map(([px, py]) => `${(px * TW).toFixed(1)},${((1 - py) * (TH - 2) + 1).toFixed(1)}`).join(' ') : ''
	);
	const traceT = $derived(clamp01((t - 0.55) / 0.4));

	const v = $derived(clamp01(t / 0.22));
	const h = $derived(clamp01((t - 0.18) / 0.2));
	const nameT = $derived(clamp01((t - 0.34) / 0.3));
	const valueT = $derived(clamp01((t - 0.6) / 0.3));
	const typing = $derived(t > 0.34 && t < 0.92);
</script>

<div
	class="label {dir} {tone}"
	style:left="{x * 100}%"
	style:top="{y * 100}%"
	style:--run="{run}px"
	style:--rise="{rise}px"
	style:opacity={clamp01(t / 0.06)}
	aria-hidden="true"
>
	<span class="dot" style:transform="scale({0.4 + 0.6 * v})"></span>
	<span class="seg v" style:transform="scaleY({v})"></span>
	<span class="seg h" style:transform="scaleX({h})"></span>
	<span class="text">
		<span class="name">{typed(name, nameT)}{#if typing && nameT < 1 && h >= 1}<i class="caret"></i>{/if}</span>
		{#if value}
			<span class="value"
				>{typed(value, valueT)}{#if typing && nameT >= 1}<i class="caret"></i>{/if}</span
			>
		{/if}
		{#if trace}
			<svg class="trace" viewBox="0 0 {TW} {TH}" width={TW} height={TH}>
				<line x1="0" x2={TW} y1={TH - 0.5} y2={TH - 0.5} class="base" style:opacity={traceT} />
				<polyline points={tracePts} pathLength="1" style:stroke-dashoffset={1 - traceT} />
			</svg>
		{/if}
		{#if note}<em style:opacity={clamp01((t - 0.9) / 0.1) * 0.72}>illustrative</em>{/if}
	</span>
</div>

<style>
	.label {
		--run-scale: 1;
		--c: #fff;
		--line: rgba(255, 255, 255, 0.88);
		--plate: rgba(14, 15, 17, 0.5);
		position: absolute;
		width: 0;
		height: 0;
		color: var(--c);
		font: 400 11px/1.3 var(--b-mono);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		pointer-events: none;
	}
	.dark {
		--c: var(--b-ink);
		--line: rgba(43, 40, 38, 0.85);
		--plate: rgba(255, 255, 255, 0.72);
	}
	.dot {
		position: absolute;
		left: -4.5px;
		top: -4.5px;
		width: 9px;
		height: 9px;
		border: 1px solid var(--c);
		border-radius: 50%;
		box-sizing: border-box;
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 14%, transparent);
	}
	.dot::after {
		content: '';
		position: absolute;
		inset: 2.5px;
		border-radius: 50%;
		background: var(--c);
	}
	.seg {
		position: absolute;
		background: var(--line);
	}
	.seg.v {
		width: 1px;
		height: var(--rise);
		left: 0;
	}
	.up-left .seg.v,
	.up-right .seg.v {
		bottom: 4.5px;
		transform-origin: 50% 100%;
	}
	.down-left .seg.v,
	.down-right .seg.v {
		top: 4.5px;
		transform-origin: 50% 0;
	}
	.seg.h {
		height: 1px;
		width: calc(var(--run) * var(--run-scale));
	}
	.up-left .seg.h,
	.up-right .seg.h {
		top: calc(-1 * var(--rise) - 4.5px);
	}
	.down-left .seg.h,
	.down-right .seg.h {
		top: calc(var(--rise) + 4.5px);
	}
	.up-right .seg.h,
	.down-right .seg.h {
		left: 0;
		transform-origin: 0 50%;
	}
	.up-left .seg.h,
	.down-left .seg.h {
		right: 0;
		transform-origin: 100% 50%;
	}
	/* A tight smoked plate under the reading: legible over any footage, square like an instrument. */
	.text {
		position: absolute;
		display: grid;
		gap: 3px;
		padding: 7px 9px 6px;
		white-space: nowrap;
		transform: translateY(-50%);
		background: var(--plate);
		-webkit-backdrop-filter: blur(10px);
		backdrop-filter: blur(10px);
	}
	.up-left .text,
	.up-right .text {
		top: calc(-1 * var(--rise) - 4.5px);
	}
	.down-left .text,
	.down-right .text {
		top: calc(var(--rise) + 4.5px);
	}
	.up-right .text,
	.down-right .text {
		left: calc(var(--run) * var(--run-scale));
	}
	.up-left .text,
	.down-left .text {
		right: calc(var(--run) * var(--run-scale));
		text-align: right;
	}
	.name,
	.value {
		min-height: 1.3em;
	}
	.value {
		font-size: 13px;
	}
	.trace {
		display: block;
		margin: 4px 0 2px;
		overflow: visible;
		filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.5));
	}
	.up-left .trace,
	.down-left .trace {
		justify-self: end;
	}
	.trace polyline {
		fill: none;
		stroke: var(--c);
		stroke-width: 1.2;
		stroke-linejoin: round;
		stroke-linecap: round;
		stroke-dasharray: 1;
	}
	.trace .base {
		stroke: var(--line);
		stroke-width: 1;
		stroke-opacity: 0.4;
	}
	em {
		font-style: normal;
		font-size: 9.5px;
		letter-spacing: 0.08em;
	}
	.caret {
		display: inline-block;
		width: 0.6em;
		height: 1.05em;
		margin-left: 1px;
		vertical-align: -2px;
		background: var(--line);
	}
	@media (max-width: 700px) {
		.label {
			--run-scale: 0.55;
			font-size: 10px;
		}
		.value {
			font-size: 11.5px;
		}
	}
</style>
