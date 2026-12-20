<script lang="ts">
	/** A private study plan for this round. No eligibility decisions or submissions. */
	import { onMount, tick } from 'svelte';
	import { download, round, tasks } from '#lib/gr-cnu/e1-drawn-v2/guide/admissions.js';
	import { restoreConfirmation, saveConfirmation, undoConfirmation } from '#lib/gr-cnu/e1-drawn-v2/guide/confirmation.js';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { APPLY_PAGE } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { MONTHS, PROJECTS, TERM } from '#lib/gr-cnu/e1-drawn-v2/guide/term.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import '#lib/gr-cnu/e1-drawn-v2/guide/guide.css';

	const lead = `${TERM} 과정생 모집 대상은 ${round.audience}입니다. 마감은 ${round.closes}입니다.`;

	let checked = $state<string[]>([]);
	let field = $state('');
	let subject = $state('');
	let activity = $state('');
	let attempted = $state(false);
	let step = $state<'edit' | 'review' | 'saved' | 'temporary'>('edit');
	let undoFailed = $state(false);
	let receipt = $state(0);
	let filingFailed = $state(false);
	let fieldInput = $state<HTMLSelectElement>();
	let subjectInput = $state<HTMLSelectElement>();
	let activityInput = $state<HTMLSelectElement>();
	let stepTitle: HTMLHeadingElement;
	const project = $derived(PROJECTS.find((entry) => entry.field === field));
	const course = $derived(MONTHS.find((entry) => entry.subject === subject));
	const plan = $derived(MONTHS.find((entry) => entry.activity === activity));
	const remaining = $derived(tasks.length - checked.length);

	onMount(() => {
		const saved = restoreConfirmation();
		if (saved) {
			({ field, subject, activity, checked, receipt } = saved);
			step = 'saved';
		}
	});

	/** Announce each new view and keep its heading below the fixed navigation. */
	async function focusStep() {
		await tick();
		stepTitle.focus({ preventScroll: true });
		stepTitle.scrollIntoView({ block: 'start' });
	}

	/** The self-checks are optional. Focus the first missing study choice. */
	async function review() {
		attempted = true;
		if (!project || !course || !plan) {
			await tick();
			const missing = !project ? fieldInput : !course ? subjectInput : activityInput;
			missing?.focus({ preventScroll: true });
			missing?.scrollIntoView({ block: 'center' });
			return;
		}
		step = 'review';
		await focusStep();
	}

	/** Only an explicit confirmation of the displayed plan can save it. */
	async function confirmPlan() {
		if (step !== 'review' || !project || !course || !plan) return;
		step = saveConfirmation(field, subject, activity, checked) ? 'saved' : 'temporary';
		await focusStep();
	}

	/** An entry in the visitor's own tab, never a receipt from the university. */
	async function record() {
		if (step !== 'saved' || receipt) return;
		const now = Date.now();
		filingFailed = !saveConfirmation(field, subject, activity, checked, now);
		if (filingFailed) return;
		receipt = now;
		await focusStep();
	}

	/** Withdraw the saved copy first, keeping every choice editable in the current view. */
	async function edit() {
		undoFailed = step === 'saved' && !undoConfirmation();
		if (undoFailed) return;
		receipt = 0;
		filingFailed = false;
		step = 'edit';
		await focusStep();
	}
</script>

<svelte:head>
	<title>지원 안내 — {SITE.name}</title>
	<meta name="description" content={lead} />
</svelte:head>

<PageHead title={APPLY_PAGE.title} {lead}>
	<div class="guide-links">
		<a class="under" href="#guide">모집 요강</a>
		<a class="under" href="#start">{receipt ? '내 접수 내역' : step === 'saved' ? '저장한 지원서' : '지원서 작성'}</a>
	</div>
</PageHead>

<div class="body admission">
	<section class="guide-anchor guide-split" id="guide" aria-labelledby="guide-head">
		<div>
			<p class="guide-tag">{TERM} · {round.status}</p>
			<h2 class="sec-title" id="guide-head">과정생 모집 요강</h2>
			<div class="guide-links screen">
				<a class="under" href={download.href} download={download.name}>모집 요강 다운로드 (TXT)</a>
				<a class="under" href={to('news/notices/2026-12-08-apply/')}>모집 공지 원문</a>
			</div>
		</div>
		<dl>
			<div><dt>접수 시작</dt><dd>{round.opens}</dd></div>
			<div><dt>접수 마감</dt><dd><strong>{round.closes}</strong></dd></div>
			<div><dt>모집 대상</dt><dd>{round.audience}<span>{round.eligibility}</span></dd></div>
			<div><dt>제출 방법</dt><dd>{round.filing}</dd></div>
		</dl>
	</section>

	<section class="guide-anchor guide-split" id="start" aria-labelledby="start-head">
		<div>
			<p class="guide-tag">{TERM} · {round.status}</p>
			<h2 class="sec-title" id="start-head">과정생 지원서</h2>
			<p class="guide-note">마감은 {round.closes}입니다. 지원서를 이 탭에 저장해도 사업단에는 별도로 제출해야 합니다.</p>
		</div>
		<div class="guide-sheet">
			<h3 class="guide-anchor" tabindex="-1" bind:this={stepTitle}>
				{#if step === 'edit'}학습 계획 작성
				{:else if step === 'review'}지원 내용 검토
				{:else if receipt}내 접수 내역
				{:else if step === 'saved'}지원서 저장 확인
				{:else}지원 내용 확인{/if}
			</h3>
			{#if receipt}
				<p class="confirmation" role="status">이 탭의 접수 내역에 추가했습니다. 사업단에 제출되지 않았습니다.</p>
			{:else if step === 'saved' || step === 'temporary'}
				<p class="confirmation" role="status">
					{step === 'saved' ? '지원서는 이 탭에만 저장되었으며 사업단에 제출되지 않았습니다.' : '이 탭에서 저장이 차단되어 화면을 떠나거나 새로고침하면 내용이 사라집니다. 사업단에 제출되지 않았습니다.'}
				</p>
			{/if}
			{#if step !== 'edit' && project && course && plan}
				<dl>
					{#if receipt}
						<div><dt>기록 시각</dt><dd><time datetime={new Date(receipt).toISOString()}>{new Date(receipt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'long', timeStyle: 'short' })}</time></dd></div>
					{/if}
					<div><dt>관심 분야</dt><dd>{field}<span>{project.question}</span></dd></div>
					<div><dt>학습 목표</dt><dd>{project.work}</dd></div>
					<div><dt>희망 교과</dt><dd>{course.month} · {subject}</dd></div>
					<div><dt>비교과 활동</dt><dd>{plan.month} · {activity}</dd></div>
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
					<label for="subject">희망 교과 주제 (필수)</label>
					<select id="subject" required bind:this={subjectInput} bind:value={subject}
						aria-invalid={attempted && !course} aria-describedby={attempted && !course ? 'subject-error' : undefined}>
						<option value="">교과 주제 선택</option>
						{#each MONTHS as item (item.month)}
							<option value={item.subject}>{item.subject}</option>
						{/each}
					</select>
					{#if attempted && !course}<p id="subject-error" class="error">교과 주제를 선택하세요.</p>{/if}
					{#if course}<p class="guide-note">{course.month} · {course.format}</p>{/if}
				</div>
				<div class="choice">
					<label for="activity">희망 비교과 활동 (필수)</label>
					<select id="activity" required bind:this={activityInput} bind:value={activity}
						aria-invalid={attempted && !plan} aria-describedby={attempted && !plan ? 'activity-error' : undefined}>
						<option value="">활동 선택</option>
						{#each MONTHS as item (item.month)}
							<option value={item.activity}>{item.activity}</option>
						{/each}
					</select>
					{#if attempted && !plan}<p id="activity-error" class="error">참여할 활동을 선택하세요.</p>{/if}
					{#if plan}<p class="guide-note">{plan.month} 활동</p>{/if}
				</div>
			{/if}

			{#if step === 'review'}
				<p class="guide-note" role="status">
					{remaining ? `제출 전에 확인할 항목이 ${remaining}개 남았습니다.` : '준비표의 모든 항목을 확인했습니다.'}
					이 탭에 저장해도 사업단에 제출되지 않습니다.
				</p>
			{:else if step !== 'edit'}
				<p class="guide-note screen">{round.filing}</p>
			{/if}
			{#if undoFailed}<p class="error" role="alert">저장을 취소하지 못했습니다. 이 탭의 저장 권한을 확인하고 다시 시도하세요.</p>{/if}
			{#if filingFailed}<p class="error" role="alert">접수 내역을 기록하지 못했습니다. 저장한 지원서는 그대로 남아 있습니다.</p>{/if}
			<div class="guide-actions">
				{#if step === 'edit'}
					<button type="button" class="primary" onclick={review}>지원 내용 검토</button>
				{:else if step === 'review'}
					<button type="button" class="primary" onclick={confirmPlan}>이 탭에 저장</button>
					<button type="button" onclick={edit}>수정하기</button>
				{:else}
					{#if step === 'saved' && !receipt}
						<button type="button" class="primary" onclick={record}>이 탭의 접수 내역에 추가</button>
					{/if}
					<button type="button" onclick={edit}>{receipt ? '내역 삭제 후 수정' : step === 'saved' ? '저장 취소 후 수정' : '수정하기'}</button>
				{/if}
				<button type="button" class:primary={!!receipt || step === 'temporary'} onclick={() => window.print()}>{receipt ? '접수 내역 인쇄' : '준비표 인쇄'}</button>
			</div>
			<h3 class="check-title">제출 전 확인 목록 (선택)
				<span aria-live="polite">{checked.length} / {tasks.length} 확인</span>
			</h3>
			<ul>
				{#each tasks as task (task)}
					<li>
						<label>
							<input type="checkbox" value={task} bind:group={checked} disabled={step !== 'edit'} />
							<span class="print-mark" aria-hidden="true">{checked.includes(task) ? '☑' : '☐'}</span>
							{task}
						</label>
					</li>
				{/each}
			</ul>
		</div>
	</section>
	<div class="guide-links">
		<a class="under" href={to('curriculum/') + '#semester'}>과목과 일정</a>
		<a class="under" href={to('about/') + '#contact'}>사업단 문의</a>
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
	.confirmation {
		margin-bottom: 20px;
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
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
	@media screen and (max-width: 480px) {
		.guide-actions button {
			width: 100%;
		}
		.guide-sheet select {
			padding-inline: 6px;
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
