<script lang="ts">
	// Requests to the assistant: the basket of elements/studies gathered with "요청에 담기", a text
	// box, and the list of sent requests with their status and the assistant's reply.
	import NoteField from './NoteField.svelte';
	import { dropDraft } from './drafts.svelte.js';
	import { handleForId, targetGone } from './studies.js';
	import type { BoardStore } from './store.svelte.js';
	import type { BoardRequest } from './types.js';
	import { clearBasket, toggleBasket, ui } from './ui.svelte.js';

	type Props = { board: BoardStore; onopen: (id: string) => void; root?: string };
	let { board, onopen, root = './' }: Props = $props();

	let text = $state('');
	let sending = $state(false);
	const statusKo: Record<BoardRequest['status'], string> = {
		open: '대기',
		doing: '진행',
		done: '완료'
	};
	const list = $derived([...board.state.requests].reverse());
	// A request that was just sent is listed at once, under an id the server has not confirmed (and
	// may change). Until the confirmed state has it, it is shown without its text field and buttons:
	// an edit typed into it would have no request to be saved to.
	const confirmed = $derived(new Set(board.base.requests.map((r) => r.id)));

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (sending || (ui.basket.length === 0 && text.trim() === '')) return;
		sending = true;
		const ok = await board.send({ op: 'request.add', targets: [...ui.basket], text: text.trim() });
		sending = false;
		if (ok) {
			text = '';
			clearBasket();
		}
	}
	const isElement = (id: string) => id.includes(':');
	// Bound to one request id, so a save that runs later still goes to the request it was typed for.
	// When the confirmed state no longer has the request (removed here, on another device or by the
	// assistant) there is nothing to save to: 'gone' tells the draft to stop instead of retrying.
	const saveText = (rid: string) => (t: string) =>
		board.base.requests.some((r) => r.id === rid)
			? board.send({ op: 'request.set', id: rid, patch: { text: t } })
			: ('gone' as const);
	async function remove(rid: string) {
		if (!confirm('이 요청을 지울까요?')) return;
		// Only a removal that went through makes the unsaved text pointless. If it fails the request
		// comes back, and its text must still be there.
		if (await board.send({ op: 'request.remove', id: rid })) dropDraft(`request:${rid}`);
	}
</script>

<section class="requests" aria-labelledby="req-h">
	<h2 id="req-h">요청함</h2>
	<form onsubmit={submit}>
		<div class="basket" aria-label="담은 것">
			{#each ui.basket as id (id)}
				<button type="button" class="chip" onclick={() => toggleBasket(id)} aria-label="{handleForId(id)} 빼기">
					{handleForId(id)} <span aria-hidden="true">×</span>
				</button>
			{:else}
				<p class="hint">카드의 "요청에 담기"로 요소나 시안을 담는다.</p>
			{/each}
		</div>
		<textarea
			bind:value={text}
			rows="3"
			maxlength="4000"
			aria-label="요청 내용"
			placeholder="예: 이걸 연구 상세 페이지에 / 이 부분을 이렇게 고쳐 줘"
		></textarea>
		<button type="submit" class="send" disabled={sending || (ui.basket.length === 0 && text.trim() === '')}>
			요청 보내기
		</button>
	</form>

	<ol class="list">
		{#each list as r (r.id)}
			<li class="req s-{r.status}">
				<div class="top">
					<span class="status">{statusKo[r.status]}</span>
					<span class="targets">
						{#each r.targets as t (t)}
							{#if targetGone(t)}
								<span class="tgt gone" title="지운 시안">{handleForId(t)}</span>
							{:else if isElement(t)}
								<button type="button" class="tgt" onclick={() => onopen(t)}>{handleForId(t)}</button>
							{:else}
								<a class="tgt" href="{root}{t}/">{handleForId(t)}</a>
							{/if}
						{/each}
					</span>
					<time datetime={r.t}>{r.t.slice(5, 16).replace('T', ' ')}</time>
				</div>
				{#if confirmed.has(r.id)}
					<NoteField
						value={r.text}
						draftKey="request:{r.id}"
						label="요청 {r.id} 내용"
						placeholder="요청 내용"
						onsave={saveText(r.id)}
					/>
					{#if r.reply}
						<div class="reply">
							<span class="who">조수의 답</span>
							<p>{r.reply}</p>
						</div>
					{/if}
					<div class="actions">
						{#if r.status === 'done'}
							<button type="button" class="small" onclick={() => board.send({ op: 'request.set', id: r.id, patch: { status: 'open' } })}
								>다시 열기</button
							>
						{/if}
						<button
							type="button"
							class="small"
							onclick={() => remove(r.id)}>지우기</button
						>
					</div>
				{:else}
					<p class="pending-text">{r.text}</p>
					<p class="pending" role="status">보내는 중… 저장되면 고칠 수 있다.</p>
				{/if}
			</li>
		{:else}
			<li class="none">보낸 요청이 아직 없다.</li>
		{/each}
	</ol>
</section>

<style>
	.requests {
		display: grid;
		gap: 12px;
		align-content: start;
	}
	h2 {
		margin: 0;
		font-size: 15px;
		font-weight: 600;
	}
	form {
		display: grid;
		gap: 8px;
		padding: 10px;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.basket {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.hint {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
	.chip,
	.tgt {
		display: inline-grid;
		place-items: center;
		min-height: 40px;
		padding: 0 10px;
		font: inherit;
		font-size: 13px;
		font-weight: 600;
		color: var(--accent-strong);
		text-decoration: none;
		background: var(--accent-tint);
		border: 1px solid transparent;
		border-radius: 6px;
		cursor: pointer;
	}
	.tgt.gone {
		color: var(--muted);
		text-decoration: line-through;
		cursor: default;
	}
	.chip {
		display: inline-flex;
		gap: 6px;
	}
	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 9px 10px;
		font: inherit;
		font-size: 14px;
		line-height: 20px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		resize: vertical;
	}
	.send {
		min-height: 40px;
		font: inherit;
		font-size: 14px;
		font-weight: 600;
		color: var(--accent-ink);
		background: var(--accent);
		border: 0;
		border-radius: 6px;
		cursor: pointer;
	}
	.send:disabled {
		background: var(--line-strong);
		cursor: default;
	}
	.list {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.req {
		display: grid;
		gap: 8px;
		padding: 10px;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.req.s-done {
		background: var(--surface-2);
	}
	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}
	.status {
		padding: 2px 8px;
		font-size: 12px;
		font-weight: 600;
		border: 1px solid var(--line-strong);
		border-radius: 4px;
	}
	.s-doing .status {
		color: var(--accent-ink);
		background: var(--accent);
		border-color: var(--accent);
	}
	.s-done .status {
		color: var(--accent-ink);
		background: var(--ink);
		border-color: var(--ink);
	}
	.targets {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	time {
		margin-left: auto;
		font-size: 12px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.reply {
		padding: 8px 10px;
		background: var(--tint);
		border-radius: 6px;
	}
	.who {
		font-size: 12px;
		font-weight: 600;
		color: var(--muted);
	}
	.reply p {
		margin: 2px 0 0;
		font-size: 14px;
		line-height: 1.5;
		white-space: pre-wrap;
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 6px;
	}
	.small {
		min-height: 40px;
		padding: 0 12px;
		font: inherit;
		font-size: 13px;
		color: var(--muted);
		background: none;
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.none {
		font-size: 13px;
		color: var(--muted);
	}
	.pending-text {
		margin: 0;
		font-size: 14px;
		line-height: 1.5;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.pending {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
	button:focus-visible,
	a:focus-visible,
	textarea:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
</style>
