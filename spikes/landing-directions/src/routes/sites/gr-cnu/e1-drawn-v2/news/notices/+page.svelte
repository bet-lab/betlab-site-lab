<script lang="ts">
	// 공지: every notice, newest first, narrowed by kind. The kind lives in the address (?kind=…), so a
	// narrowed list can be linked to and the back button undoes it.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import NewsTabs from '#lib/gr-cnu/e1-drawn-v2/NewsTabs.svelte';
	import NoticeList from '#lib/gr-cnu/e1-drawn-v2/NoticeList.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { KINDS, NOTICES, type Kind } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	let kind = $state<Kind | null>(null);

	// the address is read in the browser only: the page is written ahead without a query
	$effect(() => {
		const k = new URLSearchParams(page.url.search).get('kind');
		kind = KINDS.includes(k as Kind) ? (k as Kind) : null;
	});

	const shown = $derived(kind ? NOTICES.filter((n) => n.kind === kind) : NOTICES);

	function pick(e: MouseEvent, k: Kind | null) {
		// a click meant for a new tab or window is the browser's to keep
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		void goto(to('news/notices/') + (k ? `?kind=${encodeURIComponent(k)}` : ''), { reset: false });
	}
</script>

<svelte:head>
	<title>공지 — {SITE.name}</title>
	<meta name="description" content="그린리모델링 인재양성 사업단의 모집 · 행사 · 학사 공지." />
</svelte:head>

<PageHead title={{ d: ['공지'], p: ['공지'] }} crumb={{ label: '소식', path: 'news/' }} lead="모집과 행사, 학사 일정을 알립니다." />

<div class="body">
	<NewsTabs here="notices" />
	<nav class="kinds" aria-label="공지 분류">
		<a href={to('news/notices/')} aria-current={kind === null ? 'true' : undefined} onclick={(e) => pick(e, null)}>전체</a>
		{#each KINDS as k (k)}
			<a href={to('news/notices/') + `?kind=${encodeURIComponent(k)}`} aria-current={kind === k ? 'true' : undefined} onclick={(e) => pick(e, k)}
				>{k}</a
			>
		{/each}
	</nav>
	<h2 class="sr">{kind ?? '전체'} 공지</h2>
	<NoticeList items={shown} />
</div>

<style>
	.kinds {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 28px;
	}
	.kinds a {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		padding: 0 16px;
		border: 1px solid var(--paper-rule);
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		text-decoration: none;
		transition: border-color 160ms ease, color 160ms ease;
	}
	.kinds a:hover {
		border-color: var(--paper-ink-3);
		color: var(--paper-ink);
	}
	.kinds a[aria-current] {
		background: var(--paper-ink);
		border-color: var(--paper-ink);
		color: var(--paper);
	}
	@media (pointer: coarse) {
		.kinds a {
			min-height: 44px;
		}
	}
</style>
