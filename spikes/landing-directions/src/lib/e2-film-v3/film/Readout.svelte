<script lang="ts">
	// The small panel beside a frame: one chart and two lines, moving with the picture because both
	// are read from the same model.
	import { brief } from './brief.js';
	import type { Reading } from './types.js';
	import ReadoutGap from './ReadoutGap.svelte';
	import ReadoutJ5 from './ReadoutJ5.svelte';
	import ReadoutJ6 from './ReadoutJ6.svelte';

	let {
		reading,
		ink,
		fold = false,
		strip = false,
		short = false
	}: {
		reading: Reading;
		ink: string;
		/** `?panel=e`: the panel stands as one line, its title and first value, and opens when pressed. */
		fold?: boolean;
		/** `?panel=c`: the panel lies along a band under the frame, its title, chart and rows side by side. */
		strip?: boolean;
		/** `?panel=g, h, i, r`: the title and the rows' names in their short form (brief.ts), the scale without its words. */
		short?: boolean;
	} = $props();
	const say = (line: string) => (short ? brief(line) : line);
	const uid = $props.id();

	/** Folded: opened by a press, closed by another (not by pointing: the title it opens from would move
	 *  away from under the pointer as the panel grows). */
	let pinned = $state(false);
	const shown = $derived(!fold || pinned);
	/** It opens upward: opened near the head line, the page comes down once it has opened so that its
	 *  title, which folds it again, stands in view below the line. */
	let bar = $state<HTMLButtonElement>();
	let later = 0;
	const keep = () => {
		if (!pinned || !bar?.isConnected) return;
		const want = (parseFloat(getComputedStyle(bar).getPropertyValue('--head')) || 64) + 48;
		const top = bar.getBoundingClientRect().top;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (top < want) scrollBy({ top: top - want, behavior: still ? 'auto' : 'smooth' });
	};
	const first = $derived(reading.rows[0]);

	const W = 256;
	const H = 60;
	const y = (v: number) => H - 3 - Math.min(Math.max(v, 0), 1) * (H - 6);
	const path = (v: number[], x0 = 0, x1 = W) =>
		v.map((p, i) => `${i ? 'L' : 'M'}${(x0 + ((x1 - x0) * i) / Math.max(v.length - 1, 1)).toFixed(1)} ${y(p).toFixed(1)}`).join('');
	const area = (hi: number[], lo: number[], x0 = 0, x1 = W) =>
		`${path(hi, x0, x1)}${lo
			.map((p, i) => `L${(x0 + ((x1 - x0) * i) / Math.max(lo.length - 1, 1)).toFixed(1)} ${y(p).toFixed(1)}`)
			.reverse()
			.join('')}Z`;

	const chart = $derived(reading.chart);

	// A profile stands up the height: taller than the other charts, the height upward, the value across.
	const HP = 96;
	const px = (v: number) => Math.min(Math.max(v, 0), 1) * W;
	const py = (i: number, n: number) => HP - 7 - ((HP - 14) * i) / Math.max(n - 1, 1);
	/** Which mark each of the two lines answers to in the chart. */
	const keys = $derived(
		chart.kind === 'scale' && chart.diverging
			? reading.rows.map((_, i) => (i === (chart.keyRow ?? 0) ? 'white' : ''))
			: (chart.kind === 'profile' || chart.kind === 'wall') && chart.keys
				? chart.keys
				: ({ bars: ['now', 'ink'], forecast: ['plain', 'ink'], fall: ['plain', 'ink'], pair: ['ink', 'fill'], band: ['ink', ''], odds: ['', 'ink'], scale: ['zone', ''], profile: ['grad', 'dash', 'fill'], wall: ['grad', 'plain', 'fill'], skins: [], year: [], day: ['plain', 'ink', ''] } as const)[chart.kind] as readonly string[]
	);
	/** A cut through a double skin (`wall`): the temperature upward, as tall as a profile; the outer skin, and
	 *  the inner skin's two panes, across it. */
	const ty = (v: number) => HP - 7 - Math.min(Math.max(v, 0), 1) * (HP - 21);
	const OUTER = 96;
	const INNER = [152, 157];
	/** The charts that colour their marks with the frame's own scale of temperature. */
	const scaled = $derived(chart.kind === 'profile' || chart.kind === 'wall' ? chart.scale : null);

	/** The scale's own box: a row of dots (or a mark) over the axis in its colours, its ticks and words under it. */
	const SH = 96;
	const BASE = 56;
	const D = 7;
	/** Each dot's place: those that would overlap stand one above the other, up to TALL high and then on
	 *  the nearest place free, and a dot keeps to its own side of the range's edges (one with a colour is
	 *  outside the range, one without is within it). */
	const TALL = 6;
	const stack = (dots: { x: number; c: string }[], lo: number, hi: number, d = D, tall = TALL) => {
		const tops = new Map<number, number>();
		const e = d / 2;
		const inLo = Math.ceil((lo * W + e) / d);
		const inHi = Math.floor((hi * W - e) / d);
		const coolHi = Math.floor((lo * W - e) / d);
		const warmLo = Math.ceil((hi * W + e) / d);
		const last = Math.floor(W / d);
		return [...dots]
			.sort((a, b) => Math.abs(a.x - 0.5) - Math.abs(b.x - 0.5))
			.map((p) => {
				const [a, b] = !p.c ? [inLo, inHi] : p.x < 0.5 ? [0, coolHi] : [warmLo, last];
				const want = Math.min(Math.max(Math.round((p.x * W) / d), a), b);
				let bin = want;
				for (let r = 0; r <= b - a; r++) {
					const near = [want - r, want + r].filter((v) => v >= a && v <= b && (tops.get(v) ?? 0) < tall);
					if (near.length) {
						bin = near[0];
						break;
					}
				}
				const k = tops.get(bin) ?? 0;
				tops.set(bin, k + 1);
				return { cx: bin * d, cy: BASE - e - 0.7 - k * d, c: p.c };
			});
	};
	/** The axis in its colours: each stop centred on its own value, none within the range, cut at its edges. */
	const ramp = (stops: string[], lo: number, hi: number) => {
		const seg = W / (stops.length - 1);
		return stops.flatMap((c, k) => {
			if (!c) return [];
			const v = k / (stops.length - 1);
			// neighbours overlap a little so no seam shows between them; the range's edges and the ends stay exact
			// the stop beside the range reaches its edge
			const x0 = v > 0.5 && !stops[k - 1] ? hi * W : Math.max(v > 0.5 ? hi * W : 0, (k - 0.5) * seg - 0.4);
			const x1 = v < 0.5 && !stops[k + 1] ? lo * W : Math.min(v < 0.5 ? lo * W : W, (k + 0.5) * seg + 0.4);
			return x1 > x0 ? [{ x: x0, w: x1 - x0, c }] : [];
		});
	};
	/** The axis in its colours through the range as well (a diverging scale): each stop centred on its own value. */
	const whole = (stops: string[]) => {
		const seg = W / (stops.length - 1);
		return stops.map((c, k) => {
			const x0 = Math.max(0, (k - 0.5) * seg - 0.4);
			return { x: x0, w: Math.min(W, (k + 0.5) * seg + 0.4) - x0, c };
		});
	};
	/** Rows whose values stand in columns (see Reading). */
	const cols = $derived(reading.rows.some(([, v]) => Array.isArray(v)));
	const CELL = ['n', 'u', 's', 'n', 'u'];
</script>

{#snippet content()}
	{#if chart.kind === 'skins'}
		<!-- (it carries its own names and values; in one line of words, ?panel=i, there is no room for it: the rows stand alone) -->
		{#if strip && short}{@render values()}{:else}<ReadoutGap {chart} low={strip} />{/if}
	{:else}{@render drawn(chart)}{@render values()}{/if}
{/snippet}

{#snippet drawn(chart: Exclude<Reading['chart'], { kind: 'skins' }>)}
	{#if chart.kind === 'scale'}
		<svg viewBox="0 0 {W} {short ? BASE + 26 : SH}" aria-hidden="true" class="scale" class:div={chart.diverging}>
			{#if chart.diverging}
				<text class="band" x={((chart.lo + chart.hi) / 2) * W} y="9">{chart.band}</text>
				{#each whole(chart.ramp) as r, k (k)}
					<rect x={r.x} width={r.w} y={BASE + 4} height="6" style:fill={r.c} />
				{/each}
				<!-- the range's two edges, each a line from under its name down through the axis -->
				{#each [chart.lo, chart.hi] as e, k (k)}
					<path class="edge" d="M{(e * W + (k ? -3 : 3)).toFixed(1)} 13.5H{(e * W).toFixed(1)}V{BASE + 10}" />
				{/each}
			{:else}
				<rect class="zone" x={chart.lo * W} width={(chart.hi - chart.lo) * W} y="0" height={BASE + 10} />
				<text class="band" x={((chart.lo + chart.hi) / 2) * W} y="9">{chart.band}</text>
				<rect x={chart.lo * W} width={(chart.hi - chart.lo) * W} y={BASE + 4} height="6" style:fill="rgb(255 255 255 / 0.2)" />
				{#each ramp(chart.ramp, chart.lo, chart.hi) as r, k (k)}
					<rect x={r.x} width={r.w} y={BASE + 4} height="6" style:fill={r.c} />
				{/each}
			{/if}
			{#each chart.ticks as label, k (k)}
				{@const x = (k / (chart.ticks.length - 1)) * W}
				<line class="tick" x1={x} x2={x} y1={BASE + 10} y2={BASE + 13} />
				<text class="num" x={x} y={BASE + 23} text-anchor={k === 0 ? 'start' : k === chart.ticks.length - 1 ? 'end' : 'middle'}>{label}</text>
			{/each}
			{#each short ? [] : chart.words as word, k (k)}
				<text class="word" x={(k / (chart.words.length - 1)) * W} y={BASE + 37} text-anchor={k === 0 ? 'start' : k === chart.words.length - 1 ? 'end' : 'middle'}>{word}</text>
			{/each}
			{#if chart.dots && chart.quiet}
				{#each stack(chart.dots, chart.lo, chart.hi, 5, 5) as d, k (k)}
					<circle class="quiet" cx={d.cx} cy={d.cy} r="1.9" style:fill={d.c || (chart.diverging ? '#fff' : 'rgb(255 255 255 / 0.9)')} />
				{/each}
			{:else if chart.dots}
				{#each stack(chart.dots, chart.lo, chart.hi) as d, k (k)}
					<circle class="dot" cx={d.cx} cy={d.cy} r="3.1" style:fill={d.c || (chart.diverging ? '#fff' : 'rgb(255 255 255 / 0.9)')} />
				{/each}
			{/if}
			{#if chart.mark}
				{@const x = chart.mark.x * W}
				<line class="mark" x1={x} x2={x} y1="22" y2={BASE + 10} />
				<circle class="dot" cx={x} cy="22" r="4.6" style:fill={chart.mark.c || (chart.diverging ? '#fff' : 'rgb(255 255 255 / 0.9)')} />
			{/if}
		</svg>
	{:else}
	<svg viewBox="0 0 {W} {chart.kind === 'profile' || chart.kind === 'wall' ? HP + 13 : chart.kind === 'day' && !(strip && short) ? H + 15 : H}" aria-hidden="true">
		{#if chart.kind === 'wall'}
			{@const s = ty(chart.street)}
			{@const lo = ty(Math.min(...chart.gaps))}
			{@const hi = ty(Math.max(...chart.gaps))}
			<defs>
				<linearGradient id="{uid}-w" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={s} y2={hi}>
					{#each chart.scale as c, i (i)}<stop offset={i / Math.max(chart.scale.length - 1, 1)} stop-color={c} />{/each}
				</linearGradient>
			</defs>
			<!-- the warmth the gap holds above the street -->
			<rect class="span" x={OUTER} width={INNER[0] - OUTER} y={hi} height={Math.max(s - hi, 0)} fill="url(#{uid}-w)" />
			<!-- the skins: the outer single pane, the inner double glazing -->
			{#each [OUTER, ...INNER] as x (x)}<line class="skin" x1={x} x2={x} y1="6" y2={HP - 2} />{/each}
			<!-- the street, carried on across the gap as it would stand behind a single skin -->
			<line class="plain" x1="0" x2={OUTER} y1={s} y2={s} />
			<line class="plain dashed" x1={OUTER} x2={INNER[0]} y1={s} y2={s} />
			<line class="inkline" x1={OUTER} x2={INNER[0]} y1={lo} y2={lo} style:stroke={chart.tones[0]} />
			<line class="inkline" x1={OUTER} x2={INNER[0]} y1={hi} y2={hi} style:stroke={chart.tones[1]} />
			<line class="plain" x1={INNER[1]} x2={W} y1={ty(chart.room)} y2={ty(chart.room)} />
			<text class="end" x={OUTER / 2} y={HP + 11} text-anchor="middle">{chart.words[0]}</text>
			<text class="end" x={(OUTER + INNER[0]) / 2} y={HP + 11} text-anchor="middle">{chart.words[1]}</text>
			<text class="end" x={(INNER[1] + W) / 2} y={HP + 11} text-anchor="middle">{chart.words[2]}</text>
		{:else if chart.kind === 'profile'}
			{@const n = chart.air.length}
			{@const line = chart.air.map((v, i) => `${i ? 'L' : 'M'}${px(v).toFixed(1)} ${py(i, n).toFixed(1)}`).join('')}
			{@const b = px(chart.base)}
			<defs>
				<linearGradient id="{uid}-t" gradientUnits="userSpaceOnUse" x1={px(chart.from)} x2={px(chart.to)} y1="0" y2="0">
					{#each chart.scale as c, i (i)}<stop offset={i / Math.max(chart.scale.length - 1, 1)} stop-color={c} />{/each}
				</linearGradient>
			</defs>
			<path class="span" d="{line}L{b} {py(n - 1, n)}L{b} {py(0, n)}Z" fill="url(#{uid}-t)" />
			<line class="plain dashed" x1={b} x2={b} y1={py(n - 1, n) - 4} y2={py(0, n) + 4} />
			<path class="inkline" d={line} style:stroke="url(#{uid}-t)" />
			<text class="end" x="0" y={py(n - 1, n) + 4}>{chart.ends[1]}</text>
			<text class="end" x="0" y={py(0, n) + 4}>{chart.ends[0]}</text>
			<text class="end" x={b} y={HP + 11} text-anchor="middle">{chart.marks[0]}</text>
			<text class="end" x={px(chart.to)} y={HP + 11} text-anchor="middle">{chart.marks[1]}</text>
		{:else if chart.kind === 'day'}
			{@const g = y(chart.ground)}
			{@const n = chart.air.length - 1}
			{@const k = Math.min(Math.floor(chart.now * n), n - 1)}
			{@const v = chart.air[k] + (chart.air[k + 1] - chart.air[k]) * (chart.now * n - k)}
			<!-- what the air is short of the ground -->
			<path class="fill" d={area(chart.air.map(() => chart.ground), chart.air.map((a) => Math.min(a, chart.ground)))} />
			<line class="inkline" x1="0" x2={W} y1={g} y2={g} />
			<path class="plain" d={path(chart.air)} />
			<!-- now: how far the air stands from the ground -->
			<line class="now gap" x1={chart.now * W} x2={chart.now * W} y1={g} y2={y(v)} />
			<circle class="at" cx={chart.now * W} cy={y(v)} r={strip && short ? 6.5 : 3.4} />
			<text class="end" x={W * 0.72} y={g - 6} text-anchor="middle">{chart.names[1]}</text>
			<text class="end" x={W * 0.5} y={y(chart.air[Math.round(n * 0.5)]) + 13} text-anchor="end">{chart.names[0]}</text>
			{#each chart.words as w (w.word)}<text class="end" x={w.at * W} y={H + 12} text-anchor="middle">{w.word}</text>{/each}
		{:else if chart.kind === 'bars'}
			{@const n = chart.bars.length}
			{#each chart.bars as b, i (i)}
				{#if b > 0.004}<rect class="ink" x={(i * W) / n + 0.4} y={y(b * 0.94)} width={W / n - 0.8} height={H - 3 - y(b * 0.94)} />{/if}
			{/each}
			<line class="now" x1={chart.mark * W} x2={chart.mark * W} y1="1" y2={H - 3} />
		{:else if chart.kind === 'forecast'}
			{@const x = chart.now * W}
			<path class="fill" d={area(chart.ahead.map((v, i) => v + chart.spread[i]), chart.ahead.map((v, i) => v - chart.spread[i]), x, W)} />
			<path class="plain" d={path(chart.past, 0, x)} />
			<path class="inkline dashed" d={path(chart.ahead, x, W)} />
			<line class="rule" x1={x} x2={x} y1="1" y2={H - 1} />
		{:else if chart.kind === 'fall'}
			<path class="fill" d={area(chart.fall, chart.fall.map(() => 0))} />
			<path class="plain" d={path(chart.flat.map((v) => v * 0.94))} />
			<path class="inkline" d={path(chart.fall.map((v) => v * 0.94))} />
		{:else if chart.kind === 'pair'}
			<path class="fill" d={area(chart.a, chart.b)} />
			<path class="plain" d={path(chart.b)} />
			<path class="inkline" d={path(chart.a)} />
		{:else if chart.kind === 'odds'}
			{@const rows = Math.ceil(chart.cells.length / chart.cols)}
			{@const cw = W / chart.cols}
			{@const ch = (H - 2) / rows}
			{#each chart.cells as q, i (i)}
				<rect class="ink" x={(i % chart.cols) * cw + 1} y={Math.floor(i / chart.cols) * ch + 1} width={cw - 2} height={ch - 2} fill-opacity={(0.1 + 0.9 * q).toFixed(3)} />
			{/each}
		{:else if chart.kind === 'band'}
			{@const last = chart.trail[chart.trail.length - 1]}
			<rect class="zone" x="0" width={W} y={y(chart.hi)} height={y(chart.lo) - y(chart.hi)} />
			<path class="inkline" d={path(chart.trail, 0, W - 5)} />
			<circle class="ink" cx={W - 5} cy={y(last)} r="3.2" />
		{/if}
	</svg>
	{/if}
{/snippet}

{#snippet values()}
	<dl class:cols class:heard={chart.kind === 'day' && !chart.shown}>
		{#each reading.rows as [name, value], i (name)}
			<div>
				<dt>{#if keys[i]}<i class={keys[i]}></i>{/if}{say(name)}</dt>
				{#if Array.isArray(value)}
					<dd>{#each value as v, k (k)}<span class={CELL[k] ?? 'n'}>{v}</span>{/each}</dd>
				{:else}
					<dd class:one={cols}>{#if reading.heard}<span aria-hidden="true">{value}</span><span class="heard">{reading.heard[i]}</span>{:else}{value}{/if}</dd>
				{/if}
			</div>
		{/each}
	</dl>
{/snippet}

{#if reading.compact}
	<ReadoutJ5 {reading} />
{:else if reading.office}
	<ReadoutJ6 {reading} />
{:else}
<!-- The strip lies under the frame, not on it, so it is not named a readout: the scenes look up the
     panel that stands on the picture by that name, and keep their own marks clear of it. -->
<aside
	class:readout={!strip}
	class:fold
	class:strip
	class:short
	class:unlined={strip && ['profile', 'wall', 'skins', 'odds', 'band'].includes(chart.kind)}
	class:even={reading.even}
	class:day={chart.kind === 'day'}
	class:shown={fold && shown}
	style:--tone={ink} style:--cold={scaled ? scaled[0] : null} style:--warm={scaled ? scaled[scaled.length - 1] : null} aria-label={reading.title}>
	{#if fold}
		<button
			class="bar"
			type="button"
			aria-expanded={shown}
			aria-controls="{uid}-b"
			bind:this={bar}
			onclick={() => {
				pinned = !pinned;
				clearTimeout(later);
				if (!pinned) return;
				// after the body has opened (0.34 s; none with motion reduced), and not if the reader has
				// moved the page meanwhile
				const y = scrollY;
				later = window.setTimeout(() => Math.abs(scrollY - y) < 2 && keep(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 30 : 380);
			}}
		>
			<span class="what">{reading.title}</span>
			{#if reading.lead}
				<span class="kw" aria-hidden={shown}><span class="key"><span class="whose">{say(reading.lead[0])}</span> {reading.lead[1].trim()}</span></span>
			{:else if first}
				<span class="kw" aria-hidden={shown}><span class="key">{#if Array.isArray(first[1])}{#each first[1] as v, k (k)}<span class={CELL[k] ?? 'n'}>{v}</span>{/each}{:else}{first[1]}{/if}</span></span>
			{/if}
			<span class="pm" aria-hidden="true"></span>
		</button>
		<div class="body" id="{uid}-b" inert={!shown}>
			<div class="in"><div class="pad">{@render content()}</div></div>
		</div>
	{:else}
		<p class="what">{say(reading.title)}</p>
		{@render content()}
	{/if}
</aside>
{/if}

<style>
	/* A slate laid on the film: square, the film showing dimly through it, one hairline all round. */
	.readout {
		box-sizing: border-box;
		width: 320px;
		padding: 16px 18px 15px;
		border: 1px solid rgb(255 255 255 / 0.16);
		background: rgb(13 18 22 / 0.78);
		-webkit-backdrop-filter: blur(14px) saturate(1.1);
		backdrop-filter: blur(14px) saturate(1.1);
		color: #fff;
		font-size: 14px;
		line-height: 1.36;
	}
	.what {
		margin: 0 0 12px;
		color: rgb(255 255 255 / 0.8);
		text-wrap: balance;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	.ink {
		fill: var(--tone);
	}
	.inkline,
	.plain {
		fill: none;
		stroke-width: 1.5;
		stroke-linejoin: round;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	.inkline {
		stroke: var(--tone);
		stroke-width: 2;
	}
	.plain {
		stroke: rgb(255 255 255 / 0.86);
	}
	.dashed {
		stroke-dasharray: 5 4;
	}
	.fill {
		fill: color-mix(in oklch, var(--tone) 34%, transparent);
	}
	.span {
		fill-opacity: 0.3;
	}
	.end {
		fill: rgb(255 255 255 / 0.62);
		font-size: 10.5px;
	}
	.zone {
		fill: rgb(255 255 255 / 0.13);
	}
	.now {
		stroke: #fff;
		stroke-width: 1.6;
		vector-effect: non-scaling-stroke;
	}
	.now.gap {
		stroke-width: 1.2;
	}
	.at {
		fill: #fff;
		stroke: #0d1216;
		stroke-width: 0.8;
	}
	.rule {
		stroke: rgb(255 255 255 / 0.32);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	.skin {
		stroke: rgb(255 255 255 / 0.4);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	dl {
		margin: 12px 0 0;
		display: grid;
		gap: 4px;
	}
	/* A row's name stays on one line; when it and its value cannot share the width, the value steps
	   down under it, still at the right edge. */
	dl div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: baseline;
		gap: 0 12px;
	}
	/* (the name's words set the line it stands on, so it shares its value's; the mark beside them keeps to
	   the middle of the line and sets none) */
	dt {
		color: rgb(255 255 255 / 0.8);
		display: flex;
		align-items: baseline;
		gap: 7px;
		white-space: nowrap;
	}
	dd {
		margin: 0 0 0 auto;
		font-family: var(--mono);
		font-size: 14px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	i {
		display: inline-block;
		width: 11px;
		height: 2px;
		flex: none;
		align-self: center;
	}
	i.ink {
		background: var(--tone);
	}
	i.plain,
	i.now {
		background: #fff;
	}
	i.now {
		width: 2px;
		height: 10px;
		margin: 0 4.5px;
	}
	.scale text {
		fill: rgb(255 255 255 / 0.72);
		font-size: 10.5px;
	}
	.scale .band {
		text-anchor: middle;
	}
	.scale .num {
		font-family: var(--mono);
		font-variant-numeric: tabular-nums;
		fill: rgb(255 255 255 / 0.86);
	}
	.scale .tick {
		stroke: rgb(255 255 255 / 0.5);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	.scale .quiet {
		opacity: 0.5;
	}
	/* on a diverging scale white is a colour of its own (those within the range), so it is not dimmed to grey */
	.scale.div .quiet {
		opacity: 0.9;
	}
	.scale .dot {
		stroke: #0d1216;
		stroke-width: 0.8;
	}
	.scale .mark {
		stroke: rgb(255 255 255 / 0.85);
		stroke-width: 1.4;
		vector-effect: non-scaling-stroke;
	}
	.scale .edge {
		fill: none;
		stroke: rgb(255 255 255 / 0.62);
		stroke-width: 1;
		vector-effect: non-scaling-stroke;
	}
	/* Values in columns: a row's name, then a number and its unit, the dot, a number and its unit — each cell
	   lined up with the same cell of the rows above and below. */
	dl.cols {
		grid-template-columns: minmax(0, 1fr) repeat(5, auto);
		column-gap: 0;
		align-items: baseline;
	}
	dl.cols div,
	dl.cols dd {
		display: contents;
	}
	dl.cols dt {
		grid-column: 1;
		padding-right: 12px;
		white-space: normal;
	}
	dl.cols span {
		font-family: var(--mono);
		font-size: 14px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	dl.cols .n {
		justify-self: end;
	}
	dl.cols .s {
		justify-self: center;
		padding: 0 0.45em;
	}
	dl.cols dd.one {
		display: block;
		grid-column: 2 / -1;
		justify-self: end;
		margin: 0;
	}
	i.white {
		width: 7px;
		height: 7px;
		margin: 0 2px;
		border-radius: 50%;
		background: #fff;
	}
	i.zone {
		height: 8px;
		background: rgb(255 255 255 / 0.22);
	}
	i.grad {
		background: linear-gradient(90deg in oklab, var(--cold), var(--warm));
	}
	i.dash {
		background: repeating-linear-gradient(90deg, #fff 0 4px, transparent 4px 6px);
	}
	/* a row with no mark in the chart, among rows that have one: the mark's room, empty */
	i.blank {
		visibility: hidden;
	}
	i.fill {
		height: 8px;
		background: color-mix(in oklch, var(--tone) 40%, transparent);
	}
	/* (Reading.even) every row's value in the name's own typeface */
	.even dd {
		font-family: inherit;
	}
	/* On a phone held upright the panel stands under the frame, as wide as the words. A narrow window that lies
	   on its side (an unfolded phone) has the frame of a wide one, and so keeps the panel of a wide one: not a
	   slate as wide as its title happens to be long. */
	@media (max-width: 900px) and (orientation: portrait) {
		.readout {
			width: 100%;
			padding: 12px 14px 11px;
			background: #0d1216;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
		}
	}

	/* a — bare: no slate and no edge. The words and the chart stand on the picture, a soft shade pooled
	   behind them only (no edge to it), a shadow under each letter and line, and one hairline over the title. */
	:global(:root[data-e2-panel='a']) .readout,
	:global(:root[data-e2-panel='a']) .readout:not(.strip) {
		position: relative;
		isolation: isolate;
		width: 300px;
		padding: 12px 0 0;
		border: 0;
		border-top: 1px solid rgb(255 255 255 / 0.5);
		background: none;
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
		text-shadow:
			0 1px 2px rgb(0 0 0 / 0.5),
			0 0 14px rgb(8 11 14 / 0.55);
	}
	:global(:root[data-e2-panel='a']) .readout::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -64px -72px -56px;
		pointer-events: none;
		background: radial-gradient(closest-side, rgb(11 15 19 / 0.62), rgb(11 15 19 / 0.4) 58%, rgb(11 15 19 / 0));
	}
	:global(:root[data-e2-panel='a']) .readout svg {
		filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.55));
	}
	:global(:root[data-e2-panel='a']) .readout .what,
	:global(:root[data-e2-panel='a']) .readout dt {
		color: rgb(255 255 255 / 0.9);
	}
	@media (max-width: 900px) and (orientation: portrait) {
		:global(:root[data-e2-panel='a']) .readout,
		:global(:root[data-e2-panel='a']) .readout:not(.strip) {
			width: 100%;
			text-shadow: none;
		}
		:global(:root[data-e2-panel='a']) .readout::before {
			display: none;
		}
		:global(:root[data-e2-panel='a']) .readout svg {
			filter: none;
		}
	}

	/* d — clear glass: the slate thinned to half and lightly blurred, so the picture shows through it;
	   a shadow under the letters keeps them read where it is light behind. */
	:global(:root[data-e2-panel='d']) .readout:not(.strip) {
		border-color: rgb(255 255 255 / 0.22);
		background: rgb(13 18 22 / 0.5);
		-webkit-backdrop-filter: blur(6px) saturate(1.05);
		backdrop-filter: blur(6px) saturate(1.05);
		text-shadow: 0 1px 2px rgb(0 0 0 / 0.55);
	}
	:global(:root[data-e2-panel='d']) .readout svg {
		filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.45));
	}
	@media (max-width: 900px) and (orientation: portrait) {
		:global(:root[data-e2-panel='d']) .readout:not(.strip) {
			border-color: rgb(255 255 255 / 0.16);
			background: #0d1216;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
			text-shadow: none;
		}
		:global(:root[data-e2-panel='d']) .readout svg {
			filter: none;
		}
	}

	/* ?panel= (panel.svelte.ts). The short form (g, h, i, r): one size smaller, closer lines, the title on one line where it fits. */
	.short {
		font-size: 13px;
		line-height: 1.32;
	}
	.short .what {
		margin-bottom: 8px;
	}
	.short dl {
		margin-top: 8px;
		gap: 2px;
	}
	.short dd,
	.short dl.cols span {
		font-size: 13px;
	}
	/* the chart is narrower, so its own words are drawn a size up, to stand as large as they did (11 px and
	   more on the page: g's chart is 240 px wide, h's 212, r's 268, of the 256 it is drawn on) */
	.short :is(.scale text, .end) {
		font-size: 12px;
	}
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(:root[data-e2-panel='h']) .short :is(.scale text, .end) {
			font-size: 13.4px;
		}
	}

	/* g — faint and short: no slate and no edge but a hairline over the title, the faintest shade pooled
	   behind (so the picture reads through it), a shadow under each letter and line. r on a wide window is
	   drawn so as well, a little wider, so that a row's name and its value stand on one line. */
	:global(:root:is([data-e2-panel='g'], [data-e2-panel='r'])) .readout,
	:global(:root:is([data-e2-panel='g'], [data-e2-panel='r'])) .readout:not(.strip) {
		position: relative;
		isolation: isolate;
		width: 240px;
		padding: 10px 0 0;
		border: 0;
		border-top: 1px solid rgb(255 255 255 / 0.42);
		background: none;
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
		text-shadow:
			0 1px 2px rgb(0 0 0 / 0.6),
			0 0 6px rgb(8 11 14 / 0.6),
			0 0 18px rgb(8 11 14 / 0.45);
	}
	:global(:root[data-e2-panel='r']) .readout,
	:global(:root[data-e2-panel='r']) .readout:not(.strip) {
		width: 268px;
	}
	:global(:root:is([data-e2-panel='g'], [data-e2-panel='r'])) .readout::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -44px -52px -40px;
		pointer-events: none;
		background: radial-gradient(closest-side, rgb(11 15 19 / 0.4), rgb(11 15 19 / 0.24) 58%, rgb(11 15 19 / 0));
	}
	:global(:root:is([data-e2-panel='g'], [data-e2-panel='r'])) .readout svg {
		filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.6));
	}
	:global(:root:is([data-e2-panel='g'], [data-e2-panel='r'])) .readout .what,
	:global(:root:is([data-e2-panel='g'], [data-e2-panel='r'])) .readout dt {
		color: rgb(255 255 255 / 0.9);
	}

	/* h — veil and short: a slate so thin (a fifth) and so lightly blurred that the picture reads through
	   it whole; one hairline round it, a shadow under the letters. */
	:global(:root[data-e2-panel='h']) .readout,
	:global(:root[data-e2-panel='h']) .readout:not(.strip) {
		width: 240px;
		padding: 11px 13px 10px;
		border: 1px solid rgb(255 255 255 / 0.2);
		background: rgb(13 18 22 / 0.2);
		-webkit-backdrop-filter: blur(3px) saturate(1.05);
		backdrop-filter: blur(3px) saturate(1.05);
		text-shadow:
			0 1px 2px rgb(0 0 0 / 0.6),
			0 0 6px rgb(8 11 14 / 0.6),
			0 0 18px rgb(8 11 14 / 0.45);
	}
	:global(:root[data-e2-panel='h']) .readout svg {
		filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.55));
	}
	:global(:root[data-e2-panel='h']) .readout .what,
	:global(:root[data-e2-panel='h']) .readout dt {
		color: rgb(255 255 255 / 0.9);
	}

	/* g, h, r on a phone held upright: the panel stands under the picture, on the film's slate. */
	@media (max-width: 900px) and (orientation: portrait) {
		:global(:root:is([data-e2-panel='g'], [data-e2-panel='h'], [data-e2-panel='r'])) .readout,
		:global(:root:is([data-e2-panel='g'], [data-e2-panel='h'], [data-e2-panel='r'])) .readout:not(.strip) {
			width: 100%;
			padding: 12px 14px 11px;
			border: 1px solid rgb(255 255 255 / 0.16);
			background: #0d1216;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
			text-shadow: none;
		}
		/* (r keeps what it is on a wide window: the hairline over its title and no box, so its chart starts where the
		   words above it do) */
		:global(:root[data-e2-panel='r']) .readout,
		:global(:root[data-e2-panel='r']) .readout:not(.strip) {
			padding: 10px 0 0;
			border: 0;
			border-top: 1px solid rgb(255 255 255 / 0.42);
			background: none;
		}
		:global(:root:is([data-e2-panel='g'], [data-e2-panel='r'])) .readout::before {
			display: none;
		}
		:global(:root:is([data-e2-panel='g'], [data-e2-panel='h'], [data-e2-panel='r'])) .readout svg {
			filter: none;
		}
	}

	/* c — the strip: under the frame, on the film's own slate, the title, the chart and the rows side by side,
	   the chart at one height whatever its kind. */
	.strip {
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		display: grid;
		grid-template-columns: minmax(0, 16em) auto minmax(0, 21em);
		column-gap: clamp(20px, 3.2vw, 56px);
		justify-content: space-between;
		align-items: center;
		color: #fff;
		font-size: 14px;
		line-height: 1.36;
	}
	.strip .what {
		margin: 0;
	}
	.strip svg {
		width: auto;
		height: var(--chart-h, 70px);
		max-width: 100%;
	}
	.strip dl {
		margin: 0;
	}
	/* i — one line on the picture's foot: the short title, a low chart, and each row's name and value in
	   a row of their own, left to right, a shadow under each letter. */
	.strip.short {
		height: auto;
		font-size: 13px;
		line-height: 1.32;
		grid-template-columns: auto auto minmax(0, auto);
		justify-content: start;
		column-gap: clamp(20px, 2.6vw, 40px);
		text-shadow:
			0 1px 2px rgb(0 0 0 / 0.6),
			0 0 6px rgb(8 11 14 / 0.6),
			0 0 18px rgb(8 11 14 / 0.45);
	}
	.strip.short .what {
		max-width: 17em;
		color: rgb(255 255 255 / 0.9);
	}
	/* the chart, as low as a line of words, is a sign of the reading's shape: its own words would be too small
	   to read there, and the rows carry the values */
	.strip.short svg {
		height: 32px;
		filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.55));
	}
	.strip.short .scale {
		height: 38px;
	}
	.strip.short svg text {
		display: none;
	}
	.strip.short dl,
	.strip.short dl.cols {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 22px;
	}
	.strip.short dl div,
	.strip.short dl.cols div {
		display: flex;
		flex-wrap: nowrap;
		gap: 0 9px;
	}
	.strip.short dl.cols dd {
		display: flex;
		margin: 0;
	}
	.strip.short dl.cols dt {
		padding: 0;
		white-space: nowrap;
	}
	.strip.short dt {
		color: rgb(255 255 255 / 0.86);
	}
	/* r on a window that is not wide — i's line, put in the order of g's panel: the hairline over it all, the
	   title and its chart at the left, the values at the right edge. A line still shows how a curve runs. It
	   does not show a section through the skins, a table of windows or a range of comfort, which are read by
	   their own words or by their cells, so there the values stand alone. */
	:global(:root[data-e2-panel='r']) .strip.short {
		/* (the title's column is one width on every frame, so the charts stand in one place) */
		grid-template-columns: 16em auto minmax(0, 1fr);
		padding-top: 8px;
		border-top: 1px solid rgb(255 255 255 / 0.42);
	}
	/* (a line of words high, so that all of it covers less than a twentieth of what the frame shows) */
	:global(:root[data-e2-panel='r']) .strip.short svg {
		height: 24px;
	}
	:global(:root[data-e2-panel='r']) .strip.short .scale {
		height: 30px;
	}
	/* the words in and under the chart stand on the picture, with no slate behind them */
	@media not ((max-width: 900px) and (orientation: portrait)) {
		:global(:root[data-e2-panel='r']) .readout :is(.scale text, .end) {
			fill: rgb(255 255 255 / 0.88);
		}
	}
	:global(:root[data-e2-panel='r']) .strip.short dl {
		justify-self: end;
	}
	/* (a day: a window held upright that is wide has room for its chart beside its title, and leaves the height to the frame;
	   one too short for the chart keeps the title alone, a line of the page rather than a box round it) */
	@media (min-width: 600px) and (max-width: 900px) and (orientation: portrait) {
		.readout.day:not(.fold) {
			display: grid;
			grid-template-columns: minmax(0, 1fr) 340px;
			align-items: center;
			column-gap: 32px;
		}
	}
	@media (max-width: 900px) and (orientation: portrait) and (max-height: 720px) {
		.readout.day:not(.fold, .strip),
		:global(:root[data-e2-panel]) .readout.day:not(.fold, .strip) {
			padding: 0;
			border: 0;
			background: none;
			-webkit-backdrop-filter: none;
			backdrop-filter: none;
		}
		/* (under r every scene's title has its hairline) */
		:global(:root[data-e2-panel='r']) .readout.day:not(.fold, .strip) {
			padding-top: 10px;
			border-top: 1px solid rgb(255 255 255 / 0.42);
		}
	}
	/* (a day's line: what the frame shows lies along its foot at the left, so the line is as short as its words and its
	   chart, and stands at the right) */
	.strip.short.day,
	:global(:root[data-e2-panel='r']) .strip.short.day {
		width: fit-content;
		margin-left: auto;
		grid-template-columns: auto auto;
	}
	:global(:root[data-e2-panel='r']) .strip.short.unlined svg {
		display: none;
	}
	:global(:root[data-e2-panel='r']) .strip.short.unlined {
		grid-template-columns: auto minmax(0, 1fr);
	}
	/* (a phone on its side has no room for a chart, so there the values stand at the right edge of every frame) */
	@media (max-height: 520px) and (orientation: landscape) {
		:global(:root[data-e2-panel='r']) .strip.short {
			grid-template-columns: auto minmax(0, 1fr);
		}
	}

	/* e — folded: the title, its first value under it, and a plus that turns to a minus; pressed, the value
	   folds away and the chart and the rows open under the title. */
	.fold,
	:global(:root[data-e2-panel]) .fold {
		width: 320px;
		padding: 0;
	}
	.bar {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 10px;
		grid-template-areas: 'what pm' 'kw .';
		column-gap: 14px;
		width: 100%;
		margin: 0;
		padding: 12px 16px 12px 18px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
	}
	.bar:focus-visible {
		outline: 1.5px solid #fff;
		outline-offset: -4px;
	}
	.bar .what {
		grid-area: what;
		margin: 0;
	}
	.kw {
		grid-area: kw;
		display: grid;
		grid-template-rows: 1fr;
		transition: grid-template-rows 0.34s var(--ease);
	}
	.shown .kw {
		grid-template-rows: 0fr;
	}
	.key {
		min-height: 0;
		overflow: hidden;
		padding-top: 5px;
		font-family: var(--mono);
		font-size: 14px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		transition: opacity 0.2s var(--ease);
	}
	.shown .key {
		opacity: 0;
	}
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* (whose value it is, where the title does not say: in the words' own typeface) */
	.whose {
		margin-right: 6px;
		font-family: var(--sans, inherit);
		font-weight: 400;
		color: rgb(255 255 255 / 0.8);
	}
	.pm {
		grid-area: pm;
		position: relative;
		align-self: start;
		width: 10px;
		height: 10px;
		margin-top: calc((1lh - 10px) / 2);
	}
	.pm::before,
	.pm::after {
		content: '';
		position: absolute;
		left: 0;
		top: 4.5px;
		width: 10px;
		height: 1px;
		background: rgb(255 255 255 / 0.8);
		transition: transform 0.28s var(--ease);
	}
	.pm::after {
		transform: rotate(90deg);
	}
	.shown .pm::after {
		transform: rotate(0deg);
	}
	.body {
		display: grid;
		grid-template-rows: 0fr;
		transition: grid-template-rows 0.34s var(--ease);
	}
	.shown .body {
		grid-template-rows: 1fr;
	}
	.in {
		min-height: 0;
		overflow: hidden;
	}
	.pad {
		padding: 2px 18px 15px;
	}
	@media (prefers-reduced-motion: reduce) {
		.body,
		.kw,
		.key,
		.pm::before,
		.pm::after {
			transition: none;
		}
	}
	@media (max-width: 900px) and (orientation: portrait) {
		.fold,
		:global(:root[data-e2-panel]) .fold {
			width: 100%;
		}
		.bar {
			padding: 11px 14px;
		}
		.pad {
			padding: 2px 14px 11px;
		}
	}
</style>
