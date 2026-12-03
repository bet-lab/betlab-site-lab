<script lang="ts">
	// Board v4: the board's UI rebuilt with shadcn-svelte (Tailwind v4). The logic is shared with
	// the other boards: store and drafts (board/), the facet registry (board-v3/facets.ts) and keys
	// and selection helpers (board-v2/model.ts). Tailwind and the shadcn theme exist only on this
	// route: app.css is a <link> in <svelte:head> (gone when the route is left) and every link that
	// leaves the route is a full page load (data-sveltekit-reload on the root and on portalled links).
	import { onMount, tick, untrack } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import Eye from '@lucide/svelte/icons/eye';
	import GalleryVertical from '@lucide/svelte/icons/gallery-vertical';
	import Heart from '@lucide/svelte/icons/heart';
	import History from '@lucide/svelte/icons/history';
	import Keyboard from '@lucide/svelte/icons/keyboard';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import ListFilter from '@lucide/svelte/icons/list-filter';
	import MessageSquareText from '@lucide/svelte/icons/message-square-text';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import ClipboardCopy from '@lucide/svelte/icons/clipboard-copy';
	import Search from '@lucide/svelte/icons/search';
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import X from '@lucide/svelte/icons/x';
	import appCss from '#lib/board-v4/app.css?url';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { Slider } from '#lib/components/ui/slider/index.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils.js';
	import { boardMarkdown } from '#lib/board/exportMd.js';
	import { BoardStore } from '#lib/board/store.svelte.js';
	import { boardElements, elementById, type BoardEl } from '#lib/board/studies.js';
	import type { Bucket } from '#lib/board/types.js';
	import { copy, loadBasket, toggleBasket, ui } from '#lib/board/ui.svelte.js';
	import { ROOT, commandOf, neighbour, type Cmd } from '#lib/board-v2/model.js';
	import {
		DEFAULT_GROUP,
		facets,
		filterAll,
		groupBy,
		groupings,
		liveCounts,
		readV3,
		sortElements,
		sorts,
		writeV3,
		type Choice,
		type SortId,
		type V3View
	} from '#lib/board-v3/facets.js';
	import FacetButton from '#lib/board-v4/FacetButton.svelte';
	import FacetList from '#lib/board-v4/FacetList.svelte';
	import Inspector from '#lib/board-v4/Inspector.svelte';
	import LiveViewer from '#lib/board-v4/LiveViewer.svelte';
	import RequestsPanel from '#lib/board-v4/RequestsPanel.svelte';
	import ShortcutsDialog from '#lib/board-v4/ShortcutsDialog.svelte';
	import StudiesView from '#lib/board-v4/StudiesView.svelte';
	import TasteView from '#lib/board-v4/TasteView.svelte';
	import Tile from '#lib/board-v4/Tile.svelte';
	import Triage from '#lib/board-v4/Triage.svelte';
	import { keyBelongsElsewhere } from '#lib/board-v4/keys.js';

	const board = new BoardStore(`${ROOT}api/board`);
	// Vite gives a root-absolute URL; make it relative so the page also works under a path prefix.
	const cssHref = appCss.startsWith('/') ? `..${appCss}` : appCss;

	let view = $state<V3View>('library');
	let choice = $state<Choice>({});
	let q = $state('');
	let group = $state(DEFAULT_GROUP);
	let sort = $state<SortId>('board');
	let collapsed = $state<string[]>([]);
	let size = $state(168);
	let sizeMin = $state(110);
	let phone = $state(false);
	let sel = $state<string[]>([]);
	let active = $state('');
	let anchor = $state('');
	let viewerId = $state('');
	let showRequests = $state(false);
	let showHelp = $state(false);
	let filterSheet = $state(false);
	let searchOpen = $state(false);
	let ready = $state(false);
	let topH = $state(100);
	let searchEl: HTMLInputElement | null = $state(null);
	let gridEl: HTMLElement | undefined = $state();

	let unsortedOnly = $state(true);
	let advance = $state(true);
	let live = $state(true);
	let queueIds = $state<string[]>([]);
	let triIndex = $state(0);

	const sizeKey = () => `betlab-board-v4-size-${phone ? 'phone' : 'desk'}`;

	onMount(() => {
		phone = window.matchMedia('(max-width: 767px)').matches;
		if (phone) {
			size = 104;
			sizeMin = 80;
			live = false;
		}
		try {
			const s = Number(localStorage.getItem(sizeKey()));
			if (s >= sizeMin && s <= 360) size = s;
		} catch {
			// No storage: keep the default size.
		}
		const fromUrl = readV3(new URLSearchParams(location.search));
		view = fromUrl.view;
		choice = fromUrl.choice;
		q = fromUrl.q;
		group = fromUrl.group;
		sort = fromUrl.sort;
		if (elementById.has(fromUrl.sel)) {
			active = anchor = fromUrl.sel;
			if (view === 'library') sel = [fromUrl.sel];
		}
		loadBasket();
		ready = true;
		void board.start();
		return () => board.stop();
	});

	function setSize(n: number) {
		size = n;
		try {
			localStorage.setItem(sizeKey(), String(n));
		} catch {
			// Not fatal.
		}
	}

	// Filtering (all from the facet registry)
	const ctx = $derived({ board, choice, q });
	const shown = $derived(sortElements(filterAll(ctx), sort, board));
	const counts = $derived(liveCounts(ctx));
	const groups = $derived(
		group === 'none' ? [{ key: 'all', option: undefined, items: shown }] : groupBy(shown, group, board)
	);
	const isCollapsed = (key: string) => collapsed.includes(`${group}:${key}`);
	function toggleGroup(key: string) {
		const k = `${group}:${key}`;
		collapsed = collapsed.includes(k) ? collapsed.filter((x) => x !== k) : [...collapsed, k];
	}
	const order = $derived(groups.flatMap((g) => (isCollapsed(g.key) ? [] : g.items.map((e) => e.id))));
	const primary = facets.filter((f) => f.place === 'primary');
	const more = facets.filter((f) => f.place === 'more');
	const filterable = facets.filter((f) => f.place !== 'group');
	const chosenCount = $derived(filterable.reduce((n, f) => n + (choice[f.id]?.length ?? 0), 0));
	function toggle(facet: string, option: string) {
		const cur = choice[facet] ?? [];
		const next = cur.includes(option) ? cur.filter((x) => x !== option) : [...cur, option];
		const c: Choice = { ...choice };
		if (next.length) c[facet] = next;
		else delete c[facet];
		choice = c;
	}
	function only(facet: string, option: string) {
		choice = { ...choice, [facet]: [option] };
	}
	function clearAll() {
		choice = {};
		q = '';
	}

	const selEls = $derived(sel.map((id) => elementById.get(id)).filter((e): e is BoardEl => !!e));
	const unsortedAll = $derived(shown.filter((e) => !board.item(e.id).bucket).length);
	const queue = $derived(queueIds.map((id) => elementById.get(id)).filter((e): e is BoardEl => !!e));
	const current = $derived(queue[triIndex]);

	$effect(() => {
		const qs = writeV3({
			view,
			choice,
			q,
			group,
			sort,
			sel: view === 'triage' ? (current?.id ?? '') : sel.length === 1 ? sel[0] : ''
		});
		if (!ready) return;
		if (qs !== location.search) replaceState(qs || location.pathname, {});
	});

	// The queue of 하나씩 보기 is a snapshot of the filters, taken when it opens or they change.
	let lastView: V3View | '' = '';
	function buildQueue(startId?: string) {
		const list = shown.filter((e) => !unsortedOnly || !board.item(e.id).bucket);
		queueIds = list.map((e) => e.id);
		const at = startId ? queueIds.indexOf(startId) : -1;
		triIndex = at >= 0 ? at : 0;
	}
	$effect(() => {
		void JSON.stringify(choice);
		void q;
		void sort;
		void unsortedOnly;
		const entering = lastView !== 'triage';
		lastView = view;
		if (view !== 'triage' || !ready) return;
		untrack(() => buildQueue(entering ? active : (current?.id ?? active)));
	});
	function jump(i: number) {
		if (queue.length === 0) return;
		triIndex = Math.max(0, Math.min(queue.length - 1, i));
	}
	async function exitTriage() {
		const id = current?.id;
		view = 'library';
		if (id) {
			sel = [id];
			active = anchor = id;
			await tick();
			focusTile(id);
		}
	}

	// Selection
	function focusTile(id: string) {
		const t = gridEl?.querySelector<HTMLElement>(`[data-tile="${CSS.escape(id)}"]`);
		if (!t) return;
		t.focus({ preventScroll: true });
		t.scrollIntoView({ block: 'nearest' });
	}
	function range(a: string, b: string) {
		const i = order.indexOf(a);
		const j = order.indexOf(b);
		if (i < 0 || j < 0) return [b];
		return order.slice(Math.min(i, j), Math.max(i, j) + 1);
	}
	let multi = $state(false);
	/** Phone, several selected: the sheet opens only on request so more tiles can be tapped. */
	let multiSheet = $state(false);
	function pick(id: string, e: MouseEvent) {
		if (e.shiftKey && anchor) sel = range(anchor, id);
		else if (e.metaKey || e.ctrlKey || multi) {
			sel = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
			anchor = id;
		} else {
			sel = [id];
			anchor = id;
		}
		active = id;
	}
	function clearSelection() {
		sel = [];
		multi = false;
		multiSheet = false;
	}

	const targets = () => (view === 'triage' ? (current ? [current.id] : []) : sel);
	function setBucket(ids: string[], b: Bucket) {
		for (const id of ids) void board.send({ op: 'item', id, patch: { bucket: b } });
	}
	function rate(ids: string[], v: -1 | 0 | 1) {
		for (const id of ids) {
			const cur = board.item(id).like ?? 0;
			const next = ids.length === 1 && v !== 0 && cur === v ? 0 : v;
			void board.send({ op: 'item', id, patch: { like: next, reasons: [] } });
		}
	}
	function basket(ids: string[]) {
		if (ids.length === 1) return toggleBasket(ids[0]);
		const all = ids.every((id) => ui.basket.includes(id));
		for (const id of ids) if (all === ui.basket.includes(id)) toggleBasket(id);
	}
	function focusNote() {
		document.querySelector<HTMLTextAreaElement>('[data-note-host] textarea')?.focus();
	}

	// Keyboard
	function onkeydown(e: KeyboardEvent) {
		if (e.defaultPrevented || keyBelongsElsewhere(e)) return;
		if (view !== 'library' && view !== 'triage') return;
		const c = commandOf(e);
		if (!c) return;
		if (view === 'library') libraryKey(c, e);
		else triageKey(c, e);
	}
	function common(c: Cmd, e: KeyboardEvent): boolean {
		const ids = targets();
		switch (c.k) {
			case 'bucket':
				if (!ids.length) return false;
				setBucket(ids, c.b);
				return true;
			case 'like':
				if (ids.length) rate(ids, 1);
				return ids.length > 0;
			case 'dislike':
				if (ids.length) rate(ids, -1);
				return ids.length > 0;
			case 'clear':
				if (ids.length) rate(ids, 0);
				return ids.length > 0;
			case 'basket':
				if (ids.length) basket(ids);
				return ids.length > 0;
			case 'note':
				if (ids.length !== 1) return false;
				e.preventDefault();
				focusNote();
				return true;
			case 'search':
				e.preventDefault();
				searchOpen = true;
				void tick().then(() => searchEl?.focus());
				return true;
			case 'help':
				e.preventDefault();
				showHelp = true;
				return true;
		}
		return false;
	}
	function onBoardSurface(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		return t === document.body || !!t.closest?.('[data-tile]');
	}
	function libraryKey(c: Cmd, e: KeyboardEvent) {
		if (c.k === 'move') {
			if (!onBoardSurface(e)) return;
			e.preventDefault();
			const tiles = gridEl ? [...gridEl.querySelectorAll<HTMLElement>('[data-tile]')] : [];
			if (!tiles.length) return;
			const from = tiles.find((t) => t.dataset.tile === active);
			const to = from ? neighbour(tiles, from, c.dir) : tiles[0];
			const id = to?.dataset.tile;
			if (!id) return;
			if (c.extend && anchor) sel = range(anchor, id);
			else {
				sel = [id];
				anchor = id;
			}
			active = id;
			focusTile(id);
			return;
		}
		if (c.k === 'open') {
			if (!onBoardSurface(e) || !active) return;
			e.preventDefault();
			viewerId = active;
			return;
		}
		if (c.k === 'esc') {
			if (sel.length) {
				e.preventDefault();
				clearSelection();
			}
			return;
		}
		if (c.k === 'prev' || c.k === 'next') return;
		common(c, e);
	}
	function triageKey(c: Cmd, e: KeyboardEvent) {
		if (c.k === 'move' || c.k === 'prev' || c.k === 'next') {
			const dir =
				c.k === 'prev' || (c.k === 'move' && c.dir === 'left')
					? -1
					: c.k === 'next' || (c.k === 'move' && c.dir === 'right')
						? 1
						: 0;
			if (!dir) return;
			e.preventDefault();
			jump(triIndex + dir);
			return;
		}
		if (c.k === 'esc') {
			e.preventDefault();
			void exitTriage();
			return;
		}
		if (c.k === 'open') return;
		if (common(c, e) && c.k === 'bucket' && advance) jump(triIndex + 1);
	}

	async function exportMd() {
		const md = boardMarkdown(board.state, (id) => board.item(id));
		if (await copy(md)) toast.success('지금까지의 선택을 글(Markdown)로 복사했다', { description: '대화창에 붙여 넣으면 된다.' });
		else toast.error('복사하지 못했다');
	}

	// Viewer
	const viewerList = $derived(view === 'library' && order.includes(viewerId) ? order : boardElements.map((e) => e.id));
	const viewerIndex = $derived(viewerList.indexOf(viewerId));
	const opened = $derived(viewerId ? elementById.get(viewerId) : undefined);
	async function closeViewer() {
		const id = viewerId;
		viewerId = '';
		if (view === 'library' && id) {
			await tick();
			focusTile(id);
		}
	}

	const elsByStudy: Record<string, BoardEl[]> = {};
	for (const e of boardElements) (elsByStudy[e.study] ??= []).push(e);

	const tabs = [
		{ id: 'library', label: '라이브러리', short: '라이브러리', icon: LayoutGrid, tip: '모든 요소를 썸네일로 훑고 고르는 곳' },
		{ id: 'triage', label: '하나씩 보기', short: '하나씩', icon: Eye, tip: '요소를 하나씩 크게 보며 분류하는 곳' },
		{ id: 'studies', label: '시안별', short: '시안별', icon: GalleryVertical, tip: '시안 하나씩, 전체 녹화와 그 시안의 요소' },
		{ id: 'taste', label: '내 취향', short: '취향', icon: Heart, tip: 'Claude가 이해한 취향을 맞다·아니다로 고르는 곳' }
	] as const;
	const openRequests = $derived(board.state.requests.filter((r) => r.status !== 'done').length);
	const requestBadge = $derived(ui.basket.length + openRequests);
	const inspecting = $derived(view === 'library' && selEls.length > 0);
	const groupLabel = $derived(groupings.find(([id]) => id === group)?.[1] ?? '');
	const sortLabel = $derived(sorts.find(([id]) => id === sort)?.[1] ?? '');
	const searching = $derived(searchOpen || q !== '');
</script>

<svelte:head>
	<title>betlab 보드 v4</title>
	<link rel="stylesheet" href={cssHref} />
</svelte:head>

<svelte:window {onkeydown} />

{#snippet viewControls()}
	<label class="grid gap-1 text-xs text-muted-foreground"
		>묶기
		<Select.Root type="single" bind:value={group}>
			<Select.Trigger size="sm" class="h-8 w-full text-[13px] text-foreground" aria-label="묶기">{groupLabel}</Select.Trigger>
			<Select.Content>
				{#each groupings as [id, label] (id)}<Select.Item value={id} {label} />{/each}
			</Select.Content>
		</Select.Root></label
	>
	<label class="grid gap-1 text-xs text-muted-foreground"
		>정렬
		<Select.Root type="single" bind:value={() => sort, (v) => (sort = v as SortId)}>
			<Select.Trigger size="sm" class="h-8 w-full text-[13px] text-foreground" aria-label="정렬">{sortLabel}</Select.Trigger>
			<Select.Content>
				{#each sorts as [id, label] (id)}<Select.Item value={id} {label} />{/each}
			</Select.Content>
		</Select.Root></label
	>
	<div class="grid gap-2 text-xs text-muted-foreground">
		썸네일 크기
		<Slider type="single" min={sizeMin} max={360} step={2} value={size} onValueChange={setSize} aria-label="썸네일 크기" />
	</div>
{/snippet}

<Tooltip.Provider delayDuration={300}>
	<Tabs.Root
		bind:value={() => view, (v) => (view = v as V3View)}
		class={cn('flex min-h-dvh flex-col gap-0 bg-background text-[13px]', view === 'triage' && 'h-dvh overflow-hidden')}
		style="--top-h: {topH}px; --sheet-h: 8px"
		data-sveltekit-reload
		data-board-v4
	>
		<header class="sticky top-0 z-30 border-b bg-background/95 backdrop-blur" bind:clientHeight={topH}>
			<!-- Header: title · tabs · actions -->
			<div class="flex h-13 items-center gap-3 px-4 max-md:h-12 max-md:gap-1.5 max-md:px-2">
				<h1 class="text-sm font-semibold whitespace-nowrap max-md:sr-only">betlab 보드</h1>
				<Tabs.List class="h-8 max-md:flex-1">
					{#each tabs as t (t.id)}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<Tabs.Trigger {...props} value={t.id} class="h-7 gap-1.5 px-2.5 text-[13px] max-md:flex-1 max-md:px-1.5 max-md:text-xs">
										<t.icon class="size-3.5" />
										<span class="max-md:hidden">{t.label}</span><span class="md:hidden">{t.short}</span>
										{#if t.id === 'triage' && unsortedAll}<span class="text-[11px] text-muted-foreground tabular-nums max-md:hidden">{unsortedAll}</span>{/if}
									</Tabs.Trigger>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>{t.tip}</Tooltip.Content>
						</Tooltip.Root>
					{/each}
				</Tabs.List>
				<span class="flex-1 max-md:hidden"></span>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="outline" size="sm" class="relative h-8 gap-1.5 max-md:w-9 max-md:px-0" onclick={() => (showRequests = true)} aria-label="Claude에게 요청{requestBadge ? ` (${requestBadge})` : ''}">
								<MessageSquareText />
								<span class="max-md:hidden">Claude에게 요청</span>
								{#if requestBadge}<Badge class="h-4.5 min-w-4.5 rounded-full bg-brand px-1 text-[11px] text-brand-foreground tabular-nums max-md:absolute max-md:-top-1 max-md:-right-1">{requestBadge}</Badge>{/if}
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content class="max-w-60">요소를 골라 '여기에 써 줘', '이렇게 고쳐 줘'를 적어 보내는 곳</Tooltip.Content>
				</Tooltip.Root>
				<DropdownMenu.Root>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props: tipProps })}
								<DropdownMenu.Trigger {...tipProps}>
									{#snippet child({ props })}
										<Button {...props} variant="ghost" size="icon" class="size-8" aria-label="더 보기"><Ellipsis /></Button>
									{/snippet}
								</DropdownMenu.Trigger>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>더 보기</Tooltip.Content>
					</Tooltip.Root>
					<DropdownMenu.Content align="end" class="w-60">
						<DropdownMenu.Item onSelect={exportMd}><ClipboardCopy />지금까지의 선택을 글로 복사</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={() => (showHelp = true)}><Keyboard />단축키 보기<DropdownMenu.Shortcut>?</DropdownMenu.Shortcut></DropdownMenu.Item>
						<DropdownMenu.Separator />
						<DropdownMenu.Sub>
							<DropdownMenu.SubTrigger><History />이전 보드 열기</DropdownMenu.SubTrigger>
							<DropdownMenu.SubContent class="w-56">
								<DropdownMenu.Item>
									{#snippet child({ props })}<a {...props} href={ROOT} data-sveltekit-reload>v1 — 카드 목록</a>{/snippet}
								</DropdownMenu.Item>
								<DropdownMenu.Item>
									{#snippet child({ props })}<a {...props} href="{ROOT}board-v2/" data-sveltekit-reload>v2 — 썸네일과 심사</a>{/snippet}
								</DropdownMenu.Item>
								<DropdownMenu.Item>
									{#snippet child({ props })}<a {...props} href="{ROOT}board-v3/" data-sveltekit-reload>v3 — 스타일·주제 칩</a>{/snippet}
								</DropdownMenu.Item>
							</DropdownMenu.SubContent>
						</DropdownMenu.Sub>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>

			<!-- Toolbar: search · facet filters · result · grouping, sort, size -->
			{#if view === 'library' || view === 'triage'}
				<div class="flex h-11 items-center gap-1.5 border-t px-4 max-md:px-2">
					{#if phone}
						{#if searching}
							<Input bind:ref={searchEl} bind:value={q} type="search" placeholder="검색" aria-label="글 검색" class="h-8 flex-1 text-[13px]" onblur={() => (searchOpen = false)} />
						{:else}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button {...props} variant="ghost" size="icon" class="size-9" aria-label="검색" onclick={() => { searchOpen = true; void tick().then(() => searchEl?.focus()); }}><Search /></Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>검색</Tooltip.Content>
							</Tooltip.Root>
							<Button variant="outline" size="sm" class="h-9 gap-1.5 text-[13px]" onclick={() => (filterSheet = true)} data-filter-sheet-button>
								<ListFilter />필터{#if chosenCount}<Badge class="h-4.5 min-w-4.5 rounded-full bg-brand px-1 text-[11px] text-brand-foreground">{chosenCount}</Badge>{/if}
							</Button>
							{#if chosenCount || q}
								<Button variant="ghost" size="sm" class="h-9 px-2 text-[13px] text-muted-foreground" onclick={clearAll}><X />지우기</Button>
							{/if}
							<span class="flex-1"></span>
							<span class="text-[13px] text-muted-foreground tabular-nums" data-result><b class="font-semibold text-foreground">{shown.length}</b>개</span>
							{#if view === 'library'}
								<Popover.Root>
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props: tipProps })}
												<Popover.Trigger {...tipProps}>
													{#snippet child({ props })}
														<Button {...props} variant="ghost" size="icon" class="size-9" aria-label="보기 설정: 묶기, 정렬, 크기"><SlidersHorizontal /></Button>
													{/snippet}
												</Popover.Trigger>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>묶기 · 정렬 · 크기</Tooltip.Content>
									</Tooltip.Root>
									<Popover.Content align="end" class="w-64 gap-3">{@render viewControls()}</Popover.Content>
								</Popover.Root>
							{/if}
						{/if}
					{:else}
						<div class="relative">
							<Search class="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
							<Input
								bind:ref={searchEl}
								bind:value={q}
								type="search"
								placeholder="검색"
								aria-label="글 검색"
								aria-keyshortcuts="/"
								class="h-8 w-40 pl-7 text-[13px] transition-[width] focus:w-64 md:text-[13px]"
							/>
						</div>
						{#each primary as f (f.id)}
							<FacetButton label={f.title} facets={[f]} {choice} {counts} ontoggle={toggle} width={f.look === 'cover' ? 'w-72' : 'w-60'} />
						{/each}
						<FacetButton label="필터" facets={more} {choice} {counts} ontoggle={toggle} more width="w-60" />
						{#if chosenCount || q}
							<Button variant="ghost" size="sm" class="h-8 px-2 text-[13px] text-muted-foreground" onclick={clearAll}><X />지우기</Button>
						{/if}
						<span class="flex-1"></span>
						<span class="text-[13px] whitespace-nowrap text-muted-foreground tabular-nums" data-result><b class="font-semibold text-foreground">{shown.length}</b>개</span>
						{#if view === 'library'}
							<Select.Root type="single" bind:value={group}>
								<Select.Trigger size="sm" class="h-8 gap-1 text-[13px]" aria-label="묶기"><span class="text-muted-foreground">묶기</span>{groupLabel}</Select.Trigger>
								<Select.Content>
									{#each groupings as [id, label] (id)}<Select.Item value={id} {label} />{/each}
								</Select.Content>
							</Select.Root>
							<Select.Root type="single" bind:value={() => sort, (v) => (sort = v as SortId)}>
								<Select.Trigger size="sm" class="h-8 gap-1 text-[13px]" aria-label="정렬"><span class="text-muted-foreground">정렬</span>{sortLabel}</Select.Trigger>
								<Select.Content>
									{#each sorts as [id, label] (id)}<Select.Item value={id} {label} />{/each}
								</Select.Content>
							</Select.Root>
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<div {...props} class="w-24 px-1">
											<Slider type="single" min={sizeMin} max={360} step={2} value={size} onValueChange={setSize} aria-label="썸네일 크기" />
										</div>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>썸네일 크기</Tooltip.Content>
							</Tooltip.Root>
						{/if}
					{/if}
				</div>
			{/if}
			{#if board.mode === 'local'}
				<p class="border-t bg-muted px-4 py-1 text-xs text-muted-foreground">이 기기에만 저장됨 — 미리보기 서버의 저장 API에 닿지 않아 이 브라우저에 저장한다.</p>
			{/if}
			{#if board.error}<p class="border-t bg-destructive/10 px-4 py-1 text-xs text-destructive" role="alert">{board.error}</p>{/if}
		</header>

		<Tabs.Content value="library" class="m-0">
			{#if view === 'library'}
			<div class={cn('grid items-start', inspecting && !phone ? 'grid-cols-[minmax(0,1fr)_360px]' : 'grid-cols-1')}>
				<main class="min-w-0 px-4 pt-2 pb-10 max-md:px-2" style="--tile: {size}px">
					{#if shown.length === 0}
						<div class="mt-6 grid justify-items-center gap-2 rounded-lg border border-dashed py-12 text-center">
							<p class="text-sm font-medium">조건에 맞는 요소가 없다</p>
							<Button variant="outline" size="sm" onclick={clearAll}>조건 지우기</Button>
						</div>
					{/if}
					<div bind:this={gridEl} role="listbox" aria-label="요소" aria-multiselectable="true" data-grid>
						{#each groups as g (g.key)}
							{@const shut = isCollapsed(g.key)}
							<section role="group" aria-label={g.option?.title ?? '모든 요소'} class="mb-2">
								{#if g.option}
									<h2 class="sticky z-10 -mx-4 bg-background/95 px-4 backdrop-blur max-md:-mx-2 max-md:px-2" style="top: var(--top-h)">
										<button
											type="button"
											class="flex h-9 w-full items-center gap-2 rounded-md px-1 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
											aria-expanded={!shut}
											aria-controls="g-{g.key}"
											onclick={() => toggleGroup(g.key)}
											data-group-head
										>
											<ChevronDown class={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', shut && '-rotate-90')} />
											{#if g.option.cover}
												<span class="h-[22px] w-9 shrink-0 overflow-hidden rounded-[3px] bg-muted" aria-hidden="true"
													>{#if ready}<img src={g.option.cover} alt="" loading="lazy" class="size-full object-cover" />{/if}</span
												>
											{/if}
											<span class="text-[13px] font-semibold whitespace-nowrap">{g.option.title}</span>
											{#if g.option.what}<span class="min-w-0 truncate text-xs text-muted-foreground max-md:hidden">{g.option.what}</span>{/if}
											<span class="ml-auto text-xs text-muted-foreground tabular-nums" data-count>{g.items.length}</span>
										</button>
									</h2>
								{/if}
								{#if !shut}
									<div id="g-{g.key}" class="grid gap-2 py-1 max-md:gap-1.5" style="grid-template-columns: repeat(auto-fill, minmax(min(var(--tile), 100%), 1fr))">
										{#each g.items as el (el.id)}
											<Tile
												{el}
												item={board.item(el.id)}
												inBasket={ui.basket.includes(el.id)}
												selected={sel.includes(el.id)}
												active={active ? active === el.id : el.id === order[0]}
												onpick={pick}
												onopen={(id) => (viewerId = id)}
											/>
										{/each}
									</div>
								{/if}
							</section>
						{/each}
					</div>
					{#if phone}
						<div class="fixed inset-x-3 bottom-3 z-20 flex justify-end gap-2">
							{#if multi}
								<span class="mr-auto self-center rounded-md bg-background/95 px-2 py-1 text-[13px] shadow-sm">{sel.length}개 선택</span>
								<Button size="sm" class="h-10 shadow-md" disabled={!sel.length} onclick={() => (multiSheet = true)}>고른 것 정리</Button>
								<Button variant="outline" size="sm" class="h-10 bg-background shadow-md" onclick={clearSelection}>그만</Button>
							{:else}
								<Button variant="outline" size="sm" class="h-10 bg-background shadow-md" aria-pressed={multi} onclick={() => (multi = true)}>여러 개 고르기</Button>
							{/if}
						</div>
					{/if}
				</main>
				{#if inspecting && !phone}
					<aside class="sticky overflow-y-auto overscroll-contain border-l bg-card" style="top: var(--top-h); height: calc(100dvh - var(--top-h))" aria-label="고른 요소">
						<Inspector
							{board}
							els={selEls}
							{choice}
							onopen={(id) => (viewerId = id)}
							onclose={clearSelection}
							onpick={pick}
							{only}
							bulkBucket={(b) => setBucket(sel, b)}
							bulkLike={(v) => rate(sel, v)}
							bulkBasket={() => basket(sel)}
						/>
					</aside>
				{/if}
			</div>
			{/if}
		</Tabs.Content>
		<Tabs.Content value="triage" class="m-0 min-h-0">
			{#if view === 'triage'}
			<Triage
				{board}
				{queue}
				index={triIndex}
				unsorted={unsortedAll}
				{unsortedOnly}
				{advance}
				{live}
				onjump={jump}
				onunsortedOnly={(v) => (unsortedOnly = v)}
				onadvance={(v) => (advance = v)}
				onlive={(v) => (live = v)}
				onexit={exitTriage}
			/>
			{/if}
		</Tabs.Content>
		<Tabs.Content value="studies" class="m-0">
			{#if view === 'studies'}<StudiesView {board} {elsByStudy} onopen={(id) => (viewerId = id)} />{/if}
		</Tabs.Content>
		<Tabs.Content value="taste" class="m-0">
			{#if view === 'taste'}<TasteView {board} />{/if}
		</Tabs.Content>
	</Tabs.Root>

	<!-- Phone: the inspector as a bottom sheet -->
	<Sheet.Root
		open={phone && inspecting && (!multi || multiSheet)}
		onOpenChange={(o) => {
			if (o) return;
			if (multi) multiSheet = false;
			else clearSelection();
		}}
	>
		<Sheet.Content side="bottom" class="max-h-[62dvh] gap-0 overflow-y-auto p-0" data-sveltekit-reload>
			<Sheet.Header class="sr-only"><Sheet.Title>고른 요소</Sheet.Title><Sheet.Description>분류·평가·메모</Sheet.Description></Sheet.Header>
			<Inspector
				{board}
				els={selEls}
				{choice}
				closable={false}
				onopen={(id) => (viewerId = id)}
				onclose={clearSelection}
				onpick={pick}
				{only}
				bulkBucket={(b) => setBucket(sel, b)}
				bulkLike={(v) => rate(sel, v)}
				bulkBasket={() => basket(sel)}
			/>
		</Sheet.Content>
	</Sheet.Root>

	<!-- Phone: every facet in one bottom sheet -->
	<Sheet.Root bind:open={filterSheet}>
		<Sheet.Content side="bottom" class="max-h-[80dvh] gap-2 p-0" data-sveltekit-reload>
			<Sheet.Header class="px-4 pt-4 pb-0">
				<Sheet.Title>필터</Sheet.Title>
				<Sheet.Description>스타일·주제·쓰임 등으로 좁힌다. 같은 항목 안에서는 하나라도 맞으면, 항목끼리는 모두 맞아야 보인다.</Sheet.Description>
			</Sheet.Header>
			<FacetList facets={filterable} {choice} {counts} ontoggle={toggle} placeholder="스타일·주제·쓰임 찾기" class="min-h-0 flex-1 px-2" />
			<Sheet.Footer class="flex-row gap-2 border-t p-3">
				<Button variant="ghost" class="flex-1" onclick={clearAll} disabled={!chosenCount && !q}>지우기</Button>
				<Button class="flex-1" onclick={() => (filterSheet = false)}>{shown.length}개 보기</Button>
			</Sheet.Footer>
		</Sheet.Content>
	</Sheet.Root>

	<!-- Requests to Claude -->
	<Sheet.Root bind:open={showRequests}>
		<Sheet.Content side="right" class="w-full gap-3 overflow-y-auto sm:max-w-md" data-sveltekit-reload>
			<Sheet.Header class="pb-0">
				<Sheet.Title>Claude에게 보낸 요청</Sheet.Title>
				<Sheet.Description>요소를 담아 "여기에 써 줘", "이렇게 고쳐 줘"를 적어 보내면, Claude가 읽고 답을 단다.</Sheet.Description>
			</Sheet.Header>
			<div class="px-4 pb-6">
				<RequestsPanel {board} onopen={(id) => { showRequests = false; viewerId = id; }} />
			</div>
		</Sheet.Content>
	</Sheet.Root>

	{#if opened}
		<LiveViewer
			{board}
			el={opened}
			prev={viewerIndex > 0 ? elementById.get(viewerList[viewerIndex - 1]) : undefined}
			next={viewerIndex >= 0 && viewerIndex < viewerList.length - 1 ? elementById.get(viewerList[viewerIndex + 1]) : undefined}
			onmove={(id) => (viewerId = id)}
			onclose={closeViewer}
		/>
	{/if}
	<ShortcutsDialog bind:open={showHelp} />
	<Toaster position="bottom-center" richColors={false} />
</Tooltip.Provider>
