<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { iso } from '../site.js';
	import { courseDate, review } from './course.js';
	import { getStudent } from './session.js';

	const student = getStudent();
	const closed = courseDate > review.due;
	let selected = $state<{ name: string; size: number } | null>(null);
	let message = $state('');
	let control = $state<HTMLInputElement>();
	let heading: HTMLHeadingElement;

	onMount(() => {
		if (location.hash === '#submission') heading.focus();
	});

	function choose(input: HTMLInputElement) {
		const file = input.files?.[0];
		if (!file) return;
		selected = { name: file.name, size: file.size };
		input.value = '';
		message = '';
	}

	async function record() {
		if (!selected) return;
		student.submission = { size: selected.size };
		selected = null;
		message = '제출 내역을 기록했습니다.';
		await tick();
		heading.focus({ preventScroll: true });
	}

	async function cancel() {
		if (selected) {
			selected = null;
			message = '파일 선택을 취소했습니다.';
		} else {
			student.submission = null;
			message = '제출을 취소했습니다.';
		}
		await tick();
		if (closed) heading.focus();
		else control?.focus();
	}
</script>

<section id="submission" aria-labelledby="submission-head">
	<h2 tabindex="-1" bind:this={heading} id="submission-head">기말 리뷰 자료 제출</h2>
	<p class="due"><time class="num" datetime={iso(review.due)}>{review.due}</time> 마감</p>
	<p class="muted">고른 파일은 전송하거나 저장하지 않습니다. 제출 여부와 파일 크기만 이 브라우저 탭에 남습니다.</p>
	{#if student.submission}
		<p class="review"><span class="accent">제출함</span>　{student.submission.size.toLocaleString('ko-KR')}바이트</p>
		<button type="button" class="action quiet" onclick={cancel}>제출 취소</button>
	{:else if closed}
		<p class="review">미제출 · 제출 기간이 끝났습니다.</p>
	{:else}
		<label class="picker">
			<input type="file" bind:this={control} onchange={(event) => choose(event.currentTarget)} />
			<span class="action quiet">{selected ? '다른 파일 선택' : '파일 선택'}</span>
		</label>
		{#if selected}
			<div class="review">
				<p>제출할 파일이 맞는지 확인해 주세요.</p>
				<p class="filename"><bdi>{selected.name}</bdi></p>
				<p class="muted">{selected.size.toLocaleString('ko-KR')}바이트</p>
			</div>
			<div class="buttons">
				<button class="action" type="button" onclick={record}>제출 확인</button>
				<button class="action quiet" type="button" onclick={cancel}>선택 취소</button>
			</div>
		{/if}
	{/if}
	<p role="status">{message}</p>
</section>

<style>
	section { margin-top: 32px; background: #e6e2d8; padding: clamp(18px, 3vw, 32px); }
	h2 { font-size: var(--fs-scene); }
	.due { margin-block: 6px 12px; color: var(--lamp-deep); }
	.picker { display: inline-block; position: relative; margin-top: 20px; }
	input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
	.picker:focus-within { outline: 2px solid var(--lamp-deep); outline-offset: 4px; }
	.picker:hover .action.quiet { border-color: var(--lamp-deep); color: var(--lamp-deep); }
	.review { margin-block: 20px 16px; }
	.filename { overflow-wrap: anywhere; font-weight: var(--fw-item); }
	.buttons { display: flex; flex-wrap: wrap; gap: 10px; }
	[role='status']:not(:empty) { font-size: var(--fs-small); margin-top: 12px; }
</style>
