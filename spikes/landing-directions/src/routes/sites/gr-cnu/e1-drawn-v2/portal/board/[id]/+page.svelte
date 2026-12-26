<script lang="ts">
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import { posts } from '#lib/gr-cnu/e1-drawn-v2/student/course.js';
	import Comments from '#lib/gr-cnu/e1-drawn-v2/student/Comments.svelte';
	import { PAPERS } from '#lib/gr-cnu/e1-drawn-v2/student/guides.js';
	import Papers from '#lib/gr-cnu/e1-drawn-v2/student/Papers.svelte';
	import { getStudent } from '#lib/gr-cnu/e1-drawn-v2/student/session.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const student = getStudent();
	const p = $derived(posts[data.at]);
	const said = $derived(p.comments.length + (student.comments[p.id]?.length ?? 0));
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
			{#if p.by}<span>{p.by.join('·')}</span>{/if}
			{#if said}<span class="num">댓글 {said}</span>{/if}
		</p>
	</div>
</div>

<article class="body">
	<div class="content">
		{#if p.of}<p class="of">{p.of}</p>{/if}
		{#each p.parts as part, i (i)}
			<section>
				{#if part.head}<h2>{part.head}</h2>{/if}
				{#each part.text ?? [] as para, j (j)}<p>{para}</p>{/each}
				{#if part.mail}<p>{part.mail.what}<br /><a class="under" href="mailto:{part.mail.to}">{part.mail.to}</a></p>{/if}
				{#if part.list}
					<ul>{#each part.list as one, j (j)}<li>{one}</li>{/each}</ul>
				{/if}
				{#if part.steps}
					<ol>{#each part.steps as one, j (j)}<li>{one}</li>{/each}</ol>
				{/if}
			</section>
		{/each}
		{#if p.by}<p class="muted from">활동보고서의 글을 다듬어 옮겼습니다.</p>{/if}
		{#if p.leads}
			<p class="leads">
				{#each p.leads as l, i (i)}<a class="more under" href={to(l.path)}>{l.label}</a>{/each}
			</p>
		{/if}
		{#if p.id === PAPERS}<Papers />{/if}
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
	.meta { margin-top: 16px; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: var(--fs-small); color: var(--ink-2); }
	.meta span:first-child { color: var(--glow); }
	.content { max-width: 46em; }
	.of { margin-bottom: 16px; font-weight: var(--fw-item); color: var(--lamp-deep); }
	section { display: grid; gap: 12px; font-size: 17px; line-height: 1.8; }
	section + section { margin-top: 36px; }
	h2 { font-size: var(--fs-head); line-height: 1.5; text-wrap: balance; }
	li { text-wrap: pretty; }
	ul, ol { display: grid; gap: 6px; padding-left: 1.4em; }
	li::marker { color: var(--lamp-deep); }
	.from { margin-top: 28px; }
	time { white-space: nowrap; }
	.leads { margin-top: 20px; }
	.leads, nav { display: flex; flex-wrap: wrap; column-gap: 24px; }
	.discussion { margin-top: clamp(40px, 5vw, 64px); }
</style>
