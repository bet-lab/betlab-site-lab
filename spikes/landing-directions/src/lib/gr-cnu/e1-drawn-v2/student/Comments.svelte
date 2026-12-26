<script lang="ts">
	import type { Comment } from './course.js';
	import { getStudent } from './session.js';

	let { id, comments }: { id: string; comments: Comment[] } = $props();
	const student = getStudent();
	const mine = $derived(student.comments[id] ?? []);
	let draft = $state('');
	let message = $state('');
	let field: HTMLTextAreaElement;

	function add(event: SubmitEvent) {
		event.preventDefault();
		const text = draft.trim();
		if (!text) {
			message = '댓글 내용을 입력해 주세요.';
			field.focus();
			return;
		}
		student.comments[id] = [...mine, text];
		draft = '';
		message = '댓글을 남겼습니다.';
		field.focus();
	}
</script>

<section aria-labelledby="comments-head">
	<h2 class="rule-head" id="comments-head">댓글 <span class="accent num">{comments.length + mine.length}</span></h2>
	<ol>
		{#each [...comments, ...mine.map((text) => ({ by: '나', text }))] as { by, text }, i (i)}
			<li>
				<span class="muted">{by}</span>
				<p>{text}</p>
				{#if i >= comments.length}
					<button type="button" class="under" onclick={() => {
						student.comments[id] = mine.filter((_, j) => j !== i - comments.length);
						message = '댓글을 삭제했습니다.';
						field.focus();
					}}>삭제</button>
				{/if}
			</li>
		{/each}
	</ol>
	<form onsubmit={add}>
		<label for="comment">댓글 쓰기</label>
		<p class="muted" id="privacy">댓글은 이 브라우저 탭에서만 보입니다. 개인정보는 적지 마세요.</p>
		<textarea id="comment" rows="3" maxlength="1000" aria-describedby="privacy" autocomplete="off" bind:this={field} bind:value={draft} oninput={() => message = ''}></textarea>
		<div>
			<p class="muted" role="status">{message}</p>
			<button class="action" type="submit">댓글 남기기</button>
		</div>
	</form>
</section>

<style>
	ol { padding: 0; list-style: none; }
	li {
		display: grid;
		grid-template-columns: 3.5em minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 10px;
		border-bottom: 1px solid var(--paper-rule);
		padding: 14px 0;
	}
	li p { white-space: pre-wrap; overflow-wrap: anywhere; }
	.under { background: none; border: 0; color: var(--lamp-deep); font: inherit; font-size: var(--fs-small); cursor: pointer; padding: 8px 0 8px 4px; }
	form { margin-top: 24px; }
	label { font-weight: var(--fw-item); }
	textarea {
		display: block;
		margin-block: 12px;
		font: inherit;
		font-size: 16px;
		color: var(--paper-ink);
		background: transparent;
		box-sizing: border-box;
		width: 100%;
		border: 1px solid var(--paper-ink-3);
		border-radius: 0;
		padding: 12px;
		resize: vertical;
	}
	form div { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
	@media (max-width: 520px) {
		li { grid-template-columns: 1fr auto; gap: 4px; }
		li p { grid-column: 1 / -1; }
		.under { grid-area: 1 / 2; }
	}
</style>
