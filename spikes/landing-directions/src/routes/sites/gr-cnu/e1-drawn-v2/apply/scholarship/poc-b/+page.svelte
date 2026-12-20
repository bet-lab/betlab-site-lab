<script lang="ts">
	// 장학 제도 as a gauge that fills: one bar for each stage, filled by pencil hatching as far as the
	// courses a stage asks for — the foundation, then the advanced courses, then the core and the work
	// outside the classes — with the lamp's mark where the grant is given. Under them, on a broken line of
	// its own, the reward that comes with each kind of work shown outside, apart from the stages.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { SCHOLARSHIP } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import Head from '#lib/gr-cnu/e1-drawn-v2/poc/apply/Head.svelte';
	import { inview } from '#lib/gr-cnu/e1-drawn-v2/poc/apply/draw.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	/** what each third of the gauge stands for: what the stage ending there adds */
	const THIRDS = ['기초 교과', '심화 교과', '심화 코어 · 비교과'];
</script>

<svelte:head>
	<title>장학 제도 — {SITE.name}</title>
	<meta name="description" content={SCHOLARSHIP.lead} />
</svelte:head>

<Head title={SCHOLARSHIP.title} lead={SCHOLARSHIP.lead} low />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="steps-head">
	<h2 class="rule-head" id="steps-head">{SCHOLARSHIP.stepsHead}</h2>
	<div class="chart" {@attach inview()}>
		<div class="scale" aria-hidden="true">
			<div class="thirds">
				{#each THIRDS as t (t)}<span>{t}</span>{/each}
			</div>
		</div>
		<ol class="rows">
			{#each SCHOLARSHIP.steps as s, i (s.name)}
				<li style:--k={i + 1}>
					<div class="say">
						<p class="at"><span class="num">{s.name}</span> · {s.at}</p>
						<p class="line">{s.line}</p>
					</div>
					<div class="gauge" aria-hidden="true">
						<span class="fill"></span>
						<span class="tick"><span>장학</span></span>
					</div>
				</li>
			{/each}
		</ol>

		<div class="apart">
			<div class="say">
				<p class="aside-label">단계와 별도로</p>
				<h2 class="at" id="bonus-head">{SCHOLARSHIP.bonusHead}</h2>
				<p class="line">{SCHOLARSHIP.bonusLine}</p>
			</div>
			<ul class="track" aria-labelledby="bonus-head">
				{#each SCHOLARSHIP.bonus as b, i (b)}
					<li style:--j={i}><span class="dot" aria-hidden="true"></span>{b}</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<section class="body rules-wrap" aria-labelledby="rules-head">
	<h2 class="sec-title" id="rules-head">{SCHOLARSHIP.rulesHead}</h2>
	<ol class="rules">
		{#each SCHOLARSHIP.rules as r, i (r)}
			<li><span class="num">{i + 1}</span><p>{r}</p></li>
		{/each}
	</ol>
</section>

<style>
	.chart {
		--say: minmax(0, 4fr);
		--bar: minmax(0, 8fr);
		--gap: clamp(24px, 4vw, 72px);
		margin-top: clamp(28px, 3.2vw, 44px);
	}
	/* the gauge's thirds, named once over the bars */
	.scale {
		display: grid;
		grid-template-columns: var(--say) var(--bar);
		column-gap: var(--gap);
	}
	.thirds {
		grid-column: 2;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		padding-bottom: 10px;
	}
	.thirds span {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		padding: 0 10px;
		border-left: 1px solid var(--paper-rule);
		line-height: 1.4;
	}
	.rows {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	.rows li,
	.apart {
		display: grid;
		grid-template-columns: var(--say) var(--bar);
		column-gap: var(--gap);
		align-items: center;
		padding: clamp(24px, 2.6vw, 36px) 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.rows li:last-child {
		border-bottom: 0;
	}
	.at {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
		color: var(--paper-ink);
	}
	.at .num {
		color: var(--lamp-deep);
	}
	.line {
		margin-top: 8px;
		color: var(--paper-ink-2);
		max-width: 26em;
	}

	/* the gauge: a pencil box in thirds, hatched as far as the stage reaches */
	.gauge {
		position: relative;
		height: 30px;
		border: 1px solid var(--paper-ink);
		background:
			linear-gradient(90deg, transparent calc(100% / 3 - 0.5px), var(--paper-rule) calc(100% / 3 - 0.5px) calc(100% / 3 + 0.5px), transparent calc(100% / 3 + 0.5px)),
			linear-gradient(90deg, transparent calc(200% / 3 - 0.5px), var(--paper-rule) calc(200% / 3 - 0.5px) calc(200% / 3 + 0.5px), transparent calc(200% / 3 + 0.5px)),
			rgb(255 255 255 / 0.42);
	}
	.fill {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		width: calc(var(--k) / 3 * 100%);
		background: repeating-linear-gradient(45deg, rgb(29 34 40 / 0.62) 0 1px, transparent 1px 6px);
		transition: width 900ms cubic-bezier(0.4, 0.1, 0.2, 1);
		transition-delay: calc(var(--k) * 160ms);
	}
	/* the lamp's mark where the grant is given, standing up through the box */
	.tick {
		position: absolute;
		top: -12px;
		bottom: -12px;
		left: calc(var(--k) / 3 * 100%);
		width: 2px;
		margin-left: -1px;
		background: var(--lamp-deep);
		transition: opacity 300ms ease;
		transition-delay: calc(900ms + var(--k) * 160ms);
	}
	.tick span {
		position: absolute;
		bottom: 100%;
		right: 8px;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		line-height: 1;
		white-space: nowrap;
		padding-bottom: 2px;
	}
	:global([data-armed]:not([data-in])) .fill {
		width: 0;
	}
	:global([data-armed]:not([data-in])) .tick {
		opacity: 0;
	}

	/* the reward, on a broken line of its own: a mark for each kind of work */
	.apart {
		margin-top: clamp(28px, 3vw, 44px);
		border-top: 1px solid var(--paper-ink-3);
	}
	.aside-label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		margin-bottom: 4px;
	}
	.track {
		list-style: none;
		margin: 0;
		padding: 0;
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.track::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 6px;
		border-top: 1px dashed var(--paper-ink-3);
	}
	.track li {
		position: relative;
		padding-top: 26px;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}
	.dot {
		position: absolute;
		left: 0;
		top: 0;
		width: 13px;
		height: 13px;
		border-radius: 50%;
		border: 1px solid var(--lamp-deep);
		background: var(--paper);
		box-sizing: border-box;
	}

	@media (prefers-reduced-motion: reduce) {
		.fill,
		.tick {
			transition: none;
		}
	}

	/* ── how the credits are counted ───────────────────────────────────────────────────────── */
	.rules {
		list-style: none;
		margin: clamp(20px, 2.4vw, 32px) 0 0;
		padding: 0;
		max-width: calc(var(--measure) + 6em);
		border-top: 1px solid var(--paper-ink-3);
	}
	.rules li {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr);
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.rules .num {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.rules p {
		color: var(--paper-ink-2);
	}

	@media (max-width: 860px) {
		.scale,
		.rows li,
		.apart {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 36px;
		}
		.scale {
			row-gap: 0;
		}
		.thirds {
			grid-column: 1;
		}
		.thirds span {
			font-size: var(--fs-tiny);
			padding: 0 6px;
		}
	}
	@media (max-width: 560px) {
		.track {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 20px;
		}
		.track::before {
			display: none;
		}
		.track li {
			border-top: 1px dashed var(--paper-ink-3);
			padding-top: 20px;
		}
		.dot {
			top: -7px;
		}
	}
</style>
