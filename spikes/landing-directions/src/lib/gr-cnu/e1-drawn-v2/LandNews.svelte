<script lang="ts">
	// News on the tracing paper's white, in one column across the page's width and small: the two
	// stories as rows (a picture, the title, a line, the date), then the notices as a list to scan
	// (kind, title, date).
	// The walk's news, each row now opening its own page.
	import { NEWS } from './walk/copy.js';
	import { NOTICES, STORIES, type Story } from './content.js';
	import { smallOf } from './news/pictures.js';
	import { iso, to, walk } from './site.js';

	/** A story's photo. The section drawing is cut closer: a row this small does not show the whole of it. */
	const photo = (s: Story) => (s.id === 'section-first' ? walk('n1.webp') : s.photo && smallOf(s.photo));

	/** A photo that did not come: its story stands as words, as one without a photo does. */
	let lost = $state<Record<string, boolean>>({});
</script>

<section class="news" id="news" aria-labelledby="news-title" tabindex="-1">
	<div class="in">
		<h2 id="news-title">{NEWS.title}</h2>
		<div class="part">
			<h3>뉴스</h3>
			<ul class="stories">
				{#each STORIES.slice(0, 2) as s (s.id)}
					<li>
						<a href={to(`news/stories/${s.id}/`)} class:bare={!s.photo || lost[s.id]}>
							{#if s.photo && !lost[s.id]}
								<span class="pic"
									><img
										src={photo(s)}
										alt={s.photo.alt}
										loading="lazy"
										decoding="async"
										width="1200"
										height="800"
										style:object-position={s.photo.pos}
										onerror={() => (lost[s.id] = true)}
									/></span
								>
							{/if}
							<span class="summary">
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
				{#each NOTICES.slice(0, 3) as n (n.id)}
					<li>
						<a href={to(`news/notices/${n.id}/`)}>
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
		scroll-margin-top: var(--head-h);
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	.in {
		box-sizing: border-box;
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(72px, 8vw, 112px) var(--pad) clamp(72px, 8vw, 112px);
	}
	h2 {
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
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
	.summary {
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
	.news .more {
		padding: 6px 0;
	}
	.news :global(.under:hover) {
		text-decoration-color: var(--lamp-deep);
	}
	@media (pointer: coarse) {
		.news .more {
			padding: 12px 0;
		}
	}
	@media (max-width: 720px) {
		.stories li a {
			grid-template-columns: clamp(84px, 27vw, 112px) minmax(0, 1fr);
			gap: 6px 16px;
		}
		.stories .pic {
			grid-row: span 2;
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
	@media (max-width: 420px) {
		.notices li a {
			grid-template-columns: 1fr auto;
		}
		.kind {
			grid-column: 1;
		}
		.notices time {
			grid-column: 2;
			grid-row: 1;
		}
		.t {
			grid-column: 1 / -1;
		}
	}
</style>
