<script lang="ts">
	// News, small: notices as a list to scan (kind, title, date) and two stories with their pictures.
	import { NEWS } from './copy.js';
	import { photo } from './media.js';
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<h2 id="news-title">{NEWS.title}</h2>
	<div class="cols">
		<div class="notices">
			<h3>{NEWS.noticeHead}</h3>
			<ul>
				{#each NEWS.notices as n (n.title)}
					<li>
						<a href={NEWS.noticesMore.href}>
							<span class="kind">{n.kind}</span>
							<span class="t">{n.title}</span>
							<time datetime={n.date.replaceAll('.', '-')}>{n.date}</time>
						</a>
					</li>
				{/each}
			</ul>
			<a class="more under" href={NEWS.noticesMore.href}>{NEWS.noticesMore.label}</a>
		</div>
		<div class="stories">
			<h3>{NEWS.storyHead}</h3>
			<div class="pair">
				{#each NEWS.stories as s (s.title)}
					<article>
						<a href={NEWS.storiesMore.href}>
							<span class="pic"><img src={photo(s.photo)} alt={s.alt} loading="lazy" decoding="async" width="1200" height="800" /></span>
							<span class="title">{s.title}</span>
						</a>
						<p class="ex">{s.excerpt}</p>
						<time datetime={s.date.replaceAll('.', '-')}>{s.date}</time>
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
		box-sizing: border-box;
		padding: clamp(40px, 6vw, 80px) var(--pad) clamp(88px, 10vw, 144px);
	}
	h2 {
		font-size: var(--fs-head);
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
		letter-spacing: 0;
		padding-bottom: 14px;
		border-bottom: 1px solid var(--rule);
	}
	.cols {
		margin-top: 40px;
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
		grid-template-columns: 3em 1fr auto;
		gap: 16px;
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--rule);
		text-decoration: none;
		font-size: var(--fs-small);
	}
	li a:hover .t {
		text-decoration: underline;
		text-underline-offset: 0.3em;
		text-decoration-thickness: 1px;
	}
	.kind {
		color: var(--ink-2);
		font-weight: var(--fw-ui);
	}
	.t {
		font-weight: var(--fw-item);
	}
	time {
		color: var(--ink-3);
		font-size: var(--fs-small);
		font-weight: var(--fw-body);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}
	.more {
		display: inline-block;
		margin-top: 20px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		padding: 6px 0;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 28px;
		padding-top: 20px;
	}
	article a {
		text-decoration: none;
		display: block;
	}
	.pic {
		display: block;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--rule);
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: transform 600ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	article a:hover img {
		transform: scale(1.03);
	}
	.title {
		display: block;
		margin-top: 16px;
		font-weight: var(--fw-item);
		line-height: 1.5;
	}
	article a:hover .title {
		text-decoration: underline;
		text-underline-offset: 0.3em;
		text-decoration-thickness: 1px;
	}
	.ex {
		margin-top: 8px;
		font-size: var(--fs-small);
		color: var(--ink-2);
		line-height: 1.65;
	}
	article time {
		display: block;
		margin-top: 10px;
	}
	@media (pointer: coarse) {
		.more {
			padding: 12px 0;
			margin-top: 12px;
		}
	}
	@media (max-width: 960px) {
		.cols {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 560px) {
		.pair {
			grid-template-columns: 1fr;
			row-gap: 36px;
		}
		li a {
			grid-template-columns: 3em 1fr;
			row-gap: 2px;
		}
		li a time {
			grid-column: 2;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pic img {
			transition: none;
		}
		article a:hover img {
			transform: none;
		}
	}
</style>
