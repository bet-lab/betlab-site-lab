<script lang="ts">
	// The 효과 tab of a project's 참고 page: what other sites do while they scroll, recorded, to choose
	// the kinds of effect from. It shows the effects of the hub's one list (src/lib/library/) that
	// the page gives it, under their sets, each playing while it is on screen; the recordings are kept
	// out of git. An effect is rated, noted and discarded as a site is on the 사이트 tab, under its entry
	// `fx-<slug>` in the project's board state; a discarded one (bucket 'drop') leaves the list and
	// waits on the page's 「버린 것」 tab.
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Maximize2 from '@lucide/svelte/icons/maximize-2';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import NoteArea from '#lib/board/view/NoteArea.svelte';
	import DroppedLine from '#lib/board/view/DroppedLine.svelte';
	import { onePress } from '#lib/board/view/held.js';
	import Rating from '#lib/board/view/Rating.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import By from '#lib/hub/By.svelte';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import { discardsAgain } from '#lib/hub/discard.js';
	import { frameUnanchor } from '#lib/hub/HubFrame.svelte';
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import { markKey, mediaUrl, type EffectRef, type RefSet } from '#lib/library/index.js';
	import { concepts } from '#lib/refs/concepts.js';
	import Clip from '#lib/specs-draft/Clip.svelte';

	let {
		store,
		effects,
		groups,
		root
	}: {
		/** The project's board state, which keeps the owner's discards (its entries `fx-<slug>`). */
		store: BoardStore;
		effects: EffectRef[];
		/** The sets of the effects, in order. */
		groups: RefSet[];
		/** The relative way from the page to the site root (its files are addressed from there). */
		root: string;
	} = $props();

	/** Whether the effect of this board entry (`fx-<slug>`, markKey) has been discarded. */
	const isDropped = (entry: string) => store.item(entry).bucket === 'drop';
	/**
	 * The effects discarded here and saved, with the order they were pressed in, said at the top with a way back. The line
	 * names the last one pressed that is discarded still: a later one that failed, or one brought back, leaves the one
	 * before it said; a 되돌리기 that fails says it again. One the saved board shows brought back (here, or in another
	 * window) leaves the list: discarded again elsewhere, it is not this page's to undo.
	 */
	let saved = $state<{ n: number; id: string; name: string }[]>([]);
	let discards = 0;
	const dropped = $derived(
		saved.filter((e) => isDropped(e.id)).reduce<(typeof saved)[number] | null>((a, e) => (!a || e.n > a.n ? e : a), null)
	);
	$effect(() => {
		const keep = saved.filter((e) => store.base.items[e.id]?.bucket === 'drop');
		if (keep.length !== saved.length) saved = keep;
	});
	// The line comes to name another discard (a save answering, another window's change read): its 되돌리기 is a new
	// button. One that held the keyboard hands it on — to the new 되돌리기, else to the button that discards.
	let undoHeld = false;
	$effect.pre(() => {
		void dropped?.n;
		undoHeld = document.activeElement?.matches('.effects [data-undo]') ?? false;
	});
	$effect(() => {
		void dropped?.n;
		if (!undoHeld) return;
		undoHeld = false;
		void tick().then(() => {
			if (document.activeElement !== document.body) return;
			(document.querySelector<HTMLElement>('.effects [data-undo]') ?? document.querySelector<HTMLElement>('.effects [data-drop]'))?.focus();
		});
	});
	// Inside the page's frame the anchor is dropped through it, so the place it keeps for this tab loses it too.
	const unanchor = frameUnanchor();
	const button = (id: string | undefined) =>
		id === undefined ? null : document.querySelector<HTMLElement>(`.effects [data-drop="${id}"]`);

	/**
	 * The card goes at once, and its button with it: the keyboard moves to the next card's 버림 (else the one before, else
	 * the page's tab). A save that fails brings the card back, and the keyboard to it if it has stayed where it was put.
	 * An address that pointed at the card (its anchor, #e13) stops pointing at it.
	 */
	async function discard(e: EffectRef) {
		const [id, name] = [markKey(e), `${e.n} ${e.title}`];
		if (location.hash === `#e${e.n}`) {
			// the rest of the address stays, and in the frame it goes on naming this tab (an anchor alone may have named it)
			if (unanchor) unanchor();
			else void replaceState(location.pathname + location.search, {});
			asked = 0;
		}
		const all = [...document.querySelectorAll<HTMLElement>('.effects [data-drop]')].map((b) => b.dataset.drop);
		const i = all.indexOf(id);
		const near = all[i + 1] ?? all[i - 1];
		const mine = ++discards;
		const saving = store.send({ op: 'item', id: id, patch: { bucket: 'drop' } });
		await tick();
		const put = button(near) ?? document.querySelector<HTMLElement>('[data-hub] [role="tab"][aria-selected="true"]');
		if (!button(id)) put?.focus({ preventScroll: true });
		if (await saving) {
			// said once the saved board has it discarded (not a later press of it still saving)
			// (it takes the place of an earlier discard of the same effect, and not of a later one whose save answered first)
			if (store.base.items[id]?.bucket === 'drop' && !saved.some((e) => e.id === id && e.n > mine))
				saved = [...saved.filter((e) => e.id !== id), { n: mine, id, name }];
			return;
		}
		await tick();
		const at = document.activeElement;
		const back = button(id);
		if (back && (!at || at === put || at === document.body || at.contains(back))) back.focus({ preventScroll: true });
	}
	// svelte-ignore state_referenced_locally
	discardsAgain(store, (id) => {
		const e = effects.find((x) => markKey(x) === id);
		if (e) void discard(e);
		return !!e;
	});
	/** The card comes back at once, and the keyboard goes to it; a save that fails leaves 되돌리기 to press again. */
	async function restore(id: string) {
		const saving = store.send({ op: 'item', id: id, patch: { bucket: null } });
		// a change the store could not even start to save leaves the line and the keyboard where they are
		if (isDropped(id)) return;
		await tick();
		button(id)?.focus();
		// failed, the effect is discarded again and the line says it once more
		if (await saving) return;
		await tick();
		const undo = document.querySelector<HTMLElement>('.effects [data-undo]');
		const at = document.activeElement;
		if (undo && (!at || at === document.body || at.contains(undo))) undo.focus();
	}

	const byNumber = $derived(new Map(effects.map((e) => [e.n, e])));

	/** The effect the address points at (#e13): one that was discarded has no card there, which is said instead. */
	let asked = $state(0);
	const readAnchor = () => (asked = Number(/^#e(\d+)$/.exec(location.hash)?.[1] ?? 0));
	onMount(readAnchor);
	const unknown = $derived(asked > 0 && !byNumber.has(asked));
	const gone = $derived.by(() => {
		const e = byNumber.get(asked);
		return e && store.known && isDropped(markKey(e)) ? e : undefined;
	});
	/** Brought back, here or elsewhere: its card, at the place the address pointed at. */
	function toCard() {
		const card = document.getElementById(`e${asked}`);
		card?.scrollIntoView();
		card?.querySelector<HTMLElement>('[data-drop]')?.focus({ preventScroll: true });
	}

	/** The effects whose note has been asked for (one that has a note shows it). */
	let writing = $state<Record<string, boolean>>({});
	/** Opens the note, or puts away an empty one, and gives it the keyboard. */
	function toggleNote(id: string, card: HTMLElement | null) {
		writing[id] = !writing[id];
		if (writing[id]) void tick().then(() => card?.querySelector<HTMLElement>('[data-note]')?.focus());
	}

	/** The recording over the whole screen, with the browser's own controls (on an iPhone, its own player). */
	function enlarge(card: HTMLElement | null) {
		const video = card?.querySelector<HTMLVideoElement & { webkitEnterFullscreen?: () => void }>('video');
		if (video?.requestFullscreen) void video.requestFullscreen().catch(() => {});
		else video?.webkitEnterFullscreen?.();
	}
	const cardOf = (e: Event) => (e.currentTarget as HTMLElement).closest<HTMLElement>('article');
</script>

{#snippet out(url: string, text: string)}
	<a
		href={url}
		target="_blank"
		rel="noopener noreferrer"
		class="inline-flex min-h-6 min-w-0 items-center gap-0.5 rounded-sm text-xs text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground"
		><span class="truncate">{text}</span><ArrowUpRight class="size-3 shrink-0" aria-hidden="true" /><span class="sr-only">(새 탭)</span></a
	>
{/snippet}

<svelte:window onhashchange={readAnchor} onpopstate={readAnchor} />

<div class="effects grid gap-8 pb-8">
	<!-- (under the bar wherever the page stands: the browser may have gone to the card before it was known to be discarded) -->
	<DroppedLine class="sticky top-(--top-h) z-20 -mx-4 -mb-5 border-b bg-background px-4 py-1 max-md:-mx-2 max-md:px-2" said={gone && !dropped ? `버린 효과입니다: ${gone.n} ${gone.title}` : ''} onback={() => gone && void restore(markKey(gone))} next={toCard} />
	<div class="contents" role="status">
		{#if unknown}<p class="-mb-5 text-xs leading-6 text-muted-foreground" data-named-line>이 목록에 없는 효과입니다: <span class="text-foreground">{asked}</span></p>{/if}
	</div>
	{#if dropped}
		<p class="sticky top-(--top-h) z-20 -mx-4 -mb-5 border-b bg-background px-4 py-1 text-xs leading-6 text-muted-foreground max-md:-mx-2 max-md:px-2" role="status">
			버렸습니다: {dropped.name}
			{#key dropped.n}<button type="button" data-undo aria-label={`${dropped.name} 되돌리기`} class="ml-1 inline-block leading-6 text-foreground underline underline-offset-4" onkeydown={onePress} onclick={() => dropped && restore(dropped.id)}>되돌리기</button>{/key}
		</p>
	{/if}
	{#each groups as g (g.id)}
		<section class="grid gap-3">
			<h2 class="text-sm font-semibold">{g.name}</h2>
			<div class="grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-x-4 gap-y-7">
				{#each effects.filter((e) => e.tags.set === g.id && !isDropped(markKey(e))) as e (e.slug)}
					{@const id = markKey(e)}
					{@const note = store.item(id).note ?? ''}
					{@const hands = store.signed(id)}
					<article id="e{e.n}" class="grid min-w-0 scroll-mt-[calc(var(--top-h)+12px)] content-start gap-2" data-effect={id}>
						<div class="group/clip relative">
							<Clip
								src={e.media.clip && mediaUrl(root, e.media.dir, e.media.clip)}
								poster={mediaUrl(root, e.media.dir, e.media.poster)}
								name={`${e.n} ${e.title}`}
								class="aspect-video rounded-lg border"
							/>
							<button
								type="button"
								aria-label={`${e.n} ${e.title} 크게 보기`}
								title="크게 보기"
								class="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-md bg-black/60 text-white opacity-0 outline-none group-hover/clip:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-white pointer-coarse:opacity-100"
								onclick={(ev) => enlarge(cardOf(ev))}><Maximize2 class="size-3.5" /></button
							>
						</div>
						<div class="grid gap-1">
							<h3 class="text-sm leading-snug font-semibold text-balance"><span class="mr-1.5 font-normal text-muted-foreground tabular-nums">{e.n}</span>{e.title}</h3>
							<p class="leading-relaxed text-pretty">{e.what}</p>
							<p class="leading-relaxed text-pretty text-muted-foreground"><span class="font-medium text-foreground">betlab에서라면</span> {e.use}</p>
							<div class="flex min-w-0 flex-wrap items-center justify-between gap-x-2">
								{@render out(e.url, e.name)}
								<CopyLink look="icon" name={`${e.n} ${e.title}`} href="?v=effects#e{e.n}" class="-mr-1.5" />
							</div>
						</div>
						<Rating board={store} {id} name={`${e.n} ${e.title}`} hints={false}>
							{#snippet more()}
								<Button
									variant="outline"
									size="icon"
									title="메모"
									aria-label={`${e.n} ${e.title} 메모`}
									aria-expanded={!!note || !!writing[id]}
									disabled={!store.known || !!note}
									onclick={(ev: MouseEvent) => toggleNote(id, cardOf(ev))}><MessageSquare /></Button
								>
								<Button
									variant="outline"
									size="icon"
									title="버림"
									aria-label={`${e.n} ${e.title} 버림`}
									data-drop={id}
									onkeydown={onePress}
									disabled={!store.known}
									onclick={() => discard(e)}><Trash2 /></Button
								>
							{/snippet}
						</Rating>
						<By hand={hands.like} of="평가" class="justify-self-end" />
						<By hand={hands.reasons} of="이유" class="justify-self-end" />
						{#if note || writing[id]}
							<NoteArea value={note} draftKey="item:{id}" label={`${e.n} ${e.title} 메모`} />
						{/if}
						<By hand={hands.note} of="메모" class="justify-self-end" />
					</article>
				{/each}
			</div>
		</section>
	{/each}

	<section class="grid gap-3">
		<div class="grid gap-1">
			<h2 class="text-sm font-semibold">컨셉 후보와 쓰는 효과</h2>
			<p class="text-xs text-muted-foreground">시간(하루·계절)을 이야기의 축으로 쓰는 안은 뺐습니다.</p>
		</div>
		<div class="grid grid-cols-[repeat(auto-fill,minmax(min(17rem,100%),1fr))] gap-x-4 gap-y-7">
			{#each concepts as c (c.id)}
				<article class="grid content-start gap-1">
					<h3 class="text-sm leading-snug font-semibold text-balance"><span class="mr-1.5 font-normal text-muted-foreground tabular-nums">{c.id}</span>{c.title}</h3>
					<p class="leading-relaxed text-pretty">{c.story}</p>
					<p class="leading-relaxed text-pretty text-muted-foreground">{c.scroll}</p>
					<ul class="flex flex-wrap gap-x-3 text-xs leading-6" aria-label="{c.title}에 쓰는 효과">
						{#each c.uses as n (n)}
							{@const e = byNumber.get(n)}
							<li>
								{#if e && isDropped(markKey(e))}
									<span class="text-muted-foreground">{n} {e.name}</span>
								{:else}
									<a class="inline-block text-muted-foreground underline underline-offset-4 hover:text-foreground" href="#e{n}">{n} {e?.name}</a>
								{/if}
							</li>
						{/each}
					</ul>
				</article>
			{/each}
		</div>
	</section>

	<p class="text-xs text-muted-foreground">참고용 화면 녹화입니다. 사설망 미리보기에서만 보이고 저장소에는 넣지 않습니다.</p>
</div>
