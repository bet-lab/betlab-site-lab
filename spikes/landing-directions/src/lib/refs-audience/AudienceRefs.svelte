<script lang="ts">
	// Reference sites in groups (see refs.ts: three by reader, one of research-lab sites for their
	// structure): pick a group, watch a site's scroll recording, press like or dislike. One site at a
	// time, large, with the list of its group beside it, so the eight of a group fit one screen and
	// nothing needs a long scroll. Where the stills are described, a line under the stage says what
	// is on it.
	// The marks are saved on the project's board state (its API, one route up) under `ref-<slug>`
	// ids, which the board's own views never list; without the preview server they stay in this
	// browser, as on the board.
	// Recordings and stills are linked only in the browser (the prerender never follows them), so a
	// checkout without the media still builds; a recording that is not on this machine says so.
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Film from '@lucide/svelte/icons/film';
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import NoteArea from '#lib/board-v4/NoteArea.svelte';
	import HubFrame from '#lib/hub/HubFrame.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Toggle } from '#lib/components/ui/toggle/index.js';
	import { cn } from '#lib/utils.js';
	import { BoardStore } from '#lib/board/store.svelte.js';
	import { dislikeReasons, likeReasons } from '#lib/board/types.js';
	import { clipOf, lenses, posterOf, refs, refsOf, stillOf, type Lens, type Ref } from './refs.js';

	const store = new BoardStore('../api/board');

	let mounted = $state(false);
	let reduced = $state(false);
	let lens = $state<Lens>('public');
	/** The site open in each group (its slug). */
	let open = $state<Record<Lens, string>>({
		public: refsOf('public')[0].slug,
		industry: refsOf('industry')[0].slug,
		research: refsOf('research')[0].slug,
		lab: refsOf('lab')[0].slug
	});
	/** What the stage shows: the recording, or one of the stills. */
	let view = $state<'clip' | number>('clip');
	/** Media that would not load here (not on this machine): `<slug>` a recording, `<slug>:<i>` a
	 * still, `poster:<slug>` a poster. */
	let missing = $state<Record<string, boolean>>({});
	/** The recording on the stage, to stop it when reduced motion is turned on. */
	let playing: HTMLVideoElement | undefined;

	const info = $derived(lenses.find((l) => l.id === lens) ?? lenses[0]);
	const list = $derived(refsOf(lens));
	const current = $derived(list.find((r) => r.slug === open[lens]) ?? list[0]);
	const at = $derived(list.indexOf(current));
	const mark = $derived(store.item(current.id));
	/** The saved marks have been read: a press before that would be made on an empty screen. */
	const ready = $derived(store.mode !== 'loading');
	const isFirst = $derived(lens === lenses[0].id && at === 0);
	const isLast = $derived(lens === lenses[lenses.length - 1].id && at === list.length - 1);

	/** The four lines of an entry; the first two are named by the group. */
	const fields = $derived(
		[
			[info.labels.feel, 'feel'],
			[info.labels.wow, 'wow'],
			['가져올 것', 'take'],
			['두고 올 것', 'leave']
		] as const
	);
	/** What the stage is showing, said in a line — for the sites whose stills are described. */
	const caption = $derived.by(() => {
		if (!current.shots) return undefined;
		// Nothing on the stage (the file is not on this machine): the stage says so, the line stays empty.
		if (missing[view === 'clip' ? current.slug : `${current.slug}:${view}`]) return '';
		return view === 'clip' ? '랜딩의 스크롤 녹화' : (current.shots[view] ?? '');
	});

	const host = (url: string) => new URL(url).host.replace(/^www\./, '');
	const likes = (l: Lens, v: 1 | -1) => refsOf(l).filter((r) => store.item(r.id).like === v).length;
	const seen = $derived(refs.filter((r) => store.item(r.id).like === 1 || store.item(r.id).like === -1).length);

	onMount(() => {
		// The address names the group and the site, so a link can point at one.
		const q = new URLSearchParams(location.search);
		const named = refs.find((r) => r.slug === q.get('ref'));
		const group = lenses.find((l) => l.id === q.get('lens'));
		if (named) {
			lens = named.lens;
			open[named.lens] = named.slug;
		} else if (group) lens = group.id;

		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		const onMotion = () => {
			reduced = mq.matches;
			if (reduced) playing?.pause();
		};
		mq.addEventListener('change', onMotion);
		mounted = true;
		void store.start();
		return () => {
			mq.removeEventListener('change', onMotion);
			store.stop();
		};
	});

	function place() {
		replaceState(`?lens=${lens}&ref=${open[lens]}`, {});
	}

	function pickLens(next: string) {
		const group = lenses.find((l) => l.id === next);
		if (!group || group.id === lens) return;
		lens = group.id;
		view = 'clip';
		place();
	}

	function select(r: Ref) {
		lens = r.lens;
		open[r.lens] = r.slug;
		view = 'clip';
		place();
	}

	/** The next or the previous site; past the end of a group, the neighbouring group's. */
	function step(d: 1 | -1) {
		const next = list[at + d];
		if (next) select(next);
		else {
			const group = lenses[lenses.findIndex((l) => l.id === lens) + d];
			if (!group) return;
			const theirs = refsOf(group.id);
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
		const i = list.findIndex((r) => r.slug === from);
		const next = list[(i < 0 ? at : i) + d];
		if (!next) return;
		e.preventDefault();
		select(next);
		void tick().then(() => nav.querySelector<HTMLElement>(`[data-ref="${next.slug}"]`)?.focus());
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
			'relative aspect-video overflow-hidden rounded-md border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
			on ? 'border-foreground' : 'border-border opacity-70 hover:opacity-100'
		);
</script>

<HubFrame
	base="../../../"
	title="betlab · 참고 사이트"
	trail={[
		['제작 허브', '../../../'],
		['웹 페이지', '../../']
	]}
>
	<Tabs.Root value={lens} onValueChange={pickLens} class="grid gap-3">
		<div class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
			<Tabs.List aria-label="참고 묶음" class="max-w-full max-sm:flex-wrap max-sm:group-data-horizontal/tabs:h-auto">
				{#each lenses as l (l.id)}
					<Tabs.Trigger value={l.id} class="gap-1.5 px-2.5">
						{l.name}
						<span class="text-xs text-muted-foreground tabular-nums" aria-label="좋아요 {likes(l.id, 1)}, 싫어요 {likes(l.id, -1)}">
							{likes(l.id, 1) + likes(l.id, -1)}/{refsOf(l.id).length}
						</span>
					</Tabs.Trigger>
				{/each}
			</Tabs.List>
			<p class="min-w-0 flex-1 text-xs text-muted-foreground">
				스크롤 녹화를 보고 좋아요·싫어요를 누르면, 다음 시안의 컨셉을 그쪽으로 잡습니다.
			</p>
			<p class="flex items-center gap-2 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
				{#if store.mode === 'local'}<Badge variant="outline">이 브라우저에만 저장</Badge>{/if}
				{refs.length}곳 중 {seen}곳 판정
			</p>
		</div>
		{#if store.error}<p role="status" class="text-xs text-destructive">{store.error}</p>{/if}

		{#each lenses as l (l.id)}
			<Tabs.Content value={l.id} class="mt-0">
				{#if l.id === lens}
					<div class="grid grid-cols-[15rem_minmax(0,1fr)_21rem] items-start gap-4 max-xl:grid-cols-[11.5rem_minmax(0,1fr)_17.5rem] max-xl:gap-3 max-lg:grid-cols-1">
						<!-- The group and its sites -->
						<div class="grid content-start gap-3">
							<dl class="grid gap-1 text-xs leading-snug text-muted-foreground">
								{#each info.about as [label, text] (label)}
									<div><dt class="inline font-medium text-foreground">{label}</dt> <dd class="inline">{text}</dd></div>
								{/each}
							</dl>
							<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
							<nav
								aria-label="{info.name} 참고 사이트"
								class="grid content-start gap-0.5 max-lg:grid-flow-col max-lg:auto-cols-[9.5rem] max-lg:overflow-x-auto max-lg:pb-1"
								onkeydown={onListKey}
							>
								{#each list as r (r.slug)}
									{@const m = store.item(r.id)}
									<button
										type="button"
										data-ref={r.slug}
										aria-current={r.slug === current.slug ? 'true' : undefined}
										class={cn(
											'flex min-w-0 items-center gap-2 rounded-lg border border-transparent p-1 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
											r.slug === current.slug && 'border-border bg-muted'
										)}
										onclick={() => select(r)}
									>
										<span class="aspect-video w-[5.5rem] shrink-0 overflow-hidden rounded-md bg-muted max-xl:w-14">
											{#if mounted && !missing[`poster:${r.slug}`]}
												<img src={posterOf(r)} alt="" loading="lazy" class="size-full object-cover" onerror={() => (missing[`poster:${r.slug}`] = true)} />
											{/if}
										</span>
										<span class="min-w-0 flex-1 truncate text-sm">{r.name}</span>
										{#if m.like === 1}
											<ThumbsUp class="size-3.5 shrink-0" aria-label="좋아요" />
										{:else if m.like === -1}
											<ThumbsDown class="size-3.5 shrink-0 text-muted-foreground" aria-label="싫어요" />
										{/if}
									</button>
								{/each}
							</nav>
						</div>

						<!-- The stage: the recording, or a still -->
						<div class="grid min-w-0 content-start gap-2">
							<div
								class={cn(
									'relative aspect-video w-full overflow-hidden rounded-lg border bg-muted max-lg:max-h-none',
									caption === undefined ? 'max-h-[calc(100dvh-11.5rem)]' : 'max-h-[calc(100dvh-13.25rem)]'
								)}
							>
								{#if mounted}
									{#if view !== 'clip'}
										{@const shown = view}
										{#if missing[`${current.slug}:${shown}`]}
											<p class="absolute inset-0 grid place-items-center px-6 text-center text-sm text-muted-foreground">
												이 기기에는 이 화면이 없습니다. 사이트 링크로 직접 볼 수 있습니다.
											</p>
										{:else}
											<img
												src={stillOf(current, shown)}
												alt={current.shots?.[shown] ?? `${current.name} 화면 ${shown + 1}`}
												class="size-full object-contain"
												onerror={() => (missing[`${current.slug}:${shown}`] = true)}
											/>
										{/if}
									{:else if missing[current.slug]}
										<p class="absolute inset-0 grid place-items-center px-6 text-center text-sm text-muted-foreground">
											이 기기에는 녹화가 없습니다. 사이트 링크로 직접 볼 수 있습니다.
										</p>
									{:else}
										{#key current.slug}
											<video
												{@attach start}
												src={clipOf(current)}
												poster={posterOf(current)}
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
							<div class="grid grid-cols-7 gap-1.5" role="group" aria-label="{current.name} 녹화와 화면">
								<button type="button" class={thumb(view === 'clip')} aria-pressed={view === 'clip'} onclick={() => (view = 'clip')}>
									{#if mounted && !missing[`poster:${current.slug}`]}
										<img src={posterOf(current)} alt="" class="size-full object-cover" onerror={() => (missing[`poster:${current.slug}`] = true)} />
									{/if}
									<span class="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-sm bg-background/90 px-1 py-0.5 text-[11px] leading-none">
										<Film class="size-3" aria-hidden="true" />녹화
									</span>
								</button>
								{#each { length: current.stills } as _, i (i)}
									<button
										type="button"
										class={thumb(view === i)}
										aria-pressed={view === i}
										aria-label={current.shots?.[i] ?? `${current.name} 화면 ${i + 1}`}
										title={current.shots?.[i]}
										onclick={() => (view = i)}
									>
										{#if mounted && !missing[`${current.slug}:${i}`]}
											<img src={stillOf(current, i)} alt="" loading="lazy" class="size-full object-cover" onerror={() => (missing[`${current.slug}:${i}`] = true)} />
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
										{host(current.url)}<ArrowUpRight class="size-3" aria-hidden="true" /><span class="sr-only">(새 창)</span>
									</a>
								</div>
								<div class="flex shrink-0 items-center gap-1">
									<span class="mr-1 text-xs text-muted-foreground tabular-nums">{at + 1} / {list.length}</span>
									<Button variant="outline" size="icon-sm" aria-label="이전 사이트" data-step="-1" disabled={isFirst} onclick={() => step(-1)}>
										<ChevronLeft />
									</Button>
									<Button variant="outline" size="icon-sm" aria-label="다음 사이트" data-step="1" disabled={isLast} onclick={() => step(1)}>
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

							<dl class="grid gap-2.5">
								{#each fields as [label, key] (key)}
									<div>
										<dt class="text-xs text-muted-foreground">{label}</dt>
										<dd class="text-sm leading-relaxed">{current[key]}</dd>
									</div>
								{/each}
							</dl>
							{#if current.alreadyIn}
								<p class="text-xs text-muted-foreground">시안 {current.alreadyIn}이 같은 계열의 장치를 이미 썼습니다.</p>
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
</HubFrame>
