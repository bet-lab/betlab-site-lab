<script lang="ts">
	import { POSTS, STORIES } from '#lib/gr-cnu/e1-drawn/content.js';
	import Pic from '#lib/gr-cnu/e1-drawn-v2/news/Pic.svelte';
	import { pictured } from '#lib/gr-cnu/e1-drawn-v2/news/pictures.js';
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { midterm, posts, review } from '#lib/gr-cnu/e1-drawn-v2/student/course.js';
	import { getStudent } from '#lib/gr-cnu/e1-drawn-v2/student/session.js';
	import Comments from '#lib/gr-cnu/e1-drawn-v2/student/Comments.svelte';
	import Submission from '#lib/gr-cnu/e1-drawn-v2/student/Submission.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const student = getStudent();
	const p = $derived(posts[data.at]);
	/** the site, in two of E1's pictures: the news may be the programme's own, which has others */
	const visit = [
		{ photo: pictured('window-in-insulation', { alt: STORIES.find((s) => s.id === 'window-in-insulation')!.alt, ratio: 3 / 2 }), caption: '창틀과 단열층이 만나는 부분' },
		{ photo: pictured('a10', POSTS.find((s) => s.id === 'a10')!), caption: '외벽에 단열판을 고정하는 과정' }
	];
</script>

<svelte:head>
	<title>{p.title} — 과정생 게시판 — {SITE.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="mast">
	<div class="frame">
		<a class="crumb" href={to('portal/board/')}>과정생 게시판</a>
		<h1>{p.title}</h1>
		<p class="meta">
			<span>{p.kind}</span>
			<time class="num" datetime={iso(p.date)}>{p.date}</time>
			<span class="num">댓글 {p.comments.length + (student.comments[p.id]?.length ?? 0)}</span>
		</p>
	</div>
</div>

<article class="body">
	<div class="content">
		<div class="text">
			{#each p.body as para (para)}<p>{para}</p>{/each}
		</div>
		{#if p.id === review.id || p.id === midterm.id}
			<table>
				<caption>
					조별 발표 순서
					{#if p.id === review.id}
						<time class="num" datetime={iso(review.presentation)}>{review.presentation}</time>
					{/if}
				</caption>
				<thead><tr><th scope="col">순서</th><th scope="col">대상 건물</th><th scope="col">발표 자리</th></tr></thead>
				<tbody>
					{#each review.order as [group, subject, place] (group)}
						<tr><th scope="row">{group}</th><td>{subject}</td><td>{place}</td></tr>
					{/each}
				</tbody>
			</table>
			{#if p.id === review.id}<Submission />{/if}
		{:else if p.id === 'site-visit-photos'}
			<div class="photos">
				{#each visit as { photo, caption } (caption)}
					<figure>
						<Pic {photo} natural sizes="(max-width: 560px) 92vw, 380px" />
						<figcaption class="muted">{caption}</figcaption>
					</figure>
				{/each}
			</div>
		{/if}
		<div class="discussion">
			{#key p.id}<Comments id={p.id} comments={p.comments} />{/key}
		</div>
		<nav aria-label="과정생 메뉴">
			<a class="more under" href={to('portal/board/')}>게시판 목록</a>
			<a class="more under" href={to('portal/')}>과정생 포털</a>
		</nav>
	</div>
</article>

<style>
	.meta { margin-top: 16px; display: flex; gap: 16px; font-size: var(--fs-small); color: var(--ink-2); }
	.meta span:first-child { color: var(--glow); }
	.content { max-width: 46em; }
	.text { display: grid; gap: 12px; font-size: 17px; line-height: 1.8; }
	table { border-collapse: collapse; margin-top: 32px; text-align: left; width: 100%; }
	caption { text-align: left; padding-bottom: 12px; font-weight: var(--fw-item); }
	time { white-space: nowrap; }
	caption time { color: var(--lamp-deep); margin-left: 10px; }
	th, td { padding: 10px 6px 10px 0; border-bottom: 1px solid var(--paper-rule); }
	th { font-weight: var(--fw-ui); }
	thead th { border-top: 1px solid var(--paper-ink-3); font-size: var(--fs-small); color: var(--paper-ink-3); }
	.photos { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 24px; }
	figure { margin: 0; }
	figcaption { margin-top: 8px; }
	.discussion { margin-top: clamp(40px, 5vw, 64px); }
	nav { display: flex; gap: 24px; }
	@media (max-width: 560px) {
		.photos { grid-template-columns: 1fr; }
	}
</style>
