<script lang="ts">
	/** A preparation sheet for the round in the notices. No eligibility decisions or submissions. */
	import { tick } from 'svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { APPLY_PAGE } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { MONTHS, PROJECTS, TERM } from '#lib/gr-cnu/e1-drawn-v2/guide/term.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import '#lib/gr-cnu/e1-drawn-v2/guide/guide.css';

	const lead = `${TERM} 과정생 모집을 준비하고 있습니다. 지원에 필요한 내용을 살펴보고 나만의 준비표를 만드세요.`;
	const tasks = [
		'내 전공과 학적이 지원 자격에 맞는지 확인하기',
		'지원서에 적을 관심 분야와 학습 목표 정리하기',
		'지원서 양식과 추가 증빙 서류가 필요한지 확인하기',
		'접수 마감 시각과 제출 방법 확인하기'
	];

	let checked = $state<string[]>([]);
	let field = $state('');
	let activity = $state('');
	let attempted = $state(false);
	let reviewing = $state(false);
	let fieldInput = $state<HTMLSelectElement>();
	let activityInput = $state<HTMLSelectElement>();
	let stepTitle: HTMLHeadingElement;
	const project = $derived(PROJECTS.find((entry) => entry.field === field));
	const plan = $derived(MONTHS.find((entry) => entry.activity === activity));
	const remaining = $derived(tasks.length - checked.length);

	/** Leave the checklist optional. Focus the first missing choice or the newly visible step. */
	async function changeStep() {
		if (!reviewing) {
			attempted = true;
			if (!project || !plan) {
				await tick();
				(!project ? fieldInput : activityInput)?.focus();
				return;
			}
		}
		reviewing = !reviewing;
		await tick();
		stepTitle.focus({ preventScroll: true });
		stepTitle.scrollIntoView({ block: 'start' });
	}
</script>

<svelte:head>
	<title>지원 안내 — {SITE.name}</title>
	<meta name="description" content={lead} />
</svelte:head>

<PageHead title={APPLY_PAGE.title} {lead}>
	<div class="guide-links">
		<a class="under" href="#guide">모집 요강</a>
		<a class="under" href="#start">지원 준비 시작</a>
	</div>
</PageHead>

<div class="body admission">
	<section class="guide-anchor guide-split" id="guide" aria-labelledby="guide-head">
		<div>
			<p class="guide-tag">{TERM} · 접수 예정</p>
			<h2 class="sec-title" id="guide-head">과정생 모집 요강</h2>
			<a href={to('news/notices/2026-12-08-apply/')} class="more under">모집 공지 원문</a>
		</div>
		<dl>
			<div>
				<dt>접수 기간</dt>
				<dd><strong>2027년 1월 초 시작 · 1월 말 마감 예정</strong>
					<span>정확한 마감일과 시각은 접수 전 모집 공지에서 확인하세요.</span>
				</dd>
			</div>
			<div>
				<dt>지원 자격</dt>
				<dd>전공 제한이 있는지, 지원 시점에 어떤 학적이어야 하는지 확인하세요.
					<span>복수전공이나 휴학 중 지원이 가능한지는 사업단에 문의하세요.</span>
				</dd>
			</div>
			<div>
				<dt>제출 서류</dt>
				<dd>지원서에 담을 관심 분야와 학습 목표를 먼저 정리하세요.
					<span>지정 양식과 추가 증빙 서류는 모집 공지에서 확인하세요.</span>
				</dd>
			</div>
			<div>
				<dt>접수 방법</dt>
				<dd>접수 기간에 모집 공지에서 안내하는 제출처로 서류를 보내세요.
					<span>아래에서 준비표를 작성해도 지원서가 접수되지는 않습니다.</span>
				</dd>
			</div>
		</dl>
	</section>

	<section class="guide-anchor guide-split" id="start" aria-labelledby="start-head">
		<div>
			<p class="guide-tag">{TERM}</p>
			<h2 class="sec-title" id="start-head">지원 준비표</h2>
			<p class="guide-note screen">이 화면에서만 작성하며, 사업단에 전송되지 않습니다. 페이지를 떠나기 전에 인쇄하거나 PDF로 저장하세요.</p>
			<div class="guide-links">
				<a class="under" href={to('curriculum/') + '#semester'}>과목과 일정</a>
				<a class="under" href={to('about/') + '#contact'}>사업단 문의</a>
			</div>
		</div>
		<div class="guide-sheet">
			<h3 class="guide-anchor" tabindex="-1" bind:this={stepTitle}>
				{reviewing ? '2단계 · 지원 내용 검토' : '1단계 · 학습 계획 작성'}
			</h3>
			{#if reviewing && project && plan}
				<dl>
					<div><dt>관심 분야</dt><dd>{field}<span>{project.question}</span></dd></div>
					<div><dt>학습 목표</dt><dd>{project.work}</dd></div>
					<div><dt>희망 활동</dt><dd>{plan.month} · {activity}</dd></div>
				</dl>
			{:else}
				<div class="choice">
					<label for="field">관심 분야 (필수)</label>
					<select id="field" required bind:this={fieldInput} bind:value={field}
						aria-invalid={attempted && !project} aria-describedby={attempted && !project ? 'field-error' : undefined}>
						<option value="">분야 선택</option>
						{#each PROJECTS as item (item.field)}<option value={item.field}>{item.field}</option>{/each}
					</select>
					{#if attempted && !project}<p id="field-error" class="error">관심 분야를 선택하세요.</p>{/if}
					{#if project}<p class="guide-note">학습 목표 · {project.work}</p>{/if}
				</div>
				<div class="choice">
					<label for="activity">참여하고 싶은 비교과 활동 (필수)</label>
					<select id="activity" required bind:this={activityInput} bind:value={activity}
						aria-invalid={attempted && !plan} aria-describedby={attempted && !plan ? 'activity-error' : undefined}>
						<option value="">활동 선택</option>
						{#each MONTHS as item (item.month)}
							<option value={item.activity}>{item.month} · {item.activity}</option>
						{/each}
					</select>
					{#if attempted && !plan}<p id="activity-error" class="error">참여할 활동을 선택하세요.</p>{/if}
				</div>
			{/if}

			<h3 class="check-title">제출 전 확인 목록
				<span aria-live="polite">{checked.length} / {tasks.length} 확인</span>
			</h3>
			<ul>
				{#each tasks as task (task)}
					<li>
						<label>
							<input type="checkbox" value={task} bind:group={checked} disabled={reviewing} />
							<span class="print-mark" aria-hidden="true">{checked.includes(task) ? '☑' : '☐'}</span>
							{task}
						</label>
					</li>
				{/each}
			</ul>
			{#if reviewing}
				<p class="guide-note" role="status">
					{remaining ? `아직 확인할 항목이 ${remaining}개 남았습니다.` : '준비표의 모든 항목을 확인했습니다.'}
					실제 지원은 접수 기간에 별도로 진행하세요.
				</p>
			{/if}
			<div class="guide-actions">
				<button type="button" class:primary={!reviewing} onclick={changeStep}>
					{reviewing ? '수정하기' : '지원 내용 검토'}
				</button>
				<button type="button" class:primary={reviewing} onclick={() => window.print()}>준비표 인쇄</button>
			</div>
		</div>
	</section>
	<div class="guide-links">
		<a class="under" href={to('news/notices/') + '?kind=모집'}>모집 공지 전체 보기</a>
		<a class="under" href={to('faq/')}>자주 묻는 질문</a>
	</div>
</div>

<style>
	#start {
		margin-top: var(--gap-sec);
	}
	dl {
		border-top: 1px solid var(--paper-ink-3);
	}
	dl div {
		display: grid;
		grid-template-columns: 6em minmax(0, 1fr);
		gap: 16px;
		padding: 18px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	dt, strong, .choice label {
		font-weight: var(--fw-item);
	}
	dd span {
		display: block;
		margin-top: 4px;
		color: var(--paper-ink-2);
		font-size: var(--fs-menu);
	}
	h3 {
		font-size: clamp(18px, 2vw, 22px);
		font-weight: var(--fw-ui);
		margin-bottom: 24px;
	}
	.choice + .choice {
		margin-top: 20px;
	}
	.choice label {
		display: block;
		margin-bottom: 8px;
	}
	.error, select[aria-invalid='true'] {
		color: #903a22;
		border-color: currentColor;
	}
	.error {
		margin-top: 6px;
		font-size: var(--fs-menu);
	}
	.check-title {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
		flex-wrap: wrap;
		margin: 34px 0 16px;
	}
	.check-title span {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
	}
	ul {
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--paper-ink-3);
	}
	li label {
		display: flex;
		align-items: baseline;
		gap: 12px;
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	input {
		width: 17px;
		height: 17px;
		margin: 0;
		flex-shrink: 0;
		align-self: flex-start;
		margin-top: 4px;
	}
	li label:has(:disabled), li input:disabled {
		cursor: default;
	}
	.print-mark {
		display: none;
	}
	@media (max-width: 580px) {
		dl div {
			grid-template-columns: minmax(0, 1fr);
			gap: 4px;
		}
	}
	@media print {
		:global(.dr:has(.admission) > :not(main)),
		:global(.dr:has(.admission) main > :not(.admission)),
		.admission :is(.guide-links, .guide-actions, input, a, .error, .screen) {
			display: none;
		}
		:global(html:has(.admission)), :global(.dr:has(.admission)) {
			background: white;
			color: black;
		}
		.admission.body, .admission .guide-sheet {
			padding: 0;
			border: 0;
			font-size: 10pt;
		}
		.admission .guide-split {
			display: block;
		}
		#start, .guide-sheet, dl {
			margin-top: 14pt;
		}
		dl div {
			grid-template-columns: 6em minmax(0, 1fr);
		}
		dl div, li label {
			padding: 4pt 0;
			break-inside: avoid;
		}
		h3, .check-title, .guide-note {
			font-size: 11pt;
			margin: 6pt 0;
			max-width: none;
		}
		.admission .choice select {
			appearance: none;
			padding: 0;
			font-size: 10pt;
			border: 0;
		}
		.print-mark {
			display: inline;
		}
	}
</style>
