<script lang="ts">
	// 교과목, as an open spread: the two majors face each other on the two pages, each headed by its
	// own work, and the stages are the tabs across the spine between them, so what each major takes at
	// a stage is read across the fold. The core lies across the spine as a strip both pages share; the
	// capstone is joined under both. The pages' feet say where this term's courses are announced and how
	// they count towards the grants.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { COURSES, INTRO, SYSTEM } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, own, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const [eng, des] = SYSTEM.tracks;
	/** the majors' lines, one clause to a line: broken after each comma, the last verb kept with its object */
	const clauses = (s: string) => s.replace(/ (\S+)$/, ' $1').split(/(?<=,) /);
	const [engLine, desLine] = INTRO.majors.map((m) => clauses(m.line));
	const model = POSTS.find((p) => p.id === 'a11')!;
	const board = POSTS.find((p) => p.id === 'a05')!;
	const kind = (stage: string) => (stage.includes('코어') ? 'core' : stage === '종합설계' ? 'cap' : '');
</script>

<svelte:head>
	<title>교과목 — {SITE.name}</title>
	<meta name="description" content={COURSES.lead} />
</svelte:head>

<PageHead title={COURSES.title} lead={COURSES.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="table-head">
	<h2 class="rule-head" id="table-head">{COURSES.tableHead}</h2>

	<div class="spread">
		<div class="row heads">
			<div class="page l">
				<figure><img src={own(model.photo)} alt={model.alt} loading="lazy" decoding="async" /></figure>
				<span class="side">{eng.side}</span>
				<h3>{eng.name}</h3>
				<p>{#each engLine as c, i (i)}<span class="ln">{c}</span>{#if i < engLine.length - 1}{" "}{/if}{/each}</p>
			</div>
			<div class="page r">
				<figure><img src={own(board.photo)} alt={board.alt} loading="lazy" decoding="async" /></figure>
				<span class="side">{des.side}</span>
				<h3>{des.name}</h3>
				<p>{#each desLine as c, i (i)}<span class="ln">{c}</span>{#if i < desLine.length - 1}{" "}{/if}{/each}</p>
			</div>
		</div>

		{#each COURSES.rows as r (r.stage)}
			<section class="row {kind(r.stage)}" aria-label={r.stage}>
				<h4 class="tab"><span>{r.stage}</span></h4>
				<p class="cell l"><span class="sr">{eng.name}: </span>{r.eng}</p>
				<p class="cell r"><span class="sr">{des.name}: </span>{r.des}</p>
				{#if kind(r.stage) === 'core'}<p class="note">{SYSTEM.core}</p>{/if}
			</section>
		{/each}

		<div class="row feet">
			<div class="page l">
				<h3>{COURSES.termHead}</h3>
				<p>{COURSES.termLine}</p>
				<a class="more under" href={to(COURSES.termLink.path)}>{COURSES.termLink.label}</a>
			</div>
			<div class="page r">
				<h3>{COURSES.countHead}</h3>
				<p>{COURSES.countLine}</p>
				<a class="more under" href={to(COURSES.countLink.path)}>{COURSES.countLink.label}</a>
			</div>
		</div>
	</div>
</section>

<style>
	/* the spread: two pages and the spine between them; every row is laid across all three */
	.spread {
		--spine: clamp(132px, 12vw, 176px);
		--inset: clamp(24px, 3.4vw, 56px);
		position: relative;
		margin-top: clamp(32px, 4vw, 48px);
		border: 1px solid var(--paper-rule);
		background:
			linear-gradient(90deg, rgb(29 34 40 / 0) calc(50% - 60px), rgb(29 34 40 / 0.07) 50%, rgb(29 34 40 / 0) calc(50% + 60px)),
			rgb(255 255 255 / 0.42);
	}
	/* the spine itself: one pencil line down the middle */
	.spread::before {
		content: '';
		position: absolute;
		top: 0;
		bottom: 0;
		left: 50%;
		border-left: 1px solid var(--paper-rule);
	}
	.row {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) var(--spine) minmax(0, 1fr);
		align-items: center;
	}
	.heads,
	.feet {
		align-items: start;
	}
	.heads .l,
	.feet .l,
	.row .cell.l {
		grid-column: 1;
	}
	.heads .r,
	.feet .r,
	.row .cell.r {
		grid-column: 3;
	}
	.page {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: var(--inset);
	}
	.page.l {
		align-items: flex-end;
		text-align: right;
	}
	.heads .page {
		padding-bottom: clamp(28px, 3vw, 40px);
	}
	figure {
		margin: 0 0 18px;
		width: 100%;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		background: var(--paper-rule);
	}
	figure img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		filter: saturate(0.9);
	}
	.side {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.heads h3 {
		font-size: var(--fs-head);
	}
	.heads p {
		margin-top: 4px;
		color: var(--paper-ink-2);
		max-width: 24em;
	}
	.heads .ln {
		display: block;
	}

	/* a stage's row: its name on a tab across the spine, what each major takes on its own page */
	.row:not(.heads, .feet) {
		border-top: 1px solid var(--paper-rule);
	}
	.tab {
		grid-column: 2;
		grid-row: 1;
		margin: 0;
		justify-self: center;
		position: relative;
		z-index: 1;
	}
	.tab span {
		display: block;
		padding: 8px 14px;
		background: var(--paper);
		border: 1px solid var(--paper-ink-3);
		font-size: 18px;
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		white-space: nowrap;
	}
	.cell {
		grid-row: 1;
		padding: clamp(22px, 2.4vw, 32px) var(--inset);
		font-size: 17px;
		font-weight: var(--fw-ui);
		line-height: 1.55;
	}
	.cell.l {
		text-align: right;
	}
	/* the core: a strip of tracing paper laid across both pages, its name under the tab */
	.core {
		background: rgb(255 255 255 / 0.55);
		border-bottom: 1px solid var(--paper-rule);
	}
	.core .tab span {
		border-color: var(--lamp-deep);
	}
	.note {
		grid-column: 1 / -1;
		grid-row: 2;
		justify-self: center;
		margin: -10px 0 20px;
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
	}
	/* the capstone: one site under both pages, drawn as one line joining them */
	.cap .cell {
		padding-bottom: clamp(30px, 3vw, 40px);
	}
	.cap::after {
		content: '';
		position: absolute;
		left: var(--inset);
		right: var(--inset);
		bottom: clamp(16px, 1.6vw, 22px);
		border-bottom: 1px solid var(--paper-ink);
	}
	.feet {
		border-top: 1px solid var(--paper-ink);
	}
	.feet .page {
		padding-top: clamp(26px, 3vw, 40px);
		gap: 8px;
	}
	.feet h3 {
		font-size: 20px;
	}
	.feet p {
		color: var(--paper-ink-2);
		max-width: 26em;
	}
	.feet .more {
		margin-top: 4px;
	}

	/* on a narrow screen the pages stay facing, narrower; each stage's tab crosses the spine above its row */
	@media (max-width: 760px) {
		.spread {
			--spine: 0px;
			--inset: 14px;
		}
		.row {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
		.heads .r,
		.feet .r,
		.row .cell.r {
			grid-column: 2;
		}
		.page.l {
			align-items: flex-start;
			text-align: left;
		}
		.cell.l {
			text-align: left;
		}
		.tab {
			grid-column: 1 / -1;
			grid-row: 1;
			margin-top: -18px;
		}
		.tab span {
			font-size: 16px;
			padding: 6px 12px;
		}
		.cell {
			grid-row: 2;
			padding: 14px var(--inset) 18px;
			font-size: 15px;
		}
		.row:not(.heads, .feet) {
			margin-top: 18px;
		}
		.note {
			grid-row: 3;
			margin: -6px 0 16px;
		}
		figure {
			aspect-ratio: 1;
			margin-bottom: 12px;
		}
		.heads h3 {
			font-size: 18px;
		}
		.heads p,
		.feet p {
			font-size: var(--fs-small);
		}
		.feet h3 {
			font-size: 17px;
		}
	}
</style>
