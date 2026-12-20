<script lang="ts">
	// 교과목, as a set of drawing sheets pinned up side by side, one sheet to a stage. Each sheet is cut
	// across by a pencil line: above it what the technical major takes, below it what the spatial one
	// takes. On the core's sheet the two halves are taken into one box, the core both majors share; on
	// the capstone's the line is gone and both are drawn inside one site's boundary. The title block at
	// the foot of each sheet names its stage. The hand draws the lines as the set comes up the screen.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { COURSES, SYSTEM } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { pencil } from '#lib/gr-cnu/e1-drawn-v2/poc/curriculum/pencil.js';

	const [eng, des] = SYSTEM.tracks;
	const rows = COURSES.rows;
	const kind = (stage: string) => (stage.includes('코어') ? 'core' : stage === '종합설계' ? 'cap' : 'two');
	/** the stage's name and, for the advanced stage's two sheets, which of its two parts */
	const named = (stage: string) => {
		const [name, part] = stage.split(' ');
		return { name, part };
	};
	/** when each sheet's hand starts, left to right */
	const at = (i: number) => (0.08 + i * 0.17).toFixed(2);
</script>

<svelte:head>
	<title>교과목 — {SITE.name}</title>
	<meta name="description" content={COURSES.lead} />
</svelte:head>

<PageHead title={COURSES.title} lead={COURSES.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="table-head">
	<h2 class="rule-head" id="table-head">{COURSES.tableHead}</h2>

	<ol class="set" use:pencil={{ from: 0.9, over: 0.7 }}>
		{#each rows as r, i (r.stage)}
			{@const k = kind(r.stage)}
			{@const n = named(r.stage)}
			<li class="sheet {k}">
				<div class="draw">
					{#if k === 'two'}
						<i class="cut" style="--at: {at(i)}" aria-hidden="true"></i>
					{:else}
						<svg class="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
							{#if k === 'core'}
								<path class="part-line" d="M7 50 H93" data-dash data-at={at(i)} data-len="0.16" />
								<path class="box" d="M4 5 H96 V96 H4 Z" data-dash data-at={(+at(i) + 0.04).toFixed(2)} data-len="0.2" />
							{:else}
								<path class="site" d="M5 6 L86 4 L96 14 L94 95 L6 96 Z" data-dash data-at={at(i)} data-len="0.2" />
							{/if}
						</svg>
					{/if}
					{#if k === 'core'}<p class="shared" data-at={(+at(i) + 0.14).toFixed(2)} data-len="0.12">{SYSTEM.core}</p>{/if}
					<div class="zone">
						<span class="who"><span class="side">{eng.side}</span>{eng.name}</span>
						<p>{r.eng}</p>
					</div>
					<div class="zone">
						<span class="who"><span class="side">{des.side}</span>{des.name}</span>
						<p>{r.des}</p>
					</div>
				</div>
				<div class="block">
					<span class="no num" aria-hidden="true">{i + 1}</span>
					<h3>
						{n.name}{#if n.part}<span class="part">{n.part}</span>{/if}
					</h3>
				</div>
			</li>
		{/each}
	</ol>
</section>

<section class="body notes" aria-label="과목 안내">
	<div>
		<h2 class="rule-head">{COURSES.termHead}</h2>
		<p>{COURSES.termLine}</p>
		<a class="more under" href={to(COURSES.termLink.path)}>{COURSES.termLink.label}</a>
	</div>
	<div>
		<h2 class="rule-head">{COURSES.countHead}</h2>
		<p>{COURSES.countLine}</p>
		<a class="more under" href={to(COURSES.countLink.path)}>{COURSES.countLink.label}</a>
	</div>
</section>

<style>
	/* the set: four sheets pinned in a row, each a little off true */
	.set {
		list-style: none;
		margin: clamp(36px, 4.4vw, 56px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(20px, 2vw, 32px);
		align-items: start;
	}
	.sheet {
		position: relative;
		display: flex;
		flex-direction: column;
		background: rgb(255 255 255 / 0.5);
		border: 1px solid var(--paper-rule);
		box-shadow: 0 1px 0 rgb(43 48 55 / 0.06), 0 10px 24px -18px rgb(43 48 55 / 0.35);
		padding: 12px;
	}
	.sheet:nth-child(1) {
		transform: rotate(-0.45deg);
	}
	.sheet:nth-child(2) {
		transform: rotate(0.35deg);
		margin-top: 18px;
	}
	.sheet:nth-child(3) {
		transform: rotate(-0.25deg);
		margin-top: 6px;
	}
	.sheet:nth-child(4) {
		transform: rotate(0.5deg);
		margin-top: 24px;
	}

	/* the drawing area: the border of the drawing, a faint drafting grid, the two halves */
	.draw {
		position: relative;
		flex: 1;
		min-height: clamp(340px, 30vw, 420px);
		display: grid;
		grid-template-rows: 1fr 1fr;
		border: 1px solid var(--pencil);
		background-image: radial-gradient(circle, rgb(43 48 55 / 0.16) 0.8px, transparent 1.2px);
		background-size: 16px 16px;
		background-position: 8px 8px;
	}
	.lines {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.lines path {
		fill: none;
		stroke: var(--pencil);
		stroke-width: 1.5;
		vector-effect: non-scaling-stroke;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	/* the pencil line across a sheet, drawn from its left edge as the hand gets to it */
	.cut {
		position: absolute;
		left: 0;
		right: 0;
		top: 50%;
		height: 1.5px;
		margin-top: -0.75px;
		background: var(--pencil);
		transform-origin: 0 50%;
		transform: scaleX(clamp(0, calc((var(--p, 1) - var(--at)) / 0.2), 1));
	}
	.lines .part-line {
		stroke-dasharray: 5 5;
		stroke-width: 1;
		stroke: var(--paper-ink-3);
	}
	.lines .box {
		stroke: var(--lamp-deep);
		stroke-width: 1.8;
	}
	/* a site's boundary is drawn the way a drawing draws one: a long dash and a short one */
	.lines .site {
		stroke-dasharray: 16 5 2 5;
		stroke-width: 1.5;
	}
	.zone {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: clamp(18px, 1.8vw, 24px) clamp(16px, 1.6vw, 22px);
	}
	.who {
		display: flex;
		flex-wrap: wrap;
		column-gap: 8px;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	.side {
		color: var(--lamp-deep);
	}
	.zone p {
		font-size: 18px;
		font-weight: var(--fw-ui);
		line-height: 1.5;
		word-break: keep-all;
		text-wrap: balance;
	}
	/* the core: the box both halves are taken into, named on its edge */
	.shared {
		position: absolute;
		z-index: 1;
		left: 4%;
		top: 5%;
		transform: translate(10px, -50%);
		max-width: calc(90% - 20px);
		padding: 0 8px;
		background: var(--paper);
		color: var(--lamp-deep);
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		line-height: 1.4;
		white-space: nowrap;
	}
	.core .zone:first-of-type {
		padding-top: clamp(30px, 2.8vw, 36px);
	}
	.cap .zone:first-of-type {
		padding-top: clamp(26px, 2.6vw, 34px);
	}
	/* inside the box and the site's boundary, the words keep clear of the line */
	.core .zone,
	.cap .zone {
		padding-inline: calc(6% + 12px) calc(6% + 8px);
	}
	.cap .zone:last-of-type {
		padding-bottom: clamp(28px, 2.8vw, 36px);
	}

	/* the title block at the sheet's foot: its number and the stage */
	.block {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: stretch;
		margin-top: 8px;
		border: 1px solid var(--pencil);
	}
	.no {
		display: grid;
		place-items: center;
		min-width: 48px;
		padding: 0 6px;
		border-right: 1px solid var(--pencil);
		font-size: 22px;
		color: var(--lamp-deep);
	}
	.block h3 {
		display: flex;
		align-items: baseline;
		gap: 10px;
		padding: 12px 14px 13px;
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.2;
	}
	.part {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		color: var(--paper-ink-2);
	}
	.core .part {
		color: var(--lamp-deep);
	}

	.notes {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 64px);
	}
	.notes p {
		margin-top: 16px;
		color: var(--paper-ink-2);
	}

	/* two to a row on a middling screen */
	@media (max-width: 1100px) {
		.set {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 36px;
		}
		.sheet:nth-child(3) {
			margin-top: 0;
		}
		.sheet:nth-child(4) {
			margin-top: 18px;
		}
		.draw {
			min-height: 340px;
		}
	}
	/* one under another on a phone */
	@media (max-width: 640px) {
		.set {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 28px;
		}
		.sheet:nth-child(n) {
			margin-top: 0;
		}
		.draw {
			min-height: 0;
		}
		.zone {
			padding-block: 18px 20px;
		}
		.two .zone {
			padding-inline: 16px;
		}
		.zone p {
			font-size: 17px;
		}
		.core .zone:first-of-type {
			padding-top: 30px;
		}
		.shared {
			white-space: normal;
		}
		.notes {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.cut {
			transform: none;
		}
	}
</style>
