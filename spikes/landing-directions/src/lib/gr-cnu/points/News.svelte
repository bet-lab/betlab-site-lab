<script lang="ts">
	// 소식: 왼쪽에 사진 없는 공지 목록, 오른쪽에 대표 사진이 있는 뉴스 둘.
	// 뉴스의 사진은 무대와 같은 먹색 점의 판화로 서 있다가, 가리키거나 키보드로 닿으면 사진으로 걷힌다.
	import { newsLinks, notices, stories } from './copy.js';
	import { media } from './media.js';
</script>

<section class="news" aria-labelledby="news-title">
	<h2 id="news-title">소식</h2>

	<div class="cols">
		<div class="notice">
			<h3>공지</h3>
			<ul>
				{#each notices as item (item.title)}
					<li>
						<a href={newsLinks.notice.href}>
							<span class="t">{item.title}</span>
							<time datetime={item.date.replaceAll('.', '-')}>{item.date}</time>
						</a>
					</li>
				{/each}
			</ul>
			<a class="more" href={newsLinks.notice.href}>{newsLinks.notice.label}</a>
		</div>

		<div class="story">
			<h3>뉴스</h3>
			<ul>
				{#each stories as item (item.title)}
					<li>
						<a href={newsLinks.story.href}>
							<span class="ph">
								<img class="photo" src={media(`${item.photo}.webp`)} alt={item.alt} loading="lazy" />
								<img class="dots" src={media(`${item.photo}-dots.webp`)} alt="" loading="lazy" />
							</span>
							<span class="body">
								<span class="t">{item.title}</span>
								<span class="x">{item.text}</span>
								<time datetime={item.date.replaceAll('.', '-')}>{item.date}</time>
							</span>
						</a>
					</li>
				{/each}
			</ul>
			<a class="more" href={newsLinks.story.href}>{newsLinks.story.label}</a>
		</div>
	</div>
</section>

<style>
	.news {
		padding: 132px var(--gutter) 120px;
		border-top: 1px solid var(--rule);
	}
	h2 {
		margin: 0 0 56px;
		font-size: var(--fs-scene);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.3;
	}
	.cols {
		display: grid;
		grid-template-columns: 5fr 7fr;
		gap: clamp(40px, 6vw, 96px);
	}
	h3 {
		margin: 0 0 8px;
		padding-bottom: 14px;
		border-bottom: 1px solid var(--ink);
		font-size: var(--fs-body);
		font-weight: var(--fw-ui);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.notice li a {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 20px;
		min-height: 64px;
		padding: 18px 0;
		border-bottom: 1px solid var(--rule);
		color: var(--ink);
		text-decoration: none;
	}
	.notice .t {
		font-size: var(--fs-body);
		font-weight: var(--fw-item);
		line-height: 1.55;
		text-wrap: pretty;
	}
	time {
		flex: none;
		font-size: var(--fs-small);
		color: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	a:hover .t {
		text-decoration: underline;
		text-underline-offset: 5px;
		text-decoration-thickness: 1px;
	}
	.story li a {
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1fr);
		gap: 28px;
		padding: 24px 0;
		border-bottom: 1px solid var(--rule);
		color: var(--ink);
		text-decoration: none;
	}
	.ph {
		position: relative;
		display: block;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: var(--paper);
	}
	.ph img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.ph .dots {
		transition: opacity 0.45s ease;
	}
	.story a:hover .dots,
	.story a:focus-visible .dots {
		opacity: 0;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding-top: 2px;
	}
	.story .t {
		font-size: 19px;
		font-weight: var(--fw-item);
		line-height: 1.45;
		letter-spacing: -0.01em;
		text-wrap: balance;
	}
	.x {
		font-size: var(--fs-body);
		line-height: 1.7;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.more {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-top: 18px;
		color: var(--ink);
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
		text-decoration: underline;
		text-underline-offset: 5px;
		text-decoration-thickness: 1px;
	}
	.more:hover {
		text-decoration-thickness: 2px;
	}

	@media (max-width: 959px) {
		.cols {
			grid-template-columns: 1fr;
			gap: 64px;
		}
	}
	@media (max-width: 759px) {
		.news {
			padding: 88px var(--gutter) 80px;
		}
		h2 {
			margin-bottom: 36px;
		}
		.notice li a {
			flex-direction: column;
			gap: 6px;
		}
		.story li a {
			grid-template-columns: 1fr;
			gap: 16px;
		}
		.story .t {
			font-size: 18px;
		}
	}
</style>
