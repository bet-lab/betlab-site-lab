<script lang="ts">
	// Board v6 (from v5) 시안 tab (the first step): one Card per study — its recording, its elements in scroll
	// order, and where the study goes (its elements follow it). "흐름 보기" opens the study live
	// from the top, ready to play. Revisions sit under the original.
	import { onMount, tick } from 'svelte';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Play from '@lucide/svelte/icons/play';
	import Waves from '@lucide/svelte/icons/audio-waveform';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import Send from '@lucide/svelte/icons/send';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { BoardStore } from '../board/store.svelte.js';
	import { studies, type BoardEl } from '../board/studies.js';
	import { toggleBasket, ui } from '../board/ui.svelte.js';
	import { ROOT, commandOf } from '../board-v2/model.js';
	import { keyBelongsElsewhere } from '../board-v4/keys.js';
	import Tile from './Tile.svelte';
	import Verdict from './Verdict.svelte';

	import { setBucketOf } from './discards.svelte.js';
	import { effective, isDropped } from './facets.js';

	type Props = {
		board: BoardStore;
		elsByStudy: Record<string, BoardEl[]>;
		onopen: (id: string) => void;
		/** Open the study live at the top (and play it through). */
		onflow: (slug: string) => void;
		/** Open the study's spec on the 스펙 tab (a quiet link at the title row's right end). */
		onspec?: (slug: string) => void;
		/** Whether the study has a spec to open (a study without one gets no link). */
		canSpec?: (slug: string) => boolean;
		onhelp?: () => void;
		/** A layer is open over the tab (the live view, the request panel): keys belong to it. */
		paused?: boolean;
		/** The live view stands over the whole tab: the recordings stop. */
		covered?: boolean;
	};
	let { board, elsByStudy, onopen, onflow, onspec, canSpec = () => true, onhelp, paused = false, covered = false }: Props = $props();
	let undecidedOnly = $state(false);
	// A discarded study (버림) has left the tab for the 「버린 것」 tab.
	const liveStudies = $derived(studies.filter((s) => board.item(s.slug).bucket !== 'drop'));
	const shownStudies = $derived(undecidedOnly ? liveStudies.filter((s) => !board.item(s.slug).bucket) : liveStudies);

	let mounted = $state(false);
	onMount(() => (mounted = true));
	/** The cards whose recording was started: each keeps its player, stopped where it was left. */
	let playing = $state<string[]>([]);
	let noRecording = $state<string[]>([]);
	// One recording at a time, and only one that can be seen (Safari goes on playing one out of sight).
	const players = new Set<HTMLVideoElement>();
	function player(v: HTMLVideoElement) {
		players.add(v);
		const onplay = () => {
			for (const other of players) if (other !== v) other.pause();
		};
		v.addEventListener('play', onplay);
		const seen = new IntersectionObserver(([now]) => {
			if (!now.isIntersecting) v.pause();
		});
		seen.observe(v);
		return () => {
			players.delete(v);
			v.removeEventListener('play', onplay);
			seen.disconnect();
		};
	}
	$effect(() => {
		if (covered) for (const v of players) v.pause();
	});

	// Keys: ↑↓ (J K) move between cards; the keys of the 요소 tab act on the card moved to.
	// The card is marked only after a key moved to it, as a focus ring is (a click marks nothing), and
	// only that card shows the keys: the other cards look as they do for the mouse.
	let active = $state('');
	let byKey = $state(false);
	const cardOf = (slug: string) => document.querySelector<HTMLElement>(`[data-study-card="${slug}"]`);
	function headerBottom() {
		return document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
	}
	/** The first card still showing below the sticky header (the one being read). */
	function cardInView() {
		const hb = headerBottom();
		return (
			shownStudies.find((s) => (cardOf(s.slug)?.getBoundingClientRect().bottom ?? 0) > hb + 24)?.slug ?? shownStudies[0]?.slug
		);
	}
	async function moveTo(slug: string | undefined) {
		if (!slug) return;
		active = slug;
		byKey = true;
		await tick();
		const el = cardOf(slug);
		if (!el) return;
		// The card's top just under the header, so each step reads from the title.
		window.scrollBy({ top: el.getBoundingClientRect().top - headerBottom() - 12 });
		el.focus({ preventScroll: true });
	}
	/** Out of the card's note (Esc): the keyboard is on the card, and the keys go on from it. */
	function backTo(slug: string) {
		active = slug;
		byKey = true;
		cardOf(slug)?.focus({ preventScroll: true });
	}
	function step(dir: 1 | -1) {
		const i = shownStudies.findIndex((s) => s.slug === active);
		if (i < 0 || !byKey) return void moveTo(cardInView());
		void moveTo(shownStudies[Math.min(shownStudies.length - 1, Math.max(0, i + dir))]?.slug);
	}
	function onkeydown(e: KeyboardEvent) {
		if (paused || e.defaultPrevented || keyBelongsElsewhere(e)) return;
		const c = commandOf(e);
		if (!c) return;
		if (c.k === 'help') {
			e.preventDefault();
			return void onhelp?.();
		}
		const down = c.k === 'next' || (c.k === 'move' && c.dir === 'down');
		const up = c.k === 'prev' || (c.k === 'move' && c.dir === 'up');
		if (down || up) {
			e.preventDefault();
			return step(down ? 1 : -1);
		}
		if (!active || !byKey || !shownStudies.some((s) => s.slug === active)) return;
		const slug = active;
		const t = e.target as HTMLElement;
		const onCard = t === document.body || t === cardOf(slug);
		switch (c.k) {
			case 'bucket': {
				// a held key acts once: its repeats would go on to the next card's
				if (e.repeat) return;
				// With "안 정한 것만", or discarded, the card leaves the list: carry on to the next one.
				const i = shownStudies.findIndex((s) => s.slug === slug);
				const after = shownStudies[i + 1]?.slug ?? shownStudies[i - 1]?.slug;
				void setBucketOf(board, slug, c.b);
				if ((undecidedOnly || c.b === 'drop') && after) void moveTo(after);
				return;
			}
			case 'like':
			case 'dislike': {
				const v = c.k === 'like' ? 1 : -1;
				const cur = board.item(slug).like ?? 0;
				void board.send({ op: 'item', id: slug, patch: { like: cur === v ? 0 : v, reasons: [] } });
				return;
			}
			case 'clear':
				void board.send({ op: 'item', id: slug, patch: { like: 0, reasons: [] } });
				return;
			case 'basket':
				return toggleBasket(slug);
			case 'note':
				e.preventDefault();
				return void cardOf(slug)?.querySelector<HTMLTextAreaElement>('textarea')?.focus();
			case 'open':
				// (a held Enter: the press that started it was 되돌리기, which handed the keyboard to this card)
				if (!onCard || e.repeat) return;
				e.preventDefault();
				return onflow(slug);
			case 'esc':
				byKey = false;
				active = '';
				t.blur?.();
				return;
		}
	}
	const marked = (slug: string) => byKey && active === slug;
	/** Tab into another card: the keys act on that card now (and its mark moves with them). */
	function onfocusin(e: FocusEvent) {
		if (!byKey) return;
		const slug = (e.target as HTMLElement).closest?.('[data-study-card]')?.getAttribute('data-study-card');
		if (slug && slug !== active && shownStudies.some((s) => s.slug === slug)) active = slug;
	}
</script>

<svelte:window {onkeydown} {onfocusin} onpointerdown={() => (byKey = false)} />

{#snippet actions(slug: string, n: number, inBasket: boolean)}
	<Button variant="outline" size="sm" class="h-8 text-[13px]" onclick={() => onflow(slug)} disabled={!n} data-flow-study={slug}><Waves />흐름 보기</Button>
	<Button variant="outline" size="sm" class="h-8 text-[13px]" href="{ROOT}{slug}/" target="_blank" rel="noopener"><ExternalLink />직접 열기</Button>
	<Button variant={inBasket ? 'secondary' : 'outline'} size="sm" class="h-8 text-[13px]" aria-pressed={inBasket} onclick={() => toggleBasket(slug)}
		><Send />{inBasket ? '요청에 담김' : '요청에 담기'}</Button
	>
{/snippet}

<div class="grid gap-3 px-4 py-3">
	<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
		<p class="text-xs text-muted-foreground">
			시안마다 어디에 쓸지 고르면 그 시안의 요소가 따라간다. 요소 하나만 다르게 두려면 요소 탭에서 고른다.
		</p>
		<Label class="ml-auto text-[13px] font-normal"
			><Checkbox checked={undecidedOnly} onCheckedChange={(v) => (undecidedOnly = v === true)} data-undecided-only />안 정한 것만</Label
		>
	</div>
	{#each shownStudies as s (s.slug)}
		{@const els = [...(elsByStudy[s.slug] ?? [])].filter((e) => !isDropped(board, e)).sort((a, b) => a.at - b.at)}
		{@const inBasket = ui.basket.includes(s.slug)}
		<Card.Root
			class="gap-3 py-3 shadow-none outline-none {s.revises ? 'ml-6 bg-muted/30 max-sm:ml-3' : ''} {marked(s.slug) ? 'ring-2 ring-foreground' : ''}"
			tabindex={-1}
			data-study-card={s.slug}
			data-key-target={marked(s.slug) ? '' : undefined}
		>
			<Card.Header class="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4">
				<Card.Title class="text-sm"><span class="mr-1.5 tabular-nums">{s.label}</span>{s.nameKo}</Card.Title>
				<Card.Description class="text-xs">{s.round}차 · {s.name}</Card.Description>
				{#if onspec && canSpec(s.slug)}
					<Button variant="ghost" size="sm" class="-my-1 ml-auto h-7 self-center px-2 text-xs text-muted-foreground" onclick={() => onspec(s.slug)} data-spec-study={s.slug}><ScrollText />스펙</Button>
				{/if}
			</Card.Header>
			<Card.Content class="grid grid-cols-[240px_minmax(0,1fr)_300px] gap-4 px-4 max-lg:grid-cols-[200px_minmax(0,1fr)] max-sm:grid-cols-1">
				<div>
					{#if playing.includes(s.slug)}
						<!-- svelte-ignore a11y_media_has_caption -->
						<video
							{@attach player}
							src="{ROOT}k/media/{s.slug}.mp4"
							poster="{ROOT}k/media/{s.slug}.jpg"
							controls
							autoplay
							muted
							playsinline
							class="aspect-[16/10] w-full rounded-md bg-black object-cover"
						></video>
					{:else if mounted && !noRecording.includes(s.slug)}
						<button
							type="button"
							class="relative block aspect-[16/10] w-full overflow-hidden rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-foreground"
							onclick={() => (playing = [...playing, s.slug])}
							aria-label="{s.label} 전체 스크롤 녹화 재생"
						>
							<img
								src="{ROOT}k/media/{s.slug}.jpg"
								alt=""
								loading="lazy"
								class="size-full object-cover"
								onerror={() => (noRecording = [...noRecording, s.slug])}
							/>
							<span class="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-xs text-white"
								><Play class="size-3" />녹화</span
							>
						</button>
					{:else}
						<div class="grid aspect-[16/10] place-items-center rounded-md bg-muted text-xs text-muted-foreground">녹화 없음</div>
					{/if}
				</div>
				<!-- Every element in view: the tiles wrap and share the row (a scrolling row hid 38 at 1440). -->
				<div
					class="grid grid-cols-[repeat(auto-fill,minmax(144px,1fr))] content-start gap-x-2 gap-y-3 max-lg:col-span-2 max-lg:row-start-2 max-sm:col-span-1 max-sm:row-start-auto"
					aria-label="{s.label}의 요소"
				>
					{#each els as e (e.id)}
						<div class="min-w-0">
							<Tile
								el={e}
								item={board.item(e.id)}
								inBasket={ui.basket.includes(e.id)}
								bucket={effective(board, e).bucket}
								inherited={effective(board, e).inherited}
								mini
								opens
								onpick={() => onopen(e.id)}
							/>
							<p class="mt-1 line-clamp-2 text-xs leading-snug"><b class="mr-1 font-semibold tabular-nums">{e.handle}</b>{e.title}</p>
						</div>
					{:else}
						<p class="text-xs text-muted-foreground">요소 없음</p>
					{/each}
				</div>
				<div class="grid content-start gap-2">
					<Verdict {board} id={s.slug} name={s.label} kind="study" hints={marked(s.slug)} onleave={() => backTo(s.slug)} />
					<div class="grid grid-cols-3 gap-2 max-sm:grid-cols-2">{@render actions(s.slug, elsByStudy[s.slug]?.length ?? 0, inBasket)}</div>
				</div>
			</Card.Content>
		</Card.Root>
	{:else}
		<p class="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">{studies.length === 0 ? '아직 시안이 없다. 시안을 지으면 여기에 선다.' : liveStudies.length === 0 ? '모든 시안을 버렸다. 「버린 것」 탭에서 되살릴 수 있다.' : '모든 시안을 정했다.'}</p>
	{/each}
</div>
