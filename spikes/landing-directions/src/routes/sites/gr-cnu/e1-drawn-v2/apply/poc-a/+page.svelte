<script lang="ts">
	// 모집 안내, the four steps of selection as stops on one pencil line drawn across the dusk head, the
	// way the landing draws over its pictures: the names above and below the line by turns. Who may apply
	// and the open calls lie on the paper under it.
	import NoticeList from '#lib/gr-cnu/e1-drawn-v2/NoticeList.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { NOTICES } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { RECRUIT } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import Head from '#lib/gr-cnu/e1-drawn-v2/poc/apply/Head.svelte';
	import { hand } from '#lib/gr-cnu/e1-drawn-v2/poc/apply/draw.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';

	const calls = NOTICES.filter((n) => n.kind === '모집');
	/** one stretch of the line for each stop, each trembling its own way; they meet on the middle */
	const across = RECRUIT.steps.map((_, i) => hand(0, 7, 400, 7, i * 5 + 2, 2.4, 4));
	const down = RECRUIT.steps.map((_, i) => hand(7, 0, 7, 400, i * 7 + 3, 2.2, 4));
	/** once a piece is drawn its animation is let go, so the drawn line is all that is left of it */
	let drawn = $state(RECRUIT.steps.map(() => false));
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

<Head title={RECRUIT.title} lead={RECRUIT.lead}>
	{#snippet under()}
		<section class="route" aria-labelledby="route-head">
			<h2 class="route-head" id="route-head">{RECRUIT.stepsHead}</h2>
			<ol>
				{#each RECRUIT.steps as s, i (s.name)}
					<li class:below={i % 2 === 1} class:last={i === RECRUIT.steps.length - 1} style:--i={i}>
						<div class="txt">
							<span class="n num">{i + 1}</span>
							<h3>{s.name}</h3>
							<p>{s.line}</p>
						</div>
						<span class="stop" aria-hidden="true"></span>
						<span class="seg across" class:drawn={drawn[i]} onanimationend={() => (drawn[i] = true)} aria-hidden="true">
							<svg viewBox="0 0 400 14" preserveAspectRatio="none"><path d={across[i]} /></svg>
						</span>
						<span class="seg down" class:drawn={drawn[i]} onanimationend={() => (drawn[i] = true)} aria-hidden="true">
							<svg viewBox="0 0 14 400" preserveAspectRatio="none"><path d={down[i]} /></svg>
						</span>
					</li>
				{/each}
			</ol>
		</section>
	{/snippet}
</Head>

<div class="body tabs"><PartTabs /></div>

<div class="body pair">
	<section class="who" aria-labelledby="who-head">
		<h2 class="label" id="who-head">{RECRUIT.whoHead}</h2>
		<div class="rule">
			<p class="big"><Lines lines={who} /></p>
			<p class="small">{RECRUIT.whoMore}</p>
		</div>
	</section>
	<section aria-labelledby="calls-head">
		<h2 class="label" id="calls-head">{RECRUIT.noticesHead}</h2>
		<NoticeList items={calls} kind="모집" />
		<div class="links">
			<a class="more under" href={to('news/notices/?kind=모집')}>모집 공지 전체 보기</a>
			<a class="more under" href={to('faq/')}>자주 묻는 질문</a>
		</div>
	</section>
</div>

<style>
	/* ── the line of stops on the dusk ground ─────────────────────────────────────────────── */
	.route {
		border-top: 1px solid var(--rule);
		padding-top: clamp(20px, 2.4vw, 32px);
	}
	.route-head {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--ink-3);
		letter-spacing: 0;
		line-height: 1.5;
	}
	ol {
		list-style: none;
		margin: clamp(12px, 2vw, 28px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		/* the words above the line, the line, the words below it */
		grid-template-rows: auto 14px auto;
	}
	li {
		position: relative;
		grid-row: 1 / span 3;
		display: grid;
		grid-template-rows: subgrid;
		min-width: 0;
	}
	.txt {
		grid-row: 1;
		align-self: end;
		/* the words may reach over the next stop's empty side of the line */
		width: 150%;
		max-width: 26em;
		padding: 0 24px 22px 0;
		box-sizing: border-box;
		opacity: 0;
		animation: show 600ms ease forwards;
		animation-delay: calc(700ms + var(--i) * 380ms);
	}
	li.below .txt {
		grid-row: 3;
		align-self: start;
		padding: 22px 24px 0 0;
	}
	li.last .txt {
		width: 100%;
	}
	.n {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--glow);
	}
	h3 {
		margin-top: 4px;
		font-size: clamp(18px, 1.45vw, 21px);
		color: var(--ink);
	}
	.txt p {
		margin-top: 8px;
		font-size: 15px;
		color: var(--ink-2);
	}
	.stop {
		grid-row: 2;
		position: relative;
		z-index: 1;
		align-self: center;
		width: 13px;
		height: 13px;
		border-radius: 50%;
		border: 1.3px solid var(--glow);
		background: var(--ground);
		box-sizing: border-box;
		opacity: 0;
		animation: show 300ms ease forwards;
		animation-delay: calc(500ms + var(--i) * 380ms);
	}
	li.last .stop {
		background: var(--glow);
	}
	.seg {
		overflow: visible;
		pointer-events: none;
		animation-duration: 420ms;
		animation-timing-function: linear;
		animation-fill-mode: backwards;
		animation-delay: calc(500ms + var(--i) * 380ms);
	}
	/* from this stop's middle to the next one's: the pieces meet end to end */
	.seg.across {
		position: relative;
		width: 100%;
		height: 14px;
		margin-left: 6px;
	}
	.seg.down {
		display: none;
		position: absolute;
	}
	.seg svg {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.seg path {
		fill: none;
		stroke: var(--glow);
		stroke-width: 1.3;
		stroke-linecap: round;
	}
	/* each piece grows out of its stop. The drawn state is the resting style and the animation only holds
	   the folded state until its turn, so nothing depends on a kept end state */
	.seg.across {
		transform-origin: 0 50%;
		animation-name: draw-across;
	}
	.seg.down {
		transform-origin: 50% 0;
		animation-name: draw-down;
	}
	/* the stop sits on the line: both in the middle row, the stop over the line's start */
	.stop,
	.seg.across {
		grid-column: 1;
		grid-row: 2;
	}
	/* the line ends at the last stop */
	li.last .seg.across {
		visibility: hidden;
	}
	.seg.drawn {
		animation: none;
	}
	@keyframes draw-across {
		from {
			transform: scaleX(0);
		}
	}
	@keyframes draw-down {
		from {
			transform: scaleY(0);
		}
	}
	@keyframes show {
		to {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.txt,
		.stop {
			animation: none;
			opacity: 1;
		}
		.seg.across,
		.seg.down {
			animation: none;
		}
	}

	/* ── the paper ────────────────────────────────────────────────────────────────────────── */
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(32px, 5vw, 96px);
		align-items: start;
	}
	.label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		line-height: 1.5;
		margin-bottom: 14px;
	}
	/* both columns start on the same pencil rule under their names */
	.rule {
		border-top: 1px solid var(--paper-ink-3);
		padding-top: clamp(18px, 1.75vw, 26px);
	}
	.big {
		font-size: clamp(18px, 1.5vw, 21px);
		line-height: 1.6;
		color: var(--paper-ink);
	}
	.small {
		margin-top: 14px;
		color: var(--paper-ink-2);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		column-gap: 28px;
	}

	@media (max-width: 860px) {
		.pair {
			grid-template-columns: minmax(0, 1fr);
		}
		/* the line turns down the left edge, the stops on it, the words beside each */
		ol {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: none;
		}
		li {
			grid-row: auto;
			grid-template-rows: none;
			grid-template-columns: 13px minmax(0, 1fr);
			column-gap: 20px;
		}
		.txt,
		li.below .txt,
		li.last .txt {
			grid-row: 1;
			grid-column: 2;
			width: auto;
			padding: 0 0 32px;
			align-self: start;
		}
		.stop {
			grid-row: 1;
			grid-column: 1;
			align-self: start;
			margin-top: 4px;
		}
		.seg.across {
			display: none;
		}
		.seg.down {
			display: block;
			left: 0;
			top: 10px;
			width: 13px;
			height: calc(100% - 4px);
		}
		li.last .seg.down {
			display: none;
		}
	}
</style>
