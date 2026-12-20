<script lang="ts">
	// One story: the picture first, then the date, the title and one line. Without its picture it
	// stands as words.
	import type { Story } from './content.js';
	import { iso, own, to, walk } from './site.js';

	let { story, big = false, lazy = true }: { story: Story; big?: boolean; lazy?: boolean } = $props();

	let lost = $state(false);
	const src = $derived(story.photo.from === 'walk' ? walk(story.photo.name) : own(story.photo.name));
</script>

<a class="card" class:big href={to(`news/stories/${story.id}/`)}>
	{#if !lost}
		<span class="pic"
			><img {src} alt={story.alt} loading={lazy ? 'lazy' : 'eager'} decoding="async" width="1200" height="800" onerror={() => (lost = true)} /></span
		>
	{/if}
	<span class="words">
		<time class="num" datetime={iso(story.date)}>{story.date}</time>
		<span class="title">{story.title}</span>
		<span class="ex">{story.excerpt}</span>
	</span>
</a>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 18px;
		text-decoration: none;
		color: var(--paper-ink);
	}
	.big {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: end;
	}
	.pic {
		display: block;
		aspect-ratio: 3 / 2;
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
	.card:hover img {
		transform: scale(1.03);
	}
	@media (prefers-reduced-motion: reduce) {
		.card:hover img {
			transform: none;
		}
	}
	.words {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	time {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.title {
		font-size: 19px;
		font-weight: var(--fw-item);
		letter-spacing: -0.015em;
		line-height: 1.45;
		text-wrap: balance;
	}
	.big .title {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.ex {
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
		line-height: 1.7;
		text-wrap: pretty;
	}
	.big .ex {
		font-size: var(--fs-body);
		max-width: 30em;
	}
	.card:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	@media (max-width: 860px) {
		.big {
			display: flex;
		}
	}
</style>
