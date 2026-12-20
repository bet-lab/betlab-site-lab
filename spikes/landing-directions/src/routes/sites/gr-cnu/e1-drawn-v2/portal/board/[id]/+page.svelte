<script lang="ts">
	// One post of the students' board.
	import { BOARD } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const p = $derived(BOARD[data.at]);
</script>

<svelte:head>
	<title>{p.title} — 과정생 게시판 — {SITE.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="top">
	<div class="in">
		<a class="kicker" href={to('portal/board/')}>과정생 게시판</a>
		<h1>{p.title}</h1>
		<p class="meta"><span class="k">{p.kind}</span><time class="num" datetime={iso(p.date)}>{p.date}</time><span class="num">댓글 {p.replies}</span></p>
	</div>
</div>

<article class="body">
	<div class="text">
		{#each p.body as para (para)}<p>{para}</p>{/each}
	</div>
	<a class="more under" href={to('portal/board/')}>게시판 목록</a>
</article>

<style>
	.top {
		background: var(--ground);
		color: var(--ink);
		padding: calc(var(--head-h) + 48px) var(--pad) 40px;
	}
	.in {
		max-width: var(--max);
		margin: 0 auto;
	}
	.kicker {
		font-size: var(--fs-small);
		color: var(--ink-2);
		text-decoration: none;
		padding: 6px 0;
	}
	.kicker:hover {
		color: var(--glow);
	}
	h1 {
		margin-top: 8px;
		font-size: var(--fs-head);
	}
	.meta {
		margin-top: 12px;
		display: flex;
		gap: 16px;
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	.k {
		color: var(--glow);
		font-weight: var(--fw-ui);
	}
	.text {
		max-width: var(--measure);
		display: flex;
		flex-direction: column;
		gap: 18px;
		font-size: 17px;
		line-height: 1.8;
	}
</style>
