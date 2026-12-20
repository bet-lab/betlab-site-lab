<script lang="ts">
	// 그린리모델링이란?, read by laying sheets over a picture: one old building and the five steps as
	// five sheets the visitor lays on it (the first study of the heat on the photograph, overlay), then
	// the buildings it is for and the works it does on sheets of tracing paper laid over one another,
	// then the landing's five buildings, the after laid over the before. The same two ways on close it.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import Compare from '#lib/gr-cnu/e1-drawn-v2/Compare.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Layers from '#lib/gr-cnu/e1-drawn-v2/poc/gr/Layers.svelte';
	import { GR } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>그린리모델링이란? — {SITE.name}</title>
	<meta name="description" content={GR.lead} />
</svelte:head>

<PageHead title={GR.title} lead={GR.lead} />
<div class="body tabs"><PartTabs /></div>

<Layers />

<section class="body who" aria-labelledby="who-head">
	<div class="lede">
		<h2 class="sec-title" id="who-head"><Lines lines={GR.whoTitle} /></h2>
		<p>{GR.whoLead}</p>
	</div>
	<div class="stack three">
		{#each GR.who as g (g.head)}
			<div class="leaf">
				<h3>{g.head}</h3>
				<ul>
					{#each g.items as it (it)}<li>{it}</li>{/each}
				</ul>
			</div>
		{/each}
	</div>
</section>

<section class="body works" aria-labelledby="works-head">
	<div class="lede">
		<h2 class="sec-title" id="works-head"><Lines lines={GR.worksTitle} /></h2>
	</div>
	<div class="stack two">
		{#each GR.works as g (g.head)}
			<div class="leaf">
				<h3>{g.head}</h3>
				<ul>
					{#each g.items as it (it)}<li>{it}</li>{/each}
				</ul>
			</div>
		{/each}
	</div>
</section>

<section class="body pairs" aria-labelledby="pairs-head">
	<div class="lede">
		<h2 class="sec-title" id="pairs-head"><Lines lines={GR.pairsTitle} /></h2>
		<p>다섯 곳 중 한 곳을 골라 보세요. 사진이나 손잡이를 오른쪽으로 밀수록 고친 뒤의 모습이 넓어집니다.</p>
	</div>
	<Compare />
</section>

<nav class="body ways" aria-label="이어서 보기">
	<a class="way" href={to('curriculum/')}><span class="k">교육과정</span><span class="l">이 일을 어떻게 배우는지</span></a>
	<a class="way" href={to('activity/')}><span class="k">활동 사진</span><span class="l">한 학기 동안 건물을 들여다본 날들</span></a>
</nav>

<style>
	.lede {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(24px, 4vw, 80px);
		align-items: baseline;
		margin-bottom: clamp(36px, 4vw, 56px);
	}
	.lede p {
		color: var(--paper-ink-2);
		max-width: 34em;
	}
	/* sheets of tracing paper laid over one another: each a little lower than the one before, their
	   edges overlapping, the paper doubling where they meet */
	.stack {
		display: grid;
		align-items: start;
	}
	.stack.three {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.stack.two {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.leaf {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(24px, 2.6vw, 40px) clamp(28px, 3vw, 48px) clamp(28px, 3vw, 44px);
	}
	.leaf + .leaf {
		margin-left: -28px;
	}
	.leaf:nth-child(2) {
		margin-top: 36px;
		padding-left: calc(clamp(28px, 3vw, 48px) + 28px);
	}
	.leaf:nth-child(3) {
		margin-top: 72px;
		padding-left: calc(clamp(28px, 3vw, 48px) + 28px);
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
	li {
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
		font-size: 17px;
		font-weight: var(--fw-ui);
	}
	li:last-child {
		border-bottom: 0;
		padding-bottom: 0;
	}
	.works,
	.pairs {
		padding-top: 0;
	}
	.ways {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
		padding-top: 0;
	}
	.way {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 28px 0 32px;
		border-top: 1px solid var(--paper-ink);
		text-decoration: none;
	}
	.way .k {
		font-size: var(--fs-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.way .l {
		color: var(--paper-ink-3);
		font-size: var(--fs-small);
	}
	.way:hover .k {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		text-decoration-color: var(--lamp-deep);
	}
	@media (max-width: 860px) {
		.lede,
		.ways {
			grid-template-columns: minmax(0, 1fr);
		}
		.lede {
			gap: 12px;
		}
		.stack.three,
		.stack.two {
			grid-template-columns: minmax(0, 1fr);
		}
		.leaf + .leaf {
			margin-left: 0;
			margin-top: -20px;
		}
		.leaf:nth-child(2),
		.leaf:nth-child(3) {
			padding-left: clamp(28px, 3vw, 48px);
			padding-top: calc(clamp(24px, 2.6vw, 40px) + 20px);
		}
		.leaf:nth-child(2) {
			margin-left: 18px;
		}
		.leaf:nth-child(3) {
			margin-left: 36px;
		}
	}
</style>
