<script lang="ts">
	// 사진 위의 표식 하나: 측정점처럼 가는 십자와 고리, 그 곁의 이름(과 값). 지시선은 없다.
	type Props = {
		x: number;
		y: number;
		name: string;
		value?: string;
		side?: 'right' | 'left' | 'above' | 'below';
		/** hot: 새는 자리(먹색 이름표), cool: 고친 자리(밝은 이름표) */
		tone?: 'hot' | 'cool';
		shown?: boolean;
		delay?: number;
	};
	let { x, y, name, value, side = 'right', tone = 'cool', shown = true, delay = 0 }: Props = $props();
</script>

<li
	class="spot"
	class:shown
	data-side={side}
	data-tone={tone}
	style:left="{x}%"
	style:top="{y}%"
	style:--delay="{delay}ms"
>
	<svg class="mark" viewBox="-12 -12 24 24" aria-hidden="true">
		<g class="under">
			<circle r="4.5" />
			<path d="M0 -11V-7M0 7V11M-11 0H-7M7 0H11" />
		</g>
		<g class="over">
			<circle r="4.5" />
			<path d="M0 -11V-7M0 7V11M-11 0H-7M7 0H11" />
		</g>
		<circle class="core" r="1.6" />
	</svg>
	<span class="tag">
		<span class="name">{name}</span>{#if value}<span class="value">{value}</span>{/if}
	</span>
</li>

<style>
	.spot {
		position: absolute;
		width: 0;
		height: 0;
		list-style: none;
		opacity: 0;
		transition: opacity 0.5s ease var(--delay, 0ms);
	}
	.spot.shown {
		opacity: 1;
	}
	.mark {
		position: absolute;
		left: -12px;
		top: -12px;
		width: 24px;
		height: 24px;
		overflow: visible;
		transform: scale(0.6);
		transition: transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) var(--delay, 0ms);
	}
	.shown .mark {
		transform: scale(1);
	}
	.mark circle,
	.mark path {
		fill: none;
		vector-effect: non-scaling-stroke;
	}
	.under circle,
	.under path {
		stroke: rgb(18 22 26 / 0.55);
		stroke-width: 3.2px;
		stroke-linecap: round;
	}
	.over circle,
	.over path {
		stroke: #fff;
		stroke-width: 1.4px;
		stroke-linecap: round;
	}
	.mark .core {
		fill: #fff;
		stroke: none;
		transition: fill 0.4s ease;
	}
	[data-tone='hot'] .core {
		fill: var(--heat);
	}

	.tag {
		position: absolute;
		display: inline-flex;
		align-items: baseline;
		gap: 0.5em;
		padding: 5px 8px 5px;
		border-radius: 3px;
		font-size: var(--spot-size, 13px);
		line-height: 1.15;
		letter-spacing: -0.01em;
		white-space: nowrap;
		background: var(--ink);
		color: #fff;
		transition:
			background-color 0.45s ease,
			color 0.45s ease;
	}
	[data-tone='cool'] .tag {
		background: #fff;
		color: var(--ink);
	}
	.name {
		font-weight: 500;
	}
	.value {
		font-weight: 650;
		font-variant-numeric: tabular-nums;
	}
	[data-side='right'] .tag {
		left: 16px;
		top: 0;
		transform: translateY(-50%);
	}
	[data-side='left'] .tag {
		right: 16px;
		top: 0;
		transform: translateY(-50%);
	}
	[data-side='above'] .tag {
		left: 0;
		bottom: 16px;
		transform: translateX(-50%);
	}
	[data-side='below'] .tag {
		left: 0;
		top: 16px;
		transform: translateX(-50%);
	}
	@media (prefers-reduced-motion: reduce) {
		.spot,
		.mark,
		.tag,
		.mark .core {
			transition: none;
		}
	}
</style>
