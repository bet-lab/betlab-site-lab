<script lang="ts">
	// Board v6 (from v5) 하나씩 보기: one element at a time. One top bar with progress and switches, the live
	// study with the flow bar (FlowPane), the verdict beside it, and a slim filmstrip. Scrolling the
	// study moves to the element under the position when it is in the list (not while typing); an
	// element chosen on the bar is taken even while typing.
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Send from '@lucide/svelte/icons/send';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import type { BoardStore } from '../board/store.svelte.js';
	import { saidOf } from '../board/families.js';
	import { project, studyBySlug, type BoardEl } from '../board/studies.js';
	import { unsortedKo } from '../board/types.js';
	import { toast } from 'svelte-sonner';
	import { toggleBasket, ui } from '../board/ui.svelte.js';
	import FlowPane from './FlowPane.svelte';
	import { onVerdict, verdictRepeat, verdictRepeatLeft } from './held.js';
	import Tile from './Tile.svelte';
	import { effective } from './facets.js';
	import { elementNamed } from './named.js';
	import { targetLabel } from './flow.js';
	import Verdict from './Verdict.svelte';

	type Props = {
		board: BoardStore;
		queue: BoardEl[];
		index: number;
		unsortedOnly: boolean;
		advance: boolean;
		live: boolean;
		onjump: (i: number) => void;
		onunsortedOnly: (v: boolean) => void;
		onadvance: (v: boolean) => void;
		onlive: (v: boolean) => void;
		onexit: () => void;
		/** Like `onjump`, for a move that came from scrolling: the study is not moved. */
		onfollow: (i: number) => void;
	};
	let {
		board,
		queue,
		index,
		unsortedOnly,
		advance,
		live,
		onjump,
		onunsortedOnly,
		onadvance,
		onlive,
		onexit,
		onfollow
	}: Props = $props();

	// Each explicit move (anything but following the scroll) moves the study. Keyed on the element,
	// not its place in the queue: the filter can put another element at the same index, or the same
	// element at another one. Picking the element already chosen (its tile) is a move to it too.
	let nav = $state({ n: 1 });
	let followed = '';
	let lastId: string | undefined;
	$effect(() => {
		const id = queue[index]?.id ?? '';
		if (id === lastId) return;
		lastId = id;
		// A follow counts once: coming back to that element later is an explicit move again.
		const wasFollowed = id === followed;
		followed = '';
		if (wasFollowed) return;
		nav = { n: nav.n + 1 };
	});
	let panel: HTMLElement | undefined = $state();
	/** A press in the panel (a verdict, by pointer or a held Space or Enter) is under way: until it ends
	 * the panel stays on its element, also when the press took the focus from a note and playback reaches
	 * another meanwhile (a held Enter repeats its click). Each kind is kept apart: one ending does not end
	 * the other. A release ends its press after the click that follows it, unless a newer press began
	 * meanwhile (the browser can take a new press before that timer). */
	let pointerPress = false;
	let keyPress = false;
	let pointerN = 0;
	let keyN = 0;
	/** Shows the element when it is in the list being judged; says whether the panel now shows it. */
	function follow(id: string, chosen = false) {
		const i = queue.findIndex((e) => e.id === id);
		if (i >= 0 && i === index) return true;
		// Following the scroll waits while a note is being written or the panel is pressed; a choice on
		// the bar does not.
		const a = document.activeElement;
		if (!chosen && (pointerPress || keyPress || (a && panel?.contains(a) && a.closest('textarea, input')))) return false;
		if (i < 0) return false;
		followed = id;
		onfollow(i);
		return true;
	}
	function pin(target: string) {
		if (!ui.basket.includes(target)) toggleBasket(target);
		toast.success(`${targetLabel(target)} 지점을 요청에 담았습니다`);
	}

	const el = $derived(queue[index]);
	const study = $derived(el ? studyBySlug.get(el.study) : undefined);
	const inBasket = $derived(el ? ui.basket.includes(el.id) : false);
	const from = $derived(Math.max(0, Math.min(index - 8, queue.length - 17)));
	const strip = $derived(queue.slice(from, from + 17));
	let filmEl: HTMLElement | undefined = $state();
	$effect(() => {
		const cur = filmEl?.querySelector<HTMLElement>('[aria-current="true"]');
		if (el && cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});
</script>

<!-- A held move key (the number pad's, NumLock off) that no control took gives no verdict again. -->
<svelte:document onkeydown={verdictRepeatLeft} />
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
/>

<div class="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)_auto]">
	<div class="flex h-11 items-center gap-x-4 gap-y-1 border-b px-4 max-md:h-auto max-md:flex-wrap max-md:py-1.5">
		<span class="text-sm font-semibold tabular-nums" aria-live="polite" data-progress
			>{queue.length ? index + 1 : 0} / {queue.length}</span
		>
		<Label class="text-[13px] font-normal"
			><Checkbox checked={unsortedOnly} onCheckedChange={(v) => onunsortedOnly(v === true)} />{unsortedKo}만</Label
		>
		<Label class="text-[13px] font-normal"
			><Checkbox checked={advance} onCheckedChange={(v) => onadvance(v === true)} />분류하면 다음으로</Label
		>
		<Label class="text-[13px] font-normal"
			><Checkbox checked={!live} onCheckedChange={(v) => onlive(v !== true)} />정지 화면만</Label
		>
		<span class="flex-1"></span>
		<div class="flex items-center gap-1.5">
			<Button variant="outline" size="icon" class="size-8" disabled={index === 0} onclick={() => onjump(index - 1)} aria-keyshortcuts="ArrowLeft" aria-label="이전" title="이전 (←)"
				><ChevronLeft /></Button
			>
			<Button
				variant="outline"
				size="icon"
				class="size-8"
				disabled={index >= queue.length - 1}
				onclick={() => onjump(index + 1)}
				aria-keyshortcuts="ArrowRight"
				aria-label="다음"
				title="다음 (→)"><ChevronRight /></Button
			>
			<Button variant="ghost" size="sm" onclick={onexit} class="h-8 text-[13px] max-md:hidden" aria-keyshortcuts="Escape"
				>격자로 <Kbd>Esc</Kbd></Button
			>
		</div>
	</div>

	{#if el}
		<div class="grid min-h-0 grid-cols-[minmax(0,1fr)_360px] max-md:grid-cols-1 max-md:grid-rows-[54dvh_minmax(0,1fr)]">
			<div class="min-h-0 min-w-0 bg-black">
				<FlowPane
					{el}
					{nav}
					{live}
					{onlive}
					oncurrent={follow}
					onpin={pin}
					onswipe={(d) => onjump(index + d)}
					onescape={onexit}
				/>
			</div>
			<aside bind:this={panel} class="grid min-h-0 content-start gap-3 overflow-y-auto overscroll-contain border-l p-3 outline-none max-md:border-t max-md:border-l-0" tabindex="-1" data-note-host aria-label="{el.handle} 판정">
				<div class="flex items-start gap-2">
					<CopyLink look="chip" {...elementNamed(el)} class="shrink-0" data-handle />
					<h2 class="pt-0.5 text-sm leading-snug font-semibold">{el.title}</h2>
				</div>
				<p class="text-[13px] leading-relaxed text-muted-foreground">{el.what}</p>
				<p class="text-xs text-muted-foreground">{study?.label} {saidOf(project, el.study)}</p>
				<Verdict
					{board}
					id={el.id}
					name={el.handle}
					kind="element"
					study={el.study}
					onbucket={() => {
						if (advance) onjump(index + 1);
					}}
					onleave={() => panel?.focus({ preventScroll: true })}
				/>
				<Button
					variant={inBasket ? 'secondary' : 'outline'}
					size="sm"
					class="h-8 text-[13px]"
					aria-pressed={inBasket}
					onclick={() => toggleBasket(el.id)}
					><Send />{inBasket ? '요청에 담김' : '요청에 담기'}<Kbd class="ml-auto">R</Kbd></Button
				>
			</aside>
		</div>
		<div class="flex gap-1.5 overflow-x-auto border-t bg-muted/40 px-4 py-2 [@media(max-height:759px)]:hidden" bind:this={filmEl} role="listbox" aria-label="이웃 요소">
			{#each strip as e, i (e.id)}
				<div class="w-24 shrink-0 p-0.5 max-md:w-20" aria-current={from + i === index}>
					<Tile
						el={e}
						item={board.item(e.id)}
						inBasket={ui.basket.includes(e.id)}
						bucket={effective(board, e).bucket}
						inherited={effective(board, e).inherited}
						selected={from + i === index}
						mini
						onpick={() => (from + i === index ? (nav = { n: nav.n + 1 }) : onjump(from + i))}
					/>
				</div>
			{/each}
		</div>
	{:else}
		<div class="grid place-content-center justify-items-center gap-3 text-sm text-muted-foreground">
			<p>{unsortedOnly ? `${unsortedKo} 요소가 없습니다. 모두 분류했습니다.` : '조건에 맞는 요소가 없습니다.'}</p>
			{#if unsortedOnly}<Button variant="outline" size="sm" class="h-8 text-[13px]" onclick={() => onunsortedOnly(false)}>모두 보기</Button>{/if}
		</div>
	{/if}
</div>
