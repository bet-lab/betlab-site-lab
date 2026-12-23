<script lang="ts">
	// The board's 비교 tab: up to four versions side by side, each at the same place of its page. One timeline
	// takes them all to the place pointed at; a scene in a version's own list moves that one alone, and from there
	// they play and step on together, as far apart as they were set. What moves is the recording of the page from top to
	// bottom (/k/media/); a strip of its twelve moments answers at once while the recording gets there.
	// What was set here stays while another tab is open: a study comes here from the 시안 tab with its 「나란히」.
	import { tick, untrack } from 'svelte';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import Plus from '@lucide/svelte/icons/plus';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Waves from '@lucide/svelte/icons/audio-waveform';
	import X from '@lucide/svelte/icons/x';
	import { dayKo, familiesOf, pairFor, standing, whole, type Family, type Version } from '#lib/board/families.js';
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import { project } from '#lib/board/studies.js';
	import { ROOT } from '#lib/board-v2/model.js';
	import { keyBelongsElsewhere } from '#lib/board-v4/keys.js';
	import DroppedLine from '#lib/board-v6/DroppedLine.svelte';
	import { bucketNames } from '#lib/board-v6/facets.js';
	import { FRAMES, REC, frameStyle, middleOf } from '#lib/board-v6/strip.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Command from '#lib/components/ui/command/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { cn } from '#lib/utils.js';
	import { sceneAt, scenesOf } from './scenes.js';

	type Props = {
		board: BoardStore;
		/** The versions side by side, left to right (their slugs); empty at first: `from`, else the settled one, beside the one before it. */
		of?: string[];
		/** Each recording's place, as a share of its length (0–1); one without stands at the start. */
		ats?: Record<string, number>;
		/** The study picked on the 시안 tab. */
		from?: string;
		/** Open the study live at the top (and play it through); absent when the study has no elements. */
		onflow: (slug: string) => void;
		canFlow: (slug: string) => boolean;
		/** Open the study's spec on the 스펙 tab (absent: no button). */
		onspec?: (slug: string) => void;
		canSpec?: (slug: string) => boolean;
		onhelp?: () => void;
		/** A layer is open over the tab: keys belong to it. */
		paused?: boolean;
		/** The live view stands over the whole tab: the recordings stop. */
		covered?: boolean;
	};
	let { board, of = $bindable([]), ats = $bindable({}), from = '', onflow, canFlow, onspec, canSpec = () => true, onhelp, paused = false, covered = false }: Props = $props();

	const MOST = 4;
	const families = familiesOf(project);
	const known = new Map(families.flatMap((f) => f.versions.map((v) => [v.slug, { f, v }] as const)));
	const kept = (slug: string) => board.item(slug).bucket !== 'drop';
	const settled = project.settled;
	const shown = $derived(of.flatMap((slug) => known.get(slug) ?? []));
	// (once the board has been read: what is discarded is not offered)
	$effect(() => {
		if (shown.length || board.awaited) return;
		const pair = untrack(() => pairFor(project, kept(from) ? from : undefined, kept));
		if (pair.length) of = pair;
	});

	// ---- where each one stands -------------------------------------------------------------------
	/** The moment pointed at on the strips, before anything is pressed. */
	let peek = $state(-1);
	const at = (slug: string) => ats[slug] ?? 0;
	const here = (slug: string) => (peek >= 0 ? peek : at(slug));
	const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
	const frameAt = (share: number) => Math.min(FRAMES - 1, Math.floor(clamp(share) * FRAMES));

	/** The recording stands still, then goes through the whole page: a share of the page as one of the recording, and back. */
	const shareOf = (scrolled: number) => (REC.from + REC.scroll * scrolled) / REC.length;
	const scrolledAt = (share: number) => clamp((share * REC.length - REC.from) / REC.scroll);

	// ---- the recordings --------------------------------------------------------------------------
	let playing = $state(false);
	/** Not at its place yet: the strip's moment stands in. */
	let late = $state<Record<string, boolean>>({});
	/** Its recording could not be read: the strip stands in for good. */
	let none = $state<Record<string, boolean>>({});
	const videos = new Map<string, HTMLVideoElement>();
	/** Where each stood as they began to play (seconds): they keep as far apart while they do. */
	const start = new Map<string, number>();
	/** The one the others keep to while they play. */
	let leads = '';
	const lengthOf = (v: HTMLVideoElement) => (Number.isFinite(v.duration) && v.duration > 0 ? v.duration : REC.length);
	let raf = 0;

	/** Take a recording to its place; asked again on arrival, so a drag ends where it was let go. */
	function seek(slug: string) {
		const v = videos.get(slug);
		if (!v || v.error || playing) return;
		const to = Math.min(at(slug) * lengthOf(v), lengthOf(v) - 0.05);
		if (Math.abs(v.currentTime - to) < 0.03) {
			// The picture follows its time by a frame or so (and by then it may be on its way elsewhere).
			if (late[slug]) drawn(v, () => (late[slug] = v.seeking));
			return;
		}
		late[slug] = true;
		if (!v.seeking) v.currentTime = to;
	}
	function drawn(v: HTMLVideoElement, then: () => void) {
		let done = false;
		const once = () => {
			if (done) return;
			done = true;
			then();
		};
		if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(once);
		// (no new picture comes for a place it already shows)
		setTimeout(once, 120);
	}
	const hold = (slug: string) => (v: HTMLVideoElement) => {
		videos.set(slug, v);
		const look = () => seek(slug);
		const lost = () => (none[slug] = true);
		// (stopped, its time goes on a little: it is taken back to the place it was stopped at)
		const heard = { loadedmetadata: look, seeked: look, pause: look, timeupdate: look, error: lost };
		for (const [name, on] of Object.entries(heard)) v.addEventListener(name, on);
		// (what these read is not what brought the recording here: it is held once, not at every change)
		untrack(() => {
			none[slug] = !!v.error;
			pause();
			look();
		});
		return () => {
			for (const [name, on] of Object.entries(heard)) v.removeEventListener(name, on);
			if (videos.get(slug) === v) videos.delete(slug);
		};
	};

	/** They stand at these places now, and not at one pointed at. */
	function go(places: [slug: string, share: number][]) {
		pause();
		peek = -1;
		for (const [slug, share] of places) ats[slug] = clamp(share);
		for (const [slug] of places) seek(slug);
	}
	const setAll = (share: number) => go(shown.map(({ v }) => [v.slug, share]));
	const move = (by: number) => {
		pause();
		go(shown.map(({ v }) => [v.slug, at(v.slug) + by]));
	};
	/** To the next of the twelve moments, or the one before: the first with one left goes to it, and the others as far. */
	function step(dir: 1 | -1) {
		pause();
		for (const { v } of shown) {
			const from = at(v.slug);
			const by = middleOf(clamp(frameAt(from) + dir, 0, FRAMES - 1)) - from;
			if (by * dir > 0.001) return move(by);
		}
	}
	/** The recordings side by side that can be read, left to right. */
	const readable = () =>
		shown.flatMap(({ v: { slug } }) => {
			const video = videos.get(slug);
			return video && !video.error ? [{ slug, video }] : [];
		});
	function pause() {
		if (!playing) return;
		playing = false;
		cancelAnimationFrame(raf);
		for (const [slug, v] of videos) {
			if (v.error) continue;
			v.pause();
			v.playbackRate = 1;
			// (one still on its way has no time of its own: it keeps the place it was given)
			if (v.readyState) ats[slug] = v.currentTime / lengthOf(v);
		}
	}
	function play() {
		const all = readable();
		if (!all.length) return;
		const ended = ({ slug }: { slug: string }) => at(slug) > 0.985;
		// All at the end: from the top again. One there alone stays, and the others go on.
		if (all.every(ended)) for (const { v } of shown) ats[v.slug] = 0;
		const list = all.filter((x) => !ended(x));
		peek = -1;
		leads = '';
		for (const { slug, video } of list) {
			const to = at(slug) * lengthOf(video);
			start.set(slug, to);
			if (Math.abs(video.currentTime - to) > 0.03) video.currentTime = to;
		}
		playing = true;
		// (none waits for another: one whose recording is still on its way joins the others when it comes)
		for (const { slug, video } of list)
			video.play().then(
				() => {
					if (playing) late[slug] = false;
				},
				() => {}
			);
		cancelAnimationFrame(raf);
		raf = requestAnimationFrame(tock);
	}
	function tock() {
		if (!playing) return;
		const all = readable();
		for (const { slug, video } of all) if (video.readyState) ats[slug] = clamp(video.currentTime / lengthOf(video));
		const running = all.filter(({ video }) => !video.paused && !video.ended);
		if (!running.length) return pause();
		// Kept together by running a little faster or slower (a jump would stop the picture). One leads for as long as it
		// has its picture: one that had to wait catches up, and the others are not taken back to it.
		const ready = running.filter(({ video }) => !video.seeking && video.readyState > 2);
		const lead = ready.find(({ slug }) => slug === leads) ?? ready[0];
		if (lead) {
			leads = lead.slug;
			lead.video.playbackRate = 1;
		}
		for (const { slug, video } of running) {
			if (!lead || video === lead.video || video.seeking) continue;
			const to = lead.video.currentTime + (start.get(slug) ?? 0) - (start.get(lead.slug) ?? 0);
			if (!video.readyState) {
				// Still on its way: its strip goes along.
				late[slug] = true;
				ats[slug] = clamp(to / REC.length);
				continue;
			}
			const off = video.currentTime - to;
			if (Math.abs(off) > 1.5) video.currentTime = clamp(to, 0, lengthOf(video));
			else video.playbackRate = Math.abs(off) < 0.04 ? 1 : clamp(1 - off, 0.7, 1.3);
		}
		raf = requestAnimationFrame(tock);
	}
	const toggle = () => (playing ? pause() : play());
	$effect(() => {
		if (covered) pause();
	});
	$effect(() => () => cancelAnimationFrame(raf));

	// ---- the timeline: point to look, press to stay, drag to go through --------------------------
	let track = $state<HTMLElement>();
	let press: { x: number; moved: boolean; again: boolean } | null = null;
	function shareAt(e: PointerEvent) {
		const r = track!.getBoundingClientRect();
		return clamp((e.clientX - r.left) / r.width);
	}
	function onpointerdown(e: PointerEvent & { currentTarget: HTMLElement }) {
		if (e.button) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		press = { x: e.clientX, moved: false, again: playing };
		pause();
	}
	function onpointermove(e: PointerEvent) {
		if (!press) {
			if (e.pointerType !== 'touch' && !playing) peek = shareAt(e);
			return;
		}
		if (!press.moved && Math.abs(e.clientX - press.x) < 4) return;
		press.moved = true;
		setAll(shareAt(e));
	}
	function onpointerup(e: PointerEvent) {
		if (!press) return;
		const { moved, again } = press;
		press = null;
		// A press stays on the moment pointed at: the picture shown is the one that stays.
		if (!moved) setAll(middleOf(frameAt(shareAt(e))));
		if (again) play();
	}
	/** The press was the start of a scroll of the page: as before it. */
	function onpointercancel() {
		const again = press?.again;
		press = null;
		if (again) play();
	}

	function onkeydown(e: KeyboardEvent) {
		if (paused || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || keyBelongsElsewhere(e)) return;
		const t = e.target as HTMLElement;
		if (t.closest?.('[role="tablist"]')) return;
		if (e.key === ' ' && !t.closest?.('button, a')) toggle();
		else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			const dir = e.key === 'ArrowRight' ? 1 : -1;
			if (e.shiftKey) move(dir / REC.length);
			else step(dir);
		} else if (t === track && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) step(e.key === 'ArrowUp' ? 1 : -1);
		else if (t === track && (e.key === 'Home' || e.key === 'End')) {
			setAll(e.key === 'End' ? 1 : 0);
		} else if (e.key === '?') onhelp?.();
		else return;
		e.preventDefault();
	}

	// ---- what stands side by side ----------------------------------------------------------------
	/** Which list is open: a version's (its slug), or the one that adds ('+'). */
	let listOf = $state('');
	let root = $state<HTMLElement>();
	/** The control that had the keyboard has gone with what it stood on: the one in its place takes it. */
	async function hand(on: () => HTMLElement | null | undefined) {
		// (pressed in Safari, a button never had it)
		if (document.activeElement === document.body) return;
		await tick();
		// (a list closing gives the keyboard back to its button first)
		requestAnimationFrame(() => {
			if (document.activeElement === document.body) on()?.focus();
		});
	}
	function put(slug: string, into: string) {
		listOf = '';
		const list = shown.map((x) => x.v.slug);
		const i = into === '+' ? list.length : list.indexOf(into);
		const j = list.indexOf(slug);
		if (i < 0 || slug === into) return;
		pause();
		// One already beside it changes places with it.
		if (j >= 0) {
			if (into === '+') return;
			list[j] = into;
		} else ats[slug] = at(into === '+' ? list[0] : into);
		list[i] = slug;
		of = list;
		void hand(() => root?.querySelector(`[data-compare="${CSS.escape(slug)}"] [data-name]`));
	}
	function drop(slug: string) {
		pause();
		const list = shown.map((x) => x.v.slug);
		const i = list.indexOf(slug);
		of = list.filter((s) => s !== slug);
		void hand(() => {
			const rest = root?.querySelectorAll<HTMLElement>('[data-take-out]');
			return rest?.[Math.min(i, rest.length - 1)] ?? root?.querySelector('[data-play]');
		});
	}
	const byRound = $derived.by(() => {
		const list = standing(families, (v) => kept(v.slug));
		return [...new Set(list.map((f) => f.round))].map((round) => {
			const about = list.flatMap((f) => f.versions).find((v) => v.round === round && v.about)?.about ?? '';
			return { round, about, families: list.filter((f) => f.round === round) };
		});
	});
	const wordsOf = (f: Family, v: Version) => [v.label, v.label.replace(/\s/g, ''), f.title, v.nameKo, v.name, `${v.round}차`, dayKo(v.made)];
	const has = (_: string, search: string, words?: string[]) => (words?.join(' ').toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0);
	const icon = 'size-7 text-muted-foreground hover:text-foreground';
</script>

<svelte:window {onkeydown} />

{#snippet choices(into: string)}
	{@const own = known.get(into)?.f}
	{@const versions = own?.versions.filter((v) => kept(v.slug) || of.includes(v.slug)) ?? []}
	<Command.Root filter={has}>
		<Command.Input placeholder="시안 찾기" />
		<Command.List class="max-h-[min(56dvh,440px)]">
			<Command.Empty>그런 시안이 없다</Command.Empty>
			{#if own && versions.length > 1}
				<Command.Group heading="{own.label}의 판">
					{#each [...versions].reverse() as v (v.slug)}{@render choice(own, v, into, 'own')}{/each}
				</Command.Group>
			{/if}
			{#each byRound.map((r) => ({ ...r, families: r.families.filter((f) => f.key !== own?.key || versions.length < 2) })).filter((r) => r.families.length) as r (r.round)}
				<Command.Group heading={r.about ? `${r.round}차 · ${r.about}` : `${r.round}차`}>
					{#each r.families as f (f.key)}
						{#each [...f.versions].reverse() as v (v.slug)}{@render choice(f, v, into, 'all')}{/each}
					{/each}
				</Command.Group>
			{/each}
		</Command.List>
	</Command.Root>
{/snippet}

{#snippet choice(f: Family, v: Version, into: string, part: string)}
	{@const on = of.includes(v.slug)}
	<Command.Item value="{part}:{v.slug}" keywords={wordsOf(f, v)} onSelect={() => put(v.slug, into)} data-checked={v.slug === into || (into === '+' && on)} disabled={into === '+' && on} data-put={v.slug}>
		<img src="{ROOT}k/media/{v.slug}.thumb.jpg" alt="" loading="lazy" class="h-8 w-[57px] shrink-0 rounded-[3px] bg-muted object-cover" />
		<span class="grid min-w-0 leading-tight">
			<span><b class="font-semibold tabular-nums">{v.label}</b> {whole(f.title)}</span>
			<span class="text-xs text-muted-foreground">{dayKo(v.made)}{v.slug === settled?.slug ? ' · 정한 시안' : ''}</span>
		</span>
	</Command.Item>
{/snippet}

<!-- (no wider than lets the recordings and their strips stand in the window together: 16:9 beside each other, 64:3 under one another; in a low window not so narrow that nothing is seen in them) -->
<div bind:this={root} class="grid gap-3 px-4 pt-3 pb-10 max-md:px-3" style="--n: {Math.max(shown.length, 1)}; max-width: max(260px * var(--n) + 220px, calc((100dvh - 220px) / (9 / 16 / var(--n) + 3 / 64 * var(--n)) + 32px))" data-compare-view>
	<div class={cn('grid gap-x-3 gap-y-4 sm:grid-cols-[repeat(var(--n),minmax(0,1fr))]', shown.length > 2 ? 'grid-cols-2' : 'grid-cols-1')}>
		{#each shown as { f, v } (v.slug)}
			{@const b = board.item(v.slug).bucket}
			<section class="grid min-w-0 content-end gap-2" aria-label="{v.label} {f.title}" data-compare={v.slug}>
				<div class="flex items-start gap-1">
					<div class="min-w-0 flex-1">
						<Popover.Root bind:open={() => listOf === v.slug, (o) => (listOf = o ? v.slug : '')}>
							<Popover.Trigger class="-ml-1.5 flex w-fit max-w-[calc(100%+6px)] items-center gap-1.5 rounded-md px-1.5 py-0.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-foreground data-[state=open]:bg-muted" aria-label="{v.label} {f.title}: 다른 시안으로 바꾸기" data-name>
								<span><b class="mr-1 font-semibold tabular-nums">{v.label}</b>{whole(f.title)}</span>
								<ChevronsUpDown class="size-3.5 shrink-0 text-muted-foreground" />
							</Popover.Trigger>
							<Popover.Content class="w-[min(380px,calc(100vw-24px))] p-0" align="start">{@render choices(v.slug)}</Popover.Content>
						</Popover.Root>
						<div class="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground tabular-nums">
							<p>{dayKo(v.made)}{#if v.slug === settled?.slug}{' · '}<span class="font-medium text-brand">정한 시안</span>{/if}{#if b && b !== 'drop' && v.slug !== settled?.slug}{' · '}{bucketNames.study[b]}{/if}</p>
							<!-- (its button takes no more height than the date it stands beside: the names stay in one line) -->
							<DroppedLine
								class="[&>button]:-my-1.5"
								said={b === 'drop' ? '버린 시안입니다.' : ''}
								onback={() => void board.send({ op: 'item', id: v.slug, patch: { bucket: null } })}
								next={() => root?.querySelector<HTMLElement>(`[data-compare="${v.slug}"] [data-name]`)?.focus()}
							/>
						</div>
					</div>
					<Button variant="ghost" size="icon-sm" class={icon} href="{ROOT}{v.slug}/" target="_blank" rel="noopener" aria-label="{v.label} 직접 열기" title="직접 열기"><ExternalLink /></Button>
					{#if shown.length > 1}<Button variant="ghost" size="icon-sm" class={icon} onclick={() => drop(v.slug)} aria-label="{v.label} 비교에서 빼기" title="비교에서 빼기" data-take-out><X /></Button>{/if}
				</div>
				<div class="relative aspect-video overflow-hidden rounded-md bg-muted">
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
					<video {@attach hold(v.slug)} src="{ROOT}k/media/{v.slug}.mp4" poster="{ROOT}k/media/{v.slug}.jpg" muted playsinline preload="auto" class="block size-full object-cover" aria-label="{v.label} 전체 스크롤 녹화" onclick={toggle}></video>
					<span class={cn('pointer-events-none absolute inset-0', peek < 0 && !late[v.slug] && !none[v.slug] && 'opacity-0')} style={frameStyle(`${ROOT}k/media/${v.slug}.strip-wide.jpg`, frameAt(here(v.slug)))} data-stand-in></span>
					{#if none[v.slug]}<span class="pointer-events-none absolute right-2 bottom-2 rounded-md bg-black/65 px-2 py-0.5 text-xs text-white">녹화 없음</span>{/if}
				</div>
			</section>
		{/each}
	</div>

	{#if shown.length}
		<div class="flex items-center gap-2">
			<Button variant="outline" size="sm" class="h-8 min-w-[88px] text-[13px]" onclick={toggle} data-play>{#if playing}<Pause />멈춤{:else}<Play />재생{/if}</Button>
			{#if shown.length < MOST}
				<Popover.Root bind:open={() => listOf === '+', (o) => (listOf = o ? '+' : '')}>
					<Popover.Trigger>
						{#snippet child({ props })}<Button {...props} variant="ghost" size="sm" class="ml-auto h-8 text-[13px]" data-add><Plus />하나 더 놓기</Button>{/snippet}
					</Popover.Trigger>
					<Popover.Content class="w-[min(380px,calc(100vw-24px))] p-0" align="end">{@render choices('+')}</Popover.Content>
				</Popover.Root>
			{/if}
		</div>

		<div class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 select-none">
			<div class="grid auto-rows-fr gap-1 text-xs whitespace-nowrap tabular-nums">
				{#each shown as { v } (v.slug)}<span class="flex items-center font-semibold">{v.label}</span>{/each}
			</div>
			<!-- svelte-ignore a11y_interactive_supports_focus -->
			<div
				bind:this={track}
				class="relative grid cursor-ew-resize touch-pan-y gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2"
				role="slider"
				tabindex="0"
				aria-label="페이지의 어디를 보는지"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(at(shown[0].v.slug) * 100)}
				aria-valuetext={sceneAt(shown[0].v.slug, scrolledAt(at(shown[0].v.slug)))?.title}
				{onpointerdown}
				{onpointermove}
				{onpointerup}
				{onpointercancel}
				onpointerleave={() => (peek = -1)}
				data-timeline
			>
				{#each shown as { v } (v.slug)}
					<div class="relative aspect-[64/3] overflow-hidden rounded-sm bg-muted" style="background: url('{ROOT}k/media/{v.slug}.strip.jpg') 0 0 / 100% 100% no-repeat" data-strip={v.slug}>
						<span class="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.6)]" style="left: clamp(2.5px, {at(v.slug) * 100}%, calc(100% - 2.5px))"></span>
					</div>
				{/each}
				{#if peek >= 0}
					<span class="pointer-events-none absolute inset-y-0 rounded-[3px] ring-2 ring-foreground" style="left: {(frameAt(peek) / FRAMES) * 100}%; width: {100 / FRAMES}%"></span>
				{/if}
			</div>
		</div>

		<div class="mt-1 grid grid-cols-1 gap-x-3 gap-y-6 sm:grid-cols-[repeat(var(--n),minmax(0,1fr))]">
			{#each shown as { v } (v.slug)}
				{@const now = sceneAt(v.slug, scrolledAt(here(v.slug)))?.id}
				{@const scenes = scenesOf(v.slug)}
				<div class="@container grid min-w-0 content-start gap-2" data-about={v.slug}>
					<p class="max-w-[62ch] text-[13px] leading-relaxed text-pretty">{whole(v.line || v.story)}</p>
					<ol class="gap-x-4 text-[13px] leading-snug @min-[480px]:columns-2">
						{#each scenes.length ? scenes : v.flow.map((title) => ({ title, id: '', at: -1 })) as s, i (i)}
							<li class="grid break-inside-avoid grid-cols-[1.75em_minmax(0,1fr)]">
								<span class={cn('py-[3px] text-xs leading-[18px] tabular-nums', s.id && s.id === now ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{i + 1}</span>
								{#if s.id}
									<button
										type="button"
										class={cn('rounded-sm py-[3px] text-left leading-[18px] outline-none hover:text-foreground hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground', s.id === now ? 'font-semibold text-foreground' : 'text-muted-foreground')}
										aria-current={s.id === now ? 'true' : undefined}
										onclick={() => go([[v.slug, shareOf(s.at)]])}
										data-scene={s.id}>{whole(s.title)}</button
									>
								{:else}<span class="py-[3px] leading-[18px] text-muted-foreground">{whole(s.title)}</span>{/if}
							</li>
						{/each}
					</ol>
					{#if canFlow(v.slug) || (onspec && canSpec(v.slug))}
						<div class="-ml-2 flex flex-wrap">
							{#if canFlow(v.slug)}<Button variant="ghost" size="sm" class="h-7 px-2 text-xs text-muted-foreground" onclick={() => onflow(v.slug)} data-flow-study={v.slug}><Waves />흐름 보기</Button>{/if}
							{#if onspec && canSpec(v.slug)}<Button variant="ghost" size="sm" class="h-7 px-2 text-xs text-muted-foreground" onclick={() => onspec(v.slug)} data-spec-study={v.slug}><ScrollText />스펙</Button>{/if}
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>
