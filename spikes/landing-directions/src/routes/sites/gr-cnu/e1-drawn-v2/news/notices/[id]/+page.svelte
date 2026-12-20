<script lang="ts">
	// One notice: its kind and date, the words, then the notices on either side of it.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { NOTICES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const n = $derived(NOTICES[data.at]);
	const newer = $derived(NOTICES[data.at - 1]);
	const older = $derived(NOTICES[data.at + 1]);
</script>

<svelte:head>
	<title>{n.title} — {SITE.name}</title>
	<meta name="description" content={n.body[0]} />
</svelte:head>

<PageHead title={{ d: [n.title], p: n.title.split(/(?<= —) /) }} crumb={{ label: '공지', path: 'news/notices/' }}>
	<p class="meta"><span class="kind">{n.kind}</span><time class="num" datetime={iso(n.date)}>{n.date}</time></p>
</PageHead>

<article class="body">
	<div class="text">
		{#each n.body as p (p)}<p>{p}</p>{/each}
	</div>
	<nav class="near" aria-label="다른 공지">
		{#if newer}
			<a href={to(`news/notices/${newer.id}/`)}><span class="dir">다음 공지</span><span class="t">{newer.title}</span></a>
		{/if}
		{#if older}
			<a href={to(`news/notices/${older.id}/`)}><span class="dir">이전 공지</span><span class="t">{older.title}</span></a>
		{/if}
	</nav>
	<a class="more under" href={to('news/notices/')}>공지 목록</a>
</article>

<style>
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
		gap: 20px;
		font-size: 17px;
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
