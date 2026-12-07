<script lang="ts">
	// The board: every study broken into elements, for the owner to sort, rate, note and send
	// requests about, and to confirm what the assistant believes about their taste.
	// The previous index (list of studies) lives at /list/.
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import ElementCard from '#lib/board/ElementCard.svelte';
	import FilterPanel from '#lib/board/FilterPanel.svelte';
	import Requests from '#lib/board/Requests.svelte';
	import StudyRow from '#lib/board/StudyRow.svelte';
	import Taste from '#lib/board/Taste.svelte';
	import Viewer from '#lib/board/Viewer.svelte';
	import { boardMarkdown } from '#lib/board/exportMd.js';
	import {
		activeCount,
		emptyFilters,
		matchElement,
		matchStudy,
		readQuery,
		writeQuery,
		type Filters,
		type View
	} from '#lib/board/filters.js';
	import { BoardStore } from '#lib/board/store.svelte.js';
	import { boardElements, elementById, studies, type BoardEl } from '#lib/board/studies.js';
	import { bucketKo, type Bucket } from '#lib/board/types.js';
	import { copy, loadBasket, notify, ui } from '#lib/board/ui.svelte.js';

	const board = new BoardStore();
	// Constant markup (no user data): lives in <head> only while the board is mounted, so it never
	// reaches the study pages after a client-side navigation.
	const pageStyle =
		'<style>html{-webkit-text-size-adjust:100%}body{margin:0;background:#f3f3f0}</style>';
	let topH = $state(120);

	let view = $state<View>('elements');
	let filters = $state<Filters>(emptyFilters());
	let openId = $state('');
	let showFilters = $state(false);
	let showRequests = $state(false);
	let ready = $state(false);

	onMount(() => {
		const q = readQuery(new URLSearchParams(location.search));
		view = q.view;
		filters = q.f;
		openId = elementById.has(q.open) ? q.open : '';
		showRequests = window.matchMedia('(min-width: 1280px)').matches;
		loadBasket();
		ready = true;
		void board.start();
		return () => board.stop();
	});

	// Keep the address in step with the view and filters, so it can be shared.
	$effect(() => {
		const qs = writeQuery(view, filters, openId);
		if (!ready) return;
		if (qs !== location.search) replaceState(qs || location.pathname, {});
	});

	const elsByStudy: Record<string, BoardEl[]> = {};
	for (const e of boardElements) (elsByStudy[e.study] ??= []).push(e);

	const shownElements = $derived(boardElements.filter((e) => matchElement(filters, e, board.item(e.id))));
	const shownStudies = $derived(
		studies.filter((s) => matchStudy(filters, s, board.item(s.slug), elsByStudy[s.slug] ?? []))
	);

	const bucketsOrder: (Bucket | 'none')[] = ['landing', 'element', 'drop', 'undecided', 'none'];
	function countBuckets(ids: string[]) {
		const c: Record<string, number> = {};
		for (const id of ids) {
			const b = board.item(id).bucket ?? 'none';
			c[b] = (c[b] ?? 0) + 1;
		}
		return c;
	}
	const elCounts = $derived(countBuckets(boardElements.map((e) => e.id)));
	const stCounts = $derived(countBuckets(studies.map((s) => s.slug)));
	const likeCounts = $derived.by(() => {
		let up = 0,
			down = 0;
		for (const id of [...boardElements.map((e) => e.id), ...studies.map((s) => s.slug)]) {
			const l = board.item(id).like;
			if (l === 1) up++;
			else if (l === -1) down++;
		}
		return { up, down };
	});
	const bucketLabel = (b: Bucket | 'none') => (b === 'none' ? '안 고름' : bucketKo[b]);
	const openRequests = $derived(board.state.requests.filter((r) => r.status !== 'done').length);

	async function exportMd() {
		const md = boardMarkdown(board.state, (id) => board.item(id));
		notify((await copy(md)) ? '지금 상태를 Markdown으로 복사함' : '복사하지 못했습니다');
	}

	// Viewer: previous/next follow the visible element list when the element is in it.
	const opened = $derived(openId ? elementById.get(openId) : undefined);
	const navList = $derived(
		view === 'elements' && shownElements.some((e) => e.id === openId) ? shownElements : boardElements
	);
	const openIndex = $derived(navList.findIndex((e) => e.id === openId));
	let returnFocus: HTMLElement | null = null;
	function open(id: string) {
		if (!openId) returnFocus = document.activeElement as HTMLElement | null;
		openId = id;
	}
	function closeViewer() {
		openId = '';
		returnFocus?.focus();
		returnFocus = null;
	}

	const tabs: [View, string][] = [
		['elements', '요소'],
		['studies', '시안'],
		['taste', '취향']
	];
</script>

<svelte:head>
	<title>betlab 보드</title>
	<!-- Page-level reset, removed with the head entry when navigating to a study. -->
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html pageStyle}
</svelte:head>

<div class="board" style:--top-h="{topH + 12}px">
	<header class="top" bind:clientHeight={topH}>
		<div class="row1">
			<h1>betlab 보드</h1>
			<nav class="tabs" aria-label="보기">
				{#each tabs as [v, label] (v)}
					<button type="button" aria-pressed={view === v} onclick={() => (view = v)}>
						{label}
						{#if v === 'elements'}<span class="n">{boardElements.length}</span>{/if}
						{#if v === 'studies'}<span class="n">{studies.length}</span>{/if}
					</button>
				{/each}
			</nav>
			<div class="actions">
				<button type="button" onclick={exportMd}>내보내기</button>
				<button type="button" aria-pressed={showRequests} onclick={() => (showRequests = !showRequests)}>
					요청함
					{#if ui.basket.length}<span class="n">담음 {ui.basket.length}</span>{/if}
					{#if openRequests}<span class="n wide">대기 {openRequests}</span>{/if}
				</button>
			</div>
		</div>
		<dl class="counts">
			<div>
				<dt>요소 {boardElements.length}</dt>
				<dd>
					{#each bucketsOrder as b (b)}<span class="c b-{b}">{bucketLabel(b)} {elCounts[b] ?? 0}</span>{/each}
				</dd>
			</div>
			<div>
				<dt>시안 {studies.length}</dt>
				<dd>
					{#each bucketsOrder as b (b)}<span class="c b-{b}">{bucketLabel(b)} {stCounts[b] ?? 0}</span>{/each}
				</dd>
			</div>
			<div>
				<dt>평가</dt>
				<dd><span class="c">좋아요 {likeCounts.up}</span><span class="c">싫어요 {likeCounts.down}</span></dd>
			</div>
		</dl>
		{#if board.mode === 'local'}
			<p class="local">이 기기에만 저장됨 — 미리보기 서버의 저장 API에 닿지 않아 이 브라우저에 저장한다.</p>
		{/if}
		{#if board.error}<p class="error" role="alert">{board.error}</p>{/if}
	</header>

	<a class="skip" href="#board-main">목록으로 건너뛰기</a>

	<div class="layout" class:with-requests={showRequests} class:taste-view={view === 'taste'}>
		{#if view !== 'taste'}
			<aside class="filters" aria-label="걸러 보기">
				<button
					type="button"
					class="filter-toggle"
					aria-expanded={showFilters}
					onclick={() => (showFilters = !showFilters)}
				>
					걸러 보기{activeCount(filters) ? ` (${activeCount(filters)})` : ''}
				</button>
				<div class="filter-body" class:open={showFilters}>
					<FilterPanel f={filters} {view} onchange={(f) => (filters = f)} />
				</div>
			</aside>
		{/if}

		<main id="board-main" tabindex="-1">
			{#if view === 'elements'}
				{#if boardElements.length === 0}
					<p class="empty">요소 목록을 만드는 중이다. 시안별 요소가 채워지면 여기에 카드로 보인다.</p>
				{:else}
					<p class="shown">{shownElements.length}개 보임</p>
					<div class="grid">
						{#each shownElements as el (el.id)}
							<ElementCard {el} {board} onopen={open} />
						{:else}
							<p class="empty">조건에 맞는 요소가 없다.</p>
						{/each}
					</div>
				{/if}
			{:else if view === 'studies'}
				<p class="shown">{shownStudies.length}개 보임 · 수정판은 원본 아래에 들여 붙는다</p>
				<div class="rows">
					{#each shownStudies as s (s.slug)}
						<StudyRow study={s} els={elsByStudy[s.slug] ?? []} {board} onopen={open} />
					{:else}
						<p class="empty">조건에 맞는 시안이 없다.</p>
					{/each}
				</div>
			{:else}
				<Taste {board} />
			{/if}
			<p class="foot">
				<a href="./list/">옛 목록</a> · <a href="./board-v6/?v=compare">시안 비교(녹화)</a> · <a href="./refs/">효과 참고</a>
			</p>
		</main>

		{#if showRequests}
			<aside class="requests" aria-label="요청함">
				<div class="req-head">
					<button type="button" class="req-close" onclick={() => (showRequests = false)}>요청함 닫기</button>
				</div>
				<Requests {board} onopen={open} />
			</aside>
		{/if}
	</div>

	<p class="notice" aria-live="polite">{ui.notice}</p>

	{#if opened}
		<Viewer
			{board}
			el={opened}
			prev={openIndex > 0 ? navList[openIndex - 1] : undefined}
			next={openIndex >= 0 && openIndex < navList.length - 1 ? navList[openIndex + 1] : undefined}
			onmove={(id) => (openId = id)}
			onclose={closeViewer}
		/>
	{/if}
</div>

<style>
	.board {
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
	.top {
		position: sticky;
		top: 0;
		z-index: 10;
		display: grid;
		gap: 6px;
		padding: 10px 20px 8px;
		background: rgb(243 243 240 / 0.96);
		border-bottom: 1px solid var(--line);
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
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
	.tabs,
	.actions {
		display: flex;
		gap: 6px;
	}
	.actions {
		margin-left: auto;
	}
	.tabs button,
	.actions button,
	.filter-toggle,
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
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 6px;
		cursor: pointer;
	}
	.tabs button[aria-pressed='true'] {
		color: var(--accent-ink);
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
	.counts {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 20px;
		margin: 0;
		font-size: 12px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.counts div {
		display: flex;
		gap: 6px;
		align-items: baseline;
		flex-wrap: wrap;
	}
	dt {
		font-weight: 600;
		color: var(--ink);
	}
	dd {
		display: flex;
		flex-wrap: wrap;
		gap: 2px 8px;
		margin: 0;
	}
	.c.b-none {
		color: var(--accent-strong);
		font-weight: 600;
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
	.layout {
		display: grid;
		grid-template-columns: 240px minmax(0, 1fr);
		gap: 20px;
		padding: 16px 20px 40px;
		align-items: start;
	}
	.layout.with-requests {
		grid-template-columns: 240px minmax(0, 1fr) 360px;
	}
	.layout.taste-view {
		grid-template-columns: minmax(0, 1fr);
	}
	.layout.taste-view.with-requests {
		grid-template-columns: minmax(0, 1fr) 360px;
	}
	.filters,
	.requests {
		position: sticky;
		top: var(--top-h, 120px);
		max-height: calc(100vh - var(--top-h, 120px) - 16px);
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.filter-toggle,
	.req-head {
		display: none;
	}
	main {
		min-width: 0;
	}
	main:focus {
		outline: none;
	}
	.skip {
		position: absolute;
		left: 16px;
		top: -100px;
		z-index: 40;
		padding: 10px 14px;
		color: #fff;
		background: var(--ink);
		border-radius: 6px;
	}
	.skip:focus {
		top: 8px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
		gap: 14px;
	}
	.rows {
		display: grid;
		gap: 12px;
	}
	.shown {
		margin: 0 0 10px;
		font-size: 12px;
		color: var(--muted);
	}
	.empty {
		padding: 40px 16px;
		text-align: center;
		color: var(--muted);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.foot {
		margin: 32px 0 0;
		font-size: 13px;
		color: var(--muted);
	}
	.foot a {
		color: var(--accent-strong);
	}
	.notice {
		position: fixed;
		left: 50%;
		bottom: 20px;
		z-index: 20;
		margin: 0;
		transform: translateX(-50%);
		padding: 0;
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
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	@media (max-width: 1279px) {
		.layout.with-requests,
		.layout.taste-view.with-requests {
			grid-template-columns: 220px minmax(0, 1fr);
		}
		.layout.taste-view.with-requests {
			grid-template-columns: minmax(0, 1fr);
		}
		/* Below the wide layout the request box covers the page as a sheet. */
		.requests {
			position: fixed;
			inset: 0 0 0 auto;
			z-index: 30;
			width: min(420px, 100vw);
			max-height: none;
			box-sizing: border-box;
			padding: 12px 16px 24px;
			background: var(--bg);
			border-inline-start: 1px solid var(--line);
			box-shadow: 0 0 40px rgb(0 0 0 / 0.18);
		}
		.req-head {
			display: flex;
			justify-content: flex-end;
			margin-bottom: 8px;
		}
	}
	@media (max-width: 760px) {
		.top {
			padding: 8px 16px 6px;
		}
		.actions {
			margin-left: 0;
		}
		.row1 {
			gap: 6px 8px;
		}
		.layout,
		.layout.with-requests {
			grid-template-columns: minmax(0, 1fr);
			padding: 12px 16px 40px;
			gap: 12px;
		}
		.filters {
			position: static;
			max-height: none;
			overflow: visible;
		}
		.filter-toggle {
			display: inline-flex;
		}
		.filter-body {
			display: none;
			margin-top: 10px;
		}
		.filter-body.open {
			display: block;
		}
		.grid {
			grid-template-columns: minmax(0, 1fr);
		}
		/* Keep the fixed bar short on a phone: one row of buttons, one scrolling row of counts. */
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
		}
		.tabs,
		.actions {
			gap: 4px;
		}
		.tabs button,
		.actions button {
			padding: 0 8px;
			gap: 3px;
			font-size: 13px;
			white-space: nowrap;
		}
		.counts {
			flex-wrap: nowrap;
			gap: 0 14px;
			overflow-x: auto;
			white-space: nowrap;
			scrollbar-width: none;
		}
		.counts div,
		dd {
			flex-wrap: nowrap;
		}
		.n.wide {
			display: none;
		}
	}
</style>
