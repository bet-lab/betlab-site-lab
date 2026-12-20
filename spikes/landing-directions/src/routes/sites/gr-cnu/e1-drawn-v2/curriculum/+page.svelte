<script lang="ts">
	// 이수 체계: the two majors' ways through the stages, drawn as one plan. Each major keeps its own lane
	// through the foundation and the advanced stage, the core between the lanes is the part both take,
	// and the capstone at the end spans both lanes. Under it, what runs alongside: the work outside the
	// classes and the grants that follow the stages.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { STAGES, SYSTEM } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [eng, des] = SYSTEM.tracks;
</script>

<svelte:head>
	<title>이수 체계 — {SITE.name}</title>
	<meta name="description" content={SYSTEM.lead} />
</svelte:head>

<PageHead title={SYSTEM.title} lead={SYSTEM.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="path-head">
	<h2 class="rule-head" id="path-head">{SYSTEM.pathHead}</h2>
	<div class="plan">
		{#each STAGES as s, i (s.name)}
			<div class="stage s{i + 1}">
				<span class="n num">{i + 1}</span>
				<h3>{s.name}{#if s.also}<span class="also">{s.also}</span>{/if}</h3>
				<p>{s.line}</p>
			</div>
			{#if i < 2}
				<div class="cell a{i + 1}">
					<span class="who"><span class="sr">{eng.side},</span> {eng.name}</span>
					<p>{eng.cells[i]}</p>
				</div>
				{#if i === 1}
					<div class="core"><p>{SYSTEM.core}</p></div>
				{/if}
				<div class="cell b{i + 1}">
					<span class="who"><span class="sr">{des.side},</span> {des.name}</span>
					<p>{des.cells[i]}</p>
				</div>
			{:else}
				<div class="cap"><p>{SYSTEM.capstone}</p></div>
			{/if}
		{/each}
		<!-- the lanes' names on a wide screen; each cell names its major itself for a screen reader -->
		<div class="lane l1" aria-hidden="true"><span class="side">{eng.side}</span><span class="name">{eng.name}</span></div>
		<div class="lane l2" aria-hidden="true"><span class="side">{des.side}</span><span class="name">{des.name}</span></div>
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
	/* the plan: a column for the lanes' names, then the three stages; the core sits between the lanes
	   in the middle stage, the capstone spans both lanes in the last */
	.plan {
		margin-top: clamp(32px, 4vw, 48px);
		display: grid;
		grid-template-columns: minmax(150px, 0.8fr) repeat(3, minmax(0, 1fr));
		grid-template-areas:
			'.  s1 s2 s3'
			'l1 a1 a2 cap'
			'.  .  core cap'
			'l2 b1 b2 cap';
		column-gap: clamp(16px, 2vw, 32px);
	}
	.s1 { grid-area: s1; }
	.s2 { grid-area: s2; }
	.s3 { grid-area: s3; }
	.a1 { grid-area: a1; }
	.a2 { grid-area: a2; }
	.b1 { grid-area: b1; }
	.b2 { grid-area: b2; }
	.l1 { grid-area: l1; }
	.l2 { grid-area: l2; }
	.core { grid-area: core; }
	.cap { grid-area: cap; }

	.stage {
		padding-bottom: 24px;
	}
	.n {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.stage h3 {
		margin-top: 6px;
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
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
	}
	/* each lane is a pencil line across the stages it runs through */
	.lane,
	.cell {
		border-top: 1px solid var(--paper-ink);
		padding: 18px 0 22px;
	}
	.lane {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.side {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.lane .name {
		font-size: 18px;
		font-weight: var(--fw-item);
	}
	/* the major's name in each cell: read out on a wide screen, where the lane shows it, and shown on a narrow one */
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
	}
	/* the core and the capstone: sheets of tracing paper laid across the lanes */
	.core,
	.cap {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		box-sizing: border-box;
	}
	.core {
		margin: 0 0 22px;
		padding: 14px 18px;
	}
	.core p {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
	}
	.cap {
		display: flex;
		align-items: center;
		padding: clamp(20px, 2vw, 28px);
		margin-bottom: 22px;
		border-top: 1px solid var(--paper-ink);
	}
	.cap p {
		font-size: 18px;
		font-weight: var(--fw-ui);
		line-height: 1.6;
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

	/* on a narrow screen the plan reads stage by stage: each stage, then what each major takes in it */
	@media (max-width: 960px) {
		.plan {
			display: flex;
			flex-direction: column;
		}
		.lane {
			display: none;
		}
		.stage {
			padding: 28px 0 14px;
		}
		.s1 {
			padding-top: 0;
		}
		.cell {
			border-top-color: var(--paper-rule);
			padding: 14px 0 16px;
		}
		.cell .who {
			position: static;
			width: auto;
			height: auto;
			overflow: visible;
			clip-path: none;
			white-space: normal;
			display: block;
			margin-bottom: 4px;
		}
		.core {
			margin: 0 0 6px;
		}
		.cap {
			margin: 0;
		}
		.along {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}
</style>
