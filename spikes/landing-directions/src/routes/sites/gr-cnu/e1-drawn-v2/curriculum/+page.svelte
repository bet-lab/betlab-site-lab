<script lang="ts">
	import Flow from '#lib/gr-cnu/e1-drawn-v2/Flow.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { CURRICULUM, STORIES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { MONTHS, PROJECTS, TERM } from '#lib/gr-cnu/e1-drawn-v2/guide/term.js';
	import { SITE, own, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import '#lib/gr-cnu/e1-drawn-v2/guide/guide.css';

	const studyPaths: Record<string, readonly [string, string, string, string]> = {
		'section-first': [
			'벽체의 열저항 계산',
			'창턱 표면 온도 측정',
			'발코니 열교 차단 상세 설계',
			'단열안별 난방 부하 비교'
		],
		'library-light': [
			'일사와 복사열의 관계 이해',
			'창가와 실내 중앙의 온도 측정',
			'창 방향에 맞춰 차양 깊이 설계',
			'차양 적용 전후 냉방 부하 비교'
		],
		'clinic-penetration': [
			'환기와 열회수 원리 이해',
			'덕트 도면과 급·배기 풍량 대조',
			'열회수 환기장치 배치 계획',
			'환기 방식별 에너지 사용량 비교'
		],
		'roof-shade': [
			'일사량과 태양광 발전의 관계 이해',
			'옥상 실측으로 패널 설치 면적 산정',
			'옥상 패널 지지대 접합부 설계',
			'시간대별 발전량과 건물 전력 수요 비교'
		],
		'alley-water': [
			'포장 재료가 열을 저장하는 원리 이해',
			'그늘과 햇볕 아래 포장면 온도 측정',
			'골목 가로수와 포장 개선안 설계',
			'골목 개선안별 인접 건물 냉방 부하 비교'
		]
	};

	let field = $state(0);
	const project = $derived(PROJECTS[field]);
	const studyPath = $derived(studyPaths[project.story]);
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
		<a class="under" href="#fields">전공별 이수 경로</a>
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
					<th scope="row" class="num guide-anchor" id={'semester-' + row.month}>{row.month}</th>
					<td>{row.subject}<span>{row.format}</span></td>
					<td><span class="activity-key" aria-hidden="true">비교과</span>{row.activity}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<div class="guide-links">
		<a class="under" href={to('apply/') + '#guide'}>1학기 모집 요강</a>
	</div>
</section>

<section class="body guide-anchor" id="fields" aria-labelledby="fields-head">
	<h2 class="sec-title" id="fields-head">전공별 이수 경로</h2>
	<p class="guide-note">관심 분야를 골라 월별 학습 과제와 현장 프로젝트를 살펴보세요.</p>
	<div class="guide-split">
		<fieldset>
			<legend class="sr">관심 분야</legend>
			{#each PROJECTS as item, i (item.field)}
				<label>
					<input class="sr" type="radio" name="field" value={i} bind:group={field} />
					{item.field}
				</label>
			{/each}
		</fieldset>
		<div>
			<div class="study-path" id="study-path" aria-live="polite" aria-atomic="true">
				<h3>{project.field}</h3>
				<ol role="list">
					{#each MONTHS as row, i (row.month)}
						<li>
							<a class="num under" href={'#semester-' + row.month} aria-label={`${row.month} 교과 주제 ${row.subject}`}>{row.month}</a>
							<span>{studyPath[i]}</span>
						</li>
					{/each}
				</ol>
			</div>
			<figure>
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
	.activity-key {
		display: none;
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
		position: relative;
		display: flex;
		align-items: center;
		box-sizing: border-box;
		min-height: 44px;
		font-size: clamp(17px, 1.45vw, 21px);
		padding: 18px 12px;
		cursor: pointer;
		border-bottom: 1px solid var(--paper-rule);
	}
	label:hover {
		background: rgb(255 255 255 / 50%);
	}
	label:has(:checked) {
		background: var(--ground-2);
		color: var(--ink);
	}
	label:has(:focus-visible) {
		outline: 2px solid var(--lamp-deep);
		outline-offset: 3px;
	}
	.study-path {
		margin-bottom: clamp(28px, 4vw, 48px);
		word-break: keep-all;
	}
	.study-path h3 {
		margin: 0 0 16px;
	}
	.study-path ol {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 14px clamp(12px, 2vw, 24px);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.study-path li {
		border-top: 1px solid var(--paper-ink-3);
		font-weight: var(--fw-ui);
	}
	.study-path a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--lamp-deep);
		font-size: var(--fs-small);
	}
	.study-path span {
		display: block;
		line-height: 1.5;
		text-wrap: balance;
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
	@media (min-width: 1120px) {
		.study-path ol {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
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
	@media (max-width: 440px) {
		/* Keep the month in the first column and read each pair of classes together. */
		thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		tbody {
			display: block;
		}
		tbody tr {
			display: grid;
			grid-template-columns: 3em minmax(0, 1fr);
			row-gap: 6px;
			border-bottom: 1px solid var(--paper-rule);
			padding-block: 16px;
		}
		tbody th, tbody td {
			padding: 0;
			border: 0;
		}
		tbody th:first-child {
			width: auto;
			grid-row: span 2;
		}
		tbody td:last-child {
			font-size: var(--fs-small);
			color: var(--paper-ink-2);
		}
		.activity-key {
			display: inline;
			margin-right: 8px;
			color: var(--lamp-deep);
		}
	}
	@media (max-width: 360px) {
		.study-path ol { grid-template-columns: minmax(0, 1fr); gap: 0; }
		.study-path li { display: grid; grid-template-columns: 3em 1fr; align-items: center; }
	}
</style>
