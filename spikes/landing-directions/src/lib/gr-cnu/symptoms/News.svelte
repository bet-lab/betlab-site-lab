<script lang="ts">
	// News, small: the notices as a list to scan (kind, title, date) and two stories with their pictures,
	// one wide and one narrow.
	import { NEWS } from './copy.js';
	import { media } from './media.js';
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<h2 id="news-title">{NEWS.title}</h2>
	<div class="cols">
		<div class="notices">
			<h3>{NEWS.noticeTitle}</h3>
			<ul>
				{#each NEWS.notices as n (n.title)}
					<li>
						<a href={NEWS.noticesMore.href}>
							<span class="kind">{n.kind}</span>
							<span class="t">{n.title}</span>
							<time>{n.date}</time>
						</a>
					</li>
				{/each}
			</ul>
			<a class="more under" href={NEWS.noticesMore.href}>{NEWS.noticesMore.label}</a>
		</div>
		<div class="stories">
			<h3>{NEWS.storyTitle}</h3>
			<div class="pair">
				{#each NEWS.stories as s (s.title)}
					<article>
						<a href={NEWS.storiesMore.href}>
							<div class="pic">
								<img src={media(s.pic)} alt={s.alt} loading="lazy" decoding="async" width="1400" height="934" />
							</div>
							<span class="title">{s.title}</span>
						</a>
						<p class="ex">{s.excerpt}</p>
						<time>{s.date}</time>
					</article>
				{/each}
			</div>
			<a class="more under" href={NEWS.storiesMore.href}>{NEWS.storiesMore.label}</a>
		</div>
	</div>
</section>

<style>
	.news {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(56px, 7vw, 96px) var(--pad) clamp(88px, 10vw, 144px);
	}
	h2 {
		font-size: var(--fs-head);
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
		padding-bottom: 14px;
		border-bottom: 1px solid var(--ink);
	}
	.cols {
		margin-top: 36px;
		display: grid;
		grid-template-columns: 5fr 7fr;
		gap: clamp(40px, 5vw, 80px);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li a {
		display: grid;
		grid-template-columns: 3.2em 1fr auto;
		gap: 16px;
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--rule);
		text-decoration: none;
		font-size: var(--fs-small);
	}
	li a:hover .t {
		color: var(--accent);
	}
	.kind {
		color: var(--accent);
		font-weight: var(--fw-ui);
	}
	.t {
		font-weight: var(--fw-item);
		transition: color 160ms ease;
	}
	time {
		color: var(--ink-3);
		font-size: var(--fs-small);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}
	.more {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-top: 12px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.pair {
		display: grid;
		grid-template-columns: 7fr 5fr;
		gap: 28px;
		padding-top: 20px;
		align-items: start;
	}
	article a {
		text-decoration: none;
		display: block;
	}
	.pic {
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: var(--paper-2);
	}
	.pair article:nth-child(2) .pic {
		aspect-ratio: 4 / 5;
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: transform 600ms ease;
	}
	article a:hover img {
		transform: scale(1.02);
	}
	.title {
		display: block;
		margin-top: 16px;
		font-size: 17px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.45;
		text-wrap: balance;
	}
	article a:hover .title {
		color: var(--accent);
	}
	.ex {
		margin-top: 8px;
		color: var(--ink-2);
		font-size: var(--fs-small);
		line-height: 1.65;
	}
	article time {
		display: block;
		margin-top: 10px;
	}
	@media (max-width: 960px) {
		.cols {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 560px) {
		.pair {
			grid-template-columns: 1fr;
			gap: 40px;
		}
		.pair article:nth-child(2) .pic {
			aspect-ratio: 4 / 3;
		}
		li a {
			grid-template-columns: 1fr auto;
			row-gap: 4px;
		}
		.kind {
			grid-column: 1 / -1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pic img {
			transition: none;
		}
	}
</style>
