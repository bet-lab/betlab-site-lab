<script lang="ts">
	// The 사이트 and 구상 tabs of a project's 참고 page (/sites/<project>/refs/): items of the hub's one
	// reference list in groups (its sets, see judge.ts). Pick a group, watch an item's scroll recording
	// or step through its stills, press like or dislike. One at a time, large, with the list of its
	// group beside it; a long group scrolls in its own column, under the headings of its sections, so
	// the page itself needs no long scroll. Where the stills are described, a line under the stage says
	// what is on it. The marks are saved on the project's board state (its API, one route up; the page
	// holds the store, so its tab can count them) under each item's id (`ref-<slug>`, `idea-<slug>`),
	// which the board's own views never list; without the preview server they stay in this browser,
	// as on the board. Recordings and stills are linked only in the browser (the prerender never
	// follows them), so a checkout without the media still builds; a file that is not on this machine
	// says so.
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Film from '@lucide/svelte/icons/film';
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import NoteArea from '#lib/board-v4/NoteArea.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import { framePlace } from '#lib/hub/HubFrame.svelte';
	import { cn } from '#lib/utils.js';
	import type { BoardStore } from '#lib/board/store.svelte.js';
	import { dislikeReasons, likeReasons } from '#lib/board/types.js';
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

	const sitesOf = (g: string) => sites.filter((s) => s.group === g);
	const aspect = $derived(ratio === '16/10' ? 'aspect-[16/10]' : 'aspect-video');

	let mounted = $state(false);
	let reduced = $state(false);
	// svelte-ignore state_referenced_locally
	let group = $state(groups[0].id);
	/** The site open in each group (its slug). */
	// svelte-ignore state_referenced_locally
	let open = $state<Record<string, string>>(Object.fromEntries(groups.map((g) => [g.id, sitesOf(g.id)[0]?.slug ?? ''])));
	/** What the stage shows: the recording, or one of the stills. */
	let view = $state<'clip' | number>('clip');
	/** Media that would not load here (not on this machine): `<slug>` a recording, `<slug>:<i>` a
	 * still, `thumb:<slug>:<i>` a still's own small copy, `poster:<slug>` a poster. */
	let missing = $state<Record<string, boolean>>({});
	/** The recording on the stage, to stop it when reduced motion is turned on. */
	let playing: HTMLVideoElement | undefined;

	const info = $derived(groups.find((g) => g.id === group) ?? groups[0]);
	const list = $derived(sitesOf(info.id));
	const current = $derived(list.find((s) => s.slug === open[info.id]) ?? list[0]);
	const at = $derived(list.indexOf(current));
	const mark = $derived(store.item(current.id));
	const section = $derived(info.sections?.find((s) => s.id === current.section));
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
	const ready = $derived(store.mode !== 'loading');
	const isFirst = $derived(info.id === groups[0].id && at === 0);
	const isLast = $derived(info.id === groups[groups.length - 1].id && at === list.length - 1);
	/** The recording's button and the stills, under the stage: one row of up to seven, else rows of six. */
	const cells = $derived((current.clip ? 1 : 0) + current.stills.length);
	const captioned = $derived(current.stills.some((s) => s.caption));

	/** What the stage is showing, said in a line — for the sites whose stills are described. */
	const caption = $derived.by(() => {
		if (!captioned) return undefined;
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
		const named = sites.find((s) => s.slug === q.get('ref'));
		const g = groups.find((x) => x.id === q.get('lens'));
		if (named) {
			group = named.group;
			open[named.group] = named.slug;
		} else if (g) group = g.id;
		view = firstView(current);
		reveal();

		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		const onMotion = () => {
			reduced = mq.matches;
			if (reduced) playing?.pause();
		};
		mq.addEventListener('change', onMotion);
		mounted = true;
		return () => mq.removeEventListener('change', onMotion);
	});

	/** Brings the open site's row into sight inside the list's own scroll (down a bounded list on a
	 * wide screen, across the row of a narrow one). The page itself does not move. */
	function reveal() {
		void tick().then(() => {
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

	function place() {
		const search = `lens=${info.id}&ref=${open[info.id]}`;
		if (writePlace) writePlace(search);
		else void replaceState(`?${search}`, {});
	}

	function pickGroup(next: string) {
		const g = groups.find((x) => x.id === next);
		if (!g || g.id === group) return;
		group = g.id;
		view = firstView(current);
		place();
		reveal();
	}

	function select(s: JudgeSite) {
		group = s.group;
		open[s.group] = s.slug;
		view = firstView(s);
		place();
		reveal();
	}

	/** The next or the previous site; past the end of a group, the neighbouring group's. */
	function step(d: 1 | -1) {
		const next = list[at + d];
		if (next) select(next);
		else {
			const g = groups[groups.findIndex((x) => x.id === info.id) + d];
			if (!g) return;
			const theirs = sitesOf(g.id);
			select(d === 1 ? theirs[0] : theirs[theirs.length - 1]);
		}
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
		const strip = e.currentTarget as HTMLElement;
		const buttons = [...strip.querySelectorAll<HTMLButtonElement>('button')];
		const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
		const next = buttons[(i < 0 ? 0 : i) + d];
		if (!next) return;
		e.preventDefault();
		next.click();
		next.focus();
	}

	function setLike(v: 1 | -1) {
		if (!ready) return;
		// The reasons of a like are not those of a dislike: a change of mark starts them over.
		void store.send({ op: 'item', id: current.id, patch: { like: mark.like === v ? 0 : v, reasons: [] } });
	}

	function toggleReason(reason: string) {
		if (!ready) return;
		const had = mark.reasons ?? [];
		const reasons = had.includes(reason) ? had.filter((x) => x !== reason) : [...had, reason];
		void store.send({ op: 'item', id: current.id, patch: { reasons } });
	}

	// The note goes to the site it was typed for, also when another site has been opened since.
	const saveNote = $derived.by(() => {
		const target = current.id;
		return (note: string) => store.send({ op: 'item', id: target, patch: { note } });
	});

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

<Tabs.Root value={info.id} onValueChange={pickGroup} class="grid gap-3">
	<div class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
		<Tabs.List aria-label="참고 묶음" class="max-w-full max-sm:flex-wrap max-sm:group-data-horizontal/tabs:h-auto">
			{#each groups as g (g.id)}
				<Tabs.Trigger value={g.id} class="gap-1.5 px-2.5">
					{g.name}
					<span class="text-xs text-muted-foreground tabular-nums" aria-label="좋아요 {likes(g.id, 1)}, 싫어요 {likes(g.id, -1)}">
						{likes(g.id, 1) + likes(g.id, -1)}/{sitesOf(g.id).length}
					</span>
				</Tabs.Trigger>
			{/each}
		</Tabs.List>
		<p class="min-w-0 flex-1 text-xs text-muted-foreground">{hint}</p>
		{#if store.mode === 'local'}<Badge variant="outline">이 브라우저에만 저장</Badge>{/if}
	</div>
	{#if store.error}<p role="status" class="text-xs text-destructive">{store.error}</p>{/if}

	{#each groups as g (g.id)}
		<Tabs.Content value={g.id} class="mt-0">
			{#if g.id === info.id}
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
									<p class={cn('px-1 pb-1 text-[11px] font-medium text-muted-foreground max-lg:hidden', ri > 0 ? 'pt-3' : 'pt-0.5')}>{run.heading}</p>
								{/if}
								{#each run.sites as s (s.slug)}
									{@const m = store.item(s.id)}
									<button
										type="button"
										data-ref={s.slug}
										aria-current={s.slug === current.slug ? 'true' : undefined}
										class={cn(
											'flex min-w-0 items-center gap-2 rounded-lg border border-transparent p-1 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
											s.slug === current.slug && 'border-border bg-muted'
										)}
										onclick={() => select(s)}
									>
										<span class={cn('w-[5.5rem] shrink-0 overflow-hidden rounded-md bg-muted max-xl:w-14', aspect)}>
											{#if mounted && !missing[`poster:${s.slug}`]}
												<img src={s.poster} alt="" loading="lazy" class="size-full object-cover" onerror={() => (missing[`poster:${s.slug}`] = true)} />
											{/if}
										</span>
										<span class="min-w-0 flex-1 truncate text-sm">{s.name}</span>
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
								<button type="button" class={thumb(view === 'clip')} aria-pressed={view === 'clip'} onclick={() => (view = 'clip')}>
									{#if mounted && !missing[`poster:${current.slug}`]}
										<img src={current.poster} alt="" class="size-full object-cover" onerror={() => (missing[`poster:${current.slug}`] = true)} />
									{/if}
									<span class="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-sm bg-background/90 px-1 py-0.5 text-[11px] leading-none">
										<Film class="size-3" aria-hidden="true" />녹화
									</span>
								</button>
							{/if}
							{#each current.stills as still, i (i)}
								{@const key = still.thumb ? `thumb:${current.slug}:${i}` : `${current.slug}:${i}`}
								<button
									type="button"
									class={thumb(view === i)}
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
					<section aria-label={current.name} class="grid content-start gap-3">
						<div class="flex items-start gap-2">
							<div class="min-w-0 flex-1">
								<h2 class="truncate text-base font-semibold">{current.name}</h2>
								<a
									href={current.url}
									target="_blank"
									rel="noreferrer"
									class="inline-flex items-center gap-0.5 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
								>
									{current.linkText ?? host(current.url)}<ArrowUpRight class="size-3" aria-hidden="true" /><span class="sr-only">(새 창)</span>
								</a>
							</div>
							<div class="flex shrink-0 items-center gap-1">
								<span class="mr-1 text-xs text-muted-foreground tabular-nums">{at + 1} / {list.length}</span>
								<Button variant="outline" size="icon-sm" aria-label="이전 {noun}" data-step="-1" disabled={isFirst} onclick={() => step(-1)}>
									<ChevronLeft />
								</Button>
								<Button variant="outline" size="icon-sm" aria-label="다음 {noun}" data-step="1" disabled={isLast} onclick={() => step(1)}>
									<ChevronRight />
								</Button>
							</div>
						</div>

						<div class="grid grid-cols-2 gap-1.5">
							<Button variant={mark.like === 1 ? 'default' : 'outline'} aria-pressed={mark.like === 1} disabled={!ready} onclick={() => setLike(1)}>
								<ThumbsUp />좋아요
							</Button>
							<Button variant={mark.like === -1 ? 'default' : 'outline'} aria-pressed={mark.like === -1} disabled={!ready} onclick={() => setLike(-1)}>
								<ThumbsDown />싫어요
							</Button>
						</div>
						{#if mark.like === 1 || mark.like === -1}
							<div class="flex flex-wrap gap-1" role="group" aria-label="이유">
								{#each mark.like === 1 ? likeReasons : dislikeReasons as reason (reason)}
									<Toggle
										size="sm"
										variant="outline"
										pressed={mark.reasons?.includes(reason) ?? false}
										onPressedChange={() => toggleReason(reason)}
									>
										{reason}
									</Toggle>
								{/each}
							</div>
						{/if}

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

						<NoteArea
							value={mark.note ?? ''}
							draftKey="item:{current.id}"
							label="{current.name} 메모"
							placeholder="메모 (선택) — 무엇이 좋았는지, 어디가 걸리는지"
							onsave={saveNote}
							class="min-h-16"
						/>
					</section>
				</div>
			{/if}
		</Tabs.Content>
	{/each}
</Tabs.Root>
