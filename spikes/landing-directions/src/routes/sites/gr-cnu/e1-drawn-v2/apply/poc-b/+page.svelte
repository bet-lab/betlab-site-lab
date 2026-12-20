<script lang="ts">
	// 모집 안내, read from one sentence: who may apply stands alone and large on the paper, the four steps
	// of selection fold under it and open one by one, and the open call is kept beside them on a sheet that
	// stays in sight while the page is read.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { NOTICES, POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { RECRUIT } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import { bodyOf, noticePath } from '#lib/gr-cnu/e1-drawn-v2/press/notices.js';
	import { SITE, iso, own, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const review = POSTS.find((p) => p.id === 'a01')!;
	const calls = NOTICES.filter((n) => n.kind === '모집');
	/** who may apply, broken by hand at its parts */
	const who = {
		d: ['건축학부의 두 전공,', '건축공학전공과 건축 · 도시설계전공의', '재학생이 지원할 수 있습니다.'],
		p: ['건축학부의 두 전공,', '건축공학전공과', '건축 · 도시설계전공의', '재학생이 지원할 수 있습니다.']
	};
</script>

<svelte:head>
	<title>모집 안내 — {SITE.name}</title>
	<meta name="description" content={RECRUIT.lead} />
</svelte:head>

<PageHead title={RECRUIT.title} lead={RECRUIT.lead} picture={{ src: own(review.photo), alt: review.alt, pos: '50% 35%' }} />

<div class="body tabs"><PartTabs /></div>

<div class="body page">
	<div class="main">
		<section aria-labelledby="who-head">
			<h2 class="rule-head" id="who-head">{RECRUIT.whoHead}</h2>
			<p class="stand"><Lines lines={who} /></p>
			<p class="small">{RECRUIT.whoMore}</p>
		</section>

		<section class="steps" aria-labelledby="steps-head">
			<h2 class="rule-head" id="steps-head">{RECRUIT.stepsHead}</h2>
			<ol>
				{#each RECRUIT.steps as s, i (s.name)}
					<li>
						<details>
							<summary>
								<span class="n num">{i + 1}</span>
								<span class="name">{s.name}</span>
								<span class="mark" aria-hidden="true"></span>
							</summary>
							<p>{s.line}</p>
						</details>
					</li>
				{/each}
			</ol>
		</section>
	</div>

	<aside class="side" aria-labelledby="calls-head">
		<div class="sheet">
			<h2 class="label" id="calls-head">{RECRUIT.noticesHead}</h2>
			{#each calls as n (n.id)}
				<article>
					<p class="meta"><span class="kind">{n.kind}</span><time class="num" datetime={iso(n.date)}>{n.date}</time></p>
					<h3><a class="under" href={to(noticePath('모집', n))}>{n.title}</a></h3>
					<p class="body-line">{bodyOf(n).at(-1)}</p>
				</article>
			{/each}
		</div>
		<div class="links">
			<a class="more under" href={to('news/notices/?kind=모집')}>모집 공지 전체 보기</a>
			<a class="more under" href={to('faq/')}>자주 묻는 질문</a>
		</div>
	</aside>
</div>

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
		gap: clamp(40px, 6vw, 112px);
		align-items: start;
	}
	.main {
		display: flex;
		flex-direction: column;
		gap: var(--gap-sec);
	}
	/* who may apply, one sentence that stands by itself */
	.stand {
		margin-top: clamp(24px, 3vw, 40px);
		font-size: clamp(22px, calc(14px + 1.1vw), 30px);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.42;
		color: var(--paper-ink);
	}
	.small {
		margin-top: 18px;
		color: var(--paper-ink-2);
	}

	/* the steps, each folded on its name */
	.steps ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.steps li {
		border-bottom: 1px solid var(--paper-rule);
	}
	summary {
		display: grid;
		grid-template-columns: 48px minmax(0, 1fr) 20px;
		align-items: baseline;
		gap: 16px;
		padding: 22px 0;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.n {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.name {
		font-size: clamp(18px, 1.45vw, 21px);
		color: var(--paper-ink);
	}
	summary:hover .name {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.3em;
	}
	details p {
		padding: 0 36px 26px 64px;
		color: var(--paper-ink-2);
		max-width: var(--measure);
	}
	/* open and shut: a pencil cross that loses its upright */
	.mark {
		position: relative;
		width: 13px;
		height: 13px;
		align-self: center;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		top: 6px;
		width: 13px;
		height: 1px;
		background: var(--paper-ink);
		transition: transform 200ms ease;
	}
	.mark::after {
		transform: rotate(90deg);
	}
	details[open] .mark::after {
		transform: rotate(0deg);
	}
	@media (prefers-reduced-motion: reduce) {
		.mark::after {
			transition: none;
		}
	}

	/* the open call, kept in sight */
	.side {
		position: sticky;
		top: calc(var(--head-h) + 28px);
	}
	.sheet {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(24px, 2.8vw, 40px);
	}
	.label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		padding-bottom: 12px;
		border-bottom: 1px solid var(--paper-rule);
	}
	article {
		padding-top: 20px;
	}
	.meta {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		font-size: var(--fs-small);
	}
	.kind {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	time {
		color: var(--paper-ink-3);
	}
	article h3 {
		margin-top: 10px;
		font-size: clamp(18px, 1.45vw, 21px);
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
	}
	article h3 a {
		text-decoration-color: var(--paper-rule);
	}
	.body-line {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}

	@media (max-width: 960px) {
		.page {
			grid-template-columns: minmax(0, 1fr);
		}
		.side {
			position: static;
		}
	}
	@media (max-width: 720px) {
		summary {
			grid-template-columns: 28px minmax(0, 1fr) 20px;
		}
		details p {
			padding: 0 0 24px 44px;
		}
	}
</style>
