<script lang="ts">
	// News on the tracing paper's white, in one column across the page's width and small: the two
	// stories as rows (a picture, the title, a line, the date), then the notices as a list to scan
	// (kind, title, date).
	// The walk's news, each row now opening its own page.
	import { NEWS } from './walk/copy.js';
	import { photo } from './walk/media.js';
	import { NOTICES, STORIES } from './content.js';
	import { iso, to } from './site.js';

	const storyAt = (title: string) => to(`news/stories/${STORIES.find((s) => s.title === title)?.id ?? ''}/`);
	const noticeAt = (title: string) => to(`news/notices/${NOTICES.find((n) => n.title === title)?.id ?? ''}/`);

	/** A photo that did not come: its story stands as words. */
	let lost = $state<Record<string, boolean>>({});
</script>

<section class="news" id="news" aria-labelledby="news-title">
	<div class="in">
		<h2 id="news-title">{NEWS.title}</h2>
		<div class="part">
			<h3>뉴스</h3>
			<ul class="stories">
				{#each NEWS.stories as s (s.title)}
					<li>
						<a href={storyAt(s.title)} class:bare={lost[s.photo]}>
							{#if !lost[s.photo]}
								<span class="pic"
									><img
										src={photo(s.photo)}
										alt={s.alt}
										loading="lazy"
										decoding="async"
										width="1200"
										height="800"
										onerror={() => (lost[s.photo] = true)}
									/></span
								>
							{/if}
							<span class="body">
								<span class="title">{s.title}</span>
								<span class="ex">{s.excerpt}</span>
							</span>
							<time datetime={iso(s.date)}>{s.date}</time>
						</a>
					</li>
				{/each}
			</ul>
			<a class="more under" href={to('news/stories/')}>{NEWS.storiesMore.label}</a>
		</div>
		<div class="part">
			<h3>공지</h3>
			<ul class="notices">
				{#each NEWS.notices as n (n.title)}
					<li>
						<a href={noticeAt(n.title)}>
							<span class="kind">{n.kind}</span>
							<span class="t">{n.title}</span>
							<time datetime={iso(n.date)}>{n.date}</time>
						</a>
					</li>
				{/each}
			</ul>
			<a class="more under" href={to('news/notices/')}>{NEWS.noticesMore.label}</a>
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
		padding: clamp(72px, 8vw, 112px) var(--pad) clamp(72px, 8vw, 112px);
	}
	h2 {
		font-size: var(--fs-head);
	}
	.part {
		margin-top: 40px;
	}
	.part + .part {
		margin-top: 56px;
	}
	h3 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		padding-bottom: 12px;
		border-bottom: 1px solid var(--paper-ink-3);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li a {
		text-decoration: none;
	}
	.stories li a {
		display: grid;
		grid-template-columns: 168px minmax(0, 1fr) auto;
		gap: clamp(20px, 3vw, 40px);
		align-items: start;
		padding: 20px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.stories li a.bare {
		grid-template-columns: minmax(0, 1fr) auto;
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
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 6px;
		max-width: 46em;
	}
	.title {
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
		line-height: 1.5;
		text-wrap: balance;
	}
	.ex {
		color: var(--paper-ink-2);
		font-size: var(--fs-small);
		line-height: 1.65;
		text-wrap: balance;
	}
	.stories li a:hover .title,
	.notices li a:hover .t {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
		text-decoration-color: var(--lamp-deep);
	}
	time {
		color: var(--paper-ink-3);
		font-size: var(--fs-small);
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
		white-space: nowrap;
	}
	.stories time {
		line-height: 1.7;
	}
	.notices li a {
		display: grid;
		grid-template-columns: 168px minmax(0, 1fr) auto;
		gap: clamp(20px, 3vw, 40px);
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--paper-rule);
		font-size: var(--fs-small);
	}
	.kind {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.t {
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
		line-height: 1.5;
	}
	.more {
		display: inline-block;
		margin-top: 16px;
		padding: 6px 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.news :global(.under:hover) {
		text-decoration-color: var(--lamp-deep);
	}
	@media (pointer: coarse) {
		.more {
			padding: 12px 0;
			margin-top: 8px;
		}
	}
	@media (max-width: 720px) {
		.stories li a {
			grid-template-columns: 112px minmax(0, 1fr);
			gap: 16px;
		}
		.stories time {
			grid-column: 2;
		}
		.stories li a.bare {
			grid-template-columns: minmax(0, 1fr);
		}
		.stories a.bare time {
			grid-column: 1;
		}
		.ex {
			display: none;
		}
		.notices li a {
			grid-template-columns: minmax(0, 1fr) auto;
			row-gap: 4px;
			gap: 4px 16px;
		}
		.kind {
			grid-column: 1 / -1;
		}
	}
</style>
