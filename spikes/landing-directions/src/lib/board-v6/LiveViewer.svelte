<script lang="ts">
	// Board v6 (from v5) 큰 화면: the study live with the flow bar under it, and the element now beside it
	// (below on a phone). The panel follows the scroll — when the element under the position is
	// in the list being browsed — except while its text field has focus (a note must never move
	// to another element); an element chosen on the bar is taken even then (the note stays with
	// the element it was written for). ← → move through the list; Esc closes; R adds the element now.
	import { untrack, type Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import MessageSquareText from '@lucide/svelte/icons/message-square-text';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import type { BoardStore } from '../board/store.svelte.js';
	import { saidOf } from '../board/families.js';
	import { elementById, project, studyBySlug } from '../board/studies.js';
	import { toggleBasket, ui } from '../board/ui.svelte.js';
	import { ROOT } from '../board-v2/model.js';
	import { elementHref } from './facets.js';
	import FlowPane from './FlowPane.svelte';
	import { onVerdict, verdictRepeat } from './held.js';
	import Verdict from './Verdict.svelte';
	import { targetLabel } from './flow.js';

	type Props = {
		board: BoardStore;
		/** False closes it (the board's Back); it sets this itself on Esc and 닫기. */
		open: boolean;
		/** Element ids that ← → move through (and that the panel may follow to). */
		list: string[];
		startId: string;
		/** Open at this scroll position instead of the element's (a pin; desktop units, carried to the layout on screen). */
		startAt?: number;
		/** Start playing the whole study (from `startAt`, usually 0). */
		autoplay?: boolean;
		onclose: (lastId: string) => void;
		/** Open the request panel over the viewer (the board's "Claude에게 요청", with its count) — under the verdict. */
		onrequest?: () => void;
		requestCount?: number;
		/** What the page says of its saves, for the foot of the panel: the page's own line is under this. */
		notice?: Snippet;
	};
	let { board, open = $bindable(), list, startId, startAt, autoplay = false, onclose, onrequest, requestCount = 0, notice }: Props = $props();

	// The viewer is created anew (keyed) for each opening, so the start props are read once.
	let curId = $state(untrack(() => startId));
	let nav = $state<{ n: number; at?: number; play?: boolean }>(
		untrack(() => ({ n: 1, at: startAt, play: autoplay }))
	);
	let live = $state(true);
	let panel: HTMLElement | undefined = $state();

	const el = $derived(elementById.get(curId)!);
	const study = $derived(studyBySlug.get(el.study));
	const idx = $derived(list.indexOf(curId));
	const prev = $derived(idx > 0 ? list[idx - 1] : undefined);
	const next = $derived(idx >= 0 && idx < list.length - 1 ? list[idx + 1] : undefined);
	const inBasket = $derived(ui.basket.includes(curId));

	function go(id: string | undefined) {
		if (!id) return;
		curId = id;
		nav = { n: nav.n + 1 };
	}
	function typing() {
		const a = document.activeElement;
		return !!a && !!panel?.contains(a) && !!a.closest('textarea, input');
	}
	/** A press in the panel (a verdict, by pointer or a held Space or Enter) is under way: until it ends
	 * the panel stays on its element, also when the press took the focus from a note and playback reaches
	 * another meanwhile (a held Enter repeats its click). Each kind is kept apart: one ending does not end
	 * the other. A release ends its press after the click that follows it, unless a newer press began
	 * meanwhile (the browser can take a new press before that timer). */
	let pointerPress = false;
	let keyPress = false;
	let pointerN = 0;
	let keyN = 0;
	/** Shows the element when it is in the list; says whether the panel now shows it. */
	function follow(id: string, chosen = false) {
		if (id === curId) return true;
		// Following the scroll waits while a note is being written or the panel is pressed; a choice on
		// the bar does not.
		if ((!chosen && (pointerPress || keyPress || typing())) || !list.includes(id)) return false;
		curId = id;
		return true;
	}
	function pin(target: string) {
		if (!ui.basket.includes(target)) toggleBasket(target);
		toast.success(`${targetLabel(target)} 지점을 요청에 담았습니다`);
	}
	function basket() {
		toggleBasket(curId);
	}
	function onkeydown(e: KeyboardEvent) {
		// Taken already (the classification choices move the focus by the arrows).
		if (e.defaultPrevented) return;
		const t = e.target as HTMLElement;
		if (t.closest('textarea, input, [role="slider"]')) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		if (e.key === 'ArrowLeft') go(prev);
		else if (e.key === 'ArrowRight') go(next);
		else if (e.code === 'KeyR') basket();
	}
</script>

<!-- No guard for a held move key here (Triage has one): the board leaves keys alone while this dialog
     is open, so the number pad's Page Down (NumLock off) scrolls the panel on each repeat. -->
<!-- Esc always closes the live view, even when another layer (the phone sheet it was opened
     from) took over the dialog's own Esc handling; but not from the request panel opened over it. -->
<svelte:window
	onpointerdowncapture={(e) => {
		pointerN++;
		pointerPress = onVerdict(panel, e.target);
	}}
	onpointerupcapture={() => {
		const n = pointerN;
		setTimeout(() => {
			if (n === pointerN) pointerPress = false;
		});
	}}
	onpointercancelcapture={() => (pointerPress = false)}
	onkeydowncapture={(e) => {
		if ((e.key === ' ' || e.key === 'Enter') && onVerdict(panel, e.target)) {
			keyN++;
			keyPress = true;
		}
		// A held key's repeats give no verdict again. A verdict's buttons and the board's shortcuts act
		// on the key itself, so it stops here.
		if (verdictRepeat(e, panel)) {
			e.preventDefault();
			e.stopPropagation();
		}
	}}
	onkeyupcapture={(e) => {
		if (e.key !== ' ' && e.key !== 'Enter') return;
		const n = keyN;
		setTimeout(() => {
			if (n === keyN) keyPress = false;
		});
	}}
	onblur={() => (pointerPress = keyPress = false)}
	onkeydown={(e) => {
		if (e.key !== 'Escape' || !open) return;
		if ((e.target as Element | null)?.closest?.('[data-over-viewer]')) return;
		open = false;
	}}
/>

{#snippet request()}
	<Button variant="outline" size="sm" class="h-8 gap-1.5 text-[13px]" onclick={onrequest} aria-label="Claude에게 요청{requestCount ? ` (${requestCount})` : ''}" data-viewer-request>
		<MessageSquareText />Claude에게 요청
		{#if requestCount}<Badge class="h-4.5 min-w-4.5 rounded-full bg-brand px-1 text-[11px] text-brand-foreground tabular-nums">{requestCount}</Badge>{/if}
	</Button>
{/snippet}

<Dialog.Root
	bind:open
	onOpenChangeComplete={(o) => {
		if (!o) onclose(curId);
	}}
>
	<Dialog.Content
		showCloseButton={false}
		class="top-0 left-0 grid h-dvh w-screen max-w-none! translate-x-0 translate-y-0 grid-cols-[minmax(0,1fr)_360px] gap-0 rounded-none p-0 ring-0 max-md:grid-cols-1 max-md:grid-rows-[minmax(0,1fr)_auto]"
		{onkeydown}
		data-viewer
	>
		<div class="min-h-0 min-w-0">
			<FlowPane
				{el}
				{nav}
				{live}
				{inBasket}
				onlive={(v) => (live = v)}
				oncurrent={follow}
				onpin={pin}
				onbasket={basket}
				onescape={() => (open = false)}
			/>
		</div>
		<aside bind:this={panel} class="flex min-h-0 flex-col border-l max-md:max-h-[42dvh] max-md:border-t max-md:border-l-0">
			<div class="flex items-center gap-1.5 border-b p-2" data-panel-nav>
				<Button variant="outline" size="icon" class="size-8" disabled={!prev} onclick={() => go(prev)} aria-keyshortcuts="ArrowLeft" aria-label="이전" title="이전 (←)"><ChevronLeft /></Button>
				<Button variant="outline" size="icon" class="size-8" disabled={!next} onclick={() => go(next)} aria-keyshortcuts="ArrowRight" aria-label="다음" title="다음 (→)"><ChevronRight /></Button>
				<span class="flex-1"></span>
				<Dialog.Close>
					{#snippet child({ props })}
						<Button {...props} variant="secondary" size="sm" class="close h-8 text-[13px]">닫기</Button>
					{/snippet}
				</Dialog.Close>
			</div>
			<div class="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto overscroll-contain p-3" data-note-host>
				<div class="flex items-start gap-2">
					<CopyLink look="chip" name={el.handle} href={elementHref(el.id)} class="shrink-0" data-handle />
					<Dialog.Title class="pt-0.5 text-sm leading-snug font-semibold">{el.title}</Dialog.Title>
				</div>
				<Dialog.Description class="text-[13px] leading-relaxed">{el.what}</Dialog.Description>
				<p class="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
					<span>{study?.label} {saidOf(project, el.study)}</span>
					<a class="inline-flex min-h-6 items-center gap-1 whitespace-nowrap text-foreground underline-offset-2 hover:underline" href="{ROOT}{el.study}/" target="_blank" rel="noopener" data-sveltekit-reload
						><ExternalLink class="size-3" />새 탭에서 열기</a
					>
				</p>
				<Verdict {board} id={el.id} name={el.handle} kind="element" study={el.study} />
				{#if onrequest}
					<div>{@render request()}</div>
				{:else}
					<p class="text-xs text-muted-foreground" aria-hidden="true">요청에 담긴 것: {ui.basket.length}개</p>
				{/if}
				<p class="text-xs text-muted-foreground">
					아래 막대의 띠가 이 시안의 요소입니다. 스크롤하면 지금 요소가 따라 바뀌고, "이 지점 짚기"로 지금 순간을 담을 수 있습니다.
				</p>
			</div>
			{@render notice?.()}
		</aside>
	</Dialog.Content>
</Dialog.Root>
