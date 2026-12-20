<script lang="ts">
	// One story: the picture first, then the date, the title and one line. Without its picture it
	// stands as words.
	import type { Story } from './content.js';
	import { iso, own, to, walk } from './site.js';

	let { story, big = false, lazy = true }: { story: Story; big?: boolean; lazy?: boolean } = $props();

	let lost = $state(false);
	const src = $derived(story.photo.from === 'walk' ? walk(story.photo.name) : own(story.photo.name));
</script>

<a class="card" class:big class:lost href={to(`news/stories/${story.id}/`)}>
	{#if !lost}
		<span class="pic">
			<img {src} alt={story.alt} loading={lazy ? 'lazy' : 'eager'} decoding="async" width="1200" height="800" onerror={() => (lost = true)} />
		</span>
	{/if}
	<div class="words">
		<span class="byline">
			{#if big}<span class="label">현장 뉴스</span>{/if}
			<time class="num" datetime={iso(story.date)}>{story.date}</time>
		</span>
		{#if big}
			<h2 class="title">{story.title}</h2>
		{:else}
			<span class="title">{story.title}</span>
		{/if}
		<span class="ex">{story.excerpt}</span>
	</div>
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
		align-items: center;
	}
	.big.lost {
		grid-template-columns: minmax(0, 1fr);
	}
	.pic {
		display: block;
		position: relative;
		width: 100%;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--paper-rule);
	}
	img {
		position: absolute;
		inset: 0;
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
	.byline {
		display: flex;
		align-items: baseline;
		gap: 16px;
		font-size: var(--fs-small);
	}
	.label {
		color: var(--lamp-deep);
		font-weight: var(--fw-item);
	}
	time {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
	}
	.title {
		font-size: clamp(19px, 1.65vw, 24px);
		font-weight: var(--fw-item);
		letter-spacing: -0.015em;
		line-height: 1.45;
		text-wrap: balance;
	}
	.big .title {
		font-size: clamp(26px, 2.94vw, 42px);
		font-weight: 530;
		letter-spacing: -0.038em;
		line-height: 1.3;
	}
	.big .words {
		gap: clamp(12px, 1.65vw, 24px);
	}
	.big .byline {
		align-items: center;
	}
	.big .byline::after {
		content: '';
		flex: 1;
		border-top: 1px solid var(--paper-rule);
	}
	.ex {
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
		line-height: 1.7;
		text-wrap: pretty;
	}
	.big .ex {
		font-size: clamp(15px, 1.2vw, 18px);
		max-width: 30em;
	}
	.card:is(:hover, :focus-visible) .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	@media (max-width: 760px) {
		.big {
			display: flex;
			align-items: stretch;
			gap: 20px;
		}
		.big .pic {
			aspect-ratio: 1.65;
		}
		.big .title {
			font-size: clamp(25px, 6.8vw, 34px);
		}
	}
</style>
