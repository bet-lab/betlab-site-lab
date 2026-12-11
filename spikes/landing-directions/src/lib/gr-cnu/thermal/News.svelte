<script lang="ts">
	// News, small: notices as a list to scan (kind, title, date) and two stories with their pictures.
	// A story's picture is drawn over in heat by the same scan line when a pointer rests on it.
	import { NEWS } from './copy.js';
	import { media } from './media.js';
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<h2 id="news-title">{NEWS.title}</h2>
	<div class="cols">
		<div class="notices">
			<h3>공지</h3>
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
			<h3>뉴스</h3>
			<div class="pair-row">
				{#each NEWS.stories as s, i (s.title)}
					<article>
						<a href={NEWS.storiesMore.href}>
							<div class="pic">
								<img src={media(`news/n${i + 1}.webp`)} alt={s.alt} loading="lazy" decoding="async" width="1200" height="800" />
								<img class="heat" src={media(`news/n${i + 1}-heat.webp`)} alt="" loading="lazy" decoding="async" width="1200" height="800" />
								<span class="line" aria-hidden="true"></span>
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
		padding: clamp(72px, 9vw, 128px) var(--pad) clamp(88px, 10vw, 144px);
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
		grid-template-columns: 3.4em 1fr auto;
		gap: 16px;
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--rule);
		text-decoration: none;
		font-size: var(--fs-small);
		transition: color 160ms ease;
	}
	li a:hover .t {
		color: var(--h5);
	}
	.kind {
		color: var(--h4);
		font-weight: var(--fw-ui);
	}
	.t {
		font-weight: var(--fw-item);
	}
	time {
		color: var(--ink-3);
		font-size: var(--fs-small);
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
	@media (pointer: coarse) {
		.more {
			padding: 12px 0;
			margin-top: 12px;
		}
	}
	.pair-row {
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
		position: relative;
		aspect-ratio: 3 / 2;
		overflow: hidden;
		background: var(--ground-2);
		container-type: inline-size;
	}
	.pic img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.pic .heat {
		clip-path: inset(0 100% 0 0);
		transition: clip-path 900ms cubic-bezier(0.65, 0, 0.35, 1);
	}
	.pic .line {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 0;
		width: 1px;
		background: var(--h5);
		box-shadow: 0 0 10px var(--h4);
		opacity: 0;
		transition:
			transform 900ms cubic-bezier(0.65, 0, 0.35, 1),
			opacity 200ms ease;
	}
	article a:hover .heat,
	article a:focus-visible .heat {
		clip-path: inset(0 0 0 0);
	}
	article a:hover .line,
	article a:focus-visible .line {
		transform: translateX(100cqw);
		opacity: 1;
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
		color: var(--h5);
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
		.pair-row {
			grid-template-columns: 1fr;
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
	@media (prefers-reduced-motion: reduce) {
		.pic .heat,
		.pic .line {
			transition: none;
		}
	}
</style>
