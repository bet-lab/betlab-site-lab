<script lang="ts">
	// News: the same table as the notices, with a column of photographs.
	import Detail from './Detail.svelte';
	import { news } from './copy.js';
	import { pr } from './kit.js';
	import { D, HERO } from './model.js';

	const media = '/sites/gr-cnu/section/media';
	const pane = pr([(HERO.u0 + HERO.u1) / 2, D + 0.27, (HERO.v0 + HERO.v1) / 2]);
</script>

<section id="news" aria-labelledby="sx-news">
	<div class="head">
		<h2 id="sx-news">{news.h2}</h2>
		<div class="detail"><Detail at={[pane[0], pane[1]]} span={48} ratio={1} label="고친 건물의 새 창과 바깥 차양" /></div>
	</div>
	<div class="body">
		<ul>
			{#each news.rows as r (r.title)}
				<li>
					<a href="#news">
						<img src="{media}/{r.img}.webp" alt={r.alt} width="720" height="480" loading="lazy" decoding="async" />
						<span class="text">
							<span class="title">{r.title}</span>
							<span class="lede">{r.text}</span>
						</span>
						<time datetime={r.date.replaceAll('.', '-')}>{r.date}</time>
					</a>
				</li>
			{/each}
		</ul>
		<a class="more" href="#news">{news.more}</a>
	</div>
</section>

<style>
	section {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: 0 48px;
		padding: 16px var(--sx-edge) 128px;
		scroll-margin-top: var(--sx-bar);
	}
	h2 {
		margin: 0;
		font-size: clamp(30px, 2.6vw, 40px);
		font-weight: 600;
		line-height: 1.25;
		letter-spacing: -0.02em;
	}
	.head {
		position: sticky;
		top: calc(var(--sx-bar) + 40px);
		align-self: start;
	}
	.detail {
		width: min(100%, 300px);
		margin-top: 40px;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 2px solid var(--sx-ink);
	}
	li {
		border-bottom: 1px solid var(--sx-line);
	}
	li a {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr) auto;
		align-items: start;
		gap: 0 32px;
		padding: 24px 0;
		color: var(--sx-ink);
		text-decoration: none;
	}
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 3 / 2;
		object-fit: cover;
		background: var(--sx-line);
	}
	.text {
		display: block;
		padding-top: 2px;
	}
	.title {
		display: block;
		font-size: 22px;
		font-weight: 600;
		line-height: 1.4;
		letter-spacing: -0.01em;
		word-break: keep-all;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		transition: text-decoration-color 0.15s linear;
	}
	li a:hover .title {
		text-decoration-color: currentColor;
	}
	.lede {
		display: block;
		max-width: 26em;
		margin-top: 12px;
		font-size: 16px;
		line-height: 1.7;
		color: var(--sx-soft);
		word-break: keep-all;
	}
	time {
		padding-top: 7px;
		font-size: 15px;
		font-variant-numeric: tabular-nums;
		color: var(--sx-soft);
	}
	.more {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		margin-top: 20px;
		font-size: 16px;
		font-weight: 600;
		color: var(--sx-ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}
	.more:hover {
		text-decoration-thickness: 2px;
	}

	@media (max-width: 899px) {
		section {
			display: block;
			padding: 8px var(--sx-edge) 72px;
		}
		.head {
			position: static;
			display: flex;
			align-items: flex-end;
			justify-content: space-between;
			margin-bottom: 20px;
		}
		.detail {
			width: 112px;
			margin: 0;
		}
		li a {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 14px 16px;
			padding: 20px 0 22px;
		}
		img {
			grid-column: 1 / -1;
		}
		.title {
			font-size: 19px;
		}
		.lede {
			margin-top: 8px;
			font-size: 15px;
		}
		time {
			padding-top: 5px;
			font-size: 13px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.title {
			transition: none;
		}
	}
</style>
