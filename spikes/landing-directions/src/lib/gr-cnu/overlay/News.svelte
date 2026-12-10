<script lang="ts">
	// 소식: 대표 사진이 있는 기사. 큰 가로 기사 하나, 그 아래 같은 꼴의 두 열.
	import { news } from './copy.js';
	import Shot from './Shot.svelte';

	const [lead, ...rest] = news.items;
</script>

<section id="news" class="news" aria-labelledby="news-title">
	<div class="inner">
		<h2 id="news-title">{news.title}</h2>

		<article class="feature">
			<div class="photo"><Shot photo={lead.photo} /></div>
			<div class="text">
				<time datetime={lead.date.replaceAll('.', '-')}>{lead.date}</time>
				<h3><a href="#news">{lead.title}</a></h3>
				<p>{lead.excerpt}</p>
			</div>
		</article>

		<div class="pair">
			{#each rest as item (item.title)}
				<article>
					<div class="photo"><Shot photo={item.photo} /></div>
					<div class="text">
						<time datetime={item.date.replaceAll('.', '-')}>{item.date}</time>
						<h3><a href="#news">{item.title}</a></h3>
						<p>{item.excerpt}</p>
					</div>
				</article>
			{/each}
		</div>
	</div>
</section>

<style>
	.news {
		background: var(--paper);
		padding: clamp(64px, 8vw, 120px) var(--gutter) clamp(72px, 9vw, 136px);
		border-top: 1px solid var(--line);
		scroll-margin-top: var(--header);
	}
	.inner {
		max-width: var(--max);
		margin-inline: auto;
	}
	h2 {
		margin: 0 0 clamp(28px, 3.4vw, 48px);
		font-size: clamp(30px, 3.5vw, 52px);
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: -0.035em;
	}
	.feature {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: center;
	}
	time {
		display: block;
		font-size: 14.5px;
		font-variant-numeric: tabular-nums;
		color: var(--ink-2);
	}
	h3 {
		margin: 10px 0 0;
		font-weight: 700;
		letter-spacing: -0.035em;
		line-height: 1.3;
	}
	.feature h3 {
		font-size: clamp(25px, 2.6vw, 38px);
	}
	h3 a {
		/* 누름 대상을 44px로 — 줄의 자리는 그대로 */
		display: inline-block;
		padding: 10px 0;
		margin: -10px 0;
		color: var(--ink);
		text-decoration: none;
	}
	h3 a:hover {
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 6px;
	}
	.text p {
		margin: 14px 0 0;
		font-size: clamp(15px, 1.15vw, 16.5px);
		line-height: 1.75;
		letter-spacing: -0.012em;
		color: var(--ink-2);
	}
	.pair {
		margin-top: clamp(40px, 5vw, 72px);
		padding-top: clamp(32px, 4vw, 56px);
		border-top: 1px solid var(--line);
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(28px, 4vw, 64px);
	}
	.pair article {
		display: grid;
		gap: 18px;
		align-content: start;
	}
	.pair h3 {
		margin-top: 8px;
		font-size: clamp(20px, 1.8vw, 26px);
	}
	.pair .text p {
		margin-top: 10px;
		max-width: 32em;
	}

	@media (max-width: 899px) {
		.feature,
		.pair {
			grid-template-columns: 1fr;
		}
		.feature {
			gap: 18px;
		}
		.pair article {
			gap: 16px;
		}
		.pair {
			gap: 44px;
		}
	}
</style>
