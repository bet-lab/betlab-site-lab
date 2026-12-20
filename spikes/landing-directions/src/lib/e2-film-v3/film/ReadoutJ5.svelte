<script lang="ts">
	// ?open=j5a–d's panel: the scale of the office drawn small and see-through, each its own way. a: a strip of
	// type on a soft shade, the scale thin, the note's symbols named under it; b: a small card of faint glass;
	// c: the scale on a soft shade, the person marked named above their place on it; d: a few lines of small
	// type on very faint glass in a hairline frame.
	import type { Reading } from './types.js';

	let { reading }: { reading: Reading } = $props();
	const uid = $props.id();

	const chart = $derived(reading.chart);
	const c = $derived(reading.compact!);
	const scale = $derived(chart.kind === 'scale' ? chart : null);
	/** The scale's box for each look (its width, the axis's top and thickness, a dot's radius, how high they stack). */
	const BOX = {
		j5a: { w: 328, ramp: 24, thick: 4, r: 1.6, tall: 4, h: 30 },
		j5b: { w: 228, ramp: 28, thick: 5, r: 1.8, tall: 4, h: 46 },
		j5c: { w: 268, ramp: 46, thick: 6, r: 2, tall: 4, h: 76 },
		j5d: { w: 192, ramp: 17, thick: 3, r: 1.3, tall: 3, h: 27 }
	} as const;
	const b = $derived(BOX[c.look]);
	/** Each dot's place: those that would overlap stand one above another, up to `tall` high (below the mark of
	 *  the person pointed at), then on the nearest place free — on its own side of the range's edges (one with a
	 *  colour is outside the range, one without within it). */
	const stack = (dots: { x: number; c: string }[], w: number, r: number, tall: number, base: number, lo: number, hi: number) => {
		const d = 2 * r + 0.6;
		const tops = new Map<number, number>();
		const last = Math.floor(w / d);
		const inLo = Math.ceil((lo * w + r) / d);
		const inHi = Math.floor((hi * w - r) / d);
		const coolHi = Math.floor((lo * w - r) / d);
		const warmLo = Math.ceil((hi * w + r) / d);
		return [...dots]
			.sort((p, q) => Math.abs(p.x - 0.5) - Math.abs(q.x - 0.5))
			.map((p) => {
				const [a, b] = !p.c ? [inLo, inHi] : p.x < 0.5 ? [0, coolHi] : [warmLo, last];
				const want = Math.min(Math.max(Math.round((p.x * w) / d), a), b);
				let bin = want;
				for (let k = 0; k <= b - a; k++) {
					const near = [want - k, want + k].filter((v) => v >= a && v <= b && (tops.get(v) ?? 0) < tall);
					if (near.length) {
						bin = near[0];
						break;
					}
				}
				const n = tops.get(bin) ?? 0;
				tops.set(bin, n + 1);
				return { cx: Math.min(Math.max(bin * d, r), w - r), cy: base - r - 0.8 - n * d, c: p.c };
			});
	};
	const pct = $derived(Math.round((c.ok / Math.max(c.of, 1)) * 100));
	/** (c) Where the name of the person marked stands over their place: centred on it, kept inside the box. */
	const label = $derived(c.marked ? Math.min(Math.max(c.marked.x * b.w, 58), b.w - 58) : 0);
</script>

{#snippet axis()}
	{#if scale}
		<svg viewBox="0 0 {b.w} {b.h}" aria-hidden="true">
			<defs>
				<linearGradient id="{uid}-r" x1="0" x2="1" y1="0" y2="0">
					{#each scale.ramp as k, i (i)}<stop offset={i / (scale.ramp.length - 1)} stop-color={k} />{/each}
				</linearGradient>
			</defs>
			<rect x="0" y={b.ramp} width={b.w} height={b.thick} fill="url(#{uid}-r)" />
			{#each [scale.lo, scale.hi] as e, k (k)}
				<line class="edge" x1={e * b.w} x2={e * b.w} y1={b.ramp - 3} y2={b.ramp + b.thick + 2} />
			{/each}
			{#each stack(scale.dots ?? [], b.w, b.r, b.tall, b.ramp - 1, scale.lo, scale.hi) as d, k (k)}
				<circle cx={d.cx} cy={d.cy} r={b.r} style:fill={d.c || '#fff'} class="dot" />
			{/each}
			{#if c.marked}
				{@const x = c.marked.x * b.w}
				{@const top = c.look === 'j5c' ? 18 : 1}
				<line class="mark" x1={x} x2={x} y1={top + 3} y2={b.ramp + b.thick} />
				<circle class="you" cx={x} cy={top + 3} r={c.look === 'j5d' ? 2.6 : 3.4} style:fill={c.marked.c} />
				{#if c.look === 'j5c'}
					<text class="who" x={label} y="10" text-anchor="middle">{c.say.pointed} <tspan class="val" style:fill={c.marked.c}>{c.marked.pmv}</tspan></text>
				{/if}
			{/if}
			{#if c.look === 'j5c'}
				{#each scale.ticks as t, k (k)}
					<text class="num" x={(k / (scale.ticks.length - 1)) * b.w} y={b.ramp + b.thick + 12} text-anchor={k === 0 ? 'start' : k === scale.ticks.length - 1 ? 'end' : 'middle'}>{t}</text>
				{/each}
				{#each scale.words as t, k (k)}
					<text class="word" x={(k / (scale.words.length - 1)) * b.w} y={b.ramp + b.thick + 24} text-anchor={k === 0 ? 'start' : k === scale.words.length - 1 ? 'end' : 'middle'}>{t}</text>
				{/each}
			{:else if c.look === 'j5b'}
				<text class="num" x="0" y={b.ramp + b.thick + 12}>−3</text>
				<text class="word" x="15" y={b.ramp + b.thick + 12}>{c.say.cold}</text>
				<text class="num" x={b.w / 2} y={b.ramp + b.thick + 12} text-anchor="middle">0</text>
				<text class="word" x={b.w - 15} y={b.ramp + b.thick + 12} text-anchor="end">{c.say.hot}</text>
				<text class="num" x={b.w} y={b.ramp + b.thick + 12} text-anchor="end">+3</text>
			{/if}
		</svg>
	{/if}
{/snippet}

<aside class="j5 {c.look}" aria-label={c.marked ? `${reading.title}. ${c.say.pointed} ${c.marked.pmv}` : reading.title} data-marked={c.marked?.pmv}>
	{#if c.look === 'j5a'}
		<p class="top"><span class="name">{c.say.name}</span><span class="room">{c.say.room} <b>{c.ok}/{c.of}</b>{c.say.people} · <b>{pct}%</b></span></p>
		<div class="row">
			<span class="end">−3</span>
			{@render axis()}
			<span class="end">+3</span>
		</div>
		{#if c.key}
			<p class="key">
				{#each c.key as [s, n], k (k)}<span><b>{s}</b> {n}</span>{/each}
			</p>
		{/if}
	{:else if c.look === 'j5d'}
		<p class="top"><span class="name">{c.say.name}</span></p>
		<div class="row">
			<span class="end">−3</span>
			{@render axis()}
			<span class="end">+3</span>
		</div>
		<p class="grid"><span>{c.say.room}</span><b>{c.ok}/{c.of}{c.say.people}</b><b>{pct}%</b></p>
	{:else}
		<p class="top"><span class="name">{c.say.name}</span></p>
		{@render axis()}
		<p class="foot"><span>{c.say.room}</span><b>{c.ok}/{c.of}{c.say.people} · {pct}%</b></p>
	{/if}
	<!-- where the window is too short for the scale (the page hides it), the person pointed at in words instead -->
	{#if c.marked}
		<p class="short"><span>{c.say.pointed}</span><b style:color={c.marked.c}>{c.marked.pmv}</b></p>
	{/if}
</aside>

<style>
	.j5 {
		box-sizing: border-box;
		color: #fff;
		font-size: 12px;
		line-height: 1.3;
	}
	p {
		margin: 0;
	}
	b {
		font-family: var(--mono);
		font-weight: 500;
		font-variant-numeric: tabular-nums;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.edge {
		stroke: rgb(255 255 255 / 0.7);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	.dot {
		opacity: 0.9;
	}
	.mark {
		stroke: rgb(255 255 255 / 0.85);
		stroke-width: 1.2;
		vector-effect: non-scaling-stroke;
	}
	.you {
		stroke: #0d1216;
		stroke-width: 0.8;
	}
	text {
		fill: rgb(255 255 255 / 0.72);
		font-size: 9.5px;
	}
	.num {
		font-family: var(--mono);
		font-variant-numeric: tabular-nums;
		fill: rgb(255 255 255 / 0.8);
	}
	.word {
		fill: rgb(255 255 255 / 0.66);
	}
	.who {
		fill: rgb(255 255 255 / 0.92);
		font-size: 10.5px;
	}
	.val {
		font-family: var(--mono);
		font-weight: 500;
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		white-space: nowrap;
	}
	.name {
		color: rgb(255 255 255 / 0.82);
	}
	.row {
		display: flex;
		align-items: flex-end;
		gap: 6px;
	}
	.row svg {
		flex: 1;
		min-width: 0;
	}
	.end {
		font-family: var(--mono);
		font-size: 9.5px;
		color: rgb(255 255 255 / 0.72);
		line-height: 1;
	}
	.foot,
	.grid,
	.short {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 0 10px;
	}
	.foot b,
	.grid b,
	.short b {
		margin-left: auto;
		white-space: nowrap;
	}
	.short {
		display: none;
	}
	.foot span,
	.grid span {
		color: rgb(255 255 255 / 0.8);
	}

	/* a: a strip of type on a soft shade with no edge, the symbols of the note named under the scale */
	.j5a {
		width: 360px;
		padding: 12px 16px 12px;
		background: radial-gradient(farthest-side, rgb(11 15 19 / 0.5), rgb(11 15 19 / 0.3) 60%, rgb(11 15 19 / 0));
		text-shadow: 0 0.5px 6px rgb(0 0 0 / 0.8);
	}
	.j5a .top {
		flex-wrap: wrap;
		font-size: 11.5px;
	}
	.j5a .room {
		color: rgb(255 255 255 / 0.8);
	}
	.j5a .room b {
		color: #fff;
	}
	.j5a .row {
		margin-top: 4px;
	}
	.j5a .end {
		padding-bottom: 0;
	}
	/* three to a line, so the six fall in two even lines rather than one left alone on the last */
	.key {
		margin-top: 7px;
		display: grid;
		grid-template-columns: repeat(3, auto);
		justify-content: start;
		gap: 1px 12px;
		font-size: 10.5px;
		color: rgb(255 255 255 / 0.7);
	}
	.key span {
		white-space: nowrap;
	}
	.key b {
		color: rgb(255 255 255 / 0.95);
	}

	/* b: a small card of faint dark glass */
	.j5b {
		width: 252px;
		padding: 10px 12px 9px;
		background: rgb(13 18 22 / 0.26);
		-webkit-backdrop-filter: blur(10px);
		backdrop-filter: blur(10px);
	}
	.j5b .top {
		margin-bottom: 4px;
		font-size: 11.5px;
	}
	.j5b .foot {
		margin-top: 6px;
	}

	/* c: the scale on a soft shade, the person marked named above their place */
	.j5c {
		width: 300px;
		padding: 12px 16px 12px;
		background: radial-gradient(farthest-side, rgb(11 15 19 / 0.42), rgb(11 15 19 / 0.24) 60%, rgb(11 15 19 / 0));
		text-shadow: 0 0.5px 6px rgb(0 0 0 / 0.8);
	}
	.j5c svg text {
		paint-order: stroke;
		stroke: rgb(0 0 0 / 0.35);
		stroke-width: 2px;
	}
	.j5c .top {
		margin-bottom: 2px;
		font-size: 11.5px;
	}
	.j5c .foot {
		margin-top: 6px;
	}

	/* d: a few lines of small type on very faint glass in a hairline frame */
	.j5d {
		width: 212px;
		padding: 7px 9px 7px;
		border: 1px solid rgb(255 255 255 / 0.14);
		background: rgb(13 18 22 / 0.14);
		-webkit-backdrop-filter: blur(16px);
		backdrop-filter: blur(16px);
		font-size: 10.5px;
	}
	.j5d .name {
		color: rgb(255 255 255 / 0.72);
	}
	.j5d .row {
		margin-top: 2px;
	}
	.j5d .grid {
		margin-top: 3px;
		display: grid;
		grid-template-columns: 1fr auto auto;
		column-gap: 10px;
	}
	.j5d .grid b {
		margin-left: 0;
	}

	/* a window too short for the scale (pages/Landing.svelte hides it there): its row and ends go with it, and
	   the person pointed at is named in a line of their own */
	@media (max-width: 900px) and (orientation: portrait) and (max-height: 720px), (max-height: 520px) and (orientation: landscape) {
		.row {
			display: none;
		}
		.short {
			display: flex;
			margin-top: 4px;
		}
	}

	/* on an upright phone the panel stands on the slate under the picture: its own width (its scale and type
	   at their own size), no glass */
	@media (max-width: 900px) and (orientation: portrait) {
		.j5 {
			max-width: 100%;
			background: none;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
			text-shadow: none;
		}
		.j5a,
		.j5c {
			padding: 0;
		}
		.j5b {
			padding: 10px 12px 9px;
			background: rgb(255 255 255 / 0.04);
		}
	}
</style>
