<script lang="ts">
	// ?open=j6b, j6c, j6d's panel, small and in the hand of what they say beside a person: a question, how many of the
	// office are comfortable now, and everyone a dot on the scale from cold to hot. j6b on the same faint glass as
	// its card, j6c on a soft shade with no plate, j6d with nothing behind it: its letters have their own shade, and the
	// frame holds down what is bright there (open-j6.ts).
	import type { Reading } from './types.js';

	let { reading }: { reading: Reading } = $props();
	const uid = $props.id();
	const o = $derived(reading.office!);

	const W = 212;
	const R = 2;
	const AXIS = 34;
	const BAR = 4;
	/** Each dot's place on the axis: those that would overlap stand one on another, each on its own side of the
	 *  range's two edges. In the order they are given in. */
	const places = $derived.by(() => {
		const d = 2 * R + 0.6;
		const [lo, hi] = o.range.map((e) => e * W);
		const tops = new Map<number, number>();
		const at: { x: number; y: number; c: string }[] = [];
		const from = (i: number) => Math.abs(o.dots[i].x - 0.5);
		for (const i of o.dots.map((_, i) => i).sort((p, q) => from(p) - from(q))) {
			const x = o.dots[i].x * W;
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
			at[i] = { x: bin * d, y: AXIS - R - 1.2 - n * d, c: o.dots[i].c };
		}
		return at;
	});
	/** The one shown now, under their own dot; while no one is, where the last one was, unseen. */
	let last = { x: 0, c: '#fff' };
	const now = $derived.by(() => {
		if (o.marked) last = { x: places[o.marked.who].x, c: o.marked.c };
		return { ...last, a: o.marked?.a ?? 0 };
	});
	const line = $derived(o.line);
</script>

<aside class="j6 {o.look}" aria-label={reading.title} data-marked={o.marked?.pmv}>
	<p class="ask"><span>{o.ask}</span> <b><span class="of">{o.count[0]}</span>{o.count[1]}<span class="of">{o.count[2]}</span></b></p>
	<svg viewBox="0 0 {W} {AXIS + BAR + 16}" aria-hidden="true">
		<defs>
			<linearGradient id="{uid}-r" x1="0" x2="1" y1="0" y2="0">
				{#each o.ramp as k, i (i)}<stop offset={i / (o.ramp.length - 1)} stop-color={k} />{/each}
			</linearGradient>
		</defs>
		<rect x="0" y={AXIS} width={W} height={BAR} fill="url(#{uid}-r)" />
		{#each o.range as e, k (k)}<line class="edge" x1={e * W} x2={e * W} y1={AXIS - 3} y2={AXIS + BAR + 3} />{/each}
		{#each places as p, k (k)}<circle cx={p.x} cy={p.y} r={R} fill={p.c} />{/each}
		<circle class="now" cx={now.x} cy={AXIS + BAR / 2} r="4.6" fill={now.c} style:opacity={now.a} />
		<text x="0" y={AXIS + BAR + 14}>{o.words[0]}</text>
		<text x={W / 2} y={AXIS + BAR + 14} text-anchor="middle">{o.words[1]}</text>
		<text x={W} y={AXIS + BAR + 14} text-anchor="end">{o.words[2]}</text>
	</svg>
	<p class="key" aria-hidden="true">{#each o.key as k (k.say)}<span><i style:background={k.c}></i>{k.say}</span>{/each}</p>
	<p class="line" aria-hidden="true">{#if line}<span style:--a={now.a}><i style:background={line.c}></i>{line.say}</span>{/if}</p>
	{#if o.said}<p class="heard">{o.said}</p>{/if}
</aside>

<style>
	.j6 {
		position: relative;
		box-sizing: border-box;
		width: 236px;
		padding: 10px 12px 9px;
		color: #fff;
		isolation: isolate;
	}
	/* (the glass is a layer of its own: a glass within a glass would have only that one behind it to blur) */
	.j6b::before,
	.j6b .line span::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0;
		border-radius: 5px;
		background: rgb(13 18 22 / 0.42);
		-webkit-backdrop-filter: blur(14px);
		backdrop-filter: blur(14px);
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
	.j6d {
		text-shadow:
			0 0 3px rgb(6 9 12 / 0.6),
			0 0 9px rgb(6 9 12 / 0.5);
	}
	.j6d svg {
		filter: drop-shadow(0 0 2px rgb(6 9 12 / 0.55)) drop-shadow(0 0 6px rgb(6 9 12 / 0.35));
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

	/* what the colours mean, where a short phone has no room for the scale */
	.key {
		display: none;
		gap: 14px;
		margin: 5px 0 0;
		font-size: 12px;
		line-height: 1.3;
		color: rgb(255 255 255 / 0.88);
	}
	.key span {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		white-space: nowrap;
	}
	i {
		width: 7px;
		height: 7px;
		border-radius: 50%;
	}
	@media (max-width: 900px) and (orientation: portrait) and (max-height: 720px), (max-height: 520px) and (orientation: landscape) {
		.key {
			display: flex;
		}
	}
	/* why the one shown feels as they do, where the frame has no room to say it beside them: under the panel, on a piece of
	   its glass (of its shade). Small windows, where that is so in most turns, keep a row of the panel for it whether or not
	   there is something to say. Either way nothing moves as the turns come and go */
	.line {
		position: absolute;
		top: calc(100% + 4px);
		left: 0;
		margin: 0;
		font-size: 12.5px;
		line-height: 16px;
		white-space: nowrap;
	}
	/* (its words, its dot and its glass come and go each by itself: the glass of a thing half there has nothing behind it) */
	.line span {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 5px 12px 6px;
		color: rgb(255 255 255 / var(--a));
	}
	.line i,
	.line span::before {
		opacity: var(--a);
	}
	.j6c .line span::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0 -2px -2px;
		background: rgb(11 15 19 / 0.52);
		filter: blur(9px);
	}
	@media (orientation: portrait), (max-height: 660px), (max-width: 1000px) and (max-height: 760px) {
		.line {
			position: static;
			height: 16px;
			margin: 6px 0 0;
		}
		.line span {
			padding: 0;
		}
		.j6 .line span::before {
			display: none;
		}
	}
	/* what the frame says beside the one shown is drawn: here it is to be read out */
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* on a wide frame a quarter larger, its type but a little */
	@media (min-width: 1200px) and (min-height: 521px) {
		.j6 {
			width: 289px;
		}
		.ask {
			font-size: 13.5px;
		}
		text {
			font-size: 9.6px;
		}
	}

	/* on an upright phone the panel stands on the slate under the picture */
	@media (max-width: 900px) and (orientation: portrait) {
		.j6 {
			max-width: 100%;
			padding: 0;
		}
		.j6::before {
			display: none;
		}
	}
</style>
