<script lang="ts">
	import { iso, to } from '../site.js';
	import type { Post } from './course.js';
	import { getStudent } from './session.js';

	let { posts, kinds = false }: { posts: Post[]; /** say what kind each is */ kinds?: boolean } = $props();
	const student = getStudent();
	const said = (post: Post) => post.comments.length + (student.comments[post.id]?.length ?? 0);
</script>

<ul class:kinds>
	{#each posts as post (post.id)}
		<li>
			<a href={to(`portal/board/${post.id}/`)}>
				{#if kinds}<span class="kind accent">{post.kind}</span>{/if}
				<span class="title">{post.title}</span>
				<span class="muted num said">{#if said(post)}댓글 {said(post)}{/if}</span>
				<time class="muted num" datetime={iso(post.date)}>{post.date}</time>
			</a>
		</li>
	{/each}
</ul>

<style>
	ul { list-style: none; padding: 0; }
	a {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 4em 6em;
		gap: clamp(16px, 3vw, 40px);
		align-items: baseline;
		padding: 18px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
	}
	.kinds a { grid-template-columns: 3em minmax(0, 1fr) 4em 6em; }
	.kind { font-size: var(--fs-small); }
	.title { font-weight: var(--fw-item); text-wrap: pretty; }
	.said, time { text-align: right; white-space: nowrap; }
	a:hover .title, a:focus-visible .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	@media (max-width: 720px) {
		a, .kinds a { grid-template-columns: auto auto 1fr; gap: 4px 12px; }
		.said, time { text-align: left; }
		.title { grid-area: 2 / 1 / auto / -1; }
		.kind { grid-area: 1 / 1; }
		time { grid-area: 1 / 1; }
		.said { grid-area: 1 / 2; }
		.kinds time { grid-area: 1 / 2; }
		.kinds .said { grid-area: 1 / 3; }
	}
</style>
