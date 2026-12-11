<script lang="ts">
	// One activity post: the picture first (4:5), then which side met the problem (design or
	// engineering) and in what kind of building, the day, and the line or two that tell it.
	import { iso, type Post } from './copy.js';
	import { post } from './media.js';

	let { it, href }: { it: Post; href: string } = $props();
</script>

<a class="post" {href}>
	<span class="pic"
		><img src={post(it.photo)} alt={it.alt} loading="lazy" decoding="async" width="960" height="1200" /></span
	>
	<span class="meta"
		><span class="tag"><span class="side">{it.side}</span><span class="use">{it.use}</span></span><time
			datetime={iso(it.date)}>{it.date}</time
		></span
	>
	<span class="cap">{it.caption}</span>
</a>

<style>
	.post {
		display: block;
		width: var(--post-w);
		text-decoration: none;
		color: inherit;
	}
	.pic {
		display: block;
		/* upright by default; a band that has little height to give asks for a lower frame */
		aspect-ratio: var(--post-ratio, 4 / 5);
		overflow: hidden;
		background: var(--paper-rule);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.post:hover img {
		transform: scale(1.03);
	}
	.meta {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		margin-top: 14px;
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.tag {
		display: flex;
		gap: 8px;
		white-space: nowrap;
	}
	.side {
		font-weight: var(--fw-ui);
		color: #94552a;
	}
	.use {
		color: var(--paper-ink-2);
	}
	time {
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
		white-space: nowrap;
	}
	.cap {
		display: block;
		margin-top: 8px;
		font-size: 15px;
		line-height: 1.6;
		color: var(--paper-ink);
		word-break: keep-all;
		overflow-wrap: break-word;
		text-wrap: pretty;
	}
	.post:hover .cap {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--paper-rule);
	}
	@media (prefers-reduced-motion: reduce) {
		img {
			transition: none;
		}
		.post:hover img {
			transform: none;
		}
	}
	@media (max-width: 720px) {
		.cap {
			font-size: 14px;
		}
	}
</style>
