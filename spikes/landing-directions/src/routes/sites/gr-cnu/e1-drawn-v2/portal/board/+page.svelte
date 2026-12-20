<script lang="ts">
	// 과정생 게시판: the students' own board — notes, questions, things shared — newest first.
	import { BOARD } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const posts = [...BOARD].sort((a, b) => b.date.localeCompare(a.date));
</script>

<svelte:head>
	<title>과정생 게시판 — {SITE.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="top">
	<div class="in">
		<a class="kicker" href={to('portal/')}>과정생 포털</a>
		<h1>과정생 게시판</h1>
	</div>
</div>

<div class="body">
	<ul>
		{#each posts as p (p.id)}
			<li>
				<a href={to(`portal/board/${p.id}/`)}>
					<span class="k">{p.kind}</span>
					<span class="t">{p.title}</span>
					<span class="r num">댓글 {p.replies}</span>
					<time class="num" datetime={iso(p.date)}>{p.date}</time>
				</a>
			</li>
		{/each}
	</ul>
</div>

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
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	a {
		display: grid;
		grid-template-columns: 72px minmax(0, 1fr) auto auto;
		gap: clamp(16px, 3vw, 40px);
		align-items: baseline;
		padding: 18px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
	}
	.k {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.t {
		font-weight: var(--fw-item);
	}
	a:hover .t {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	.r,
	time {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		white-space: nowrap;
	}
	@media (max-width: 720px) {
		a {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 4px 16px;
		}
		.k {
			grid-column: 1 / -1;
		}
		.r {
			display: none;
		}
	}
</style>
