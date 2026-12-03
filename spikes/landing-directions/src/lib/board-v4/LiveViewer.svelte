<script lang="ts">
	// Full-screen dialog: the study live at the element's position (board-v2/LiveStage: still
	// thumbnail at once, the same-origin iframe once loaded) and the verdict beside it (below on a
	// phone). Esc closes, ← → move through the list.
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import type { BoardStore } from '../board/store.svelte.js';
	import { studyBySlug, type BoardEl } from '../board/studies.js';
	import LiveStage from '../board-v2/LiveStage.svelte';
	import { ROOT } from '../board-v2/model.js';
	import Verdict from './Verdict.svelte';

	type Props = {
		board: BoardStore;
		el: BoardEl;
		prev?: BoardEl;
		next?: BoardEl;
		onmove: (id: string) => void;
		onclose: () => void;
	};
	let { board, el, prev, next, onmove, onclose }: Props = $props();

	let open = $state(true);
	const study = $derived(studyBySlug.get(el.study));

	function onkeydown(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		if (t.closest('textarea, input')) return;
		if (e.key === 'ArrowLeft' && prev) onmove(prev.id);
		else if (e.key === 'ArrowRight' && next) onmove(next.id);
	}
</script>

<Dialog.Root
	bind:open
	onOpenChangeComplete={(o) => {
		if (!o) onclose();
	}}
>
	<Dialog.Content
		showCloseButton={false}
		class="top-0 left-0 grid h-dvh w-screen max-w-none! translate-x-0 translate-y-0 grid-cols-[minmax(0,1fr)_360px] gap-0 rounded-none p-0 ring-0 max-md:grid-cols-1 max-md:grid-rows-[minmax(0,1fr)_auto]"
		{onkeydown}
		data-viewer
	>
		<div class="min-h-0 min-w-0 bg-black">
			<LiveStage {el} live onescape={() => (open = false)} />
		</div>
		<aside class="flex min-h-0 flex-col border-l max-md:max-h-[48dvh] max-md:border-t max-md:border-l-0">
			<div class="flex items-center gap-1.5 border-b p-2">
				<Button variant="outline" size="sm" disabled={!prev} onclick={() => prev && onmove(prev.id)}><ChevronLeft />이전</Button>
				<Button variant="outline" size="sm" disabled={!next} onclick={() => next && onmove(next.id)}>다음<ChevronRight /></Button>
				<span class="flex-1"></span>
				<Dialog.Close>
					{#snippet child({ props })}
						<Button {...props} variant="secondary" size="sm" class="close">닫기</Button>
					{/snippet}
				</Dialog.Close>
			</div>
			<div class="grid content-start gap-3 overflow-y-auto overscroll-contain p-3">
				<div class="flex items-start gap-2">
					<span class="rounded-md bg-secondary px-2 py-0.5 text-sm font-semibold tabular-nums">{el.handle}</span>
					<Dialog.Title class="pt-0.5 text-sm leading-snug font-semibold">{el.title}</Dialog.Title>
				</div>
				<Dialog.Description class="text-[13px] leading-relaxed">{el.what}</Dialog.Description>
				<p class="flex items-center gap-2 text-xs text-muted-foreground">
					{study?.label} · {study?.nameKo}
					<a class="inline-flex items-center gap-1 text-foreground underline-offset-2 hover:underline" href="{ROOT}{el.study}/" target="_blank" rel="noopener" data-sveltekit-reload
						><ExternalLink class="size-3" />새 탭</a
					>
				</p>
				<Verdict {board} id={el.id} name={el.handle} />
			</div>
		</aside>
	</Dialog.Content>
</Dialog.Root>
