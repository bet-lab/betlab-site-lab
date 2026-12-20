<script lang="ts">
	// One notice: its kind and date, the words, then the notices on either side of it.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { page } from '$app/state';
	import { admissions, noticeKind, noticePath } from '#lib/gr-cnu/e1-drawn-v2/press/notices.js';
	import { NOTICES, type Kind } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const n = $derived(NOTICES[data.at]);
	let kind = $state<Kind | null>(null);
	$effect(() => {
		kind = noticeKind(page.url.search, n);
	});
	const list = $derived(kind ? NOTICES.filter((item) => item.kind === kind) : NOTICES);
	const position = $derived(list.indexOf(n));
	const newer = $derived(list[position - 1]);
	const older = $derived(list[position + 1]);
</script>

<svelte:head>
	<title>{n.title} — {SITE.name}</title>
	<meta name="description" content={n.body[0]} />
</svelte:head>

<PageHead title={{ d: [n.title], p: n.title.split(/(?<= —) /) }} crumb={{ label: '공지', path: noticePath(kind) }}>
	<p class="meta"><span class="kind">{n.kind}</span><time class="num" datetime={iso(n.date)}>게시일 {n.date}</time></p>
</PageHead>

<article class="body">
	<div class="text">
		{#if n === admissions}
			<p>{n.body[0]}</p>
			<p>지원 전 모집 요강을 읽고 지원 자격과 제출 서류를 확인해 주세요.</p>
			<p>접수 마감일과 시간은 <a class="under" href={to('about/') + '#contact'}>사업단에 문의해 주세요</a>.</p>
			<div class="actions">
				<a href={to('apply/') + '#guide'}>모집 요강 보기</a>
				<a class="start" href={to('apply/') + '#start'}>지원 시작하기</a>
			</div>
		{:else}
			{#each n.body as p (p)}<p>{p}</p>{/each}
			{#if n.kind === '학사'}
				<a class="under" href={to('curriculum/') + '#semester'}>학기 시간표와 비교과 일정 보기</a>
			{/if}
		{/if}
	</div>
	{#if newer || older}
		<nav class="near" aria-label="다른 공지">
			{#if newer}
				<a href={to(noticePath(kind, newer))}><span class="dir">다음 공지</span><span class="t">{newer.title}</span></a>
			{/if}
			{#if older}
				<a href={to(noticePath(kind, older))}><span class="dir">이전 공지</span><span class="t">{older.title}</span></a>
			{/if}
		</nav>
	{/if}
	<a class="more under" href={to(noticePath(kind))}>공지 목록</a>
</article>

<style>
	article.body {
		padding-top: var(--gap-intro);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 12px;
	}
	.actions a {
		padding: 12px clamp(14px, 2vw, 28px);
		font-size: var(--fs-menu);
		font-weight: var(--fw-item);
		border: 1px solid var(--paper-ink);
		text-decoration: none;
	}
	.actions .start {
		background: var(--ground);
		color: var(--paper);
	}
	.actions a:hover {
		background: var(--lamp-deep);
		border-color: var(--lamp-deep);
		color: var(--paper);
	}
	.meta {
		display: flex;
		gap: 16px;
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	.kind {
		color: var(--glow);
		font-weight: var(--fw-ui);
	}
	.text {
		max-width: var(--measure);
		display: flex;
		flex-direction: column;
		gap: 16px;
		align-items: flex-start;
		font-size: clamp(16px, 1.4vw, 18px);
		line-height: 1.8;
	}
	.near {
		margin-top: clamp(56px, 7vw, 96px);
		border-top: 1px solid var(--paper-ink-3);
	}
	.near a {
		display: grid;
		grid-template-columns: 120px minmax(0, 1fr);
		gap: clamp(20px, 3vw, 40px);
		padding: 18px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
	}
	.dir {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.t {
		font-weight: var(--fw-item);
	}
	.near a:hover .t {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	@media (max-width: 720px) {
		.near a {
			grid-template-columns: minmax(0, 1fr);
			gap: 4px;
		}
	}
</style>
