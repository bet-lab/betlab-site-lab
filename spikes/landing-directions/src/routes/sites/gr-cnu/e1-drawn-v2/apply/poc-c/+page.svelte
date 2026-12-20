<script lang="ts">
	// 모집 안내 as a board: a low head, then the open call first and whole, the briefing that goes with it,
	// and under them the frame every call shares — who may apply and the four steps — read across like
	// the rows of a guide.
	import NoticeList from '#lib/gr-cnu/e1-drawn-v2/NoticeList.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { NOTICES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { RECRUIT } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import Head from '#lib/gr-cnu/e1-drawn-v2/poc/apply/Head.svelte';
	import { bodyOf, noticePath } from '#lib/gr-cnu/e1-drawn-v2/press/notices.js';
	import { SITE, iso, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const calls = NOTICES.filter((n) => n.kind === '모집');
	const [call, ...older] = calls;
	/** the briefing the first step speaks of */
	const briefing = NOTICES.filter((n) => n.id === '2026-12-02-briefing');
	/** a name joined by a middle dot stays on one line */
	const whole = (s: string) => s.replaceAll(' · ', '\u00a0·\u00a0');
</script>

<svelte:head>
	<title>모집 안내 — {SITE.name}</title>
	<meta name="description" content={RECRUIT.lead} />
</svelte:head>

<Head title={RECRUIT.title} lead={RECRUIT.lead} low />

<div class="body tabs"><PartTabs /></div>

<section class="body board" aria-labelledby="calls-head">
	<div class="board-head">
		<h2 class="label" id="calls-head">{RECRUIT.noticesHead}</h2>
		<a class="all under" href={to('news/notices/?kind=모집')}>모집 공지 전체 보기</a>
	</div>
	{#if call}
		<article class="call">
			<p class="meta">
				<span class="kind">{call.kind}</span>
				<time class="num" datetime={iso(call.date)}>{call.date}</time>
			</p>
			<div class="text">
				<h3><a href={to(noticePath('모집', call))}>{call.title}</a></h3>
				<div class="paras">
					{#each bodyOf(call) as p (p)}<p>{p}</p>{/each}
				</div>
			</div>
		</article>
	{/if}
	{#if older.length}
		<div class="rest"><NoticeList items={older} kind="모집" /></div>
	{/if}
	{#if briefing.length}
		<div class="with">
			<h3 class="label">함께 보는 공지</h3>
			<NoticeList items={briefing} />
		</div>
	{/if}
</section>

<section class="body frame" aria-labelledby="frame-head">
	<h2 class="sec-title" id="frame-head">지원 자격과 선발</h2>
	<p class="frame-lead">회차마다 같은 틀입니다.<br />기준과 일정, 제출&nbsp;서류는 그 회차의 모집 요강에 실립니다.</p>
	<dl class="rows">
		<div class="row">
			<dt>{RECRUIT.whoHead}</dt>
			<dd>{whole(RECRUIT.who)}</dd>
		</div>
		<div class="row">
			<dt>학년 · 학점 · 평점</dt>
			<dd>{RECRUIT.whoMore}</dd>
		</div>
		<div class="row">
			<dt>{RECRUIT.stepsHead}</dt>
			<dd>
				<ol class="steps">
					{#each RECRUIT.steps as s, i (s.name)}
						<li>
							<span class="n num">{i + 1}</span>
							<strong>{s.name}</strong>
							<span class="line">{s.line}</span>
						</li>
					{/each}
				</ol>
			</dd>
		</div>
		<div class="row">
			<dt>장학</dt>
			<dd>이수 단계마다 받는 장학과 성과&nbsp;장려금은 <a class="under" href={to('apply/scholarship/')}>장학 제도</a>에 있습니다.</dd>
		</div>
	</dl>
	<a class="more under" href={to('faq/')}>자주 묻는 질문</a>
</section>

<style>
	.label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		line-height: 1.5;
	}
	.board-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
		padding-bottom: 12px;
		border-bottom: 1px solid var(--paper-ink);
	}
	.all {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		padding: 8px 0;
	}

	/* the open call, whole, as the board's first row */
	.call {
		display: grid;
		grid-template-columns: clamp(60px, 8vw, 112px) minmax(0, 1fr);
		gap: clamp(20px, 3vw, 40px);
		padding: clamp(28px, 3vw, 44px) 0 clamp(32px, 3.4vw, 48px);
		border-bottom: 1px solid var(--paper-ink-3);
	}
	.meta {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: var(--fs-small);
		padding-top: 8px;
	}
	.kind {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	time {
		color: var(--paper-ink-3);
	}
	.text {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: start;
	}
	.call h3 {
		font-size: var(--fs-head);
	}
	.call h3 a {
		text-decoration: none;
	}
	.call h3 a:is(:hover, :focus-visible) {
		text-decoration: underline 1px var(--lamp-deep);
		text-underline-offset: 0.28em;
	}
	.paras {
		display: flex;
		flex-direction: column;
		gap: 10px;
		color: var(--paper-ink-2);
		max-width: var(--measure);
	}
	.with {
		margin-top: clamp(32px, 3.6vw, 52px);
	}
	.with .label {
		margin-bottom: 12px;
	}

	/* the frame every call shares, read across like a guide */
	.frame-lead {
		margin-top: 12px;
		color: var(--paper-ink-2);
		max-width: var(--measure);
	}
	.rows {
		margin: clamp(28px, 3vw, 40px) 0 0;
		border-top: 1px solid var(--paper-ink);
	}
	.row {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 9fr);
		gap: clamp(20px, 3vw, 40px);
		padding: clamp(20px, 2vw, 28px) 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	dt {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		padding-top: 3px;
	}
	dd {
		margin: 0;
		color: var(--paper-ink);
		max-width: calc(var(--measure) + 8em);
	}
	.steps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.steps li {
		display: grid;
		grid-template-columns: 28px minmax(0, 11em) minmax(0, 1fr);
		gap: 4px 16px;
		align-items: baseline;
	}
	.steps .n {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.steps strong {
		font-weight: var(--fw-item);
	}
	.steps .line {
		color: var(--paper-ink-2);
	}

	@media (max-width: 960px) {
		.text {
			grid-template-columns: minmax(0, 1fr);
			gap: 14px;
		}
	}
	@media (max-width: 720px) {
		.call {
			grid-template-columns: minmax(0, 1fr);
			gap: 10px;
		}
		.meta {
			flex-direction: row;
			justify-content: space-between;
			padding-top: 0;
		}
		.row {
			grid-template-columns: minmax(0, 1fr);
			gap: 8px;
		}
		.steps li {
			grid-template-columns: 20px minmax(0, 1fr);
		}
		.steps .line {
			grid-column: 2;
		}
	}
</style>
