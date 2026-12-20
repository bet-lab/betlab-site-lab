<script lang="ts">
	// 지원 안내: how one applies, in three steps; the open calls among the notices; the questions asked
	// most. What a call asks for lives in that call, not here.
	import NoticeList from '#lib/gr-cnu/e1-drawn-v2/NoticeList.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { APPLY_PAGE, FAQ, NOTICES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const calls = NOTICES.filter((n) => n.kind === '모집');
	const asked = FAQ.filter((q) => q.group === '지원' || q.group === '과정').slice(0, 3);
</script>

<svelte:head>
	<title>지원 안내 — {SITE.name}</title>
	<meta name="description" content={APPLY_PAGE.lead} />
</svelte:head>

<PageHead title={APPLY_PAGE.title} lead={APPLY_PAGE.lead} />

<section class="body" aria-labelledby="steps-head">
	<h2 class="sec-title" id="steps-head">지원하는 차례</h2>
	<ol class="steps">
		{#each APPLY_PAGE.steps as s, i (s.name)}
			<li>
				<span class="n num">{i + 1}</span>
				<h3>{s.name}</h3>
				<p>{s.line}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="body calls" aria-labelledby="calls-head">
	<h2 class="sec-title" id="calls-head">모집 공지</h2>
	<NoticeList items={calls} />
	<a class="more under" href={to('news/notices/?kind=모집')}>모집 공지 전체 보기</a>
</section>

<section class="body asked" aria-labelledby="asked-head">
	<h2 class="sec-title" id="asked-head">지원하기 전에</h2>
	<dl>
		{#each asked as q (q.q)}
			<div>
				<dt>{q.q}</dt>
				{#each q.a as a (a)}<dd>{a}</dd>{/each}
			</div>
		{/each}
	</dl>
	<a class="more under" href={to('faq/')}>자주 묻는 질문 전체 보기</a>
</section>

<style>
	.steps {
		list-style: none;
		margin: clamp(32px, 4vw, 48px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	.steps li {
		border-top: 1px solid var(--paper-ink);
		padding-top: 20px;
	}
	.n {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.steps h3 {
		margin-top: 8px;
		font-size: 22px;
	}
	.steps p {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	.calls,
	.asked {
		padding-top: 0;
	}
	.calls h2,
	.asked h2 {
		margin-bottom: 24px;
	}
	dl {
		margin: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	dl div {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(20px, 3vw, 48px);
		padding: 20px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	dt {
		font-weight: var(--fw-item);
	}
	dd {
		color: var(--paper-ink-2);
		max-width: 36em;
	}
	@media (max-width: 860px) {
		.steps,
		dl div {
			grid-template-columns: minmax(0, 1fr);
		}
		dl div {
			gap: 6px;
		}
	}
</style>
