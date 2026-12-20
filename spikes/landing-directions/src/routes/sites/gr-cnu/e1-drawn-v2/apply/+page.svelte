<script lang="ts">
	// 모집 안내: who may apply, how students are chosen in four steps, and the open calls among the
	// notices. What a call asks for — its dates, its forms, its numbers — lives in that call, not here.
	import NoticeList from '#lib/gr-cnu/e1-drawn-v2/NoticeList.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { NOTICES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { RECRUIT } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const calls = NOTICES.filter((n) => n.kind === '모집');
</script>

<svelte:head>
	<title>모집 안내 — {SITE.name}</title>
	<meta name="description" content={RECRUIT.lead} />
</svelte:head>

<PageHead title={RECRUIT.title} lead={RECRUIT.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body who" aria-labelledby="who-head">
	<h2 class="sec-title" id="who-head">{RECRUIT.whoHead}</h2>
	<div>
		<p class="big">{RECRUIT.who}</p>
		<p>{RECRUIT.whoMore}</p>
	</div>
</section>

<section class="body" aria-labelledby="steps-head">
	<h2 class="sec-title" id="steps-head">{RECRUIT.stepsHead}</h2>
	<ol class="steps">
		{#each RECRUIT.steps as s, i (s.name)}
			<li>
				<span class="n num">{i + 1}</span>
				<h3>{s.name}</h3>
				<p>{s.line}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="body" aria-labelledby="calls-head">
	<h2 class="sec-title" id="calls-head">{RECRUIT.noticesHead}</h2>
	<div class="list"><NoticeList items={calls} kind="모집" /></div>
	<div class="links">
		<a class="more under" href={to('news/notices/?kind=모집')}>모집 공지 전체 보기</a>
		<a class="more under" href={to('faq/')}>자주 묻는 질문</a>
	</div>
</section>

<style>
	.who {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		gap: clamp(16px, 3vw, 48px);
		align-items: baseline;
	}
	.who p {
		color: var(--paper-ink-2);
		max-width: var(--measure);
	}
	.who .big {
		font-size: clamp(18px, 1.5vw, 21px);
		color: var(--paper-ink);
		line-height: 1.6;
		margin-bottom: 12px;
	}
	.steps {
		list-style: none;
		margin: clamp(32px, 4vw, 48px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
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
		font-size: 20px;
	}
	.steps p {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	.list {
		margin-top: clamp(24px, 3vw, 36px);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}
	@media (max-width: 1100px) {
		.steps {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 860px) {
		.who {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 560px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
