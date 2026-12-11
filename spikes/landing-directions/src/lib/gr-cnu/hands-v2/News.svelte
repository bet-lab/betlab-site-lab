<script lang="ts">
	// News on paper, one column across the page: the stories first, each a row with its picture, then
	// the notices as a list to scan (kind, title, date). Small: the film above is the page's subject.
	import { NEWS } from './copy.js';
	import { photo } from './media.js';
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<div class="in">
		<h2 id="news-title">{NEWS.title}</h2>
		<ul class="stories">
			{#each NEWS.stories as s (s.title)}
				<li>
					<a href={NEWS.storiesMore.href}>
						<span class="pic"
							><img src={photo(s.photo)} alt={s.alt} loading="lazy" decoding="async" width="1200" height="675" /></span
						>
						<span class="text">
							<span class="title">{s.title}</span>
							<span class="ex">{s.excerpt}</span>
							<time datetime={s.date.replaceAll('.', '-')}>{s.date}</time>
						</span>
					</a>
				</li>
			{/each}
		</ul>
		<ul class="notices" aria-label="공지">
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
		<p class="more">
			<a class="under" href={NEWS.storiesMore.href}>{NEWS.storiesMore.label}</a>
			<a class="under" href={NEWS.noticesMore.href}>{NEWS.noticesMore.label}</a>
		</p>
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
		padding: clamp(64px, 8vw, 112px) var(--pad) clamp(72px, 8vw, 112px);
	}
	h2 {
		font-size: var(--fs-head);
		padding-bottom: 18px;
		border-bottom: 1px solid var(--paper-ink);
	}
	ul {
		list-style: none;
		padding: 0;
	}
	.stories li a {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 7fr);
		gap: clamp(20px, 3vw, 48px);
		align-items: start;
		padding: 28px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
	}
	.pic {
		display: block;
		aspect-ratio: 16 / 9;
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
	.stories a:hover img {
		transform: scale(1.03);
	}
	@media (prefers-reduced-motion: reduce) {
		.pic img {
			transition: none;
		}
		.stories a:hover img {
			transform: none;
		}
	}
	.text {
		display: flex;
		flex-direction: column;
		max-width: 44em;
	}
	.title {
		font-size: 18px;
		font-weight: var(--fw-item);
		letter-spacing: -0.012em;
		line-height: 1.45;
		text-wrap: balance;
	}
	.stories a:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.ex {
		margin-top: 8px;
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		line-height: 1.65;
		text-wrap: pretty;
	}
	time {
		color: var(--paper-ink-3);
		font-size: var(--fs-small);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
	}
	.text time {
		margin-top: 10px;
	}
	.notices {
		margin-top: 8px;
	}
	.notices a {
		display: grid;
		grid-template-columns: 3.2em 1fr auto;
		gap: 16px;
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--paper-rule);
		text-decoration: none;
		font-size: var(--fs-small);
	}
	.kind {
		color: var(--paper-accent);
		font-weight: var(--fw-ui);
	}
	.t {
		font-weight: var(--fw-item);
	}
	.notices a:hover .t {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.more {
		display: flex;
		gap: 28px;
		margin-top: 20px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.more a {
		padding: 6px 0;
	}
	.news :global(.under:hover) {
		text-decoration-color: var(--paper-accent);
	}
	@media (pointer: coarse) {
		.more a {
			padding: 12px 0;
		}
	}
	@media (max-width: 640px) {
		.stories li a {
			grid-template-columns: minmax(0, 1fr);
			gap: 14px;
		}
		.notices a {
			grid-template-columns: 1fr auto;
			row-gap: 4px;
		}
		.kind {
			grid-column: 1 / -1;
		}
	}
</style>
