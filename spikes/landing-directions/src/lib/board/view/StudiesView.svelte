<script lang="ts" module>
	/** The study and the place of it that the panel has come with over the grid: closed, it does not come again with the tab. */
	let cameWith = '';
</script>

<script lang="ts">
	// The 시안 tab: every study of the project on one screen, newest round first, so the grid reads as the order
	// they were made in. A study and its revisions share one cell; the panel beside the grid shows the one
	// picked, whole (StudyPanel). Discarded studies are on the 「버린 것」 tab. The pictures are as large as
	// lets the whole grid fit the window.
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { passOn } from '#lib/hub/passOn.svelte.js';
	import { cn } from '#lib/utils.js';
	import { daysOf, familiesOf, pairFor, standing, whole, type Family, type Version } from '../families.js';
	import type { BoardStore } from '../store.svelte.js';
	import { project, type BoardEl } from '../studies.js';
	import { bucketKo, buckets, unsortedKo, type Bucket } from '../types.js';
	import { toggleBasket } from '../ui.svelte.js';
	import { commandOf, keyBelongsElsewhere } from './keys.js';
	import { setBucketOf } from './discards.svelte.js';
	import { isDropped, optionOf } from '../facets.js';
	import { ask, entryOf, finds } from '../find.js';
	import FindField from './FindField.svelte';
	import Look from './Look.svelte';
	import StudyPanel from './StudyPanel.svelte';

	type Props = {
		board: BoardStore;
		elsByStudy: Record<string, BoardEl[]>;
		/** The study picked (its slug), '' before one is: the settled study stands in the panel then. */
		picked?: string;
		/** How far down its page (in screens) the address asks for: its recording stands there. */
		at?: number;
		/** The filter on: a bucket, 'none' for a study in none, '' for every study. */
		kind?: string;
		/** A filter was pressed (not one that went because nothing is left in it). */
		onkind?: (kind: string) => void;
		/** What is being looked for (the 요소 tab's own text): the studies without it fade as those of another filter do. */
		q?: string;
		onopen: (id: string) => void;
		/** Open the study live at the top (and play it through). */
		onflow: (slug: string) => void;
		/** Open these studies side by side on the 비교 tab, each at this share of its recording. */
		oncompare: (slugs: string[], at?: number) => void;
		/** Open the study's spec on the 스펙 tab. */
		onspec?: (slug: string) => void;
		canSpec?: (slug: string) => boolean;
		onhelp?: () => void;
		/** A layer is open over the tab (the live view, the request panel): keys belong to it. */
		paused?: boolean;
		/** The live view stands over the whole tab: the recordings stop. */
		covered?: boolean;
		phone?: boolean;
		/** What the page says of its saves, for the foot of the sheet: the page's own line is under that. */
		notice?: Snippet;
	};
	let { board, elsByStudy, picked = $bindable(''), at, kind = $bindable(''), onkind, q = $bindable(''), onopen, onflow, oncompare, onspec, canSpec = () => true, onhelp, paused = false, covered = false, phone = false, notice }: Props = $props();

	const all = familiesOf(project);
	const bucketOf = (v: Version) => board.item(v.slug).bucket;
	const families = $derived(standing(all, (v) => bucketOf(v) !== 'drop'));
	const versions = $derived(families.flatMap((f) => f.versions));
	const elsOf = (slug: string) => (elsByStudy[slug] ?? []).filter((e) => !isDropped(board, e)).sort((a, b) => a.at - b.at);

	// One line of filters: what does not match stays in its place, faded.
	const ofKind = (v: Version) => !kind || (bucketOf(v) ?? 'none') === kind;
	const fits = (v: Version) => ofKind(v) && found(v.slug);
	const asked = $derived(ask(q));
	/** What each version is found by: its names, what is said of it, and the titles of its elements. */
	const entries = $derived(
		new Map(
			families.flatMap((f) =>
				f.versions.map((v) => [
					v.slug,
					entryOf({
						names: [v.label, optionOf('style', project.sorting.studyStyle[v.slug] ?? '')?.title ?? ''].filter(Boolean),
						text: [f.title, v.line, v.story, v.nameKo, ...elsOf(v.slug).map((e) => e.title)].join('\n')
					})
				] as const)
			)
		)
	);
	const found = (slug: string) => {
		const entry = asked.length ? entries.get(slug) : undefined;
		return !entry || finds(asked, entry);
	};
	const none = $derived(asked.length > 0 && !families.some((f) => f.versions.some(fits)));
	/** The phone has no room for the field beside the filters: it takes their place while it is used. */
	let searchOpen = $state(false);
	let searchEl = $state<HTMLInputElement | null>(null);
	let noneLine = $state<HTMLElement>();
	passOn(() => none, () => noneLine, () => (searchEl ?? grid?.querySelector<HTMLElement>('[data-cell][tabindex="0"]'))?.focus());
	const searching = $derived(phone && (searchOpen || q !== ''));
	let findButton = $state<HTMLElement | null>(null);
	function search() {
		searchOpen = true;
		void tick().then(() => searchEl?.focus());
	}
	function closeFind() {
		q = '';
		searchOpen = false;
		void tick().then(() => findButton?.focus());
	}
	const kinds = $derived(
		[['', '모두'], ...buckets.filter((b) => b !== 'drop').map((b) => [b, bucketKo[b]]), ['none', unsortedKo]]
			.map(([id, label]) => ({ id, label, n: id ? versions.filter((v) => (bucketOf(v) ?? 'none') === id).length : versions.length }))
			.filter((k) => k.n || !k.id)
	);
	// The last one that matched has gone to another: nothing to go through under this filter.
	$effect(() => {
		if (!board.awaited && !kinds.some((k) => k.id === kind)) kind = '';
	});
	const corner: Record<string, string> = { landing: 'bg-bucket-landing', element: 'bg-bucket-element', undecided: 'bg-bucket-undecided' };

	/** The version a cell shows: the one picked, else (of those that match) the settled one, else its newest. */
	const settled = project.settled?.slug;
	function shownOf(f: Family): Version {
		// (a search that finds none of them leaves those under the filter)
		const from = [f.versions.filter(fits), f.versions.filter(ofKind), f.versions].find((l) => l.length)!;
		return f.versions.find((v) => v.slug === picked) ?? from.find((v) => v.slug === settled) ?? from.at(-1)!;
	}
	const holds = (slug?: string) => (f: Family) => f.versions.some((v) => v.slug === slug);
	const current = $derived.by(() => {
		const f = families.find(holds(picked));
		if (f) return { family: f, version: shownOf(f) };
		// Discarded: gone from the grid, it stays in the panel (to take back) until another is picked.
		const gone = all.find(holds(picked));
		if (gone) return { family: { ...gone, versions: gone.versions.filter((v) => v.slug === picked || bucketOf(v) !== 'drop') }, version: gone.versions.find((v) => v.slug === picked)! };
		// Nothing picked yet: the settled one, unless the filter (kept from the last time) leaves it out.
		const under = families.filter((f) => f.versions.some(ofKind));
		const from = under.length ? under : families;
		const first = from.find(holds(settled)) ?? from[0];
		return first && { family: first, version: shownOf(first) };
	});
	/** Another filter: the one in the panel gives way to one that matches, its own family's first. (Where the search finds
	 * none under it, to one of the filter's.) */
	function filter(k: string) {
		kind = k;
		onkind?.(k);
		if (!current) return;
		for (const matches of [fits, ofKind]) {
			if (matches(current.version)) return;
			const next = current.family.versions.findLast(matches) ?? families.find((f) => f.versions.some(matches))?.versions.findLast(matches);
			if (next) {
				picked = next.slug;
				return;
			}
		}
	}

	// The size of the pictures: the fewest columns with which every row fits the window.
	const GAP = 12;
	const ROW = 14;
	/** A cell's height without its picture: the time line, the versions, two lines of name. */
	const TEXT = 73;
	const SMALLEST = 96;
	const LARGEST = 360;
	let grid = $state<HTMLElement>();
	let width = $state(0);
	let inner = $state(0);
	let top = $state(100);
	$effect(() => {
		void [width, inner, families.length, kinds.length];
		if (grid) top = grid.getBoundingClientRect().top + scrollY;
	});
	const cols = $derived.by(() => {
		if (!width || !inner) return 0;
		const room = inner - top - 16;
		const most = Math.max(2, Math.floor((width + GAP) / (SMALLEST + GAP)));
		// (from as many as the width holds at their largest: fewer would leave it empty)
		for (let c = Math.max(2, Math.min(families.length, Math.floor((width + GAP) / (LARGEST + GAP)))); c <= most; c++) {
			const w = Math.min(LARGEST, (width - GAP * (c - 1)) / c);
			const rows = Math.ceil(families.length / c);
			if (rows * (TEXT + (w * 9) / 16) + (rows - 1) * ROW <= room) return c;
		}
		return phone ? 3 : most;
	});
	const picture = $derived(cols ? Math.min(LARGEST, (width - GAP * (cols - 1)) / cols) : 0);
	/** How wide the names of versions are under a picture where they stand closest: 24px each, and twice that for a first
	 * one such as "K5 v2". */
	const across = (names: Version[]) => 24 * (names.length + (names[0].label.length > 2 ? 1 : 0));
	/** The versions named under a picture: where it has no room for them all, the first, which bears the study's name, the
	 * one shown and the newest. The panel lists every one. */
	function named(f: Family, shown: Version) {
		const over = picture ? Math.ceil((across(f.versions) - picture) / 24) : 0;
		if (over <= 0) return f.versions;
		const keep = new Set([f.versions[0], shown]);
		for (const v of [...f.versions].reverse()) if (keep.size < f.versions.length - over) keep.add(v);
		return f.versions.filter((v) => keep.has(v));
	}
	const firstOfRound = $derived(families.map((f, i) => f.round !== families[i - 1]?.round));
	const roundDays = $derived(new Map([...new Set(versions.map((v) => v.round))].map((r) => [r, daysOf(versions.filter((v) => v.round === r), picture < 160)])));

	/** No room for the panel beside the grid (the class below says the same width): it comes over it when a study is pressed. */
	let room = $state(0);
	const narrow = $derived(room > 0 && room < 1000);
	let sheet = $state(false);
	/** When and where the press was that brought it (the second press of a double one is neither beside it nor on what has
	 * come under the hand), and whether it came for its note. A press is timed by itself, not by when the page gets to it:
	 * on a slow device the page is still drawing the panel as the second one comes in. */
	let came = { when: 0, x: 0, y: 0 };
	let forNote = false;
	$effect(() => {
		if (!narrow) sheet = false;
		const asked = at === undefined ? '' : `${picked}@${at}`;
		if (asked === cameWith) return;
		// A place of its page asked for: it is in the panel, which comes with it.
		cameWith = asked;
		if (narrow && asked) sheet = true;
	});
	function pick(slug: string, e?: MouseEvent) {
		picked = slug;
		if (!narrow) return;
		if (!sheet) came = { when: e?.timeStamp ?? performance.now(), x: e?.clientX ?? 0, y: e?.clientY ?? 0 };
		sheet = true;
	}
	const justCame = (e: Event) => e.timeStamp - came.when < 600;
	function onAgain(e: MouseEvent) {
		// (a press from the keyboard has no place: its detail is 0)
		if (!e.detail || !justCame(e) || Math.hypot(e.clientX - came.x, e.clientY - came.y) > 40) return;
		e.preventDefault();
		e.stopPropagation();
	}
	const noteField = () => document.querySelector<HTMLTextAreaElement>('[data-study-panel] textarea');
	/** Its bucket was pressed in the panel: it is the one picked, whatever the filter; one discarded takes the sheet with it. */
	function placed(slug: string, b: Bucket) {
		picked = slug;
		if (b === 'drop') sheet = false;
	}
	/** The panel touched while nothing is picked: what it shows is the one picked, so that the board read again (the settled
	 * study discarded in another window) puts no other under the hand. */
	function hold() {
		if (!picked && current) picked = current.version.slug;
	}
	// Another study: the panel from its top. (Its own versions keep the place, to go between them; `current` is a new
	// object each time, its family's key is not.)
	let aside = $state<HTMLElement>();
	const familyKey = $derived(current?.family.key);
	$effect(() => {
		void familyKey;
		untrack(() => aside?.scrollTo(0, 0));
	});
	const compare = (slug: string, at: number) => oncompare(pairFor(project, slug, (s) => board.item(s).bucket !== 'drop'), at);

	// Keys: the arrows move between studies, Shift with ← → between a study's versions; the keys of the 요소 tab act on
	// the study in the panel. They are shown there once one has been used.
	let byKey = $state(false);
	const cellOf = (slug: string) => grid?.querySelector<HTMLElement>(`[data-study-card="${CSS.escape(slug)}"] [data-cell]`);
	async function moveTo(slug: string | undefined) {
		if (!slug) return;
		picked = slug;
		byKey = true;
		await tick();
		const cell = cellOf(slug);
		cell?.focus({ preventScroll: true });
		cell?.scrollIntoView({ block: 'nearest' });
	}
	/** The cells the arrows go through (their places in the grid). */
	const open = $derived(families.flatMap((f, i) => (f.versions.some(fits) ? [i] : [])));
	/** Where the one in the panel stands in the grid (-1 once it has left it, discarded), and where it stood last. */
	const stands = $derived(families.findIndex((f) => f.key === familyKey));
	let place = $state(0);
	$effect.pre(() => {
		if (stands >= 0) place = stands;
	});
	/** The one cell Tab stops at, on its way to the panel: the arrows go between the cells. */
	const stop = $derived(stands >= 0 ? stands : Math.min(place, families.length - 1));
	function step(dir: 'left' | 'right' | 'up' | 'down') {
		const there = families[place]?.key === familyKey;
		const before = open.filter((i) => i < place);
		const after = open.filter((i) => (there ? i > place : i >= place));
		// Up and down go by rows of the grid; with a filter on, to the nearest row that has one.
		const to =
			dir === 'left' ? before.at(-1)
			: dir === 'right' ? after[0]
			: dir === 'down' ? (after.find((i) => i >= place + cols) ?? after.at(-1))
			: (before.findLast((i) => i <= place - cols) ?? before[0]);
		if (to !== undefined) void moveTo(shownOf(families[to]).slug);
	}
	/** Once this version leaves the ones being gone through: another of its study's, else the next study. */
	function nextAfter(slug: string): string | undefined {
		const i = families.findIndex(holds(slug));
		if (i < 0) return;
		const own = families[i].versions;
		const n = own.findIndex((v) => v.slug === slug);
		const near = own.slice(0, n).findLast(fits) ?? own.slice(n + 1).find(fits);
		if (near) return near.slug;
		const to = open.find((x) => x > i) ?? open.findLast((x) => x < i);
		return to === undefined ? undefined : shownOf(families[to]).slug;
	}
	/** The keyboard is on no control: on the page, or on the tab's own panel (Safari puts it there when a button is pressed). */
	const onNothing = (t: HTMLElement) => t === document.body || t.matches('[role="tabpanel"]');
	/** The keyboard is on the study in the panel: on its cell (which shows another version once the panel's own is discarded
	 * in another window), in the panel (not on an element or another version there), or on no control once a study has been
	 * picked. Only then do the keys judge it. */
	const onIt = (t: HTMLElement) =>
		onNothing(t) ? !!picked
		: t.matches('[data-cell], [data-version-pick]') ? t.closest<HTMLElement>('[data-study-card]')?.dataset.studyCard === current?.version.slug
		: !!t.closest('[data-study-panel]') && !t.closest('[data-tile], [data-version]:not([aria-current])');
	function onkeydown(e: KeyboardEvent) {
		if (paused || e.defaultPrevented || keyBelongsElsewhere(e)) return;
		const c = commandOf(e);
		const t = e.target as HTMLElement;
		// (the player of a recording has keys of its own)
		if (!c || t.closest?.('video')) return;
		if (c.k === 'help' || c.k === 'search') {
			e.preventDefault();
			return c.k === 'help' ? void onhelp?.() : search();
		}
		if (!current) return;
		if (['bucket', 'like', 'dislike', 'clear', 'basket', 'open'].includes(c.k) && !onIt(t)) return;
		const { family, version } = current;
		const slug = version.slug;
		switch (c.k) {
			case 'move': {
				e.preventDefault();
				if (!c.extend) return step(c.dir);
				const i = family.versions.indexOf(version);
				return void moveTo(family.versions[i + (c.dir === 'left' || c.dir === 'up' ? -1 : 1)]?.slug);
			}
			case 'prev':
			case 'next':
				e.preventDefault();
				return step(c.k === 'prev' ? 'left' : 'right');
			case 'bucket': {
				// a held key acts once: its repeats would go on to the next study's
				if (e.repeat) return;
				const after = kind || c.b === 'drop' ? nextAfter(slug) : undefined;
				byKey = true;
				void setBucketOf(board, slug, c.b);
				if (after && (c.b === 'drop' || c.b !== kind)) void moveTo(after);
				return;
			}
			case 'like':
			case 'dislike': {
				if (e.repeat) return;
				const v = c.k === 'like' ? 1 : -1;
				const cur = board.item(slug).like ?? 0;
				void board.send({ op: 'item', id: slug, patch: { like: cur === v ? 0 : v, reasons: [] } });
				return;
			}
			case 'clear':
				if (e.repeat) return;
				void board.send({ op: 'item', id: slug, patch: { like: 0, reasons: [] } });
				return;
			case 'basket':
				if (e.repeat) return;
				return toggleBasket(slug);
			case 'note':
				e.preventDefault();
				if (!narrow) return void noteField()?.focus();
				forNote = true;
				return pick(slug);
			case 'open':
				// (with the panel over the grid, a cell's own press opens that)
				if (e.repeat || narrow || !(onNothing(t) || t.matches('[data-cell]')) || !elsByStudy[slug]?.length) return;
				e.preventDefault();
				return onflow(slug);
		}
	}
	let ready = $state(false);
	onMount(() => (ready = true));
</script>

<svelte:window {onkeydown} bind:innerHeight={inner} onpointerdown={() => (byKey = false)} />

{#snippet panel()}
	{#if current}
		<StudyPanel
			{board}
			family={current.family}
			version={current.version}
			els={elsOf(current.version.slug)}
			onpick={(slug) => (picked = slug)}
			{onopen}
			{onflow}
			oncompare={compare}
			onspec={onspec && canSpec(current.version.slug) ? onspec : undefined}
			hints={byKey && !narrow}
			onbucket={placed}
			onleave={narrow ? undefined : () => void moveTo(current?.version.slug)}
			{covered}
			at={current.version.slug === picked ? at : undefined}
		/>
	{/if}
{/snippet}

<div class="@container" bind:clientWidth={room}>
	<div class="grid grid-cols-1 items-start @min-[1000px]:grid-cols-[minmax(0,1fr)_360px]">
		<div class="min-w-0 px-4 pb-4 max-md:px-3">
			<div class="flex min-h-10 items-center gap-x-4">
				{#if searching}
					<FindField bind:q bind:el={searchEl} bind:open={searchOpen} label="시안 찾기" class="flex-1" onclose={closeFind} />
				{:else}
					<div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 text-[13px]" role="group" aria-label="분류로 보기">
						{#each kinds as k (k.id)}
							<button
								type="button"
								class={cn(
									'relative inline-flex h-8 items-center gap-1.5 rounded-sm whitespace-nowrap outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground',
									kind === k.id ? 'text-foreground after:absolute after:inset-x-0 after:bottom-0.5 after:h-0.5 after:bg-foreground' : 'text-muted-foreground'
								)}
								aria-pressed={kind === k.id}
								onclick={() => filter(k.id)}
								data-kind={k.id || 'all'}
							>
								{#if corner[k.id]}<span class={cn('size-2.5', corner[k.id])} style="clip-path: polygon(0 0, 100% 0, 0 100%)" aria-hidden="true"></span>{/if}
								{k.label}<span class="text-xs tabular-nums">{k.n}</span>
							</button>
						{/each}
					</div>
					{#if phone}
						<Button bind:ref={findButton} variant="ghost" size="icon" class="size-9 shrink-0 self-start" aria-label="시안 찾기" onclick={search}><Search /></Button>
					{:else}
						<FindField bind:q bind:el={searchEl} label="시안 찾기" class="my-1 shrink-0 self-start" />
					{/if}
				{/if}
			</div>
			<div role="status">
				{#if none}
					<p bind:this={noneLine} class="pb-2 text-[13px] text-muted-foreground" data-none-found>
						맞는 시안이 없습니다.
						<button type="button" class="ml-1 inline-block leading-6 text-foreground underline underline-offset-4" onclick={() => (q = '')}>찾는 말 지우기</button>
					</p>
				{/if}
			</div>
			<ol
				bind:this={grid}
				bind:clientWidth={width}
				class={cn('grid', !ready && 'invisible')}
				style="grid-template-columns: {cols ? `repeat(${cols}, minmax(0, ${LARGEST}px))` : 'repeat(auto-fill, minmax(112px, 1fr))'}; column-gap: {GAP}px; row-gap: {ROW}px"
				aria-label="시안"
				data-studies-grid
			>
				{#each families as f, i (f.key)}
					{@const v = shownOf(f)}
					{@const on = current?.version.slug === v.slug}
					{@const b = bucketOf(v)}
					{@const same = !firstOfRound[i + 1] && i + 1 < families.length && (i + 1) % (cols || 1) !== 0}
					{@const names = named(f, v)}
					<li class="group/cell min-w-0" data-study-card={v.slug} data-family={f.key}>
						<div class="mb-1 flex h-4 items-center gap-1.5 text-xs leading-none whitespace-nowrap" aria-hidden={!firstOfRound[i]} data-round>
							{#if firstOfRound[i]}<b class="font-semibold">{f.round}차</b><span class="text-muted-foreground">{roundDays.get(f.round)}</span>
							{:else if i % (cols || 1) === 0}<span class="text-muted-foreground">{f.round}차</span>{/if}
							<span class="h-px flex-1 bg-foreground/15" style={same ? `margin-right: -${GAP}px` : undefined}></span>
						</div>
						<div class={cn('transition-opacity', !f.versions.some(fits) && 'opacity-25')}>
							<button
								type="button"
								class={cn('relative block w-full scroll-mt-[calc(var(--top-h)+28px)] scroll-mb-16 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background', on && 'ring-2 ring-brand ring-offset-2 ring-offset-background')}
								tabindex={i === stop ? 0 : -1}
								aria-pressed={on}
								aria-label="{v.label} {f.title}{v.slug === settled ? ', 정한 시안' : ''}{b ? `, ${bucketKo[b]}` : ''}"
								onfocus={() => {
									// (the keyboard on a cell: the panel, and what the keys judge, are its study)
									if (!on) picked = v.slug;
								}}
								onclick={(e) => pick(v.slug, e)}
								ondblclick={() => elsByStudy[v.slug]?.length && onflow(v.slug)}
								data-cell
							>
								<Look slug={v.slug} wide={picture > 240} />
								{#if b && corner[b]}<span aria-hidden="true" class={cn('absolute top-0 left-0 size-3.5 rounded-tl-md', corner[b])} style="clip-path: polygon(0 0, 100% 0, 0 100%)"></span>{/if}
								{#if v.slug === settled}<span aria-hidden="true" class="absolute bottom-1 left-1 rounded-sm bg-brand px-1.5 text-xs leading-[18px] font-medium text-brand-foreground">정한 시안</span>{/if}
							</button>
							<div class="mt-[5px] flex h-4 items-center text-[12px] leading-4 whitespace-nowrap tabular-nums">
								{#each names as x, n (x.slug)}
									{@const own = bucketOf(x)}
									{@const marked = !!own && !!corner[own] && x.slug !== v.slug}
									<!-- (from the keyboard: Shift with ← →, or the panel's list; to the hand it is as tall as the room around it, and
									     wide enough to be hit. The 10px after its words keep the names of a row evenly apart, for a short one without
									     a mark has that many in its 24; where the row has no room for them, all but 1.5 wrap out of sight) -->
									<button
										type="button"
										tabindex={-1}
										aria-current={x.slug === v.slug ? 'true' : undefined}
										class={cn('relative rounded-sm text-left outline-none after:absolute after:inset-x-0 after:-inset-y-1 hover:text-foreground hover:underline hover:underline-offset-2 focus-visible:ring-2 focus-visible:ring-foreground', x.slug === v.slug ? 'font-semibold text-foreground' : 'text-muted-foreground', !fits(x) && 'opacity-40')}
										aria-label="{x.label}{own ? `, ${bucketKo[own]}` : ''}"
										onclick={(e) => pick(x.slug, e)}
										data-version-pick={x.slug}
										><span class="block h-4 min-w-6 overflow-hidden whitespace-normal after:inline-block after:w-[8.5px] after:content-['']"><span class="pr-[1.5px] whitespace-nowrap">{#if marked}<span class={cn('mr-px mb-[2.5px] inline-block size-1.5', corner[own!])} style="clip-path: polygon(0 0, 100% 0, 0 100%)"></span>{/if}{n === 0 ? x.label : x.label.replace(`${f.label} `, '')}</span></span></button
									>
								{/each}
								<!-- (where there is room for it too; the panel says it) -->
								{#if v.round !== f.round && across(names) + 28 <= picture}<span class="ml-auto pl-1 text-muted-foreground">{v.round}차</span>{/if}
							</div>
							<p class="line-clamp-2 text-xs leading-[15px] text-balance text-muted-foreground" title={f.title}>{whole(f.title)}</p>
						</div>
					</li>
				{/each}
			</ol>
			{#if !families.length}
				<p class="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">{all.length === 0 ? '아직 시안이 없습니다. 시안을 지으면 여기에 섭니다.' : '모든 시안을 버렸습니다. 「버린 것」 탭에서 되살릴 수 있습니다.'}</p>
			{/if}
		</div>
		{#if !narrow}
			<!-- (the page is drawn before its size is known: the panel is not laid out where there is no room for it) -->
			<aside bind:this={aside} onfocusin={hold} onpointerdown={hold} class="sticky overflow-y-auto overscroll-contain border-l bg-card @max-[1000px]:hidden" style="top: var(--top-h); height: calc(100dvh - var(--top-h))" aria-label="고른 시안">{@render panel()}</aside>
		{/if}
	</div>
</div>

{#if narrow}
	<Sheet.Root bind:open={sheet}>
		<Sheet.Content
			side={phone ? 'bottom' : 'right'}
			showCloseButton={false}
			class={cn('gap-0 overflow-y-auto p-0', phone && 'max-h-[84dvh]')}
			data-sveltekit-reload
			onmousedowncapture={onAgain}
			onclickcapture={onAgain}
			onInteractOutside={(e) => {
				if (justCame(e)) e.preventDefault();
			}}
			onOpenAutoFocus={(e) => {
				if (!forNote) return;
				forNote = false;
				e.preventDefault();
				noteField()?.focus();
			}}
			onCloseAutoFocus={(e) => {
				// The keyboard goes to the study picked in it, not to the one it came for (which would be picked again).
				const cell = current && cellOf(current.version.slug);
				if (!cell) return;
				e.preventDefault();
				cell.focus({ preventScroll: true });
				cell.scrollIntoView({ block: 'nearest' });
			}}
		>
			<Sheet.Close class="absolute top-6 right-6 z-10 grid size-7 place-items-center rounded-md bg-black/65 text-white outline-none hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-white" aria-label="닫기"><X class="size-4" /></Sheet.Close>
			<Sheet.Header class="sr-only"><Sheet.Title>고른 시안</Sheet.Title><Sheet.Description>그림 · 판 · 분류 · 메모</Sheet.Description></Sheet.Header>
			{@render panel()}
			{@render notice?.()}
		</Sheet.Content>
	</Sheet.Root>
{/if}
