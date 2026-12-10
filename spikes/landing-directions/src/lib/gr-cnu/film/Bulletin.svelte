<script lang="ts">
	// The paper of the page: the notices as lines, and under them the stories. The paper is the
	// render of the repaired walls; the four kinds of notice are told apart by a small ground of
	// colour, each taken from the film (lamplight, sky, the glow at the horizon, the wall).
	import { NEWS, NOTICES, TONES, dotted } from './copy.js';
	import { photo } from './media.js';

	const [lead, ...rest] = NEWS;
</script>

<section class="notice" id="notice" data-tone="paper" aria-labelledby="notice-title">
	<div class="head">
		<h2 id="notice-title">공지</h2>
		<p>지원과 행사, 답사의 안내가 이곳에 올라옵니다.</p>
		<a class="more" href="#notice">공지 전체 보기</a>
	</div>
	<ul class="lines">
		{#each NOTICES as n (n.title)}
			<li>
				<a href="#notice">
					<span class="kind {n.tone}">{TONES[n.tone]}</span>
					<span class="title">{n.title}</span>
					<time class="num" datetime={n.date}>{dotted(n.date)}</time>
				</a>
			</li>
		{/each}
	</ul>
</section>

<section class="news" id="news" data-tone="paper" aria-labelledby="news-title">
	<h2 id="news-title">소식</h2>
	<article class="lead">
		<a href="#news">
			<img src={photo(lead.shot)} alt={lead.alt} width="1600" height="1067" loading="lazy" decoding="async" />
			<h3>{lead.title}</h3>
		</a>
		<p>{lead.excerpt}</p>
		<time class="num" datetime={lead.date}>{dotted(lead.date)}</time>
	</article>
	<div class="rest">
		{#each rest as n (n.title)}
			<article>
				<img src={photo(n.shot)} alt={n.alt} width="1200" height="800" loading="lazy" decoding="async" />
				<div>
					<h3><a href="#news">{n.title}</a></h3>
					<p>{n.excerpt}</p>
					<time class="num" datetime={n.date}>{dotted(n.date)}</time>
				</div>
			</article>
		{/each}
		<a class="more" href="#news">소식 전체 보기</a>
	</div>
</section>

<style>
	section {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		column-gap: 24px;
		padding: 0 var(--gut);
		background: var(--paper);
		color: var(--ink);
	}
	h2 {
		font-size: clamp(1.875rem, 2.9vw, 2.625rem);
		font-weight: 700;
		line-height: 1.25;
		letter-spacing: -0.035em;
	}
	time {
		font-size: 0.9375rem;
		color: var(--ink-3);
	}

	.notice {
		padding-top: clamp(72px, 8.4vw, 128px);
		padding-bottom: clamp(72px, 8.4vw, 128px);
	}
	.notice .head {
		grid-column: 1 / span 4;
	}
	.notice .head p {
		margin-top: 16px;
		max-width: 17em;
		color: var(--ink-2);
	}
	.notice .more {
		margin-top: 20px;
	}
	.lines {
		grid-column: 5 / -1;
		border-top: 2px solid var(--ink);
	}
	.lines a {
		display: grid;
		grid-template-columns: 60px minmax(0, 1fr) auto;
		column-gap: 24px;
		align-items: center;
		min-height: 76px;
		padding: 14px 0;
		border-bottom: 1px solid var(--rule);
	}
	.kind {
		justify-self: start;
		padding: 3px 9px;
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1.5;
	}
	.kind.call {
		background: #f3c57d;
	}
	.kind.event {
		background: #c9d6e6;
	}
	.kind.visit {
		background: #e3c1ad;
	}
	.kind.paper {
		background: #d9d6cf;
	}
	.title {
		font-size: 1.1875rem;
		font-weight: 600;
		line-height: 1.45;
		letter-spacing: -0.02em;
	}
	.lines a:hover .title,
	.lead a:hover h3,
	.rest h3 a:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 5px;
	}

	.news {
		row-gap: 32px;
		padding-bottom: clamp(88px, 10vw, 152px);
	}
	.news h2 {
		grid-column: 1 / -1;
		padding-top: 32px;
		border-top: 1px solid var(--rule);
	}
	.news img {
		width: 100%;
		height: auto;
		object-fit: cover;
		background: var(--paper-2);
	}
	.news h3 {
		font-weight: 700;
		letter-spacing: -0.025em;
		line-height: 1.4;
	}
	.news p {
		color: var(--ink-2);
	}
	.news time {
		display: block;
		margin-top: 10px;
	}
	.lead {
		grid-column: 1 / span 7;
	}
	.lead img {
		aspect-ratio: 3 / 2;
	}
	.lead h3 {
		margin-top: 22px;
		font-size: clamp(1.375rem, 1.9vw, 1.75rem);
	}
	.lead p {
		margin-top: 10px;
		max-width: 34em;
		font-size: 1.0625rem;
	}
	.rest {
		grid-column: 8 / -1;
		padding-left: clamp(0px, 2.6vw, 40px);
		align-self: start;
	}
	/* The whole row is the way in: the title's link is stretched over the picture and the words. */
	.rest article {
		position: relative;
	}
	.rest h3 a::after {
		content: '';
		position: absolute;
		inset: 0 0 28px;
	}
	.rest article {
		display: grid;
		grid-template-columns: clamp(120px, 11.5vw, 176px) minmax(0, 1fr);
		column-gap: 24px;
		padding-bottom: 28px;
		margin-bottom: 28px;
		border-bottom: 1px solid var(--rule);
	}
	.rest img {
		aspect-ratio: 4 / 3;
	}
	.rest h3 {
		margin-top: -4px;
		font-size: 1.1875rem;
	}
	.rest p {
		margin-top: 6px;
		font-size: 0.9375rem;
		line-height: 1.65;
	}
	.rest .more {
		margin-top: -8px;
	}

	@media (max-width: 899.98px) {
		section {
			display: block;
		}
		.notice {
			padding-top: 56px;
			padding-bottom: 60px;
		}
		.notice .head p {
			margin-top: 8px;
		}
		.notice .more {
			margin-top: 8px;
		}
		.lines {
			margin-top: 20px;
		}
		.lines a {
			grid-template-columns: auto minmax(0, 1fr);
			grid-template-areas:
				'kind date'
				'title title';
			row-gap: 8px;
			column-gap: 12px;
			padding: 16px 0 18px;
		}
		.kind {
			grid-area: kind;
		}
		.lines time {
			grid-area: date;
		}
		.title {
			grid-area: title;
			font-size: 1.125rem;
		}
		.news {
			padding-bottom: 72px;
		}
		.lead {
			margin-top: 24px;
		}
		.lead h3 {
			margin-top: 18px;
		}
		.lead p {
			font-size: 1rem;
		}
		.rest {
			margin-top: 40px;
			padding-left: 0;
			border-top: 1px solid var(--rule);
			padding-top: 28px;
		}
		.rest article {
			grid-template-columns: 104px minmax(0, 1fr);
			column-gap: 16px;
		}
		.rest img {
			aspect-ratio: 1;
		}
		.rest h3 {
			font-size: 1.0625rem;
		}
		.rest p {
			display: none;
		}
		.rest time {
			margin-top: 6px;
		}
	}
</style>
