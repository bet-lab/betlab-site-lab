<script lang="ts">
	// 그린리모델링이란?, read as a set of drawings: the five steps along one drawing of the building
	// (the first study's, drawn again in this site's pencil), then the buildings it is for and the works
	// it does as two schedules, then the landing's five buildings, before and after, as a schedule of
	// pictures. The page ends on the same two ways on.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import ReadDrawing from '#lib/gr-cnu/e1-drawn-v2/poc/gr/ReadDrawing.svelte';
	import { GR } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SCENES } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import { SITE, to, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const pic = (i: number, when: 'b' | 'a', dir: 'd' | 'p') => walk(`${dir}/h${i + 1}${when}.webp`);
	const two = (n: number) => String(n).padStart(2, '0');
</script>

<svelte:head>
	<title>그린리모델링이란? — {SITE.name}</title>
	<meta name="description" content={GR.lead} />
</svelte:head>

<PageHead title={GR.title} lead={GR.lead} />
<div class="body tabs"><PartTabs /></div>

<ReadDrawing />

<section class="body who" aria-labelledby="who-head">
	<div class="lede">
		<h2 class="sec-title" id="who-head"><Lines lines={GR.whoTitle} /></h2>
		<p>{GR.whoLead}</p>
	</div>
	<table class="schedule">
		<tbody>
			{#each GR.who as g (g.head)}
				<tr>
					<th scope="row">{g.head}</th>
					<td>
						<ul>
							{#each g.items as it (it)}<li>{it}</li>{/each}
						</ul>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</section>

<section class="body works" aria-labelledby="works-head">
	<div class="lede">
		<h2 class="sec-title" id="works-head"><Lines lines={GR.worksTitle} /></h2>
	</div>
	<div class="sheets">
		{#each GR.works as g, gi (g.head)}
			<table class="schedule list">
				<caption class="rule-head">{g.head}</caption>
				<tbody>
					{#each g.items as it, i (it)}
						<tr>
							<th scope="row" class="num">{gi + 1}.{two(i + 1)}</th>
							<td>{it}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/each}
	</div>
</section>

<section class="body pairs" aria-labelledby="pairs-head">
	<div class="lede">
		<h2 class="sec-title" id="pairs-head"><Lines lines={GR.pairsTitle} /></h2>
		<p>다섯 건물의 고치기 전과 고친 뒤를 같은 자리에서 나란히 놓았습니다.</p>
	</div>
	<div class="plates" role="list">
		<div class="plate head" aria-hidden="true">
			<span></span>
			<span>고치기 전</span>
			<span>고친 뒤</span>
			<span>무엇을 바꾸었나</span>
		</div>
		{#each SCENES as b, i (b.building)}
			<div class="plate" role="listitem">
				<h3><span class="num">{i + 1}</span>{b.building}</h3>
				<figure>
					<img class="wide" src={pic(i, 'b', 'd')} alt={b.alt} loading="lazy" decoding="async" width="2560" height="1440" />
					<img class="tall" src={pic(i, 'b', 'p')} alt={b.alt} loading="lazy" decoding="async" width="1080" height="1350" />
					<figcaption>고치기 전</figcaption>
				</figure>
				<figure>
					<img class="wide" src={pic(i, 'a', 'd')} alt={b.altAfter} loading="lazy" decoding="async" width="2560" height="1440" />
					<img class="tall" src={pic(i, 'a', 'p')} alt={b.altAfter} loading="lazy" decoding="async" width="1080" height="1350" />
					<figcaption>고친 뒤</figcaption>
				</figure>
				<p>{#each b.change.p as l, k (k)}<span class="ln">{l}</span>{/each}</p>
			</div>
		{/each}
	</div>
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
		margin-bottom: clamp(28px, 3.4vw, 48px);
	}
	.lede p {
		color: var(--paper-ink-2);
		max-width: 34em;
	}
	/* a schedule as on a drawing: a pencil rule over it, thin rules between its rows */
	.schedule {
		width: 100%;
		border-collapse: collapse;
		border-top: 1px solid var(--paper-ink);
	}
	.schedule th,
	.schedule td {
		text-align: left;
		vertical-align: baseline;
		padding: 18px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.who th {
		width: calc(5 / 12 * 100%);
		padding-right: clamp(24px, 4vw, 80px);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	.who ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 4px 0;
		font-size: 17px;
		font-weight: var(--fw-ui);
	}
	.who li:not(:last-child)::after {
		content: '';
		display: inline-block;
		width: 1px;
		height: 0.9em;
		margin: 0 16px;
		background: var(--paper-rule);
		vertical-align: -0.1em;
	}
	.works {
		padding-top: 0;
	}
	.sheets {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
		align-items: start;
	}
	.list {
		border-top: 0;
	}
	.list caption {
		text-align: left;
		caption-side: top;
		border-bottom-color: var(--paper-ink);
	}
	.list th {
		width: 3.6em;
		font-size: var(--fs-tiny);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		padding-block: 14px;
	}
	.list td {
		font-size: 17px;
		font-weight: var(--fw-ui);
		padding-block: 12px;
	}
	.pairs {
		padding-top: 0;
	}
	.plates {
		border-top: 1px solid var(--paper-ink);
	}
	.plate {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) minmax(0, 3fr) minmax(0, 4fr);
		gap: clamp(16px, 2vw, 32px);
		align-items: start;
		padding: 20px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.plate.head {
		padding: 10px 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	.plate h3 {
		display: flex;
		gap: 12px;
		font-size: 20px;
	}
	.plate h3 .num {
		font-size: var(--fs-small);
		color: var(--paper-ink-3);
		padding-top: 0.25em;
	}
	figure {
		margin: 0;
	}
	figure img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
		object-fit: cover;
		background: var(--paper-rule);
	}
	.tall {
		display: none;
	}
	figcaption {
		display: none;
		margin-top: 6px;
		font-size: var(--fs-tiny);
		color: var(--paper-ink-3);
	}
	.plate p {
		color: var(--paper-ink-2);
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
		.sheets,
		.ways {
			grid-template-columns: minmax(0, 1fr);
		}
		.lede {
			gap: 12px;
		}
		.who tr {
			display: block;
			padding: 16px 0;
			border-bottom: 1px solid var(--paper-rule);
		}
		.who th,
		.who td {
			display: block;
			width: auto;
			padding: 0;
			border: 0;
		}
		.who th {
			margin-bottom: 8px;
		}
		.plate {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 12px;
		}
		.plate.head {
			display: none;
		}
		.plate h3,
		.plate p {
			grid-column: 1 / -1;
		}
		.wide {
			display: none;
		}
		.tall {
			display: block;
		}
		figure img {
			aspect-ratio: 4 / 5;
		}
		figcaption {
			display: block;
		}
	}
</style>
