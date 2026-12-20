<script lang="ts">
	// 교과목: what each stage's courses cover, for each major, as one table; then where this term's
	// courses are announced and how the courses count towards the grants.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { COURSES, SYSTEM } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [eng, des] = SYSTEM.tracks;
</script>

<svelte:head>
	<title>교과목 — {SITE.name}</title>
	<meta name="description" content={COURSES.lead} />
</svelte:head>

<PageHead title={COURSES.title} lead={COURSES.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="table-head">
	<h2 class="rule-head" id="table-head">{COURSES.tableHead}</h2>
	<!-- a table on a wide screen; on a narrow one the same rows as one list per stage, each naming its
	     majors. Only one of the two is ever shown, so a screen reader meets the rows once. -->
	<table>
		<thead>
			<tr>
				<th scope="col"><span class="sr">단계</span></th>
				<th scope="col"><span class="side">{eng.side}</span>{eng.name}</th>
				<th scope="col"><span class="side">{des.side}</span>{des.name}</th>
			</tr>
		</thead>
		<tbody>
			{#each COURSES.rows as r (r.stage)}
				<tr>
					<th scope="row">{r.stage}</th>
					<td>{r.eng}</td>
					<td>{r.des}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<div class="stages">
		{#each COURSES.rows as r (r.stage)}
			<section>
				<h3>{r.stage}</h3>
				<dl>
					<dt>{eng.name}</dt>
					<dd>{r.eng}</dd>
					<dt>{des.name}</dt>
					<dd>{r.des}</dd>
				</dl>
			</section>
		{/each}
	</div>
</section>

<section class="body sheets" aria-label="과목 안내">
	<div class="sheet">
		<h2 class="sec-title">{COURSES.termHead}</h2>
		<p>{COURSES.termLine}</p>
		<a class="more under" href={to(COURSES.termLink.path)}>{COURSES.termLink.label}</a>
	</div>
	<div class="sheet">
		<h2 class="sec-title">{COURSES.countHead}</h2>
		<p>{COURSES.countLine}</p>
		<a class="more under" href={to(COURSES.countLink.path)}>{COURSES.countLink.label}</a>
	</div>
</section>

<style>
	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
	}
	thead th {
		text-align: left;
		vertical-align: bottom;
		padding: 0 clamp(12px, 2vw, 32px) 14px 0;
		font-size: 18px;
		font-weight: var(--fw-item);
		border-bottom: 1px solid var(--paper-ink);
	}
	thead th:first-child {
		width: 22%;
	}
	.side {
		display: block;
		margin-bottom: 4px;
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	tbody th,
	td {
		text-align: left;
		vertical-align: top;
		padding: clamp(18px, 2vw, 26px) clamp(12px, 2vw, 32px) clamp(18px, 2vw, 26px) 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	tbody th {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	td,
	.stages dd {
		font-size: 17px;
		font-weight: var(--fw-ui);
		line-height: 1.55;
		word-break: keep-all;
	}
	.stages {
		display: none;
	}
	.stages section {
		padding: 20px 0 8px;
		border-bottom: 1px solid var(--paper-rule);
	}
	.stages h3 {
		padding-bottom: 12px;
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.stages dl {
		margin: 0;
	}
	.stages dt {
		margin-bottom: 2px;
		font-size: 13px;
		font-weight: var(--fw-body);
		color: var(--paper-ink-3);
	}
	.stages dd {
		margin: 0;
		padding-bottom: 12px;
	}
	.sheets {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	/* a sheet of tracing paper laid on the page: a lighter sheet, an even pencil edge */
	.sheet {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(28px, 4vw, 48px);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}
	.sheet p {
		color: var(--paper-ink-2);
	}
	/* on a narrow screen each stage is a block: its name, then what each major takes in it */
	@media (max-width: 760px) {
		table {
			display: none;
		}
		.stages {
			display: block;
		}
		.sheets {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
