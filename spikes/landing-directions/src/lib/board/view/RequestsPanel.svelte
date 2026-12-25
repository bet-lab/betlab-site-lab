<script lang="ts">
	// Requests to Claude, in shadcn parts: what was gathered with "요청에 담기", a text box, and the sent
	// requests with status and Claude's reply. Same rules as board/Requests.svelte: a request is
	// editable only once the server has confirmed it, edits go through drafts bound to the request,
	// and its unsaved text is dropped only after a removal went through.
	import Send from '@lucide/svelte/icons/send';
	import Trash from '@lucide/svelte/icons/trash-2';
	import X from '@lucide/svelte/icons/x';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { addressesIn } from '../addresses.js';
	import { dropDraft } from '../drafts.svelte.js';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import SwatchBook from '@lucide/svelte/icons/swatch-book';
	import { toast } from 'svelte-sonner';
	import { chipsOf, parsePin, targetLabel } from '../flow.js';
	import { parseTasteTarget, tasteHref } from '../../taste-refs/target.js';
	import type { BoardStore } from '../store.svelte.js';
	import { requestKo } from '../types.js';
	import { localStamp } from '../when.js';
	import { basketSnapshot, clearBasket, request, requestSent, setRequestText, toggleBasket, ui } from '../ui.svelte.js';
	import { ROOT } from '../data.js';
	import NoteArea from './NoteArea.svelte';

	type Props = {
		board: BoardStore;
		onopen: (id: string) => void;
		/** Open a pinned moment: the study at that scroll position. */
		onopenpin: (id: string) => void;
	};
	let { board, onopen, onopenpin }: Props = $props();

	const list = $derived([...board.state.requests].reverse());
	const confirmed = $derived(new Set(board.base.requests.map((r) => r.id)));
	const canSend = $derived(!request.sending && (ui.basket.length > 0 || request.text.trim() !== ''));

	/** Send the current draft and remove only the text and targets that were acknowledged. */
	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!canSend) return;
		request.sending = true;
		const submitted = request.text;
		const basket = basketSnapshot();
		const targets = basket.map((entry) => entry.id);
		const ok = await board.send({ op: 'request.add', targets, text: submitted.trim() });
		request.sending = false;
		if (ok) {
			requestSent(submitted);
			clearBasket(basket);
			toast.success('보냈습니다', { description: '대화창에서 "보드 봐줘"라고 하면 Claude가 읽고 여기에 답을 답니다.' });
		} else toast.error('보내지 못했습니다', { description: '담은 것과 적은 글은 그대로 있습니다.' });
	}
	async function remove(rid: string) {
		if (!confirm('이 요청을 지울까요?')) return;
		if (await board.send({ op: 'request.remove', id: rid })) dropDraft(`request:${rid}`);
		else toast.error('지우지 못했습니다', { description: `요청 ${rid}` });
	}
	async function reopen(rid: string) {
		if (!(await board.send({ op: 'request.set', id: rid, patch: { status: 'open' } }))) toast.error('다시 열지 못했습니다', { description: `요청 ${rid}` });
	}
</script>

<div class="grid gap-4">
	<form class="grid gap-2 rounded-lg border bg-card p-3" onsubmit={submit}>
		<div class="flex flex-wrap gap-1.5" aria-label="담은 것">
			{#each ui.basket as id (id)}
				<Badge variant="secondary" class="h-7 gap-1 rounded-md pr-1 text-xs">
					{#if parsePin(id)}<MapPin class="size-3" />{/if}{targetLabel(id)}
					<button
						type="button"
						class="grid size-6 place-items-center rounded-sm hover:bg-background"
						onclick={() => toggleBasket(id)}
						aria-label="{targetLabel(id)} 빼기"><X class="size-3" /></button
					>
				</Badge>
			{:else}
				<p class="text-xs text-muted-foreground">
					요소·시안을 "요청에 담기"(R)로, 크게 보기의 흐름 막대에서 "이 지점 짚기"로 담으면 여기에 모입니다.
				</p>
			{/each}
		</div>
		<Textarea
			bind:value={() => request.text, setRequestText}
			rows={3}
			maxlength={4000}
			aria-label="요청 내용"
			placeholder="예: 이걸 연구 상세 페이지에 써 줘 / 이 부분을 이렇게 고쳐 줘"
			class="min-h-20 text-[13px] md:text-[13px]"
		/>
		<Button type="submit" size="sm" disabled={!canSend} class="h-8 text-[13px] justify-self-end"><Send />보내기</Button>
	</form>

	<div class="grid gap-2">
		{#each list as r (r.id)}
			<Card.Root class="gap-2 py-3 text-[13px] shadow-none" data-request={r.id}>
				<Card.Content class="grid gap-2 px-3">
					<div class="flex flex-wrap items-center gap-1.5">
						<Badge variant={r.status === 'done' ? 'default' : r.status === 'doing' ? 'secondary' : 'outline'} class="rounded-md"
							>{requestKo[r.status]}</Badge
						>
						{#each chipsOf(r.targets) as c (c.ids.join(','))}
							{#if c.kind === 'element'}
								<button
									type="button"
									class="inline-flex h-6 items-center rounded-md bg-muted px-1.5 text-xs font-medium hover:bg-accent"
									onclick={() => onopen(c.ids[0])}
									data-target-chip={c.ids.join(',')}>{c.label}</button
								>
							{:else if c.kind === 'pin'}
								<button
									type="button"
									class="inline-flex h-6 items-center gap-0.5 rounded-md bg-brand-soft px-1.5 text-xs font-medium text-brand hover:bg-accent"
									onclick={() => onopenpin(c.ids[0])}
									title="이 순간으로 열기"
									data-target-chip={c.ids[0]}><MapPin class="size-3" />{c.label}</button
								>
							{:else if c.kind === 'taste'}
								{@const ref = parseTasteTarget(c.ids[0])}
								<a
									class="inline-flex h-6 items-center gap-0.5 rounded-md bg-muted px-1.5 text-xs font-medium hover:bg-accent"
									href={ref ? tasteHref(ref, ROOT) : undefined}
									data-sveltekit-reload
									title="스타일 참고에서 열기"
									data-target-chip={c.ids[0]}><SwatchBook class="size-3" />{c.label}</a
								>
							{:else if c.kind === 'gone'}
								<span class="inline-flex h-6 items-center rounded-md bg-muted px-1.5 text-xs font-medium text-muted-foreground line-through" title="지운 시안"
									data-target-chip={c.ids[0]}>{c.label}</span
								>
							{:else}
								<a class="inline-flex h-6 items-center rounded-md bg-muted px-1.5 text-xs font-medium hover:bg-accent" href="{ROOT}{c.ids[0]}/" data-sveltekit-reload
									data-target-chip={c.ids[0]}>{c.label}</a
								>
							{/if}
						{/each}
						<time class="ml-auto text-xs text-muted-foreground tabular-nums" datetime={r.t}>{localStamp(r.t).slice(5)}</time>
					</div>
					{#if confirmed.has(r.id)}
						<NoteArea value={r.text} draftKey="request:{r.id}" label="요청 {r.id} 내용" placeholder="요청 내용" />
						{#if r.reply}
							<div class="rounded-md bg-muted px-2.5 py-2">
								<p class="text-xs font-medium text-muted-foreground">Claude의 답</p>
								<p class="mt-0.5 leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{#each addressesIn(r.reply) as x, i (i)}{#if i % 2}<a href={x} target="_blank" rel="noopener noreferrer" class="rounded-sm underline decoration-foreground/25 underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-foreground">{x}<span class="sr-only">(새 탭)</span></a>{:else}{x}{/if}{/each}</p>
							</div>
						{/if}
						<div class="flex justify-end gap-1.5">
							{#if r.status === 'done'}
								<Button variant="ghost" size="sm" class="h-8 text-[13px]" onclick={() => reopen(r.id)}
									>다시 열기</Button
								>
							{/if}
							<Button variant="ghost" size="sm" class="h-8 text-[13px] text-muted-foreground" onclick={() => remove(r.id)}><Trash />지우기</Button>
						</div>
					{:else}
						<p class="leading-relaxed whitespace-pre-wrap">{r.text}</p>
						<p class="text-xs text-muted-foreground" role="status">보내는 중… 저장되면 고칠 수 있습니다.</p>
					{/if}
				</Card.Content>
			</Card.Root>
		{:else}
			<div class={['grid justify-items-center gap-1 rounded-lg border border-dashed px-4 py-8 text-center', !board.known && 'invisible']}>
				<p class="text-sm font-medium">아직 보낸 요청이 없습니다</p>
				<p class="text-xs text-muted-foreground">
					보낸 요청은 여기에 쌓입니다. 보낸 뒤 대화창에서 "보드 봐줘"라고 하면 Claude가 읽고 여기에 답을 답니다.
				</p>
			</div>
		{/each}
	</div>
</div>
