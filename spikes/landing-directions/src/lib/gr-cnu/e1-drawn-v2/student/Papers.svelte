<script lang="ts">
	// Where the plan of an activity, or the report of it, is handed in: each as a PDF and as the Hangul file it was made of.
	import { onMount, tick } from 'svelte';
	import { LOCATION } from '../pages.js';
	import { iso } from '../site.js';
	import { today } from './calendar.js';
	import { FORMS, getStudent } from './session.js';

	const student = getStudent();
	/** The two a paper is made of, and how each is told by its name. */
	const PARTS = [
		{ name: 'PDF', is: /\.pdf$/i },
		{ name: '한글 원본', is: /\.hwpx?$/i }
	];
	const kb = (bytes: number) => `${Math.ceil(bytes / 1024).toLocaleString('ko-KR')}KB`;

	let form = $state<(typeof FORMS)[number]>(FORMS[0]);
	let chosen = $state<{ name: string; size: number }[]>([]);
	let message = $state('');
	let control: HTMLInputElement;
	let heading: HTMLHeadingElement;
	const missing = $derived(PARTS.filter((p) => !chosen.some((f) => p.is.test(f.name))));

	onMount(() => {
		if (location.hash === '#papers') heading.focus();
	});

	function choose() {
		const files = [...(control.files ?? [])].map(({ name, size }) => ({ name, size }));
		control.value = '';
		const fit = files.filter((f) => PARTS.some((p) => p.is.test(f.name)));
		// of the files of one name, chosen again or together from two folders, the last is kept
		chosen = [...new Map([...chosen, ...fit].map((f) => [f.name, f])).values()];
		message = fit.length < files.length ? 'PDF와 한글 파일만 제출할 수 있습니다.' : '';
	}

	function hand() {
		student.papers.push({ form, on: today(), files: chosen.length, size: chosen.reduce((sum, f) => sum + f.size, 0) });
		chosen = [];
		message = `${form} 제출을 기록했습니다.`;
		void back();
	}

	function clear() {
		chosen = [];
		message = '파일 선택을 취소했습니다.';
		control.focus();
	}

	function withdraw(at: number) {
		const [gone] = student.papers.splice(at, 1);
		message = `${gone.form} 제출을 취소했습니다.`;
		void back();
	}

	/** What had the focus is gone. */
	async function back() {
		await tick();
		heading.focus({ preventScroll: true });
	}
</script>

<section id="papers" aria-labelledby="papers-head">
	<h2 tabindex="-1" bind:this={heading} id="papers-head">활동 서류 제출</h2>
	<p>서류는 <a class="under" href="mailto:{LOCATION.mail}">사업단 메일</a>로 보내 주세요.</p>
	<p class="muted">고른 파일은 전송하거나 저장하지 않습니다. 제출한 서류의 종류와 날짜, 파일 크기만 이 브라우저 탭에 남습니다.</p>

	{#if student.papers.length}
		<ul>
			{#each student.papers as paper, i (paper)}
				<li>
					<div>
						<p>{paper.form} <span class="accent">제출함</span></p>
						<p class="muted num"><time datetime={iso(paper.on)}>{paper.on}</time> · 파일 {paper.files}개 · {kb(paper.size)}</p>
					</div>
					<button type="button" class="action quiet" aria-label="{paper.form} 제출 취소" onclick={() => withdraw(i)}>제출 취소</button>
				</li>
			{/each}
		</ul>
	{/if}

	<fieldset>
		<legend>제출할 서류</legend>
		{#each FORMS as name (name)}
			<label><input type="radio" name="form" value={name} bind:group={form} />{name}</label>
		{/each}
	</fieldset>
	<label class="picker">
		<input type="file" multiple accept=".pdf,.hwp,.hwpx" aria-describedby="papers-need" bind:this={control} onchange={choose} />
		<span class="action quiet">{chosen.length ? '파일 더 고르기' : '파일 고르기'}</span>
	</label>
	{#if chosen.length}
		<ul class="files">
			{#each chosen as file (file.name)}
				<li><p><bdi>{file.name}</bdi></p><span class="muted num">{kb(file.size)}</span></li>
			{/each}
		</ul>
	{/if}
	<p class="muted" id="papers-need">
		{#if !chosen.length}PDF와 한글 원본을 함께 골라 주세요.{:else if missing.length}{missing[0].name}도 함께 골라 주세요.{/if}
	</p>
	{#if chosen.length}
		<div class="buttons">
			<button class="action" type="button" disabled={missing.length > 0} onclick={hand}>{form} 제출</button>
			<button class="action quiet" type="button" onclick={clear}>선택 취소</button>
		</div>
	{/if}
	<p role="status">{message}</p>
</section>

<style>
	section { margin-top: 40px; background: #e6e2d8; padding: clamp(18px, 3vw, 32px); }
	h2 { font-size: var(--fs-scene); margin-bottom: 8px; }
	ul { list-style: none; padding: 0; margin-top: 16px; border-top: 1px solid var(--paper-rule); }
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	li p { min-width: 0; overflow-wrap: anywhere; }
	li p:first-child { font-weight: var(--fw-item); }
	.accent { font-size: var(--fs-small); margin-left: 6px; }
	.files li { align-items: baseline; padding-block: 10px; }
	.files span { flex: none; }
	fieldset { display: flex; flex-wrap: wrap; column-gap: 24px; margin: 24px 0 12px; border: 0; padding: 0; min-width: 0; }
	legend { padding: 0; font-weight: var(--fw-item); }
	fieldset label { display: flex; align-items: center; gap: 8px; min-height: 44px; cursor: pointer; }
	[type='radio'] { width: 18px; height: 18px; margin: 0; accent-color: var(--lamp-deep); }
	.picker { display: inline-block; position: relative; }
	[type='file'] { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
	.picker:focus-within { outline: 2px solid var(--lamp-deep); outline-offset: 4px; }
	.picker:hover .action.quiet { border-color: var(--lamp-deep); color: var(--lamp-deep); }
	#papers-need:not(:empty) { margin-top: 12px; }
	.buttons { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
	[role='status']:not(:empty) { font-size: var(--fs-small); margin-top: 12px; }
</style>
