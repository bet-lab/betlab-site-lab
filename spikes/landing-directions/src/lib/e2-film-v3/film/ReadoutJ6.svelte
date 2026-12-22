<script lang="ts">
	// ?open=j6b, j6c's panel, small and in the hand of what they say beside a person: a question, how many of the
	// office are comfortable now, and everyone a dot on the scale from cold to hot. j6b on the same faint glass as
	// its card, j6c on a soft shade with no plate.
	import type { Reading } from './types.js';

	let { reading }: { reading: Reading } = $props();
	const uid = $props.id();
	const o = $derived(reading.office!);

	const W = 212;
	const R = 2;
	const AXIS = 34;
	const BAR = 4;
	/** Each dot's place on the axis: those that would overlap stand one on another, each on its own side of the
	 *  range's two edges. */
	const places = $derived.by(() => {
		const d = 2 * R + 0.6;
		const [lo, hi] = o.range.map((e) => e * W);
		const tops = new Map<number, number>();
		return [...o.dots]
			.sort((p, q) => Math.abs(p.x - 0.5) - Math.abs(q.x - 0.5))
			.map((p) => {
				const x = p.x * W;
				const [a, b] = x < lo ? [0, Math.floor((lo - R) / d)] : x > hi ? [Math.ceil((hi + R) / d), Math.floor(W / d)] : [Math.ceil((lo + R) / d), Math.floor((hi - R) / d)];
				const want = Math.min(Math.max(Math.round(x / d), a), b);
				let bin = want;
				for (let k = 0; k <= b - a; k++) {
					const free = [want - k, want + k].find((v) => v >= a && v <= b && (tops.get(v) ?? 0) < 6);
					if (free === undefined) continue;
					bin = free;
					break;
				}
				const n = tops.get(bin) ?? 0;
				tops.set(bin, n + 1);
				return { x: bin * d, y: AXIS - R - 1.2 - n * d, c: p.c };
			});
	});
</script>

<aside class="j6 {o.look}" aria-label={reading.title} data-marked={o.marked?.pmv}>
	<p class="ask"><span>{o.ask}</span> <b>{o.count[0]}<span class="of">{o.count[1]}</span></b></p>
	<svg viewBox="0 0 {W} {AXIS + BAR + 16}" aria-hidden="true">
		<defs>
			<linearGradient id="{uid}-r" x1="0" x2="1" y1="0" y2="0">
				{#each o.ramp as k, i (i)}<stop offset={i / (o.ramp.length - 1)} stop-color={k} />{/each}
			</linearGradient>
		</defs>
		<rect x="0" y={AXIS} width={W} height={BAR} fill="url(#{uid}-r)" />
		{#each o.range as e, k (k)}<line class="edge" x1={e * W} x2={e * W} y1={AXIS - 3} y2={AXIS + BAR + 3} />{/each}
		{#each places as p, k (k)}<circle cx={p.x} cy={p.y} r={R} fill={p.c} />{/each}
		{#if o.marked}<circle class="now" cx={o.marked.x * W} cy={AXIS + BAR / 2} r="4.6" fill={o.marked.c} />{/if}
		<text x="0" y={AXIS + BAR + 14}>{o.words[0]}</text>
		<text x={W / 2} y={AXIS + BAR + 14} text-anchor="middle">{o.words[1]}</text>
		<text x={W} y={AXIS + BAR + 14} text-anchor="end">{o.words[2]}</text>
	</svg>
</aside>

<style>
	.j6 {
		box-sizing: border-box;
		width: 236px;
		padding: 10px 12px 9px;
		color: #fff;
	}
	.j6b {
		border-radius: 5px;
		background: rgb(13 18 22 / 0.42);
		-webkit-backdrop-filter: blur(14px);
		backdrop-filter: blur(14px);
	}
	.j6c {
		position: relative;
		isolation: isolate;
	}
	/* (soft at its edges, even under the words, those in its corners too) */
	.j6c::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -2px;
		background: rgb(11 15 19 / 0.52);
		filter: blur(9px);
	}
	.ask {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 10px;
		margin: 0;
		font-size: 12.5px;
		line-height: 1.3;
	}
	b {
		white-space: nowrap;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.of {
		font-weight: 420;
		color: rgb(255 255 255 / 0.86);
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.edge {
		stroke: rgb(255 255 255 / 0.8);
		stroke-width: 1;
	}
	.now {
		stroke: #0d1216;
		stroke-width: 1.4;
	}
	text {
		fill: rgb(255 255 255 / 0.88);
		font-size: 11px;
	}

	/* on an upright phone the panel stands on the slate under the picture */
	@media (max-width: 900px) and (orientation: portrait) {
		.j6 {
			max-width: 100%;
			padding: 0;
			border-radius: 0;
			background: none;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
		}
		.j6c::before {
			display: none;
		}
	}
</style>
