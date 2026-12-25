<script lang="ts">
	import { iso, to } from '../site.js';
	import { posts } from './course.js';
	import { getStudent } from './session.js';

	let { limit = posts.length }: { limit?: number } = $props();
	const student = getStudent();
</script>

<ul>
	{#each posts.slice(0, limit) as post (post.id)}
		<li>
			<a href={to(`portal/board/${post.id}/`)}>
				<span class="kind accent">{post.kind}</span>
				<span class="title">{post.title}</span>
				<span class="muted num">댓글 {post.comments.length + (student.comments[post.id]?.length ?? 0)}</span>
				<time class="muted num" datetime={iso(post.date)}>{post.date}</time>
			</a>
		</li>
	{/each}
</ul>

<style>
	ul { list-style: none; padding: 0; }
	a {
		display: grid;
		grid-template-columns: 3em minmax(0, 1fr) auto auto;
		gap: clamp(16px, 3vw, 40px);
		align-items: baseline;
		padding: 18px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
	}
	.kind { font-size: var(--fs-small); }
	.title { font-weight: var(--fw-item); }
	a:hover .title, a:focus-visible .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	@media (max-width: 720px) {
		a { grid-template-columns: 2.4em 1fr auto; gap: 4px 10px; }
		.title { grid-area: 2 / 1 / auto / -1; }
	}
</style>
