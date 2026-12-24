<script lang="ts">
	// The 사이트 and 구상 tabs of a project's 참고 page (/sites/<project>/refs/): items of the hub's one
	// reference list in groups (its sets, see judge.ts). Pick a group, watch an item's scroll recording
	// or step through its stills, press like or dislike. One at a time, large, with the list of its
	// group beside it; a long group scrolls in its own column, under the headings of its sections, so
	// the page itself needs no long scroll. Where the stills are described, a line under the stage says
	// what is on it. The marks are saved on the project's board state (its API, one route up; the page
	// holds the store, so its tab can count them) under each item's id (`ref-<slug>`, `idea-<slug>`),
	// which the board's own views never list; without the preview server they stay in this browser,
	// as on the board. An item the owner discards (bucket 'drop' on the same entry, as the board's
	// 버림) leaves its group, its counts and the steps between items, and waits on the page's 「버린 것」
	// tab (hub/Discarded.svelte). Recordings and stills are linked only in the browser (the prerender
	// never follows them), so a checkout without the media still builds; a file that is not on this
	// machine says so.
	import { onMount, tick, untrack } from 'svelte';
	import { replaceState } from '$app/navigation';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Film from '@lucide/svelte/icons/film';
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { commandOf, keyBelongsElsewhere } from '#lib/board/view/keys.js';
	import NoteArea from '#lib/board/view/NoteArea.svelte';
	import { onePress } from '#lib/board/view/held.js';
	import Rating from '#lib/board/view/Rating.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Kbd } from '#lib/components/ui/kbd/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import By from '#lib/hub/By.svelte';
	import CopyLink from '#lib/hub/CopyLink.svelte';
	import { discardsAgain } from '#lib/hub/discard.js';
	import { framePlace } from '#lib/hub/HubFrame.svelte';
	import { passOn } from '#lib/hub/passOn.svelte.js';
	import { rowOn } from '#lib/hub/row.js';
	import { objectMarker } from '#lib/hub/words.js';
	import { cn } from '#lib/utils.js';
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import type { JudgeGroup, JudgeSite } from './judge.js';

	let {
		store,
		groups,
		sites,
		hint,
		ratio = '16/9',
		boundList = false,
		noun = '사이트'
	}: {
		store: BoardStore;
		groups: JudgeGroup[];
		/** Every group's sites, each group's in the order of its list. */
		sites: JudgeSite[];
		/** The line beside the group tabs: what a like or a dislike is for. */
		hint: string;
		/** The shape of the recordings and stills. */
		ratio?: '16/9' | '16/10';
		/** On a wide screen, the list scrolls in its own column, no taller than the window (for
		 * groups too long to read beside the stage). */
		boundList?: boolean;
		/** What one item is called in the labels and messages ('사이트', or '페이지' for pages of ours). */
		noun?: string;
	} = $props();

	/** A group's sites the owner has not discarded. */
	const sitesOf = (g: string) => sites.filter((s) => s.group === g && store.item(s.id).bucket !== 'drop');
	const aspect = $derived(ratio === '16/10' ? 'aspect-[16/10]' : 'aspect-video');

	let mounted = $state(false);
	/** The page's tab this view is on, as the address names it (its first tab has no name there). */
	let tab = $state('');
	let reduced = $state(false);
	// svelte-ignore state_referenced_locally
	let group = $state(groups[0].id);
	/** The site open in each group (its slug); none until one is: the first of the list is shown. */
	let open = $state<Record<string, string>>({});
	/** What the address asks for and the list has not: said until something is picked, and asked for as long. */
	let named = $state('');
	/** What the stage shows: the recording, or one of the stills. */
	let view = $state<'clip' | number>('clip');
	/** Media that would not load here (not on this machine): `<slug>` a recording, `<slug>:<i>` a
	 * still, `thumb:<slug>:<i>` a still's own small copy, `poster:<slug>` a poster. */
	let missing = $state<Record<string, boolean>>({});
	/** The recording on the stage, to stop it when reduced motion is turned on. */
	let playing: HTMLVideoElement | undefined;

	const info = $derived(groups.find((g) => g.id === group) ?? groups[0]);
	const list = $derived(sitesOf(info.id));
	const inGroup = (g: string, slug: string | undefined) => sites.find((s) => s.group === g && s.slug === slug);
	/** The site shown; none when every site of the group was discarded. One discarded while it is open (in another window),
	 * or that the address asks for though it was, is shown all the same, and said to be: `gone`. */
	const current = $derived(inGroup(info.id, open[info.id]) ?? list[0]);
	const gone = $derived(!!current && store.item(current.id).bucket === 'drop');
	const at = $derived(current ? list.indexOf(current) : -1);
	/** The site before or after it, through every group in turn, over those discarded. */
	const beside = (d: 1 | -1) => {
		const all = groups.flatMap((g) => sites.filter((s) => s.group === g.id));
		for (let i = current ? all.indexOf(current) + d : -1; all[i]; i += d) if (store.item(all[i].id).bucket !== 'drop') return all[i];
	};
	const before = $derived(beside(-1));
	const after = $derived(beside(1));
	const mark = $derived(current ? store.item(current.id) : {});
	const hands = $derived(current ? store.signed(current.id) : {});
	/** Whoever decided the first of them, said over the whole (as in the board's Verdict). */
	const first = $derived(hands.bucket ?? hands.like ?? hands.note);
	const section = $derived(info.sections?.find((s) => s.id === current?.section));
	/**
	 * The discards pressed here and saved, with the order they were pressed in. The line under the button names the last
	 * one pressed that is discarded still: a later one that failed, or one brought back, leaves the one before it said; a
	 * 되살리기 that fails says it again. One the saved board shows brought back (here, or in another window) leaves the
	 * list: discarded again elsewhere, it is not this page's to undo.
	 */
	let saved = $state<{ n: number; id: string; slug: string; group: string; name: string }[]>([]);
	let discards = 0;
	/** The last discard pressed before another site was opened: one whose save answers after that is not said. */
	let cleared = 0;
	/** Counts the owner's moves (a site, a group, a discard, 되돌리기): a failed discard puts the view back only if there
	 * was none since. */
	let navs = 0;
	const dropped = $derived(
		saved
			.filter((e) => store.item(e.id).bucket === 'drop')
			.reduce<(typeof saved)[number] | null>((a, e) => (!a || e.n > a.n ? e : a), null)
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
		undoHeld = document.activeElement?.matches('[data-undo]') ?? false;
	});
	$effect(() => {
		void dropped?.n;
		if (!undoHeld) return;
		undoHeld = false;
		void tick().then(() => {
			if (document.activeElement !== document.body) return;
			(document.querySelector<HTMLElement>('[data-undo]') ?? document.querySelector<HTMLElement>('[data-discard]'))?.focus();
		});
	});
	/** The keyboard was on a control that has just gone (a button, a row): it goes on to 되돌리기 (or `to`) — unless it
	 * has moved to another control meanwhile (it is then neither on the page's body nor on a panel around 되돌리기). */
	const toUndo = (to = '[data-undo]') =>
		void tick().then(() => {
			const undo = document.querySelector<HTMLElement>(to);
			const at = document.activeElement;
			if (undo && (!at || at === document.body || at.contains(undo))) undo.focus();
		});
	/** False once the view is left: a save that answers later changes nothing on the page or in the address. */
	let alive = true;
	/** The list under its section headings (one run with no heading when the group has none). */
	const runs = $derived.by(() => {
		const out: { heading?: string; sites: JudgeSite[] }[] = [];
		for (const s of list) {
			const heading = info.sections?.find((x) => x.id === s.section)?.name;
			const last = out[out.length - 1];
			if (last && last.heading === heading) last.sites.push(s);
			else out.push({ heading, sites: [s] });
		}
		return out;
	});
	/** The saved marks have been read: a press before that would be made on an empty screen. */
	const ready = $derived(store.known);
	/** The recording's button and the stills, under the stage: one row of up to seven, else rows of six. */
	const cells = $derived(current ? (current.clip ? 1 : 0) + current.stills.length : 0);
	const captioned = $derived(current?.stills.some((s) => s.caption) ?? false);

	/** What the stage is showing, said in a line — for the sites whose stills are described. */
	const caption = $derived.by(() => {
		if (!captioned || !current) return undefined;
		// Nothing on the stage (the file is not on this machine): the stage says so, the line stays empty.
		if (missing[view === 'clip' ? current.slug : `${current.slug}:${view}`]) return '';
		return view === 'clip' ? (current.clipCaption ?? '') : (current.stills[view]?.caption ?? '');
	});

	const host = (url: string) => new URL(url).host.replace(/^www\./, '');
	const likes = (g: string, v: 1 | -1) => sitesOf(g).filter((s) => store.item(s.id).like === v).length;
	const firstView = (s: JudgeSite): 'clip' | number => (s.clip ? 'clip' : 0);

	onMount(() => {
		// The address names the group and the site, so a link can point at one.
		const q = new URLSearchParams(location.search);
		const asked = q.get('ref') ?? '';
		tab = q.get('v') ?? '';
		const there = sites.find((s) => s.slug === asked);
		const g = groups.find((x) => x.id === q.get('lens'));
		if (there) {
			group = there.group;
			open[there.group] = there.slug;
		} else {
			named = asked;
			if (g) group = g.id;
		}
		if (current) view = firstView(current);
		reveal();

		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		const onMotion = () => {
			reduced = mq.matches;
			if (reduced) playing?.pause();
		};
		mq.addEventListener('change', onMotion);
		mounted = true;
		return () => {
			alive = false;
			mq.removeEventListener('change', onMotion);
		};
	});

	// The shown site changes, also under the view (the first of the list was not the first once the marks were read; the
	// last site of a group discarded, or one brought back into an empty group): the stage starts over on the new one, and
	// the address names it, or only the group when none is left. (Not in the place of one it asks for and that is not
	// there.) What is shown once the marks have been read is open.
	let shownSlug: string | undefined;
	$effect(() => {
		const s = current;
		const slug = s?.slug ?? '';
		if (s && ready) untrack(() => (open[info.id] = slug));
		if (slug === shownSlug) return;
		const first = shownSlug === undefined;
		shownSlug = slug;
		if (first) return;
		untrack(() => {
			if (s) view = firstView(s);
			if (!named) place();
		});
	});

	/** Brings the open site's row into sight inside the list's own scroll (down a bounded list on a
	 * wide screen, across the row of a narrow one). The page itself does not move. */
	function reveal() {
		void tick().then(() => {
			if (!current) return;
			const row = document.querySelector<HTMLElement>(`[data-ref="${current.slug}"]`);
			const nav = row?.closest('nav');
			if (!row || !nav) return;
			const r = row.getBoundingClientRect();
			const n = nav.getBoundingClientRect();
			if (nav.scrollHeight > nav.clientHeight) {
				if (r.top < n.top) nav.scrollTop -= n.top - r.top;
				else if (r.bottom > n.bottom) nav.scrollTop += r.bottom - n.bottom;
			}
			if (nav.scrollWidth > nav.clientWidth) {
				if (r.left < n.left) nav.scrollLeft -= n.left - r.left;
				else if (r.right > n.right) nav.scrollLeft += r.right - n.right;
			}
		});
	}

	// Inside the page's frame the place is written through it, so the frame brings this tab back at
	// the same site after another tab or Back.
	const writePlace = framePlace();
	const placeOf = (s: JudgeSite) => `lens=${s.group}&ref=${encodeURIComponent(s.slug)}`;

	function place() {
		named = '';
		const search = current ? placeOf(current) : `lens=${info.id}`;
		if (writePlace) writePlace(search);
		else void replaceState(`?${search}`, {});
	}

	function pickGroup(next: string) {
		const g = groups.find((x) => x.id === next);
		if (!g || g.id === group) return;
		navs++;
		// (one discarded since it was open there is not opened again)
		const was = inGroup(g.id, open[g.id]);
		if (was && store.item(was.id).bucket === 'drop') open[g.id] = '';
		group = g.id;
		if (current) view = firstView(current);
		place();
		reveal();
	}

	/** The discards (by their press) whose 되돌리기 is saving: opening another site keeps them, so one that fails is said
	 * again. */
	const undoing = new Set<number>();

	function select(s: JudgeSite) {
		saved = saved.filter((e) => undoing.has(e.n));
		cleared = discards;
		show(s);
	}

	/** Opens a site, leaving the line under the button as it is. */
	function show(s: JudgeSite) {
		navs++;
		group = s.group;
		open[s.group] = s.slug;
		view = firstView(s);
		place();
		reveal();
	}

	/** The next or the previous site; past the end of a group, the nearest group's with a site left. */
	function step(d: 1 | -1) {
		const next = d === 1 ? after : before;
		if (!next) return;
		select(next);
		// The pressed button may be gone (another group's panel is built anew) or disabled (the
		// first or the last site): the keyboard stays on a step button.
		void tick().then(() =>
			(
				document.querySelector<HTMLElement>(`[data-step="${d}"]:not(:disabled)`) ??
				document.querySelector<HTMLElement>('[data-step]:not(:disabled)')
			)?.focus()
		);
	}

	function onListKey(e: KeyboardEvent) {
		const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
		if (!d) return;
		const nav = e.currentTarget as HTMLElement;
		const from = (e.target as HTMLElement).closest<HTMLElement>('[data-ref]')?.dataset.ref;
		const i = list.findIndex((s) => s.slug === from);
		const next = list[(i < 0 ? at : i) + d];
		if (!next) return;
		e.preventDefault();
		select(next);
		void tick().then(() => nav.querySelector<HTMLElement>(`[data-ref="${next.slug}"]`)?.focus());
	}

	/** Left and right on the strip under the stage show the previous or the next still. */
	function onStripKey(e: KeyboardEvent) {
		const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
		if (!d) return;
		// (at either end too: the page would go on to another site)
		e.preventDefault();
		const strip = e.currentTarget as HTMLElement;
		const buttons = [...strip.querySelectorAll<HTMLButtonElement>('button')];
		const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
		const next = buttons[(i < 0 ? 0 : i) + d];
		if (!next) return;
		next.click();
		next.focus();
	}

	/**
	 * Discard the site shown: the next of its group (else the one before) opens at once, and the address names it. A save
	 * that fails puts the site back, if the owner has not moved since, and the keyboard on its button if it was left on
	 * none. (`left`: one that was not saved before, and goes again; what is shown stays, if that is another by now.)
	 */
	async function discard(left = current) {
		if (!ready || !left) return;
		const mine = ++discards;
		const g = left.group;
		const shown = left.id === current?.id;
		const next = shown ? (list[at + 1] ?? list[at - 1]) : undefined;
		if (shown) {
			named = '';
			open[g] = next?.slug ?? '';
		}
		if (next) {
			view = firstView(next);
			place();
		}
		// a discard is a move too: a later one, made while this one is saving, is not undone by this one failing
		const was = shown ? ++navs : -1;
		const ok = await store.send({ op: 'item', id: left.id, patch: { bucket: 'drop' } });
		if (!alive) return;
		if (ok) {
			// said once the saved board has it discarded (not a later press of it still saving), unless another site was
			// opened since the press
			// (it takes the place of an earlier discard of the same site, and not of a later one whose save answered first)
			if (
				mine > cleared &&
				store.base.items[left.id]?.bucket === 'drop' &&
				!saved.some((e) => e.id === left.id && e.n > mine)
			)
				saved = [...saved.filter((e) => e.id !== left.id), { n: mine, id: left.id, slug: left.slug, group: g, name: left.name }];
			// The group is empty now: the keyboard goes to the 되돌리기 that takes the button's place.
			if (shown && !next) toUndo();
		} else if (navs === was) {
			open[g] = left.slug;
			if (next) {
				view = firstView(left);
				place();
			}
			// the button came back with the site: the keyboard, left on none (the button had gone), goes back to it
			void tick().then(() => {
				if (document.activeElement === document.body) document.querySelector<HTMLElement>('[data-discard]')?.focus();
			});
		}
	}

	// svelte-ignore state_referenced_locally
	discardsAgain(store, (id) => {
		const s = sites.find((x) => x.id === id);
		if (s) void discard(s);
		return !!s;
	});

	/**
	 * 되돌리기: the site comes back and is opened again at once, and the keyboard goes to its row. A save that fails takes
	 * it away again (what was open before is, if the owner has not moved since) and leaves 되돌리기 to press again.
	 */
	function undo() {
		const d = dropped;
		if (!d) return;
		const from = current;
		const g = info.id;
		undoing.add(d.n);
		const saving = store.send({ op: 'item', id: d.id, patch: { bucket: null } });
		void saving.then(() => undoing.delete(d.n));
		// Only what the store shows as back is opened (a change it could not even start to save leaves the view as it is).
		if (store.item(d.id).bucket !== 'drop') {
			const s = sites.find((x) => x.slug === d.slug);
			if (s) {
				show(s);
				// 되돌리기 is gone with the line: the keyboard goes to the site's row, straight away (not when the save answers)
				void tick().then(() => document.querySelector<HTMLElement>(`[data-ref="${s.slug}"]`)?.focus());
			}
		}
		const was = navs;
		// failed, the site is discarded again and the line says it once more
		void saving.then((ok) => {
			if (ok || !alive) return;
			if (navs === was) {
				open[d.group] = '';
				if (from) show(from);
				else group = g;
			}
			toUndo();
		});
	}

	const toRow = () => document.querySelector<HTMLElement>(`[data-ref="${current?.slug}"]`)?.focus();
	/** 되살리기, on the site shown though it was discarded: it has its row again, which gets the keyboard. */
	function bringBack() {
		if (!ready || !current) return;
		void store.send({ op: 'item', id: current.id, patch: { bucket: null } }).then((ok) => {
			if (!ok && alive) toUndo('[data-gone-restore]');
		});
		void tick().then(toRow);
	}
	let goneLine = $state<HTMLElement>();
	passOn(() => gone, () => goneLine, toRow);

	/** The board's keys, for what this page has: ← → (or J K) the site before or after, + − 0 its rating, N its note. */
	function onkeydown(e: KeyboardEvent) {
		// (before the marks have been read nothing of them is seen)
		if (store.awaited || e.defaultPrevented || !current || keyBelongsElsewhere(e)) return;
		const c = commandOf(e);
		if (!c) return;
		const d = c.k === 'prev' || (c.k === 'move' && c.dir === 'left') ? -1 : c.k === 'next' || (c.k === 'move' && c.dir === 'right') ? 1 : 0;
		// (← → on the recording move in it)
		if (d && !(c.k === 'move' && (e.target as HTMLElement).closest('video'))) {
			const next = d === 1 ? after : before;
			if (!next) return;
			e.preventDefault();
			select(next);
		} else if (c.k === 'note') {
			e.preventDefault();
			document.querySelector<HTMLElement>('[data-judged] [data-note]')?.focus();
		} else if ((c.k === 'like' || c.k === 'dislike' || c.k === 'clear') && ready) {
			e.preventDefault();
			// (a held key rates once)
			if (e.repeat) return;
			const v = c.k === 'like' ? 1 : c.k === 'dislike' ? -1 : 0;
			void store.send({ op: 'item', id: current.id, patch: { like: mark.like === v ? 0 : v, reasons: [] } });
		}
	}

	// A recording starts when it is shown, muted; with reduced motion it waits on its poster.
	function start(video: HTMLVideoElement) {
		playing = video;
		video.muted = true;
		if (!reduced) video.play().catch(() => {});
		return () => {
			if (playing === video) playing = undefined;
		};
	}

	const thumb = (on: boolean) =>
		cn(
			'relative overflow-hidden rounded-md border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
			aspect,
			on ? 'border-foreground' : 'border-border opacity-70 hover:opacity-100'
		);
</script>

<svelte:window {onkeydown} />

<Tabs.Root value={info.id} onValueChange={pickGroup} class="grid gap-3">
	<div class="contents" role="status">
		{#if named}<p class="text-xs text-muted-foreground" data-named-line>이 목록에 없는 {noun}입니다: <span class="text-foreground [overflow-wrap:anywhere]">{named}</span></p>{/if}
	</div>
	<div class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
		<Tabs.List aria-label="참고 묶음" class="h-8 max-w-full max-sm:flex-wrap max-sm:group-data-horizontal/tabs:h-auto">
			{#each groups as g (g.id)}
				{@const count = `${likes(g.id, 1) + likes(g.id, -1)}/${sitesOf(g.id).length}`}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Tabs.Trigger {...props} value={g.id} class="h-7 gap-1.5 px-2.5 text-[13px]" data-group-tab={g.id}>
								{g.name}
								<span
									class={cn('text-xs text-muted-foreground tabular-nums', !store.known && 'invisible')}
									aria-label={store.known ? `좋아요 ${likes(g.id, 1)}, 싫어요 ${likes(g.id, -1)}` : undefined}>{count}</span
								>
							</Tabs.Trigger>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>{store.known ? `판정한 ${noun} ${count} (좋아요 ${likes(g.id, 1)} · 싫어요 ${likes(g.id, -1)})` : g.name}</Tooltip.Content>
				</Tooltip.Root>
			{/each}
		</Tabs.List>
		<!-- (on a line of its own where the tabs leave it no room for one) -->
		<p class="min-w-0 flex-[1_1_22rem] text-xs text-muted-foreground">{hint}</p>
		{#if store.mode === 'local'}<Badge variant="outline">이 브라우저에만 저장</Badge>{/if}
	</div>

	{#each groups as g (g.id)}
		<Tabs.Content value={g.id} class="mt-0">
			{#if g.id === info.id && !current}
				<div class="grid h-[calc(100dvh-11.5rem)] place-items-center rounded-lg border bg-muted/40">
					<div class="grid max-w-sm gap-1 text-center">
						<p class="text-sm font-medium">{info.name} 묶음의 {noun}{objectMarker(noun)} 모두 버렸습니다</p>
						<p class="text-xs text-muted-foreground">「버린 것」 탭에서 되살릴 수 있습니다.</p>
						{#if dropped}
							<p class="text-xs text-muted-foreground" role="status">
								버렸습니다: {dropped.name}
								{#key dropped.n}<button type="button" data-undo aria-label={`${dropped.name} 되돌리기`} class="ml-1 inline-block leading-6 text-foreground underline underline-offset-4" onkeydown={onePress} onclick={undo}>되돌리기</button>{/key}
							</p>
						{/if}
					</div>
				</div>
			{:else if g.id === info.id && current}
				<div class="grid grid-cols-[15rem_minmax(0,1fr)_21rem] items-start gap-4 max-xl:grid-cols-[11.5rem_minmax(0,1fr)_17.5rem] max-xl:gap-3 max-lg:grid-cols-1">
					<!-- The group and its sites -->
					<div class={cn('grid content-start gap-3', boundList && 'lg:flex lg:max-h-[calc(100dvh-7.5rem)] lg:flex-col')}>
						<dl class="grid shrink-0 gap-1 text-xs leading-snug text-muted-foreground">
							{#each info.about as [label, text] (label)}
								<div><dt class="inline font-medium text-foreground">{label}</dt> <dd class="inline">{text}</dd></div>
							{/each}
						</dl>
						<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
						<nav
							aria-label="{info.name} 참고 {noun}"
							class={cn(
								'grid content-start gap-0.5 max-lg:grid-flow-col max-lg:auto-cols-[9.5rem] max-lg:overflow-x-auto max-lg:pb-1',
								boundList && 'min-h-0 lg:-mx-1 lg:overflow-y-auto lg:px-1'
							)}
							onkeydown={onListKey}
						>
							{#each runs as run, ri (ri)}
								{#if run.heading}
									<p class={cn('px-1 pb-1 text-xs font-medium text-muted-foreground max-lg:hidden', ri > 0 ? 'pt-3' : 'pt-0.5')}>{run.heading}</p>
								{/if}
								{#each run.sites as s (s.slug)}
									{@const m = store.item(s.id)}
									<button
										type="button"
										data-ref={s.slug}
										tabindex={s.slug === (gone ? list[0].slug : current.slug) ? 0 : -1}
										aria-current={s.slug === current.slug ? 'true' : undefined}
										class={cn(
											'flex min-w-0 items-center gap-2 rounded-lg border border-transparent p-1 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
											s.slug === current.slug && rowOn
										)}
										onclick={() => select(s)}
									>
										<span class={cn('w-[5.5rem] shrink-0 overflow-hidden rounded-md bg-muted max-xl:w-14', aspect)}>
											{#if mounted && !missing[`poster:${s.slug}`]}
												<img src={s.poster} alt="" loading="lazy" class="size-full object-cover" onerror={() => (missing[`poster:${s.slug}`] = true)} />
											{/if}
										</span>
										<span class="min-w-0 flex-1 text-sm leading-snug">{s.name}</span>
										{#if m.like === 1}
											<ThumbsUp class="size-3.5 shrink-0" aria-label="좋아요" />
										{:else if m.like === -1}
											<ThumbsDown class="size-3.5 shrink-0 text-muted-foreground" aria-label="싫어요" />
										{/if}
									</button>
								{/each}
							{/each}
						</nav>
					</div>

					<!-- The stage: the recording, or a still -->
					<div class="grid min-w-0 content-start gap-2">
						<div
							class={cn(
								'relative w-full overflow-hidden rounded-lg border bg-muted max-lg:max-h-none',
								aspect,
								cells > 7
									? 'max-h-[calc(100dvh-16rem)]'
									: caption === undefined
										? 'max-h-[calc(100dvh-11.5rem)]'
										: 'max-h-[calc(100dvh-13.25rem)]'
							)}
						>
							{#if mounted}
								{#if view !== 'clip'}
									{@const shown = view}
									{#if missing[`${current.slug}:${shown}`]}
										<p class="absolute inset-0 grid place-items-center px-6 text-center text-sm text-muted-foreground">
											이 기기에는 이 화면이 없습니다. {noun} 링크로 직접 볼 수 있습니다.
										</p>
									{:else}
										<img
											src={current.stills[shown]?.src}
											alt={current.stills[shown]?.caption ?? `${current.name} 화면 ${shown + 1}`}
											class="size-full object-contain"
											onerror={() => (missing[`${current.slug}:${shown}`] = true)}
										/>
									{/if}
								{:else if missing[current.slug]}
									<p class="absolute inset-0 grid place-items-center px-6 text-center text-sm text-muted-foreground">
										이 기기에는 녹화가 없습니다. {noun} 링크로 직접 볼 수 있습니다.
									</p>
								{:else}
									{#key current.slug}
										<video
											{@attach start}
											src={current.clip}
											poster={current.poster}
											muted
											loop
											playsinline
											controls
											preload="metadata"
											class="size-full object-contain"
											aria-label="{current.name} 스크롤 녹화"
											onerror={() => (missing[current.slug] = true)}
										></video>
									{/key}
								{/if}
							{/if}
						</div>
						{#if caption !== undefined}
							<p class="min-h-5 text-xs leading-5 text-muted-foreground lg:truncate" aria-live="polite">{caption}</p>
						{/if}
						<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
						<div
							class={cn('grid gap-1.5', cells > 7 ? 'grid-cols-6' : 'grid-cols-7')}
							role="group"
							aria-label="{current.name} {current.clip ? '녹화와 화면' : '스크롤 화면'}"
							onkeydown={onStripKey}
						>
							{#if current.clip}
								<button type="button" class={thumb(view === 'clip')} tabindex={view === 'clip' ? 0 : -1} aria-pressed={view === 'clip'} onclick={() => (view = 'clip')}>
									{#if mounted && !missing[`poster:${current.slug}`]}
										<img src={current.poster} alt="" class="size-full object-cover" onerror={() => (missing[`poster:${current.slug}`] = true)} />
									{/if}
									<span class="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-sm bg-background/90 px-1 py-0.5 text-xs leading-none whitespace-nowrap">
										<Film class="size-3 max-sm:hidden" aria-hidden="true" />녹화
									</span>
								</button>
							{/if}
							{#each current.stills as still, i (i)}
								{@const key = still.thumb ? `thumb:${current.slug}:${i}` : `${current.slug}:${i}`}
								<button
									type="button"
									class={thumb(view === i)}
									tabindex={view === i ? 0 : -1}
									aria-pressed={view === i}
									aria-label={still.caption ?? `${current.name} 화면 ${i + 1}`}
									title={still.caption}
									onclick={() => (view = i)}
								>
									{#if mounted && !missing[key]}
										<img src={still.thumb ?? still.src} alt="" loading="lazy" class="size-full object-cover" onerror={() => (missing[key] = true)} />
									{/if}
								</button>
							{/each}
						</div>
					</div>

					<!-- What it is, and the owner's mark -->
					<section aria-label={current.name} class="grid content-start gap-3" data-judged>
						<div class="flex items-start gap-2">
							<div class="min-w-0 flex-1">
								<h2 class="text-base leading-snug font-semibold [overflow-wrap:anywhere]">{current.name}</h2>
								<div class="flex flex-wrap items-center gap-x-1.5">
									<a
										href={current.url}
										target="_blank"
										rel="noreferrer"
										class="inline-flex min-h-6 items-center gap-0.5 rounded-sm text-xs text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground"
									>
										{current.linkText ?? host(current.url)}<ArrowUpRight class="size-3" aria-hidden="true" /><span class="sr-only">(새 탭)</span>
									</a>
									<CopyLink name={current.name} href="?{tab && `v=${tab}&`}{placeOf(current)}" class="-mr-2" />
								</div>
							</div>
							<div class="flex shrink-0 items-center gap-1">
								{#if !gone}<span class="mr-1 text-xs text-muted-foreground tabular-nums">{at + 1} / {list.length}</span>{/if}
								<Button variant="outline" size="icon-sm" aria-label="이전 {noun}" data-step="-1" disabled={!before} onclick={() => step(-1)}>
									<ChevronLeft />
								</Button>
								<Button variant="outline" size="icon-sm" aria-label="다음 {noun}" data-step="1" disabled={!after} onclick={() => step(1)}>
									<ChevronRight />
								</Button>
							</div>
						</div>
						{#if gone}
							<p bind:this={goneLine} class="text-xs leading-relaxed break-keep text-muted-foreground" role="status" data-gone>
								버린 {noun}입니다. 목록과 참고에서 빠져 있습니다.
								<button type="button" class="ml-1 inline-block leading-6 text-foreground underline underline-offset-4" onclick={bringBack} data-gone-restore>되살리기</button>
							</p>
						{/if}

						<div class="grid gap-2">
							<div class="flex min-w-0 items-baseline justify-between gap-3">
								<h3 class="shrink-0 text-xs text-muted-foreground">판정</h3>
								<By hand={first} />
							</div>
							<Rating board={store} id={current.id} name={current.name} />
							{#if hands.like !== first}<By hand={hands.like} of="평가" class="justify-self-end" />{/if}
							<By hand={hands.reasons} of="이유" class="justify-self-end" />
							<NoteArea value={mark.note ?? ''} draftKey="item:{current.id}" label="{current.name} 메모" onleave={toRow} />
							{#if hands.note !== first}<By hand={hands.note} of="메모" class="justify-self-end" />{/if}
						</div>

						{#if section?.note}
							<p class="text-xs leading-snug text-muted-foreground">
								<span class="font-medium text-foreground">{section.name}</span>
								{section.note}
							</p>
						{/if}
						<dl class="grid gap-2.5">
							{#each current.fields as [label, text] (label)}
								<div>
									<dt class="text-xs text-muted-foreground">{label}</dt>
									<dd class="text-sm leading-relaxed">{text}</dd>
								</div>
							{/each}
						</dl>
						{#if current.fonts?.length || current.palette?.length}
							<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
								{#if current.fonts?.length}<span>{current.fonts.join(' · ')}</span>{/if}
								{#if current.palette?.length}
									<span class="inline-flex gap-[3px]" aria-hidden="true">
										{#each current.palette as hex (hex)}
											<i class="size-3.5 rounded-[3px] outline-1 -outline-offset-1 outline-black/15" style:background={hex} title={hex}></i>
										{/each}
									</span>
								{/if}
							</div>
						{/if}
						{#if current.aside}
							<p class="text-xs text-muted-foreground">{current.aside}</p>
						{/if}

						<div class="grid gap-1.5 pt-1">
							{#if !gone}<Button variant="outline" size="sm" class="justify-self-start" disabled={!ready} data-discard onkeydown={onePress} onclick={() => discard()}><Trash2 />이 {noun} 버림</Button>{/if}
							<p class="text-xs leading-relaxed text-muted-foreground" role="status">
								{#if dropped}
									버렸습니다: {dropped.name}
									{#key dropped.n}<button type="button" data-undo aria-label={`${dropped.name} 되돌리기`} class="ml-1 inline-block leading-6 text-foreground underline underline-offset-4" onkeydown={onePress} onclick={undo}>되돌리기</button>{/key}
								{:else if !gone}
									낡았거나 취향에서 멀어졌으면 목록과 참고에서 뺍니다. 「버린 것」 탭에서 되살릴 수 있습니다.
								{/if}
							</p>
						</div>
						<div class="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-muted px-2.5 py-2 text-xs text-muted-foreground max-md:hidden">
							<span><Kbd>←</Kbd><Kbd>→</Kbd> 옮기기</span>
							<span><Kbd>+</Kbd><Kbd>−</Kbd> 평가</span>
							<span><Kbd>0</Kbd> 지우기</span>
							<span><Kbd>N</Kbd> 메모</span>
						</div>
					</section>
				</div>
			{/if}
		</Tabs.Content>
	{/each}
</Tabs.Root>
