<script lang="ts">
	// News on paper: two stories with their pictures on the left, the notices as a list to scan on the
	// right (kind, title, date).
	import { NEWS } from './copy.js';
	import { photo } from './media.js';
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<div class="in">
		<h2 id="news-title">{NEWS.title}</h2>
		<div class="cols">
			<div class="stories">
				<h3>뉴스</h3>
				<div class="pair">
					{#each NEWS.stories as s (s.title)}
						<article>
							<a href={NEWS.storiesMore.href}>
								<span class="pic"
									><img src={photo(s.photo)} alt={s.alt} loading="lazy" decoding="async" width="1200" height="800" /></span
								>
								<span class="title">{s.title}</span>
							</a>
							<p class="ex">{s.excerpt}</p>
							<time datetime={s.date.replaceAll('.', '-')}>{s.date}</time>
						</article>
					{/each}
				</div>
				<a class="more under" href={NEWS.storiesMore.href}>{NEWS.storiesMore.label}</a>
			</div>
			<div class="notices">
				<h3>공지</h3>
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
		</div>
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
	h2 {
		font-size: var(--fs-head);
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		padding-bottom: 14px;
		border-bottom: 1px solid var(--paper-rule);
	}
	.cols {
		margin-top: 40px;
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(40px, 5vw, 80px);
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 28px;
		padding-top: 24px;
	}
	article a {
		display: block;
		text-decoration: none;
	}
	.pic {
		display: block;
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
	article a:hover img {
		transform: scale(1.03);
	}
	@media (prefers-reduced-motion: reduce) {
		.pic img {
			transition: none;
		}
		article a:hover img {
			transform: none;
		}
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
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.ex {
		margin-top: 8px;
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		line-height: 1.65;
	}
	time {
		color: var(--paper-ink-3);
		font-size: var(--fs-small);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}
	article time {
		display: block;
		margin-top: 10px;
	}
	ul {
		list-style: none;
		padding: 0;
	}
	li a {
		display: grid;
		grid-template-columns: 3.2em 1fr auto;
		gap: 16px;
		align-items: baseline;
		padding: 18px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
		font-size: var(--fs-small);
	}
	.kind {
		color: #94552a;
		font-weight: var(--fw-ui);
	}
	.t {
		font-weight: var(--fw-item);
	}
	li a:hover .t {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.more {
		display: inline-block;
		margin-top: 20px;
		padding: 6px 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.news :global(.under:hover) {
		text-decoration-color: #94552a;
	}
	@media (pointer: coarse) {
		.more {
			padding: 12px 0;
			margin-top: 12px;
		}
	}
	@media (max-width: 960px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 560px) {
		.pair {
			grid-template-columns: minmax(0, 1fr);
			gap: 36px;
		}
		li a {
			grid-template-columns: 1fr auto;
			row-gap: 4px;
		}
		.kind {
			grid-column: 1 / -1;
		}
	}
</style>
