<script lang="ts">
	// The news, small: the latest notices as a plain list to scan, and two stories with their
	// photographs. Each line goes to the page it belongs to in the site structure.
	import Lines from './Lines.svelte';
	import { NEWS, NOTICES, STORIES } from './copy.js';
	import { photo } from './media.js';
</script>

<section class="news" id="news" data-tone="plaster" aria-labelledby="news-h">
	<h2 class="head-type title" id="news-h">{NEWS.head}</h2>
	<div class="cols">
		<div class="notices">
			<h3>{NEWS.notices}</h3>
			<ul>
				{#each NOTICES as n (n.title)}
					<li>
						<a href={NEWS.allNotices.href}>
							<span class="kind">{n.kind}</span>
							<span class="t">{n.title}</span>
							<time datetime={n.date.replaceAll('.', '-')}>{n.date}</time>
						</a>
					</li>
				{/each}
			</ul>
			<a class="door" href={NEWS.allNotices.href}>{NEWS.allNotices.label}</a>
		</div>
		<div class="stories">
			<h3>{NEWS.stories}</h3>
			<div class="pair">
				{#each STORIES as s (s.photo)}
					<article>
						<a href={NEWS.allStories.href}>
							<img src={photo(s.photo, 800)} srcset="{photo(s.photo, 800)} 800w, {photo(s.photo, 1440)} 1440w" sizes="(max-width: 899.98px) 100vw, 30vw" alt={s.alt} width="800" height="533" loading="lazy" />
							<time datetime={s.date.replaceAll('.', '-')}>{s.date}</time>
							<h4><Lines lines={s.title} /></h4>
						</a>
						<p>{s.lede}</p>
					</article>
				{/each}
			</div>
			<a class="door" href={NEWS.allStories.href}>{NEWS.allStories.label}</a>
		</div>
	</div>
</section>

<style>
	.news {
		padding: 24px var(--gut) 120px;
		background: var(--plaster);
	}
	.title {
		margin: 0 0 40px;
		padding-top: 40px;
		border-top: 1px solid var(--rule);
		font-size: var(--fs-scene);
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
		gap: clamp(32px, 5vw, 80px);
		align-items: start;
	}
	h3 {
		margin: 0 0 14px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
	}
	ul {
		list-style: none;
		margin: 0 0 14px;
		padding: 0;
		border-top: 1px solid var(--ink);
	}
	li a {
		display: grid;
		grid-template-columns: 3.4em minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 14px;
		padding: 15px 0;
		border-bottom: 1px solid var(--rule);
		text-decoration: none;
		font-size: var(--fs-menu);
		line-height: 1.5;
	}
	li a:hover .t {
		text-decoration: underline;
		text-decoration-color: var(--heat);
		text-decoration-thickness: 2px;
		text-underline-offset: 5px;
	}
	.kind {
		color: var(--heat-ink);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.t {
		font-weight: var(--fw-item);
	}
	time {
		color: var(--ink-2);
		font-size: var(--fs-small);
		font-variant-numeric: tabular-nums;
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px;
		margin-bottom: 14px;
		padding-top: 1px;
		border-top: 1px solid var(--ink);
	}
	article {
		padding-top: 18px;
	}
	article a {
		display: block;
		text-decoration: none;
	}
	article img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		margin-bottom: 16px;
	}
	article h4 {
		margin: 6px 0 10px;
		font-size: var(--fs-item);
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
		line-height: 1.45;
	}
	article a:hover h4 {
		text-decoration: underline;
		text-decoration-color: var(--heat);
		text-decoration-thickness: 2px;
		text-underline-offset: 6px;
	}
	article p {
		margin: 0;
		color: var(--ink-2);
		font-size: var(--fs-small);
		line-height: 1.7;
	}
	@media (max-width: 899.98px) {
		.news {
			padding-bottom: 88px;
		}
		.cols {
			grid-template-columns: 1fr;
			gap: 56px;
		}
		.pair {
			grid-template-columns: 1fr;
			gap: 20px;
		}
		li a {
			grid-template-columns: 3.4em minmax(0, 1fr);
		}
		li time {
			grid-column: 2;
		}
	}
</style>
