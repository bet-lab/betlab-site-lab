<script lang="ts">
	// News in one column across the page's width, kept small: two stories as rows (the picture, then
	// the words), then the notices as rows to scan (kind, title, date).
	import { NEWS } from './copy.js';
	import { photo } from './media.js';

	const iso = (d: string) => d.replaceAll('.', '-');
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<div class="in">
		<h2 id="news-title">{NEWS.title}</h2>
		<ul class="stories">
			{#each NEWS.stories as s (s.title)}
				<li>
					<article>
						<!-- the picture is a second way in for the pointer only; its words still reach a screen reader -->
						<a class="pic" href={NEWS.storiesMore.href} tabindex="-1">
							<img src={photo(s.photo)} alt={s.alt} loading="lazy" decoding="async" width="1200" height="800" />
						</a>
						<div class="words">
							<h3><a href={NEWS.storiesMore.href}>{s.title}</a></h3>
							<p class="ex">{s.excerpt}</p>
							<time datetime={iso(s.date)}>{s.date}</time>
						</div>
					</article>
				</li>
			{/each}
		</ul>
		<a class="more under" href={NEWS.storiesMore.href}>{NEWS.storiesMore.label}</a>
		<ul class="notices">
			{#each NEWS.notices as n (n.title)}
				<li>
					<span class="kind">{n.kind}</span>
					<a class="t" href={NEWS.noticesMore.href}>{n.title}</a>
					<time datetime={iso(n.date)}>{n.date}</time>
				</li>
			{/each}
		</ul>
		<a class="more under" href={NEWS.noticesMore.href}>{NEWS.noticesMore.label}</a>
	</div>
</section>

<style>
	.news {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(48px, 6vw, 88px) var(--pad) clamp(80px, 9vw, 128px);
	}
	.in {
		padding-top: clamp(28px, 3vw, 40px);
		border-top: 1px solid var(--rule);
	}
	h2 {
		font-size: var(--fs-head);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.stories {
		margin-top: clamp(24px, 3vw, 40px);
	}
	.stories li + li {
		margin-top: 28px;
	}
	article {
		display: grid;
		grid-template-columns: clamp(180px, 18vw, 264px) minmax(0, 1fr);
		gap: clamp(20px, 2.6vw, 40px);
		align-items: start;
	}
	.pic {
		display: block;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--hole);
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.words {
		max-width: 44em;
	}
	h3 {
		font-size: 18px;
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
		line-height: 1.45;
	}
	h3 a,
	.t {
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		transition: text-decoration-color 160ms ease;
	}
	h3 a:hover,
	.t:hover {
		text-decoration-color: var(--accent);
	}
	.ex {
		text-wrap: balance;
		margin-top: 8px;
		font-size: 15px;
		color: var(--ink-2);
	}
	time {
		display: block;
		margin-top: 8px;
		font-size: var(--fs-small);
		font-weight: var(--fw-body);
		color: var(--ink-3);
	}
	.more {
		display: inline-block;
		margin-top: 20px;
		padding: 6px 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.notices {
		margin-top: clamp(40px, 5vw, 64px);
		border-top: 1px solid var(--rule);
	}
	.notices li {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr) auto;
		gap: 16px;
		align-items: baseline;
		padding: 14px 0;
		border-bottom: 1px solid var(--rule);
	}
	.kind {
		font-size: var(--fs-small);
		color: var(--ink-3);
	}
	.t {
		font-weight: var(--fw-item);
	}
	.notices time {
		margin: 0;
	}
	@media (max-width: 720px) {
		article {
			grid-template-columns: minmax(0, 1fr);
			gap: 14px;
		}
		.notices li {
			grid-template-columns: minmax(0, 1fr) auto;
			row-gap: 2px;
		}
		.kind {
			grid-column: 1 / -1;
		}
	}
</style>
