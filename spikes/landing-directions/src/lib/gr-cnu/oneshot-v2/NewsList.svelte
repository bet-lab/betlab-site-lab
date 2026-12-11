<script lang="ts">
	// The news as one list across the full width, newest first: a story is a row with its picture at
	// the end and a line of what happened, a notice a single row (date, kind, title).
	import { FEED, NEWS, iso } from './copy.js';
	import { photo } from './media.js';
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<div class="in">
		<div class="head">
			<h2 id="news-title">{NEWS.title}</h2>
			<p class="links">
				<a class="under" href={NEWS.storiesMore.href}>{NEWS.storiesMore.label}</a>
				<a class="under" href={NEWS.noticesMore.href}>{NEWS.noticesMore.label}</a>
			</p>
		</div>
		<ol class="feed">
			{#each FEED as it (it.title)}
				<li class={it.type}>
					<a href={it.href}>
						<time datetime={iso(it.date)}>{it.date}</time>
						<span class="kind">{it.type === 'story' ? '뉴스' : it.kind}</span>
						<span class="body">
							<span class="title">{it.title}</span>
							{#if it.type === 'story'}<span class="ex">{it.excerpt}</span>{/if}
						</span>
						{#if it.type === 'story'}
							<span class="pic"
								><img src={photo(it.photo)} alt={it.alt} loading="lazy" decoding="async" width="1200" height="800" /></span
							>
						{/if}
					</a>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.news {
		background: var(--paper);
		color: var(--paper-ink);
	}
	.in {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(72px, 9vw, 128px) var(--pad) clamp(80px, 9vw, 128px);
	}
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 24px;
		padding-bottom: 20px;
		border-bottom: 1px solid var(--paper-ink);
	}
	h2 {
		font-size: var(--fs-head);
	}
	.links {
		display: flex;
		gap: 28px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.links a {
		padding: 6px 0;
	}
	.news :global(.under:hover) {
		text-decoration-color: #94552a;
	}
	.feed {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li a {
		display: grid;
		grid-template-columns: 7.5em 4em minmax(0, 1fr) 264px;
		column-gap: clamp(20px, 2.6vw, 40px);
		align-items: baseline;
		padding: 20px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
	}
	.story a {
		align-items: start;
		padding: 28px 0;
	}
	time {
		color: var(--paper-ink-3);
		font-size: var(--fs-small);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}
	.kind {
		color: #94552a;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.story time,
	.story .kind {
		padding-top: 3px;
	}
	.title {
		display: block;
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.45;
		text-wrap: balance;
	}
	.story .title {
		font-size: 20px;
	}
	li a:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.ex {
		display: block;
		max-width: 36em;
		margin-top: 10px;
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		line-height: 1.65;
		text-wrap: pretty;
	}
	.pic {
		display: block;
		grid-column: 4;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--paper-rule);
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	li a:hover .pic img {
		transform: scale(1.03);
	}
	@media (prefers-reduced-motion: reduce) {
		.pic img {
			transition: none;
		}
		li a:hover .pic img {
			transform: none;
		}
	}
	@media (max-width: 960px) {
		li a {
			grid-template-columns: 7.5em 3.6em minmax(0, 1fr) 200px;
		}
	}
	/* a phone: the picture above, date and kind on one line, the title under them */
	@media (max-width: 720px) {
		.head {
			flex-direction: column;
			gap: 6px;
		}
		.links {
			gap: 22px;
		}
		li a,
		.story a {
			grid-template-columns: auto minmax(0, 1fr);
			column-gap: 12px;
			row-gap: 6px;
			align-items: baseline;
			padding: 18px 0;
		}
		.story a {
			padding: 24px 0;
		}
		.story time,
		.story .kind {
			padding-top: 0;
		}
		.body {
			grid-column: 1 / -1;
		}
		.pic {
			grid-column: 1 / -1;
			grid-row: 1;
			margin-bottom: 8px;
		}
		.story .title {
			font-size: 18px;
		}
	}
	@media (pointer: coarse) {
		.links a {
			padding: 12px 0;
		}
	}
</style>
