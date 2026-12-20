<script lang="ts">
	// 교육과정: how the course goes (four steps on one pencil line), what it is made of (the classes
	// and what happens outside them), and where each term's subjects are announced.
	import Flow from '#lib/gr-cnu/e1-drawn-v2/Flow.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { CURRICULUM } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>교육과정 — {SITE.name}</title>
	<meta name="description" content={CURRICULUM.lead} />
</svelte:head>

<PageHead
	title={CURRICULUM.title}
	lead={CURRICULUM.lead}
	picture={{
		src: walk('d/k0.webp'),
		alt: '새벽 남색 하늘의 설계실 창. 창에 테이프로 붙인 트레이싱지 너머로 언덕 동네가 비치고, 책상 위 주황 스탠드 하나가 켜져 있다.',
		pos: '72% 50%'
	}}
/>

<section class="body" aria-labelledby="flow-head">
	<h2 class="sec-title" id="flow-head">{CURRICULUM.flowTitle}</h2>
	<div class="flow"><Flow /></div>
</section>

<section class="body parts" aria-labelledby="parts-head">
	<h2 class="sec-title" id="parts-head">{CURRICULUM.partsTitle}</h2>
	<div class="cols">
		{#each CURRICULUM.parts as part (part.head)}
			<div>
				<h3 class="rule-head">{part.head}</h3>
				<p class="line">{part.line}</p>
				<ul>
					{#each part.items as it (it)}<li>{it}</li>{/each}
				</ul>
			</div>
		{/each}
	</div>
</section>

<section class="body courses" aria-labelledby="courses-head">
	<div class="sheet">
		<h2 class="sec-title" id="courses-head">{CURRICULUM.courses.head}</h2>
		<p>{CURRICULUM.courses.line}</p>
		<a class="more under" href={to(CURRICULUM.courses.link.path)}>{CURRICULUM.courses.link.label}</a>
	</div>
</section>

<style>
	.flow {
		margin-top: clamp(40px, 5vw, 64px);
	}
	.parts {
		padding-top: 0;
	}
	.cols {
		margin-top: clamp(32px, 4vw, 48px);
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 64px);
	}
	.line {
		margin-top: 16px;
		color: var(--paper-ink-2);
	}
	ul {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
	}
	li {
		padding: 12px 0;
		border-bottom: 1px solid var(--paper-rule);
		font-size: 17px;
		font-weight: var(--fw-ui);
	}
	.courses {
		padding-top: 0;
	}
	/* a sheet of tracing paper laid on the page: a lighter sheet, an even pencil edge */
	.sheet {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(28px, 4vw, 48px);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}
	.sheet p {
		color: var(--paper-ink-2);
	}
	@media (max-width: 860px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
