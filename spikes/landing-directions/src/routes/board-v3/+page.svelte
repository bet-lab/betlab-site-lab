<script lang="ts">
	// Board v3: board v2 (library, inspector, triage) with filtering by style and theme. Every
	// filter, count, grouping and address key is generated from the facet registry
	// (board-v3/facets.ts). It shares the saved state with / and /board-v2/.
	import { onMount, tick, untrack } from 'svelte';
	import { replaceState } from '$app/navigation';
	import Requests from '#lib/board/Requests.svelte';
	import StudyRow from '#lib/board/StudyRow.svelte';
	import Taste from '#lib/board/Taste.svelte';
	import Viewer from '#lib/board/Viewer.svelte';
	import { boardMarkdown } from '#lib/board/exportMd.js';
	import { BoardStore } from '#lib/board/store.svelte.js';
	import { boardElements, elementById, studies, type BoardEl } from '#lib/board/studies.js';
	import type { Bucket } from '#lib/board/types.js';
	import { copy, loadBasket, notify, toggleBasket, ui } from '#lib/board/ui.svelte.js';
	import Inspector from '#lib/board-v2/Inspector.svelte';
	import Shortcuts from '#lib/board-v2/Shortcuts.svelte';
	import Tile from '#lib/board-v2/Tile.svelte';
	import Triage from '#lib/board-v2/Triage.svelte';
	import { ROOT, commandOf, neighbour, ownedElsewhere, type Cmd } from '#lib/board-v2/model.js';
	import FacetChips from '#lib/board-v3/FacetChips.svelte';
	import {
		DEFAULT_GROUP,
		activeChoices,
		choiceCount,
		facets,
		filterAll,
		groupBy,
		groupings,
		liveCounts,
		optionOf,
		readV3,
		sortElements,
		sorts,
		writeV3,
		type Choice,
		type SortId,
		type V3View
	} from '#lib/board-v3/facets.js';

	const board = new BoardStore(`${ROOT}api/board`);
	// Page-level reset as a constant stylesheet in <head>: it leaves with the page, so it never
	// reaches a study after a client-side navigation.
	const pageCss =
		'data:text/css,' +
		encodeURIComponent('html{-webkit-text-size-adjust:100%}body{margin:0;background:#f3f3f0}');

	let view = $state<V3View>('library');
	let choice = $state<Choice>({});
	let q = $state('');
	let group = $state(DEFAULT_GROUP);
	let sort = $state<SortId>('board');
	/** Collapsed group headers, as "<grouping>:<option>". */
	let collapsed = $state<string[]>([]);
	let showMore = $state(false);
	let sheetOpen = $state(false);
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

	const sizeKey = () => `betlab-board-v3-size-${phone ? 'phone' : 'desk'}`;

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
	// Tiles on screen, in order (collapsed groups are left out of keyboard moves and ranges).
	const order = $derived(groups.flatMap((g) => (isCollapsed(g.key) ? [] : g.items.map((e) => e.id))));
	const actives = $derived(activeChoices(choice));
	const primary = facets.filter((f) => f.place === 'primary');
	const more = facets.filter((f) => f.place === 'more');
	const coverFacets = primary.filter((f) => f.look === 'cover');
	const textPrimary = primary.filter((f) => f.look !== 'cover');
	/** Choices made in the facets that live in the phone sheet (all but the cover strip). */
	const sheetCount = $derived(
		choiceCount(choice) - coverFacets.reduce((n, f) => n + (choice[f.id]?.length ?? 0), 0)
	);
	function toggle(facet: string, option: string) {
		const cur = choice[facet] ?? [];
		const next = cur.includes(option) ? cur.filter((x) => x !== option) : [...cur, option];
		const c: Choice = { ...choice };
		if (next.length) c[facet] = next;
		else delete c[facet];
		choice = c;
	}
	/** "이 스타일만 보기": that facet narrowed to one option, the other facets kept. */
	function only(facet: string, option: string) {
		choice = { ...choice, [facet]: [option] };
	}
	function clearAll() {
		choice = {};
		q = '';
	}
	// The style and theme of the selected element, shown in the inspector as filter shortcuts.
	const metaFacets = facets.filter((f) => f.id === 'style' || f.id === 'theme');
	const sheet = (d: HTMLDialogElement) => {
		d.showModal();
	};
	const selEls = $derived(sel.map((id) => elementById.get(id)).filter((e): e is BoardEl => !!e));
	const unsortedAll = $derived(shown.filter((e) => !board.item(e.id).bucket).length);
	const queue = $derived(queueIds.map((id) => elementById.get(id)).filter((e): e is BoardEl => !!e));
	const current = $derived(queue[triIndex]);

	// Address: view, filters, grouping and the selected (or triaged) element.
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

	// The triage queue is a snapshot of the library's filters (and "안 고른 것만"), taken when
	// triage opens or those change, so an element does not vanish the moment it is sorted.
	let lastView: V3View | '' = '';
	function buildQueue(startId?: string) {
		const list = shown.filter((e) => !unsortedOnly || !board.item(e.id).bucket);
		queueIds = list.map((e) => e.id);
		const at = startId ? queueIds.indexOf(startId) : -1;
		triIndex = at >= 0 ? at : 0;
	}
	$effect(() => {
		// Rebuild when entering triage or when its inputs change; not when a verdict changes.
		void JSON.stringify(choice);
		void q;
		void sort;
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

	const tabs: [V3View, string][] = [
		['library', '라이브러리'],
		['triage', '심사'],
		['studies', '시안'],
		['taste', '취향']
	];
	const openRequests = $derived(board.state.requests.filter((r) => r.status !== 'done').length);
	const inspecting = $derived(view === 'library' && selEls.length > 0);
</script>

<svelte:head>
	<title>betlab 보드 v3</title>
	<link rel="stylesheet" href={pageCss} />
</svelte:head>

<svelte:window {onkeydown} />

<div
	class="v3"
	class:fixed={view === 'triage'}
	style:--top-h="{topH}px"
	style:--sheet-h={inspecting && phone ? '54dvh' : '8px'}
>
	<header class="top" bind:clientHeight={topH}>
		<div class="row1">
			<h1>betlab 보드 <span class="ver">v3</span></h1>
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
			<div class="rbar">
				<button type="button" class="sheet-btn" onclick={() => (sheetOpen = true)}
					>걸러 보기{#if sheetCount > 0}<span class="mc">{sheetCount}</span>{/if}</button
				>
				<input
					bind:this={searchEl}
					bind:value={q}
					class="search"
					type="search"
					placeholder="검색 ( / )"
					aria-label="글 검색"
					aria-keyshortcuts="/"
				/>
				<span class="result" aria-live="polite"><b>{shown.length}</b>개</span>
				<span class="actives">
					{#each actives as a (a.facet.id + ':' + a.option.id)}
						<button
							type="button"
							class="act"
							aria-label="{a.facet.title} {a.option.title} 빼기"
							onclick={() => toggle(a.facet.id, a.option.id)}
							><span class="af">{a.facet.title}</span>
							{a.option.title} <span aria-hidden="true">×</span></button
						>
					{/each}
					{#if actives.length || q}
						<button type="button" class="clearall" onclick={clearAll}>모두 지우기</button>
					{/if}
				</span>
				<span class="grow"></span>
				{#if view === 'library'}
					<label class="sel"
						><span>묶기</span>
						<select bind:value={group}>
							{#each groupings as [id, label] (id)}<option value={id}>{label}</option>{/each}
						</select></label
					>
					<label class="sel"
						><span>정렬</span>
						<select bind:value={sort}>
							{#each sorts as [id, label] (id)}<option value={id}>{label}</option>{/each}
						</select></label
					>
					<label class="size"
						><span>크기</span>
						<input
							type="range"
							min={sizeMin}
							max="360"
							step="2"
							value={size}
							aria-valuetext="{size}px"
							oninput={(e) => setSize(Number(e.currentTarget.value))}
						/></label
					>
				{/if}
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
				<section class="facets" aria-label="걸러 보기">
					{#each coverFacets as f (f.id)}
						<FacetChips
							facet={f}
							chosen={choice[f.id] ?? []}
							counts={counts.get(f.id)}
							ontoggle={toggle}
							strip={phone}
						/>
					{/each}
					{#if !phone}
						{#each textPrimary as f (f.id)}
							<FacetChips facet={f} chosen={choice[f.id] ?? []} counts={counts.get(f.id)} ontoggle={toggle} />
						{/each}
						<button type="button" class="more" aria-expanded={showMore} onclick={() => (showMore = !showMore)}>
							{showMore ? '접기' : '더 보기'} · {more.map((f) => f.title).join(' · ')}
							{#if choiceCount(choice, 'more')}<span class="mc">{choiceCount(choice, 'more')}</span>{/if}
						</button>
						{#if showMore}
							{#each more as f (f.id)}
								<FacetChips facet={f} chosen={choice[f.id] ?? []} counts={counts.get(f.id)} ontoggle={toggle} />
							{/each}
						{/if}
					{/if}
				</section>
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
						{@const shut = isCollapsed(g.key)}
						<section class="group" role="group" aria-label={g.option?.title ?? '모든 요소'}>
							{#if g.option}
								<h2 class="ghead">
									<button
										type="button"
										class="gtoggle"
										aria-expanded={!shut}
										aria-controls="g-{g.key}"
										onclick={() => toggleGroup(g.key)}
									>
										<svg class="caret" class:shut width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"
											><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.5" /></svg
										>
										{#if g.option.cover}<span class="gcover" aria-hidden="true"
												>{#if ready}<img src={g.option.cover} alt="" loading="lazy" />{/if}</span
											>{/if}
										<b>{g.option.title}</b>
										{#if g.option.what}<span class="sub">{g.option.what}</span>{/if}
										<span class="gn">{g.items.length}</span>
									</button>
								</h2>
							{/if}
							{#if !shut}
							<div class="grid" id="g-{g.key}">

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
						{meta}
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
	{#if sheetOpen}
		<dialog {@attach sheet} class="sheet" aria-labelledby="sheet-h" onclose={() => (sheetOpen = false)}>
			<div class="sheet-head">
				<h2 id="sheet-h">걸러 보기</h2>
				<button type="button" class="clearall" onclick={clearAll}>모두 지우기</button>
			</div>
			<input bind:value={q} class="search wide" type="search" placeholder="검색" aria-label="글 검색" />
			{#each [...textPrimary, ...more] as f (f.id)}
				<FacetChips facet={f} chosen={choice[f.id] ?? []} counts={counts.get(f.id)} ontoggle={toggle} />
			{/each}
			<form method="dialog"><button type="submit" class="done">{shown.length}개 보기</button></form>
		</dialog>
	{/if}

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

{#snippet meta(el: BoardEl)}
	<div class="meta">
		{#each metaFacets as f (f.id)}
			{@const o = optionOf(f.id, f.of(el, board.item(el.id))[0])}
			{#if o}
				<button
					type="button"
					class="mchip"
					aria-pressed={(choice[f.id] ?? []).length === 1 && choice[f.id][0] === o.id}
					onclick={() => only(f.id, o.id)}
					title={o.what}
					><span class="mf">{f.title}</span> {o.title} <span class="mo">만 보기</span></button
				>
			{/if}
		{/each}
	</div>
{/snippet}

<style>
	.v3 {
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
	.v3.fixed {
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
	/* Result bar (sticky): search, result count, active choices, grouping, sort, size. */
	.rbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 8px;
		min-width: 0;
	}
	.search {
		box-sizing: border-box;
		width: 200px;
		min-height: 36px;
		padding: 0 10px;
		font: inherit;
		font-size: 13px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
	}
	.search.wide {
		width: 100%;
		min-height: 40px;
	}
	.result {
		font-size: 13px;
		color: var(--muted);
		white-space: nowrap;
	}
	.result b {
		font-size: 15px;
		font-weight: 600;
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}
	.actives {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
		min-width: 0;
	}
	.act,
	.clearall,
	.sheet-btn,
	.more,
	.mchip,
	.done {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		min-height: 32px;
		padding: 0 9px;
		font: inherit;
		font-size: 12.5px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
		white-space: nowrap;
	}
	.act {
		color: #fff;
		background: var(--ink);
		border-color: var(--ink);
	}
	.af {
		opacity: 0.65;
	}
	.clearall {
		color: var(--muted);
	}
	.sheet-btn {
		display: none;
		min-height: 40px;
		font-size: 13px;
		font-weight: 600;
	}
	.mc {
		min-width: 16px;
		padding: 0 4px;
		font-size: 11px;
		line-height: 16px;
		text-align: center;
		color: #fff;
		background: var(--accent);
		border-radius: 8px;
	}
	.grow {
		flex: 1;
	}
	.sel,
	.size {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: 12px;
		color: var(--muted);
		white-space: nowrap;
	}
	.sel select {
		min-height: 32px;
		padding: 0 6px;
		font: inherit;
		font-size: 13px;
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
	}
	.size input {
		width: 110px;
		accent-color: var(--accent);
	}
	/* Facets (scroll with the page, above the grid). */
	.facets {
		display: grid;
		gap: 8px;
		margin-bottom: 12px;
		padding-bottom: 10px;
		border-bottom: 1px solid var(--line);
	}
	.more {
		justify-self: start;
		margin-left: 52px;
		color: var(--muted);
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.mchip {
		min-height: 36px;
	}
	.mchip[aria-pressed='true'] {
		color: #fff;
		background: var(--ink);
		border-color: var(--ink);
	}
	.mf {
		color: var(--muted);
	}
	.mchip[aria-pressed='true'] .mf,
	.mchip[aria-pressed='true'] .mo {
		color: rgb(255 255 255 / 0.7);
	}
	.mo {
		font-size: 11.5px;
		color: var(--accent-strong);
	}
	/* Phone: other facets in a bottom sheet. */
	.sheet {
		box-sizing: border-box;
		position: fixed;
		inset: auto 0 0 0;
		width: 100%;
		max-width: none;
		max-height: 82dvh;
		margin: 0;
		padding: 14px 16px 16px;
		overflow-y: auto;
		color: var(--ink);
		background: var(--bg);
		border: 0;
		border-radius: 12px 12px 0 0;
	}
	.sheet[open] {
		display: grid;
		gap: 12px;
	}
	.sheet::backdrop {
		background: rgb(0 0 0 / 0.35);
	}
	.sheet-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.sheet-head h2 {
		margin: 0;
		font-size: 16px;
		font-weight: 600;
	}
	.done {
		justify-content: center;
		width: 100%;
		min-height: 44px;
		font-size: 15px;
		font-weight: 600;
		color: #fff;
		background: var(--ink);
		border-color: var(--ink);
	}
	.sel select:focus-visible,
	.search:focus-visible,
	.size input:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
	@media (pointer: coarse) {
		.act,
		.clearall,
		.more,
		.mchip,
		.sel select {
			min-height: 40px;
		}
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
		margin: 0 -20px 6px;
		padding: 4px 20px;
		font-size: 13px;
		font-weight: 500;
		background: rgb(243 243 240 / 0.96);
	}
	.gtoggle {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: 40px;
		padding: 0 4px;
		font: inherit;
		text-align: left;
		color: var(--ink);
		background: none;
		border: 0;
		border-radius: 6px;
		cursor: pointer;
	}
	.caret {
		flex: none;
		color: var(--muted);
		transition: transform 0.12s;
	}
	.caret.shut {
		transform: rotate(-90deg);
	}
	.gcover {
		flex: none;
		width: 48px;
		height: 30px;
		overflow: hidden;
		background: var(--tint);
		border-radius: 3px;
	}
	.gcover img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.gtoggle b {
		flex: none;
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
		flex: none;
		margin-left: auto;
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

	button:focus-visible,
	a:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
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
		/* Phone: one line of [걸러 보기] [count] [active choices] [묶기] [정렬]; the style strip
		   scrolls sideways above the grid; the other facets open in the bottom sheet. */
		.rbar {
			flex-wrap: nowrap;
			overflow-x: auto;
			scrollbar-width: none;
		}
		.sheet-btn {
			display: inline-flex;
			flex: none;
		}
		.rbar .search,
		.rbar .size,
		.grow {
			display: none;
		}
		.actives {
			flex: none;
			flex-wrap: nowrap;
		}
		.sel span {
			display: none;
		}
		.sel select {
			min-height: 40px;
		}
		.facets {
			margin: 0 -16px 10px;
			padding: 0 16px 8px;
		}
		.gtoggle .sub {
			display: none;
		}
		/* Triage on a phone keeps the stage large: only the result line stays. */
		.v3.fixed .rbar .sel {
			display: none;
		}
	}

</style>
