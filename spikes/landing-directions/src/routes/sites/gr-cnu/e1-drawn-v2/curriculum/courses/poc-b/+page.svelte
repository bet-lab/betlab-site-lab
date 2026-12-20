<script lang="ts">
	// 교과목, one stage at a time. Across the top runs the way through the stages, the two majors as two
	// pencil lines that run apart through the foundation and the advanced stage, close up at the core and
	// go on as one to the capstone; each stop on it is a tab. The stage picked is opened below at the size
	// of a heading: what each major takes there, side by side, and what joins them.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { COURSES, STAGES, SYSTEM } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [eng, des] = SYSTEM.tracks;
	const rows = COURSES.rows;
	/** what is said of each row's stage: the stage's own line, the core's for the core */
	const says = [STAGES[0].line, STAGES[1].line, SYSTEM.core, STAGES[2].line];
	/** the two lines, together from the core on */
	const joined = (i: number) => i >= 2;

	let on = $state(0);
	let tabs = $state<HTMLButtonElement[]>([]);

	function key(e: KeyboardEvent, i: number) {
		const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : -2;
		if (next === -2) return;
		e.preventDefault();
		on = (next + rows.length) % rows.length;
		tabs[on]?.focus();
	}
</script>

<svelte:head>
	<title>교과목 — {SITE.name}</title>
	<meta name="description" content={COURSES.lead} />
</svelte:head>

<PageHead title={COURSES.title} lead={COURSES.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="table-head">
	<h2 class="rule-head" id="table-head">{COURSES.tableHead}</h2>

	<div class="way">
		<svg class="lines" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">
			<path d="M0 16 H180 C214 16 214 28 248 28 H316 C334 28 334 30 352 30 H400" />
			<path d="M0 44 H180 C214 44 214 32 248 32 H316 C334 32 334 30 352 30 H400" />
		</svg>
		<span class="lane l1" aria-hidden="true">{eng.side}</span>
		<span class="lane l2" aria-hidden="true">{des.side}</span>
		<div class="stops" role="tablist" aria-label="단계">
			{#each rows as r, i (r.stage)}
				<button
					bind:this={tabs[i]}
					role="tab"
					id="stage-tab-{i}"
					aria-selected={on === i}
					aria-controls="stage-panel-{i}"
					tabindex={on === i ? 0 : -1}
					class:on={on === i}
					onclick={() => (on = i)}
					onkeydown={(e) => key(e, i)}
				>
					<span class="marks" class:joined={joined(i)} class:one={i === 3} aria-hidden="true"><i></i><i></i></span>
					<span class="label"><span class="num">{i + 1}</span>{r.stage}</span>
				</button>
			{/each}
		</div>
	</div>

	{#each rows as r, i (r.stage)}
		<div class="panel" class:joined={joined(i)} role="tabpanel" id="stage-panel-{i}" aria-labelledby="stage-tab-{i}" hidden={on !== i}>
			<p class="says">{says[i]}</p>
			<div class="two">
				<div class="col">
					<span class="who"><span class="side">{eng.side}</span>{eng.name}</span>
					<p class="what">{r.eng}</p>
				</div>
				<div class="col">
					<span class="who"><span class="side">{des.side}</span>{des.name}</span>
					<p class="what">{r.des}</p>
				</div>
			</div>
		</div>
	{/each}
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
	/* the way through the stages: two lines over four stops */
	.way {
		position: relative;
		margin-top: clamp(36px, 4.4vw, 56px);
		padding-left: clamp(44px, 4vw, 64px);
	}
	.lines {
		position: absolute;
		left: clamp(44px, 4vw, 64px);
		right: 0;
		top: 0;
		width: calc(100% - clamp(44px, 4vw, 64px));
		height: 60px;
		overflow: visible;
	}
	.lines path {
		fill: none;
		stroke: var(--pencil);
		stroke-width: 1.5;
		vector-effect: non-scaling-stroke;
	}
	.lane {
		position: absolute;
		left: 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
		line-height: 1;
	}
	.l1 {
		top: 9px;
	}
	.l2 {
		top: 37px;
	}
	.stops {
		position: relative;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	button {
		appearance: none;
		background: none;
		border: 0;
		padding: 0 0 12px;
		margin: 0;
		font: inherit;
		color: var(--paper-ink-3);
		cursor: pointer;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
		position: relative;
	}
	button:hover,
	button.on {
		color: var(--paper-ink);
	}
	button:focus-visible {
		outline: 2px solid var(--lamp-deep);
		outline-offset: 2px;
	}
	/* the stop on the lines: a circle on each, one where they have closed up */
	.marks {
		position: relative;
		width: 14px;
		height: 60px;
	}
	.marks i {
		position: absolute;
		left: 2px;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		border: 1.5px solid var(--pencil);
		background: var(--paper);
		box-sizing: border-box;
	}
	.marks i:first-child {
		top: 11px;
	}
	.marks i:last-child {
		top: 39px;
	}
	.marks.joined i:first-child {
		top: 22px;
		height: 16px;
		border-radius: 5px;
	}
	.marks.joined i:last-child {
		display: none;
	}
	.marks.one i:first-child {
		top: 25px;
		height: 10px;
		border-radius: 50%;
	}
	button.on .marks i {
		background: var(--lamp-deep);
		border-color: var(--lamp-deep);
	}
	/* the stop's own rule, down from the lines to the name */
	button.on::after {
		content: '';
		position: absolute;
		left: calc(50% - 24px);
		right: calc(50% - 24px);
		bottom: 0;
		height: 2px;
		background: var(--lamp-deep);
	}
	.label {
		display: flex;
		gap: 8px;
		align-items: baseline;
		font-size: 18px;
		font-weight: var(--fw-ui);
		white-space: nowrap;
	}
	.label .num {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
	}

	/* the stage opened: what each major takes, at the size of a heading */
	.panel {
		margin-top: clamp(28px, 3.4vw, 44px);
		border-top: 1px solid var(--paper-ink);
		padding-top: clamp(28px, 3.4vw, 44px);
		min-height: 232px;
	}
	.says {
		color: var(--paper-ink-2);
		max-width: 34em;
	}
	.joined .says {
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
	}
	.two {
		margin-top: clamp(28px, 3.4vw, 44px);
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: clamp(32px, 5vw, 80px);
		position: relative;
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 4px 0 8px;
	}
	.col + .col {
		border-left: 1px solid var(--paper-rule);
		padding-left: clamp(32px, 5vw, 80px);
		margin-left: calc(-1 * clamp(32px, 5vw, 80px) / 2);
	}
	/* from the core on, the two are one: the rule between them becomes a sheet laid under both */
	.joined .two {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(24px, 3vw, 40px);
	}
	.who {
		display: flex;
		gap: 10px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-2);
	}
	.side {
		color: var(--lamp-deep);
	}
	.what {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
		max-width: 16em;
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

	@media (max-width: 760px) {
		.way {
			padding-left: 36px;
		}
		.lines {
			left: 36px;
			width: calc(100% - 36px);
		}
		.label {
			flex-direction: column;
			align-items: center;
			gap: 0;
			font-size: 15px;
		}
		.two {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 24px;
		}
		.col + .col {
			border-left: 0;
			margin-left: 0;
			padding-left: 0;
			border-top: 1px solid var(--paper-rule);
			padding-top: 20px;
		}
		.joined .two {
			padding: 20px;
		}
		.what {
			font-size: 22px;
		}
		.panel {
			min-height: 0;
		}
		.notes {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
