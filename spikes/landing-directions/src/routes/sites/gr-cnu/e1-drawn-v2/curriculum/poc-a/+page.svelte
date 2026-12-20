<script lang="ts">
	// 이수 체계, drawn as two lines. Each major is a pencil line that runs through the foundation stage
	// under its own courses, dips into the core the two majors take together in the advanced stage, and
	// at the capstone the two lines meet and go on as one, drawing the outline of the one building both
	// majors work on. The lines are drawn by the hand as the page is scrolled to them, and stay drawn.
	// On a wide screen they run across, stage by stage in columns; on a narrow one they run down the
	// left edge beside each stage.
	import { onMount } from 'svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { STAGES, SYSTEM } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { pencil, rect, zig } from '#lib/gr-cnu/e1-drawn-v2/poc/curriculum/pencil.js';

	const [eng, des] = SYSTEM.tracks;

	type Ink = { d: string; at: number; len: number; dash?: boolean; heavy?: boolean };
	type Dot = { x: number; y: number; at: number };

	let map = $state<HTMLDivElement>();
	let inks = $state<Ink[]>([]);
	let dots = $state<Dot[]>([]);
	let size = $state({ w: 0, h: 0 });
	let laid = $state(0);

	const n = (v: number) => Math.round(v * 10) / 10;

	/** Lay the lines out again over the words as they now stand. */
	function layout() {
		const m = map;
		if (!m) return;
		const R = m.getBoundingClientRect();
		const of = (sel: string) => {
			const r = m.querySelector(sel)!.getBoundingClientRect();
			return { l: r.left - R.left, t: r.top - R.top, r: r.right - R.left, b: r.bottom - R.top, w: r.width, h: r.height };
		};
		const box = (name: string) => of(`[data-a="${name}"]`);
		const wide = matchMedia('(min-width: 961px)').matches;
		const out: Ink[] = [];
		const ring: Dot[] = [];
		const H = box('house');
		const core = box('core');
		const ym = core.t + core.h / 2;

		let hx: number, hg: number;
		if (wide) {
			const ax = of('[data-a="h1"] .bubble');
			const a = ['t1', 'a1', 'a2'].map(box);
			const b = ['t2', 'b1', 'b2'].map(box);
			const y1 = Math.max(...a.map((r) => r.b)) + 20;
			const y2 = Math.min(...b.map((r) => r.t)) - 20;
			hx = H.l + 30;
			hg = H.b - 8;
			const cl = core.l;
			const cr = core.r;
			// the stage lines of the drawing: from each stage's mark down the gap before its column
			for (const h of ['h1', 'h2', 'h3']) {
				const bubble = of(`[data-a="${h}"] .bubble`);
				const x = bubble.l + bubble.w / 2;
				out.push({ d: `M${n(x)} ${n(bubble.b + 4)} V${n(H.b + 6)}`, at: 0, len: 0.25, dash: true });
			}
			// into the core together, and on together into the one building
			const reach = (y: number, side: number) =>
				`M0 ${n(y)} H${n(cl - 70)} C${n(cl - 34)} ${n(y)} ${n(cl - 34)} ${n(ym + side)} ${n(cl)} ${n(ym + side)} H${n(cr)} C${n(cr + (hx - cr) * 0.55)} ${n(ym + side)} ${n(hx - 70)} ${n(hg)} ${n(hx)} ${n(hg)}`;
			out.push({ d: reach(y1, -7), at: 0.05, len: 0.6, heavy: true });
			out.push({ d: reach(y2, 7), at: 0.05, len: 0.6, heavy: true });
			const x0 = ax.l + ax.w / 2;
			ring.push({ x: x0, y: y1, at: 0.1 }, { x: x0, y: y2, at: 0.1 });
		} else {
			const x1 = 13;
			const x2 = 31;
			const xm = 22;
			const y0 = box('h1').t + 14;
			hx = H.l + 58;
			hg = H.b - 8;
			const top = core.t;
			const bot = core.b;
			out.push({
				d: `M${x1} ${n(y0)} V${n(top - 40)} C${x1} ${n(top - 18)} ${xm - 4} ${n(top - 20)} ${xm - 4} ${n(top + 2)} V${n(bot - 2)} C${xm - 4} ${n(bot + 20)} ${x1} ${n(bot + 18)} ${x1} ${n(bot + 40)} V${n(hg - 46)} C${x1} ${n(hg - 8)} ${x1 + 14} ${n(hg)} ${n(hx)} ${n(hg)}`,
				at: 0.02,
				len: 0.7,
				heavy: true
			});
			out.push({
				d: `M${x2} ${n(y0)} V${n(top - 40)} C${x2} ${n(top - 18)} ${xm + 4} ${n(top - 20)} ${xm + 4} ${n(top + 2)} V${n(bot - 2)} C${xm + 4} ${n(bot + 20)} ${x2} ${n(bot + 18)} ${x2} ${n(bot + 40)} V${n(hg - 40)} C${x2} ${n(hg - 10)} ${x2 + 10} ${n(hg)} ${n(hx)} ${n(hg)}`,
				at: 0.02,
				len: 0.7,
				heavy: true
			});
			for (const [name, x] of [['a1', x1], ['b1', x2], ['a2', x1], ['b2', x2]] as const) {
				const c = box(name);
				ring.push({ x, y: c.t + 13, at: (c.t / Math.max(1, R.height)) * 0.7 });
			}
		}

		// the one building at the end, drawn by the line the two have become
		const bw = Math.min(H.r - hx - (wide ? 34 : 26), wide ? 290 : 250);
		const top = H.t + (wide ? 34 : 40);
		const bh = hg - top;
		const floors = 4;
		const fh = bh / floors;
		out.push({ d: `M${n(hx)} ${n(hg)} V${n(top)} H${n(hx + bw)} V${n(hg)}`, at: 0.62, len: 0.16, heavy: true });
		out.push({ d: `M${n(hx - 16)} ${n(hg)} H${n(Math.min(H.r, hx + bw + 40))}`, at: 0.66, len: 0.12 });
		out.push({
			d: Array.from({ length: floors - 1 }, (_, k) => `M${n(hx)} ${n(top + fh * (k + 1))} H${n(hx + bw)}`).join(' '),
			at: 0.72,
			len: 0.1
		});
		const panes: string[] = [];
		for (let k = 0; k < floors; k++)
			for (let i = 0; i < 4; i++) panes.push(rect(hx + bw * (0.09 + 0.23 * i), top + fh * k + fh * 0.3, bw * 0.13, fh * 0.42));
		out.push({ d: panes.join(' '), at: 0.78, len: 0.12 });
		out.push({ d: zig(hx + bw + 7, top + 2, hx + bw + 7, hg - 2, 4, 9), at: 0.84, len: 0.1 });
		const roof = Array.from({ length: 3 }, (_, i) => {
			const x = hx + bw * (0.14 + 0.28 * i);
			return `M${n(x)} ${n(top - 3)} L${n(x + bw * 0.2)} ${n(top - 16)} M${n(x + bw * 0.2)} ${n(top - 16)} V${n(top)}`;
		});
		out.push({ d: roof.join(' '), at: 0.88, len: 0.08 });
		out.push({ d: `M${n(hx + bw * 0.05)} ${n(top - 30)} Q${n(hx + bw * 0.6)} ${n(top - 62)} ${n(hx + bw + 30)} ${n(top - 26)}`, at: 0.9, len: 0.1, dash: true });

		inks = out;
		dots = ring;
		size = { w: R.width, h: R.height };
		laid++;
	}

	onMount(() => {
		const watch = new ResizeObserver(() => layout());
		if (map) watch.observe(map);
		document.fonts?.ready.then(() => layout());
		return () => watch.disconnect();
	});
</script>

<svelte:head>
	<title>이수 체계 — {SITE.name}</title>
	<meta name="description" content={SYSTEM.lead} />
</svelte:head>

<PageHead title={SYSTEM.title} lead={SYSTEM.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="path-head">
	<h2 class="rule-head" id="path-head">{SYSTEM.pathHead}</h2>
	<div class="sheet">
		<div class="map" bind:this={map} use:pencil={{ from: 0.84, over: 0.9, key: laid }}>
			<svg class="ink" width={size.w} height={size.h} viewBox="0 0 {size.w} {size.h}" aria-hidden="true" focusable="false">
				{#each inks as k, i (i)}
					{#if k.dash}
						<path d={k.d} class="dash" data-at={k.at} data-len={k.len} data-dash="" />
					{:else}
						<path d={k.d} class:heavy={k.heavy} pathLength="1" data-at={k.at} data-len={k.len} />
					{/if}
				{/each}
				{#each dots as d, i (i)}
					<circle cx={d.x} cy={d.y} r="4.5" data-at={d.at} data-len="0.06" />
				{/each}
			</svg>

			<div class="track t1" data-a="t1" aria-hidden="true"><span class="side">{eng.side}</span><span class="name">{eng.name}</span></div>
			<div class="track t2" data-a="t2" aria-hidden="true"><span class="side">{des.side}</span><span class="name">{des.name}</span></div>

			{#each STAGES as s, i (s.name)}
				<div class="stage h{i + 1}" data-a="h{i + 1}">
					<span class="bubble num" aria-hidden="true">{i + 1}</span>
					<h3>{s.name}{#if s.also}<span class="also">{s.also}</span>{/if}</h3>
					<p>{s.line}</p>
				</div>
				{#if i < 2}
					<div class="cell a{i + 1}" data-a="a{i + 1}">
						<span class="who"><span class="sr">{eng.side},</span> {eng.name}</span>
						<p>{eng.cells[i]}</p>
					</div>
					{#if i === 1}
						<div class="core" data-a="core"><p>{SYSTEM.core}</p></div>
					{/if}
					<div class="cell b{i + 1}" data-a="b{i + 1}">
						<span class="who"><span class="sr">{des.side},</span> {des.name}</span>
						<p>{des.cells[i]}</p>
					</div>
				{:else}
					<div class="cap" data-a="cap"><p>{SYSTEM.capstone}</p></div>
					<div class="house" data-a="house" aria-hidden="true"></div>
				{/if}
			{/each}
		</div>
	</div>
</section>

<section class="body" aria-labelledby="along-head">
	<h2 class="rule-head" id="along-head">{SYSTEM.alongHead}</h2>
	<ul class="along">
		{#each SYSTEM.along as a (a.path)}
			<li>
				<a href={to(a.path)}>
					<h3>{a.name}</h3>
					<p>{a.line}</p>
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	/* the drawing lies on a sheet of tracing paper */
	.sheet {
		margin-top: clamp(32px, 4vw, 48px);
		--sheet-face: color-mix(in srgb, var(--paper), white 42%);
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(28px, 3.4vw, 52px) clamp(24px, 3.4vw, 52px) clamp(24px, 3vw, 40px);
	}
	.map {
		position: relative;
		display: grid;
		grid-template-columns: minmax(140px, 0.62fr) repeat(2, minmax(0, 1fr)) minmax(0, 1.25fr);
		grid-template-areas:
			'.  h1 h2 h3'
			't1 a1 a2 cap'
			'.  .  core house'
			't2 b1 b2 house';
		grid-template-rows: auto auto minmax(150px, auto) auto;
		--gap: clamp(28px, 2.8vw, 40px);
		column-gap: var(--gap);
	}
	.h1 { grid-area: h1; }
	.h2 { grid-area: h2; }
	.h3 { grid-area: h3; }
	.a1 { grid-area: a1; }
	.a2 { grid-area: a2; }
	.b1 { grid-area: b1; }
	.b2 { grid-area: b2; }
	.t1 { grid-area: t1; }
	.t2 { grid-area: t2; }
	.core { grid-area: core; }
	.cap { grid-area: cap; }
	.house { grid-area: house; min-height: 250px; }

	.ink {
		position: absolute;
		inset: 0;
		overflow: visible;
		pointer-events: none;
	}
	.ink path {
		fill: none;
		stroke: var(--pencil);
		stroke-width: 1.1;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1 1;
	}
	.ink path.heavy {
		stroke-width: 1.6;
	}
	.ink path.dash {
		stroke: var(--paper-ink-3);
		stroke-width: 1;
		stroke-dasharray: 3 6;
	}
	.ink circle {
		fill: var(--sheet-face);
		stroke: var(--pencil);
		stroke-width: 1.4;
	}

	/* each stage's mark: the numbered circle that heads a grid line of a drawing */
	.stage {
		position: relative;
		padding-bottom: 28px;
		z-index: 1;
	}
	.bubble {
		display: inline-grid;
		place-items: center;
		width: 30px;
		height: 30px;
		border: 1px solid var(--pencil);
		border-radius: 50%;
		background: var(--sheet-face);
		margin-left: calc(-1 * var(--gap) / 2 - 15px);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.stage h3 {
		margin-top: 14px;
		font-size: var(--fs-head);
	}
	.also {
		margin-left: 10px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		color: var(--paper-ink-3);
	}
	.stage p {
		margin-top: 8px;
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		line-height: 1.6;
		max-width: 22em;
	}
	.track {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.t1 {
		align-self: end;
		padding-bottom: 32px;
	}
	.t2 {
		align-self: start;
		padding-top: 32px;
	}
	.side {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.track .name {
		font-size: 18px;
		font-weight: var(--fw-item);
		line-height: 1.4;
	}
	.cell,
	.cap {
		position: relative;
		z-index: 1;
	}
	.a1,
	.a2,
	.cap {
		align-self: end;
		padding-bottom: 32px;
	}
	.b1,
	.b2 {
		padding-top: 32px;
	}
	.cell .who {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
		font-size: 13px;
		color: var(--paper-ink-3);
		font-weight: var(--fw-ui);
	}
	.cell p {
		font-size: 17px;
		font-weight: var(--fw-ui);
		line-height: 1.55;
		max-width: 15em;
	}
	.cap p {
		font-size: 18px;
		font-weight: var(--fw-ui);
		line-height: 1.6;
		max-width: 17em;
	}
	/* the core: a small sheet laid where the two lines run together */
	.core {
		position: relative;
		z-index: 1;
		align-self: center;
		justify-self: center;
		background: var(--paper);
		border: 1px solid var(--paper-rule);
		padding: 10px 16px;
	}
	.core p {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
		white-space: nowrap;
	}

	.along {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 64px);
	}
	.along a {
		display: block;
		padding: clamp(20px, 2vw, 28px) 0;
		text-decoration: none;
		border-bottom: 1px solid var(--paper-rule);
	}
	.along h3 {
		font-size: 20px;
		text-decoration: underline 1px transparent;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 160ms ease;
	}
	.along a:is(:hover, :focus-visible) h3 {
		text-decoration-color: var(--lamp-deep);
	}
	.along p {
		margin-top: 8px;
		color: var(--paper-ink-2);
	}

	/* on a narrow screen the lines run down the left edge: each stage's mark sits on them, and each
	   major's courses sit beside its own line */
	@media (max-width: 960px) {
		.sheet {
			padding: 28px 20px 24px 16px;
		}
		.map {
			display: flex;
			flex-direction: column;
			padding-left: 50px;
		}
		.track {
			display: none;
		}
		.stage {
			padding: 30px 0 10px;
		}
		.h1 {
			padding-top: 0;
		}
		.bubble {
			position: absolute;
			left: -57px;
			margin-left: 0;
			top: 0;
			width: 28px;
			height: 28px;
		}
		.h1 .bubble {
			top: -2px;
		}
		.stage:not(.h1) .bubble {
			top: 28px;
		}
		.stage h3 {
			margin-top: 0;
		}
		.a1,
		.a2,
		.b1,
		.b2,
		.cap {
			padding: 12px 0 10px;
			align-self: stretch;
		}
		.cell .who {
			position: static;
			width: auto;
			height: auto;
			overflow: visible;
			clip-path: none;
			white-space: normal;
			display: block;
			margin-bottom: 2px;
		}
		.cell p,
		.cap p {
			font-size: 16px;
			max-width: none;
		}
		.core {
			align-self: stretch;
			justify-self: auto;
			margin: 4px 0 4px;
		}
		.core p {
			white-space: normal;
		}
		.house {
			min-height: 230px;
			margin-left: -50px;
		}
		.along {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}
</style>
