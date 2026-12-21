<script lang="ts">
	// The cut between the heat and the hands: how many of the region's homes are old, drawn as a hundred
	// pencil ticks a row, filled with the lamp's orange up to each region's share as the cut comes on
	// screen, the figure counting up beside it. The line at fifty is the "more than half" of the scene before.
	import { onMount } from 'svelte';
	import type { Private } from '../../about/facts.js';
	import { HALF, SOURCE } from './copy.js';

	let { stats, id }: { stats: Private['stats']; id: string } = $props();

	const TICKS = Array.from({ length: 100 }, (_, i) => i);
	const decimals = (v: number) => (String(v).split('.')[1] ?? '').length;

	let el: HTMLElement;
	/** how far each row has filled, 0 to 1 */
	let fill = $state<number[]>([]);

	onMount(() => {
		const n = stats.items.length;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			fill = Array(n).fill(1);
			return;
		}
		fill = Array(n).fill(0);
		let raf = 0;
		const run = () => {
			const t0 = performance.now();
			const step = (t: number) => {
				const next = stats.items.map((_, i) => {
					const k = Math.min(1, Math.max(0, (t - t0 - i * 220) / 1500));
					return 1 - Math.pow(1 - k, 3);
				});
				fill = next;
				if (next.some((k) => k < 1)) raf = requestAnimationFrame(step);
			};
			raf = requestAnimationFrame(step);
		};
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					run();
					io.disconnect();
				}
			},
			{ threshold: 0.35 }
		);
		io.observe(el);
		return () => {
			io.disconnect();
			cancelAnimationFrame(raf);
		};
	});

	const shown = (i: number) => (fill[i] ?? 1) * stats.items[i].value;
</script>

<div class="stats" bind:this={el}>
	<div class="top">
		<h3 {id}>{stats.label}</h3>
		<p class="note">{stats.note}</p>
	</div>
	<ol class="bars">
		{#each stats.items as s, i (s.region)}
			<li class="row">
				<span class="region">{s.region}</span>
				<svg class="ticks" viewBox="0 0 1000 48" preserveAspectRatio="none" aria-hidden="true">
					<defs>
						<clipPath id="fill-{i}">
							<rect x="0" y="0" width={shown(i) * 10} height="48" />
						</clipPath>
					</defs>
					<g class="base">
						{#each TICKS as t (t)}
							<line x1={t * 10 + 5} x2={t * 10 + 5} y1={t % 10 === 9 ? 2 : 12} y2={t % 10 === 9 ? 46 : 36} />
						{/each}
					</g>
					<g class="lit" clip-path="url(#fill-{i})">
						{#each TICKS as t (t)}
							<line x1={t * 10 + 5} x2={t * 10 + 5} y1={t % 10 === 9 ? 2 : 12} y2={t % 10 === 9 ? 46 : 36} />
						{/each}
					</g>
				</svg>
				<span class="val num">{shown(i).toFixed(decimals(s.value))}<span class="pc">%</span></span>
			</li>
		{/each}
		<li class="half" aria-hidden="true"><span>{HALF}</span></li>
	</ol>
	<p class="src">{SOURCE} {stats.source}</p>
</div>

<style>
	.stats {
		--col-region: 9.5em;
		--col-val: 6.2em;
	}
	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 16px;
		row-gap: 4px;
		margin-bottom: clamp(28px, 3.4vw, 48px);
	}
	h3 {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		color: var(--paper-ink);
		word-break: keep-all;
	}
	.note {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.bars {
		position: relative;
		list-style: none;
		padding: 0;
		display: grid;
		gap: clamp(18px, 2.2vw, 30px);
	}
	.row {
		display: grid;
		grid-template-columns: var(--col-region) minmax(0, 1fr) var(--col-val);
		align-items: center;
		column-gap: clamp(16px, 2vw, 28px);
		transition: opacity 200ms ease;
	}
	.bars:hover .row:not(:hover) {
		opacity: 0.42;
	}
	.region {
		font-size: var(--fs-body);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
		word-break: keep-all;
	}
	.ticks {
		width: 100%;
		height: clamp(34px, 3.4vw, 48px);
		overflow: visible;
	}
	.ticks line {
		stroke-width: 2;
		vector-effect: non-scaling-stroke;
		stroke-linecap: butt;
	}
	.base line {
		stroke: var(--paper-rule);
	}
	.lit line {
		stroke: var(--lamp-deep);
	}
	.val {
		justify-self: end;
		font-size: clamp(34px, 2.2vw + 12px, 58px);
		font-weight: 300;
		line-height: 1;
		color: var(--paper-ink);
		letter-spacing: -0.02em;
	}
	.pc {
		font-size: 0.42em;
		margin-left: 0.12em;
		color: var(--paper-ink-2);
	}
	/* the line at fifty, across all rows */
	.half {
		position: absolute;
		top: -14px;
		bottom: -14px;
		left: calc(var(--col-region) + clamp(16px, 2vw, 28px) + (100% - var(--col-region) - var(--col-val) - 2 * clamp(16px, 2vw, 28px)) / 2);
		border-left: 1px dashed var(--paper-ink-3);
		pointer-events: none;
	}
	.half span {
		position: absolute;
		top: 100%;
		left: 6px;
		padding-top: 4px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
		white-space: nowrap;
	}
	.src {
		margin-top: clamp(40px, 4vw, 56px);
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	@media (max-width: 720px) {
		.stats {
			--col-region: 0px;
			--col-val: 0px;
		}
		.row {
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-areas: 'region val' 'ticks ticks';
			row-gap: 8px;
		}
		.region {
			grid-area: region;
			align-self: end;
		}
		.val {
			grid-area: val;
		}
		.ticks {
			grid-area: ticks;
		}
		.half {
			left: 50%;
		}
	}
</style>
