<script lang="ts">
	// 함께하는 기관: the school drawn small in the middle of the dusk ground, rings of chalk around it the
	// way a site plan marks the ground about a building, and the four kinds of place set around it on
	// the rings — told by kind, so no place is named. The ways are then read on the paper, one to a row.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Pencil from '#lib/gr-cnu/e1-drawn-v2/poc/about/Pencil.svelte';
	import { AROUND, bind, sentences } from '#lib/gr-cnu/e1-drawn-v2/poc/about/copy.js';
	import { PARTNERS } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const W = 1200;
	const H = 540;
	const C: [number, number] = [606, 276];
	const f = (n: number) => n.toFixed(1);

	const kinds = AROUND.map((a) => ({ ...a, line: PARTNERS.kinds.find((k) => k.name === a.kind)!.line }));

	/** a ring drawn freehand: a circle that wavers a little and overruns where it began */
	function ring(r: number, seed: number) {
		const n = 144;
		let d = '';
		for (let i = 0; i <= n + 5; i++) {
			const a = (i / n) * Math.PI * 2 + seed;
			const k = 1 + 0.01 * Math.sin((i / n) * Math.PI * 4 + seed * 3) + (i > n ? ((i - n) / 5) * 0.03 : 0);
			d += `${i ? ' L' : 'M'}${f(C[0] + Math.cos(a) * r * k)} ${f(C[1] + Math.sin(a) * r * 0.82 * k)}`;
		}
		return d;
	}
	/** a way from the school out to a place: a line that bends once, softly */
	function way([x, y]: [number, number], bend: number) {
		const mx = (C[0] + x) / 2 + (y - C[1]) * bend;
		const my = (C[1] + y) / 2 - (x - C[0]) * bend;
		return `M${C[0]} ${C[1]} Q${f(mx)} ${f(my)} ${x} ${y}`;
	}
	const rings = [ring(118, 0.4), ring(214, 1.9), ring(316, 3.1)];
	const ways = kinds.map((k, i) => way(k.at, i % 2 ? 0.12 : -0.1));
	/** the ground about the school: a few long strokes like the roads of a site plan */
	const roads = ['M40 430 C 260 396, 420 340, 606 306 S 980 250, 1170 210', 'M300 26 C 350 150, 420 250, 520 330 S 640 470, 676 524'];
	const marks = kinds.map(({ at: [x, y] }) => `M${x - 7} ${y - 7} L${x + 7} ${y + 7} M${x + 7} ${y - 7} L${x - 7} ${y + 7}`).join(' ');
</script>

<svelte:head>
	<title>함께하는 기관 — {SITE.name}</title>
	<meta name="description" content={PARTNERS.lead} />
</svelte:head>

<div class="head">
	<div class="frame">
		<div class="top">
			<div>
				<p class="crumb">소개</p>
				<h1>함께하는 기관</h1>
				<Pencil />
			</div>
			<p class="lead">{#each sentences(PARTNERS.lead) as s, i (i)}<span class="s">{s}</span>{' '}{/each}</p>
		</div>

		<section class="plan" aria-labelledby="kinds-head">
			<h2 class="sr" id="kinds-head">{PARTNERS.kindsHead}</h2>
			<div class="art">
				<svg viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false">
					<g class="faint">
						{#each roads as d, i (i)}<path {d} />{/each}
					</g>
					<g class="rings">
						{#each rings as d, i (i)}<path {d} />{/each}
					</g>
					<g class="ways">
						{#each ways as d, i (i)}<path {d} />{/each}
					</g>
					<path class="marks" d={marks} />
					<rect class="school" x={C[0] - 9} y={C[1] - 9} width="18" height="18" />
					<g class="digits">
						{#each kinds as k, i (k.kind)}
							<text x={k.at[0] + (k.side === 'l' ? -18 : 18)} y={k.at[1] + 9} text-anchor={k.side === 'l' ? 'end' : 'start'}>{i + 1}</text>
						{/each}
						<text class="name" x={C[0]} y={C[1] + 50} text-anchor="middle">{SITE.house}</text>
					</g>
				</svg>
				<p class="house" style:left="{(C[0] / W) * 100}%" style:top="{(C[1] / H) * 100}%">{SITE.house}</p>
				<ol class="kinds">
					{#each kinds as k, i (k.kind)}
						<li class={k.side} style:left="{(k.at[0] / W) * 100}%" style:top="{(k.at[1] / H) * 100}%">
							<span class="n num">{i + 1}</span>
							<h3><span class="on">{bind(k.kind)}</span></h3>
							<p><span class="on">{k.line}</span></p>
						</li>
					{/each}
				</ol>
			</div>
		</section>
	</div>
</div>

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="ways-head">
	<h2 class="rule-head" id="ways-head">{PARTNERS.waysHead}</h2>
	<ol class="ways-list">
		{#each PARTNERS.ways as w, i (w.name)}
			<li>
				<span class="n num">{i + 1}</span>
				<h3>{w.name}</h3>
				<p>{w.line}</p>
			</li>
		{/each}
	</ol>
</section>

<style>
	.head {
		background: var(--ground);
		color: var(--ink);
		overflow: hidden;
	}
	.frame {
		box-sizing: border-box;
		max-width: var(--max);
		margin-inline: auto;
		padding: calc(var(--head-h) + clamp(40px, 4.4vw, 64px)) var(--pad) clamp(40px, 4vw, 64px);
	}
	.top {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(20px, 4vw, 64px);
		align-items: end;
	}
	.crumb {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		margin-bottom: 12px;
	}
	h1 {
		font-size: var(--fs-hero);
	}
	.top :global(.pa-pencil) {
		margin-top: 18px;
	}
	.lead {
		color: var(--ink-2);
	}
	.s {
		display: block;
	}

	/* the plan: chalk on the dusk ground */
	.plan {
		margin-top: clamp(8px, 2vw, 24px);
	}
	.art {
		position: relative;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: visible;
	}
	path,
	rect {
		fill: none;
		stroke: #ece5d6;
		stroke-linecap: round;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}
	.faint path {
		stroke-opacity: 0.1;
		stroke-width: 1;
	}
	.rings path {
		stroke-opacity: 0.4;
		stroke-width: 1;
		stroke-dasharray: 5 7;
	}
	.ways path {
		stroke-opacity: 0.62;
		stroke-width: 1.2;
	}
	.marks {
		stroke: var(--glow);
		stroke-width: 1.6;
	}
	.school {
		stroke: var(--glow);
		stroke-width: 1.6;
		fill: var(--ground);
	}
	/* the marks' numbers drawn on the plan: only where the words come out under it */
	.digits {
		display: none;
	}
	.digits text {
		fill: var(--glow);
		font-size: 30px;
		font-weight: var(--fw-item);
		font-family: var(--font);
	}
	.digits text.name {
		fill: var(--ink);
		font-size: 26px;
		font-weight: var(--fw-ui);
	}
	.house {
		position: absolute;
		transform: translate(-50%, 18px);
		padding: 2px 8px;
		background: var(--ground);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink);
		white-space: nowrap;
	}
	.kinds {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.kinds li {
		position: absolute;
		width: min(260px, 24vw);
		transform: translateY(-12px);
	}
	.kinds li.l {
		margin-left: calc(-1 * min(260px, 24vw) - 22px);
		text-align: right;
	}
	.kinds li.r {
		margin-left: 22px;
	}
	.kinds .n {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--glow);
	}
	.kinds h3 {
		margin-top: 2px;
		font-size: 18px;
		font-weight: var(--fw-item);
		letter-spacing: 0;
	}
	.kinds p {
		margin-top: 4px;
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	/* the words sit on the ground, so the chalk passes behind them rather than through them */
	.kinds .on {
		background: var(--ground);
		padding: 1px 4px;
		margin: 0 -4px;
		-webkit-box-decoration-break: clone;
		box-decoration-break: clone;
	}

	.ways-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.ways-list li {
		display: grid;
		grid-template-columns: 3em minmax(0, 5fr) minmax(0, 7fr);
		gap: 6px clamp(16px, 3vw, 48px);
		align-items: baseline;
		padding: clamp(20px, 2.2vw, 30px) 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.ways-list .n {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
	}
	.ways-list h3 {
		font-size: var(--fs-head);
	}
	.ways-list p {
		color: var(--paper-ink-2);
	}

	/* narrower: the plan keeps its rings and marks; the kinds of place come out under it, numbered */
	@media (max-width: 960px) {
		.top {
			grid-template-columns: minmax(0, 1fr);
		}
		.art {
			margin-inline: calc(-1 * var(--pad));
		}
		.digits {
			display: inline;
		}
		.house {
			display: none;
		}
		.kinds .on {
			background: none;
			padding: 0;
			margin: 0;
		}
		.kinds {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 20px clamp(20px, 4vw, 40px);
			margin: 8px var(--pad) 0;
		}
		.kinds li,
		.kinds li.l,
		.kinds li.r {
			position: static;
			width: auto;
			margin: 0;
			transform: none;
			text-align: left;
			padding-top: 12px;
			border-top: 1px solid var(--rule);
		}
	}
	@media (max-width: 720px) {
		.s {
			display: inline;
		}
		.art svg {
			width: 150%;
			margin-left: -25%;
		}
		.kinds {
			grid-template-columns: minmax(0, 1fr);
		}
		.ways-list li {
			grid-template-columns: 2em minmax(0, 1fr);
		}
		.ways-list li p {
			grid-column: 2;
		}
	}
</style>
