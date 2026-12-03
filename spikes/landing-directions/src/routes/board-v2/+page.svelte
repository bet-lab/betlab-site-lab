<script lang="ts">
	// Board v2: a dense library of thumbnails with an inspector, and a one-at-a-time triage mode.
	// It shares the saved state with the board at / (same store, same API).
	import { onMount, tick, untrack } from 'svelte';
	import { replaceState } from '$app/navigation';
	import Requests from '#lib/board/Requests.svelte';
	import StudyRow from '#lib/board/StudyRow.svelte';
	import Taste from '#lib/board/Taste.svelte';
	import Viewer from '#lib/board/Viewer.svelte';
	import { boardMarkdown } from '#lib/board/exportMd.js';
	import { emptyFilters, type Filters } from '#lib/board/filters.js';
	import { BoardStore } from '#lib/board/store.svelte.js';
	import { boardElements, elementById, studies, type BoardEl } from '#lib/board/studies.js';
	import type { Bucket } from '#lib/board/types.js';
	import { copy, loadBasket, notify, toggleBasket, ui } from '#lib/board/ui.svelte.js';
	import FilterBar from '#lib/board-v2/FilterBar.svelte';
	import Inspector from '#lib/board-v2/Inspector.svelte';
	import Shortcuts from '#lib/board-v2/Shortcuts.svelte';
	import Tile from '#lib/board-v2/Tile.svelte';
	import Triage from '#lib/board-v2/Triage.svelte';
	import {
		ROOT,
		commandOf,
		filterElements,
		groupElements,
		neighbour,
		ownedElsewhere,
		readV2,
		writeV2,
		type Cmd,
		type GroupBy,
		type V2View
	} from '#lib/board-v2/model.js';

	const board = new BoardStore(`${ROOT}api/board`);
	// Page-level reset as a constant stylesheet in <head>: it leaves with the page, so it never
	// reaches a study after a client-side navigation.
	const pageCss =
		'data:text/css,' +
		encodeURIComponent('html{-webkit-text-size-adjust:100%}body{margin:0;background:#f3f3f0}');

	let view = $state<V2View>('library');
	let filters = $state<Filters>(emptyFilters());
	let group = $state<GroupBy>('none');
	let size = $state(168);
	let sizeMin = $state(110);
	let phone = $state(false);
	let sel = $state<string[]>([]);
	let active = $state('');
	let anchor = $state('');
	let viewerId = $state('');
	let showRequests = $state(false);
	let showHelp = $state(false);
	let ready = $state(false);
	let topH = $state(110);
	let searchEl: HTMLInputElement | undefined = $state();
	let gridEl: HTMLElement | undefined = $state();

	// Triage
	let unsortedOnly = $state(true);
	let advance = $state(true);
	let live = $state(true);
	let queueIds = $state<string[]>([]);
	let triIndex = $state(0);

	const sizeKey = () => `betlab-board-v2-size-${phone ? 'phone' : 'desk'}`;

	onMount(() => {
		phone = window.matchMedia('(max-width: 760px)').matches;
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
		const q = readV2(new URLSearchParams(location.search));
		view = q.view;
		filters = q.f;
		group = q.group;
		if (elementById.has(q.sel)) {
			active = anchor = q.sel;
			if (view === 'library') sel = [q.sel];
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

	const shown = $derived(filterElements(board, filters, boardElements));
	const groups = $derived(groupElements(board, shown, group));
	const order = $derived(groups.flatMap((g) => g.items.map((e) => e.id)));
	const selEls = $derived(sel.map((id) => elementById.get(id)).filter((e): e is BoardEl => !!e));
	const unsortedAll = $derived(shown.filter((e) => !board.item(e.id).bucket).length);
	const queue = $derived(queueIds.map((id) => elementById.get(id)).filter((e): e is BoardEl => !!e));
	const current = $derived(queue[triIndex]);

	// Address: view, filters, grouping and the selected (or triaged) element.
	$effect(() => {
		const qs = writeV2({
			view,
			f: filters,
			group,
			sel: view === 'triage' ? (current?.id ?? '') : sel.length === 1 ? sel[0] : ''
		});
		if (!ready) return;
		if (qs !== location.search) replaceState(qs || location.pathname, {});
	});

	// The triage queue is a snapshot of the library's filters (and "안 고른 것만"), taken when
	// triage opens or those change, so an element does not vanish the moment it is sorted.
	let lastView: V2View | '' = '';
	function buildQueue(startId?: string) {
		const list = shown.filter((e) => !unsortedOnly || !board.item(e.id).bucket);
		queueIds = list.map((e) => e.id);
		const at = startId ? queueIds.indexOf(startId) : -1;
		triIndex = at >= 0 ? at : 0;
	}
	$effect(() => {
		// Rebuild when entering triage or when its inputs change; not when a verdict changes.
		void JSON.stringify(filters);
		void unsortedOnly;
		const entering = lastView !== 'triage';
		lastView = view;
		if (view !== 'triage' || !ready) return;
		// Entering: start from the element selected in the library. Inside triage: stay on the
		// current element if it is still in the queue. Else from the top.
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

	// Library selection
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
	// "여러 개 고르기": taps add and remove without modifier keys (touch screens have none).
	let multi = $state(false);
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
	}

	// Actions on the selection (library) or the current element (triage)
	const targets = () => (view === 'triage' ? (current ? [current.id] : []) : sel);
	function setBucket(ids: string[], b: Bucket) {
		for (const id of ids) void board.send({ op: 'item', id, patch: { bucket: b } });
	}
	function rate(ids: string[], v: -1 | 0 | 1) {
		for (const id of ids) {
			// One element: the key toggles, like the button. Several: the key sets.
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
		const ta = document.querySelector<HTMLTextAreaElement>('[data-note-host] textarea');
		ta?.focus();
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.defaultPrevented || ownedElsewhere(e)) return;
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
				searchEl?.focus();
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
		notify((await copy(md)) ? '지금 상태를 Markdown으로 복사함' : '복사하지 못했습니다');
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

	const tabs: [V2View, string][] = [
		['library', '라이브러리'],
		['triage', '심사'],
		['studies', '시안'],
		['taste', '취향']
	];
	const openRequests = $derived(board.state.requests.filter((r) => r.status !== 'done').length);
	const inspecting = $derived(view === 'library' && selEls.length > 0);
</script>

<svelte:head>
	<title>betlab 보드 v2</title>
	<link rel="stylesheet" href={pageCss} />
</svelte:head>

<svelte:window {onkeydown} />

<div
	class="v2"
	class:fixed={view === 'triage'}
	style:--top-h="{topH}px"
	style:--sheet-h={inspecting && phone ? '54dvh' : '8px'}
>
	<header class="top" bind:clientHeight={topH}>
		<div class="row1">
			<h1>betlab 보드 <span class="ver">v2</span></h1>
			<nav class="tabs" aria-label="보기">
				{#each tabs as [v, label] (v)}
					<button type="button" aria-pressed={view === v} onclick={() => (view = v)}>
						{label}{#if v === 'library'}<span class="n">{boardElements.length}</span>{/if}
						{#if v === 'triage'}<span class="n">{unsortedAll}</span>{/if}
					</button>
				{/each}
			</nav>
			<div class="actions">
				<button type="button" onclick={exportMd}>내보내기</button>
				<button type="button" aria-pressed={showRequests} onclick={() => (showRequests = !showRequests)}>
					요청함{#if ui.basket.length}<span class="n">담음 {ui.basket.length}</span>{/if}
					{#if openRequests}<span class="n wide">대기 {openRequests}</span>{/if}
				</button>
				<a class="old" href={ROOT}>지금 보드</a>
			</div>
		</div>
		{#if view === 'library' || view === 'triage'}
			<div class="fbar">
				<FilterBar
					f={filters}
					onchange={(f) => (filters = f)}
					size={view === 'library' ? size : undefined}
					{sizeMin}
					onsize={view === 'library' ? setSize : undefined}
					group={view === 'library' ? group : undefined}
					ongroup={view === 'library' ? (g) => (group = g) : undefined}
					layer="#v2-layer"
					bind:searchEl
				/>
			</div>
		{/if}
		{#if board.mode === 'local'}
			<p class="local">이 기기에만 저장됨 — 미리보기 서버의 저장 API에 닿지 않아 이 브라우저에 저장한다.</p>
		{/if}
		{#if board.error}<p class="error" role="alert">{board.error}</p>{/if}
	</header>

	{#if view === 'library'}
		<div class="lib" class:inspecting>
			<main class="libmain">
				<p class="status">
					{shown.length} / {boardElements.length}개 · 안 고름 {unsortedAll}{#if sel.length > 1}
						· {sel.length}개 선택{/if}
					<button type="button" class="multi" aria-pressed={multi} onclick={() => (multi = !multi)}
						>여러 개 고르기</button
					>
					<span class="tip">누르면 고르고, Shift·⌘로 여러 개, 두 번 누르거나 Enter로 크게 본다. <kbd>?</kbd> 단축키</span>
				</p>
				{#if boardElements.length === 0}
					<p class="empty">요소 목록을 만드는 중이다.</p>
				{:else if shown.length === 0}
					<p class="empty">조건에 맞는 요소가 없다.</p>
				{/if}
				<div
					class="groups"
					bind:this={gridEl}
					role="listbox"
					aria-label="요소"
					aria-multiselectable="true"
					style:--tile="{size}px"
				>
					{#each groups as g (g.key)}
						<section class="group" role="group" aria-label={g.title || '모든 요소'}>
							{#if g.title}
								<h2 class="ghead">
									<b>{g.title}</b>{#if g.sub}<span class="sub">{g.sub}</span>{/if}<span class="gn">{g.items.length}</span>
								</h2>
							{/if}
							<div class="grid">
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
						</section>
					{/each}
				</div>
			</main>
			{#if inspecting}
				<aside class="inspector" aria-label="고른 요소">
					<Inspector
						{board}
						els={selEls}
						onopen={(id) => (viewerId = id)}
						onclose={clearSelection}
						onpick={pick}
						onhelp={() => (showHelp = true)}
						bulkBucket={(b) => setBucket(sel, b)}
						bulkLike={(v) => rate(sel, v)}
						bulkBasket={() => basket(sel)}
					/>
				</aside>
			{/if}
		</div>
	{:else if view === 'triage'}
		<div class="tri">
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
				onhelp={() => (showHelp = true)}
				onexit={exitTriage}
			/>
		</div>
	{:else if view === 'studies'}
		<main class="pad rows">
			{#each studies as s (s.slug)}
				<StudyRow study={s} els={elsByStudy[s.slug] ?? []} {board} onopen={(id) => (viewerId = id)} root={ROOT} />
			{/each}
		</main>
	{:else}
		<main class="pad"><Taste {board} /></main>
	{/if}

	{#if showRequests}
		<aside class="requests" aria-label="요청함">
			<div class="req-head">
				<button type="button" class="req-close" onclick={() => (showRequests = false)}>요청함 닫기</button>
			</div>
			<Requests {board} onopen={(id) => (viewerId = id)} root={ROOT} />
		</aside>
	{/if}

	<p class="notice" aria-live="polite">{ui.notice}</p>
	<div id="v2-layer"></div>

	{#if opened}
		<Viewer
			{board}
			el={opened}
			root={ROOT}
			prev={viewerIndex > 0 ? elementById.get(viewerList[viewerIndex - 1]) : undefined}
			next={viewerIndex >= 0 && viewerIndex < viewerList.length - 1
				? elementById.get(viewerList[viewerIndex + 1])
				: undefined}
			onmove={(id) => (viewerId = id)}
			onclose={closeViewer}
		/>
	{/if}
	{#if showHelp}<Shortcuts onclose={() => (showHelp = false)} />{/if}
</div>

<style>
	.v2 {
		--bg: #f3f3f0;
		--surface: #ffffff;
		--surface-2: #fafaf8;
		--tint: #ebebe6;
		--line: #dcdcd6;
		--line-strong: #b5b5ae;
		--ink: #1c1d1f;
		--muted: #66665f;
		--accent: #2f5bc4;
		--accent-strong: #234a9f;
		--accent-ink: #ffffff;
		--accent-tint: #eaf0fb;
		--accent-line: #c3d2f0;
		--danger: #a52a1f;
		--focus: #1c1d1f;
		/* Bucket marks: one colour each. */
		--b-landing: #2f5bc4;
		--b-element: #2e8a5f;
		--b-drop: #77776f;
		--b-undecided: #d3962a;
		min-height: 100vh;
		color: var(--ink);
		background: var(--bg);
		font-family:
			system-ui,
			-apple-system,
			'Apple SD Gothic Neo',
			'Noto Sans KR',
			sans-serif;
		font-size: 14px;
		font-weight: 400;
		line-height: 1.4;
	}
	.v2.fixed {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		height: 100vh;
		height: 100dvh;
		min-height: 0;
		overflow: hidden;
	}
	.top {
		position: sticky;
		top: 0;
		z-index: 10;
		display: grid;
		gap: 8px;
		padding: 10px 20px 8px;
		background: rgb(243 243 240 / 0.97);
		border-bottom: 1px solid var(--line);
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
	}
	.fbar {
		min-width: 0;
	}
	.row1 {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px 16px;
	}
	h1 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
	}
	.ver {
		font-weight: 500;
		color: var(--muted);
	}
	.tabs,
	.actions {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.actions {
		margin-left: auto;
	}
	.tabs button,
	.actions button,
	.old,
	.req-close {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		padding: 0 12px;
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		color: var(--ink);
		text-decoration: none;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
		white-space: nowrap;
	}
	.old {
		color: var(--muted);
		font-size: 13px;
	}
	.tabs button[aria-pressed='true'] {
		color: #fff;
		background: var(--ink);
		border-color: var(--ink);
		font-weight: 600;
	}
	.actions button[aria-pressed='true'] {
		background: var(--tint);
		border-color: var(--line-strong);
	}
	.n {
		font-size: 12px;
		font-weight: 500;
		font-variant-numeric: tabular-nums;
		opacity: 0.75;
	}
	.local,
	.error {
		margin: 0;
		padding: 6px 10px;
		font-size: 13px;
		border-radius: 6px;
	}
	.local {
		background: var(--tint);
	}
	.error {
		color: var(--danger);
		background: #fbecea;
	}

	/* Library */
	.lib {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
	}
	.lib.inspecting {
		grid-template-columns: minmax(0, 1fr) 360px;
	}
	.libmain {
		min-width: 0;
		padding: 10px 20px 40px;
	}
	.status {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		margin: 0 0 8px;
		font-size: 12px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.status {
		align-items: center;
	}
	.multi {
		min-height: 30px;
		padding: 0 10px;
		font: inherit;
		font-size: 12px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.multi[aria-pressed='true'] {
		color: #fff;
		background: var(--accent);
		border-color: var(--accent);
	}
	.tip {
		margin-left: auto;
	}
	.tip kbd {
		padding: 0 4px;
		font: inherit;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 3px;
	}
	.empty {
		padding: 40px 16px;
		text-align: center;
		color: var(--muted);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.group + .group {
		margin-top: 6px;
	}
	.ghead {
		position: sticky;
		top: var(--top-h);
		z-index: 3;
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin: 0 -20px 6px;
		padding: 8px 20px 6px;
		font-size: 13px;
		font-weight: 500;
		background: rgb(243 243 240 / 0.96);
	}
	.ghead b {
		font-weight: 600;
	}
	.sub {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--muted);
	}
	.gn {
		font-size: 12px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(var(--tile), 100%), 1fr));
		gap: 8px;
		padding: 5px;
		margin: -5px;
	}
	.inspector {
		position: sticky;
		top: var(--top-h);
		height: calc(100vh - var(--top-h));
		height: calc(100dvh - var(--top-h));
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--surface-2);
		border-inline-start: 1px solid var(--line);
	}

	/* Triage */
	.tri {
		min-height: 0;
	}

	/* Other views */
	.pad {
		padding: 16px 20px 40px;
	}
	.rows {
		display: grid;
		gap: 12px;
	}
	.requests {
		position: fixed;
		inset: 0 0 0 auto;
		z-index: 30;
		box-sizing: border-box;
		width: min(420px, 100vw);
		padding: 12px 16px 24px;
		overflow-y: auto;
		background: var(--bg);
		border-inline-start: 1px solid var(--line);
		box-shadow: 0 0 40px rgb(0 0 0 / 0.18);
	}
	.req-head {
		display: flex;
		justify-content: flex-end;
		margin-bottom: 8px;
	}
	.notice {
		position: fixed;
		left: 50%;
		bottom: 20px;
		z-index: 40;
		margin: 0;
		padding: 0;
		transform: translateX(-50%);
		font-size: 14px;
		color: #fff;
		background: var(--ink);
		border-radius: 6px;
		pointer-events: none;
	}
	.notice:not(:empty) {
		padding: 10px 14px;
	}

	/* Popovers of the filter bar render into #v2-layer, inside this page, so tokens apply. */
	.v2 :global(.v2-pop) {
		z-index: 60;
		box-sizing: border-box;
		width: max-content;
		max-width: min(340px, calc(100vw - 16px));
		padding: 10px;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
		box-shadow: 0 8px 28px rgb(0 0 0 / 0.14);
	}
	.v2 :global(.v2-pop-title) {
		margin-bottom: 6px;
		font-size: 12px;
		font-weight: 600;
		color: var(--muted);
	}
	.v2 :global(.v2-opts) {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.v2 :global(.v2-opt) {
		min-height: 36px;
		padding: 0 10px;
		font: inherit;
		font-size: 13px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.v2 :global(.v2-opt[aria-pressed='true']) {
		color: #fff;
		background: var(--accent);
		border-color: var(--accent);
		font-weight: 600;
	}
	.v2 :global(.v2-clear) {
		margin-top: 8px;
		color: var(--muted);
	}
	.v2 :global(.v2-opt:focus-visible) {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	button:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	@media (pointer: coarse) {
		.v2 :global(.v2-opt) {
			min-height: 40px;
		}
	}
	@media (max-width: 760px) {
		.top {
			padding: 8px 16px 6px;
			gap: 6px;
		}
		h1 {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.row1 {
			flex-wrap: nowrap;
			gap: 4px;
			overflow-x: auto;
			scrollbar-width: none;
		}
		.tabs,
		.actions {
			gap: 4px;
		}
		.actions {
			margin-left: 0;
		}
		.tabs button,
		.actions button,
		.old {
			padding: 0 8px;
			gap: 3px;
			font-size: 13px;
		}
		.n.wide,
		.old,
		.tabs .n {
			display: none;
		}
		.libmain {
			padding: 8px 16px 40px;
		}
		.tip {
			display: none;
		}
		.multi {
			min-height: 40px;
			margin-left: auto;
		}
		.grid {
			gap: 6px;
		}
		.ghead {
			margin: 0 -16px 6px;
			padding: 6px 16px 4px;
		}
		.lib.inspecting {
			grid-template-columns: minmax(0, 1fr);
		}
		.lib.inspecting .libmain {
			padding-bottom: 56dvh;
		}
		/* On a phone the inspector is a bottom sheet. */
		.inspector {
			position: fixed;
			top: auto;
			left: 0;
			right: 0;
			bottom: 0;
			z-index: 20;
			height: auto;
			max-height: 54dvh;
			border-inline-start: 0;
			border-top: 1px solid var(--line);
			box-shadow: 0 -10px 30px rgb(0 0 0 / 0.14);
		}
		.pad {
			padding: 12px 16px 40px;
		}
		/* Triage on a phone keeps the stage large: the library's filters still apply. */
		.v2.fixed .fbar {
			display: none;
		}
	}
</style>
