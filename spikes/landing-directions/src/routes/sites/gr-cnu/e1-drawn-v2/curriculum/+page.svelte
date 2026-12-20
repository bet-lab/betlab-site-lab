<script lang="ts">
	/** The same project links the discipline picker, its study image and the studio report. */
	import Flow from '#lib/gr-cnu/e1-drawn-v2/Flow.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { CURRICULUM, STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { MONTHS, PROJECTS, TERM } from '#lib/gr-cnu/e1-drawn-v2/guide/term.js';
	import { SITE, own, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import '#lib/gr-cnu/e1-drawn-v2/guide/guide.css';

	let field = $state(0);
	const project = $derived(PROJECTS[field]);
	const report = $derived(STORIES.find((story) => story.id === project.story));
</script>

<svelte:head>
	<title>교육과정 — {SITE.name}</title>
	<meta name="description" content={CURRICULUM.lead} />
</svelte:head>

<PageHead
	title={CURRICULUM.title}
	lead={CURRICULUM.lead}
	picture={{
		src: walk('d/k0.webp'),
		alt: '새벽 설계실 창에 붙인 트레이싱지 너머로 언덕 동네가 비치고, 책상 위 주황 스탠드 하나가 켜져 있다.',
		pos: '72% 50%'
	}}
>
	<div class="guide-links">
		<a class="under" href="#semester">1학기 과목과 일정</a>
		<a class="under" href="#fields">전공별 탐구 주제</a>
	</div>
</PageHead>

<section class="body" aria-labelledby="flow-head">
	<h2 class="sec-title" id="flow-head">{CURRICULUM.flowTitle}</h2>
	<div class="flow"><Flow /></div>
</section>

<section class="body guide-anchor" id="semester" aria-labelledby="semester-head">
	<p class="guide-tag">{TERM} 계획</p>
	<h2 class="sec-title" id="semester-head">과목과 비교과 일정</h2>
	<table>
		<thead>
			<tr><th scope="col">시기</th><th scope="col">교과 주제</th><th scope="col">비교과 활동</th></tr>
		</thead>
		<tbody>
			{#each MONTHS as row (row.month)}
				<tr>
					<th scope="row" class="num">{row.month}</th>
					<td>{row.subject}<span>{row.format}</span></td>
					<td>{row.activity}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="guide-note">개설 과목과 활동별 날짜는 학사 공지에서 확인하세요.</p>
	<div class="guide-links">
		<a class="under" href={to('news/notices/') + '?kind=학사'}>학사 공지 보기</a>
		<a class="under" href={to('apply/') + '#guide'}>1학기 모집 요강</a>
	</div>
</section>

<section class="body guide-anchor" id="fields" aria-labelledby="fields-head">
	<h2 class="sec-title" id="fields-head">전공별 탐구 주제</h2>
	<p class="guide-note">관심 분야를 고르면 현장에서 찾은 질문과 작업 과정을 볼 수 있습니다.</p>
	<div class="guide-split">
		<fieldset>
			<legend class="sr">관심 분야</legend>
			{#each PROJECTS as item, i (item.field)}
				<label>
					<input class="sr" type="radio" name="field" value={i} bind:group={field} />
					<span class="num" aria-hidden="true">0{i + 1}</span>{item.field}
				</label>
			{/each}
		</fieldset>
		<figure aria-live="polite" aria-atomic="true">
			{#if report}
				<img src={report.photo.from === 'walk' ? walk(report.photo.name) : own(report.photo.name)}
					alt={report.alt} loading="lazy" decoding="async" />
			{/if}
			<figcaption>
				<h3>{project.question}</h3>
				<p>{project.work}</p>
				{#if report}
					<a class="more under" href={to(`news/stories/${report.id}/`)}>{project.field} 작업 기록 읽기</a>
				{/if}
			</figcaption>
		</figure>
	</div>
</section>

<style>
	.flow, table, .guide-split {
		margin-top: clamp(28px, 4vw, 52px);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		text-align: left;
		table-layout: fixed;
		border-top: 1px solid var(--paper-ink);
	}
	th, td {
		border-bottom: 1px solid var(--paper-rule);
		padding: 20px 12px 20px 0;
		vertical-align: top;
		font-weight: var(--fw-ui);
	}
	thead th, td span {
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
	}
	thead th {
		padding-block: 12px;
		border-color: var(--paper-ink-3);
	}
	th:first-child {
		width: 15%;
	}
	tbody th {
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
	}
	td span {
		display: block;
		margin-top: 4px;
	}
	fieldset, figure {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	fieldset {
		border-top: 1px solid var(--paper-ink);
	}
	label {
		display: flex;
		align-items: baseline;
		gap: 20px;
		font-size: clamp(17px, 1.45vw, 21px);
		padding: 18px 12px;
		cursor: pointer;
		border-bottom: 1px solid var(--paper-rule);
	}
	label .num {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
	}
	label:hover {
		background: rgb(255 255 255 / 50%);
	}
	label:has(:checked) {
		background: var(--ground-2);
		color: var(--ink);
	}
	label:has(:checked) .num {
		color: var(--glow);
	}
	label:has(:focus-visible) {
		outline: 2px solid var(--lamp-deep);
		outline-offset: 3px;
	}
	img {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		object-fit: cover;
	}
	h3 {
		font-size: clamp(20px, 2vw, 26px);
		margin: 24px 0 10px;
	}
	figcaption p {
		color: var(--paper-ink-2);
	}
	@media (max-width: 820px) {
		fieldset {
			display: flex;
			flex-wrap: wrap;
			gap: 6px;
			border: 0;
		}
		label {
			font-size: var(--fs-small);
			padding: 10px 12px;
			border: 1px solid var(--paper-rule);
		}
		label .num {
			display: none;
		}
	}
	@media (max-width: 520px) {
		th, td {
			padding: 14px 8px 14px 0;
			line-height: 1.5;
		}
		td:last-child {
			padding-right: 0;
		}
	}
</style>
