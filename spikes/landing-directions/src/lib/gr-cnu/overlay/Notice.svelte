<script lang="ts">
	// 공지: 사진 없는 줄 목록. 날짜 · 분류 · 제목이 늘 같은 자리에 선다.
	import { notice } from './copy.js';
</script>

<section id="notice" class="notice" aria-labelledby="notice-title">
	<div class="inner">
		<div class="head">
			<h2 id="notice-title">{notice.title}</h2>
			<p>{notice.lead}</p>
		</div>
		<ul>
			{#each notice.rows as row, i (row.title)}
				<li>
					<a href="#notice" class:lead={i === 0}>
						<time datetime={row.date.replaceAll('.', '-')}>{row.date}</time>
						<span class="kind">{row.kind}</span>
						<span class="title">{row.title}</span>
					</a>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.notice {
		background: var(--paper);
		padding: clamp(64px, 8vw, 120px) var(--gutter);
		border-top: 1px solid var(--line);
		scroll-margin-top: var(--header);
	}
	.inner {
		max-width: var(--max);
		margin-inline: auto;
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: clamp(24px, 4vw, 72px);
		align-items: start;
	}
	h2 {
		margin: 0;
		font-size: clamp(30px, 3.5vw, 52px);
		font-weight: 700;
		line-height: 1.2;
		letter-spacing: -0.035em;
	}
	.head p {
		margin: 14px 0 0;
		font-size: clamp(15px, 1.15vw, 16.5px);
		line-height: 1.7;
		letter-spacing: -0.012em;
		color: var(--ink-2);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--ink);
	}
	a {
		display: grid;
		grid-template-columns: 7.2em 4.4em 1fr;
		align-items: baseline;
		gap: 0 16px;
		min-height: 64px;
		padding: 20px 4px 19px 0;
		border-bottom: 1px solid var(--line);
		color: var(--ink);
		text-decoration: none;
	}
	time {
		font-size: 14.5px;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0;
		color: var(--ink-2);
	}
	.kind {
		font-size: 14.5px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.title {
		font-size: clamp(16.5px, 1.4vw, 19px);
		font-weight: 500;
		letter-spacing: -0.02em;
		line-height: 1.4;
	}
	.lead {
		padding-block: 26px 25px;
	}
	.lead .title {
		font-size: clamp(20px, 1.9vw, 27px);
		font-weight: 700;
		letter-spacing: -0.03em;
	}
	a:hover .title {
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 5px;
	}

	@media (max-width: 899px) {
		.inner {
			grid-template-columns: 1fr;
		}
		a {
			grid-template-columns: auto 1fr;
			gap: 4px 12px;
			padding: 16px 0 15px;
		}
		.title {
			grid-column: 1 / -1;
		}
	}
</style>
