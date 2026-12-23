<script lang="ts">
	// What a hub page says of its marks when the server and the page are apart, for as long as they are: that the board
	// cannot be read, which presses were not saved (with 다시 저장), which notes are still only in their fields, and which
	// were changed elsewhere meanwhile when their field is not on screen (their field says it otherwise).
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { clashingDrafts, fieldShown, unsavedDrafts } from '#lib/board/drafts.svelte.js';
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import NoteClash from '#lib/board-v4/NoteClash.svelte';
	import { passOn } from './passOn.svelte.js';

	type Props = {
		store: BoardStore;
		/** What the page calls these, in a few words. */
		nameOf: (ids: string[]) => string;
		/** Sends what was not saved again; without it the store does, one by one. */
		onretry?: () => void;
		/** In a layer that covers the page's own (the live view, a sheet): at its foot. */
		layer?: boolean;
	};
	let { store, nameOf, onretry = () => store.retry(), layer = false }: Props = $props();

	const kinds = { bucket: '분류', like: '평가' } as const;
	const lost = $derived(
		(['bucket', 'like'] as const)
			.map((about) => ({ about, ids: store.failed.filter((f) => f.about === about).map((f) => f.id) }))
			.filter((g) => g.ids.length)
	);
	/** What the server said against them. */
	const why = $derived([...new Set(store.failed.flatMap((f) => f.why || []))].join(', '));

	const calls = (key: string) => (key.startsWith('request:') ? `요청 ${key.slice(8)}` : nameOf([key.slice(key.indexOf(':') + 1)]));
	const unsaved = $derived(unsavedDrafts());
	const elsewhere = $derived(clashingDrafts().filter((key) => !fieldShown(key)));
	/** The note whose two texts are shown. */
	let opened = $state('');

	let box = $state<HTMLElement>();
	/** The keyboard goes on to the page's tab, or to the layer. */
	const next = () => (box?.closest<HTMLElement>('[role="dialog"]') ?? document.querySelector<HTMLElement>('[data-hub] [role="tab"][aria-selected="true"]'))?.focus();
	passOn(() => [store.failed, elsewhere], () => box, next);
	const line = 'border-t bg-destructive/10 px-4 py-1 text-xs leading-relaxed break-keep text-destructive max-md:px-2';
	// (the space before a button belongs to what it follows: one that goes to the next line starts at its edge)
	const button = 'mr-1.5 inline-flex h-6 items-center rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-foreground';
</script>

<div bind:this={box} role="alert" class={layer ? 'sticky bottom-0 z-10 mt-auto shrink-0 bg-popover' : 'contents'} data-save-line>
	{#if layer && store.slow}<p class="border-t px-4 py-1 text-xs leading-relaxed text-muted-foreground max-md:px-2" role="status" data-saving>저장 중</p>{/if}
	{#if store.error}<p class={line} data-save-error>{store.error}</p>{/if}
	{#if lost.length}
		<p class={line} data-save-failed>
			<span class="mr-1.5">저장하지 못했습니다: {#each lost as g, i (g.about)}{i ? ', ' : ''}<span class="text-foreground">{nameOf(g.ids)}</span>의 {kinds[g.about]}{/each}{#if why}(서버의 답: {why}){/if}</span>
			<button type="button" class={button} onclick={onretry} data-save-retry>다시 저장</button>
			<button type="button" class={button} onclick={() => store.letGo()} data-save-letgo>닫기</button>
		</p>
	{/if}
	{#if unsaved.length}
		<p class={line} data-save-notes>
			메모를 아직 저장하지 못했습니다: <span class="text-foreground">{unsaved.map(calls).join(', ')}</span>. 쓰던 글은 칸에 남아 있고, 서버에 닿으면 다시 보냅니다.
		</p>
	{/if}
	{#each elsewhere as key (key)}
		<p class={line} data-save-clash={key}>
			그사이 다른 창에서 저장한 글이 있어 메모를 저장하지 않았습니다: <span class="mr-1.5 text-foreground">{calls(key)}</span>
			<button type="button" class={button} onclick={() => (opened = key)}>두 글 보기</button>
		</p>
	{/each}
</div>

<Dialog.Root bind:open={() => elsewhere.includes(opened), (o) => { if (!o) opened = ''; }}>
	<Dialog.Content class="sm:max-w-md" data-over-viewer>
		<Dialog.Header>
			<Dialog.Title>{opened ? calls(opened) : ''}</Dialog.Title>
			<Dialog.Description class="text-pretty break-keep">그사이 다른 창에서 저장한 글이 있어 쓰던 글을 저장하지 않았습니다. 어느 글을 남길지 고릅니다.</Dialog.Description>
		</Dialog.Header>
		<NoteClash draftKey={opened} alone />
	</Dialog.Content>
</Dialog.Root>
