<script lang="ts">
	// 장학 제도 drawn as a stair in section: the three stages are its treads, each higher than the last,
	// the words of a stage standing on its tread, the mass under them hatched as a section is. The reward
	// for work shown outside stands on the same ground beside the stair, apart from it. Under them, how the
	// credits are counted, in three.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { SCHOLARSHIP } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	/** a short name over each of the three rules */
	const RULE_HEADS = ['셈하는 학점', '단계를 정하는 때', '금액과 기준'];
</script>

<svelte:head>
	<title>장학 제도 — {SITE.name}</title>
	<meta name="description" content={SCHOLARSHIP.lead} />
</svelte:head>

<PageHead title={SCHOLARSHIP.title} lead={SCHOLARSHIP.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="steps-head">
	<h2 class="rule-head" id="steps-head">{SCHOLARSHIP.stepsHead}</h2>
	<div class="site">
		<ol class="stair" style:--n={SCHOLARSHIP.steps.length}>
			{#each SCHOLARSHIP.steps as s, i (s.name)}
				<li style:--k={i + 1}>
					<p class="at"><span class="num">{s.name}</span> · {s.at}</p>
					<p class="line"><span class="tag" aria-hidden="true">{s.name} · {s.at}</span>{s.line}</p>
					<span class="mass" aria-hidden="true"><span class="nose"></span></span>
				</li>
			{/each}
		</ol>
		<aside class="bonus" aria-labelledby="bonus-head">
			<p class="aside-label">단계와 별도로</p>
			<h2 id="bonus-head">{SCHOLARSHIP.bonusHead}</h2>
			<p>{SCHOLARSHIP.bonusLine}</p>
			<ul aria-labelledby="bonus-head">
				{#each SCHOLARSHIP.bonus as b (b)}<li>{b}</li>{/each}
			</ul>
		</aside>
	</div>
</section>

<section class="body" aria-labelledby="rules-head">
	<h2 class="sec-title" id="rules-head">{SCHOLARSHIP.rulesHead}</h2>
	<ol class="rules">
		{#each SCHOLARSHIP.rules as r, i (r)}
			<li>
				<h3><span class="num">{i + 1}</span>{RULE_HEADS[i]}</h3>
				<p>{r}</p>
			</li>
		{/each}
	</ol>
	<p class="see">
		장학 단계의 학점으로 쌓이는 과목은 <a class="under" href={to('curriculum/courses/')}>교과목</a>에, 비교과 기준을 채우는 활동은
		<a class="under" href={to('curriculum/programs/')}>비교과 프로그램</a>에 있습니다.
	</p>
</section>

<style>
	.site {
		--rise: clamp(44px, 5.2vw, 76px);
		margin-top: clamp(40px, 5vw, 72px);
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(240px, 1fr);
		align-items: end;
		/* the ground both stand on */
		border-bottom: 1px solid var(--paper-ink);
	}

	/* ── the stair ─────────────────────────────────────────────────────────────────────────── */
	.stair {
		position: relative;
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: end;
	}
	/* the hatching of the cut mass, one piece under all three treads so its lines run on */
	.stair::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: calc(var(--rise) * 3);
		background: repeating-linear-gradient(135deg, transparent 0 8px, rgb(29 34 40 / 0.2) 8px 9px);
		clip-path: polygon(
			0 100%,
			0 66.667%,
			33.333% 66.667%,
			33.333% 33.333%,
			66.667% 33.333%,
			66.667% 0,
			100% 0,
			100% 100%
		);
		pointer-events: none;
	}
	.stair li {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.at {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
		padding-right: 24px;
	}
	.at .num {
		color: var(--lamp-deep);
	}
	.line {
		margin-top: 10px;
		padding: 0 28px 24px 0;
		color: var(--paper-ink-2);
		max-width: 22em;
	}
	.tag {
		display: none;
	}
	/* the tread, its nosing, and the riser up from the tread before */
	.mass {
		position: relative;
		display: block;
		height: calc(var(--rise) * var(--k));
		border-top: 1px solid var(--paper-ink);
	}
	.stair li:first-child .mass {
		border-left: 1px solid var(--paper-ink);
	}
	.stair li:last-child .mass {
		border-right: 1px solid var(--paper-ink);
	}
	.stair li + li .mass::before {
		content: '';
		position: absolute;
		left: 0;
		top: -1px;
		width: 1px;
		height: calc(var(--rise) + 1px);
		background: var(--paper-ink);
	}
	.nose {
		position: absolute;
		left: -6px;
		top: -7px;
		width: 13px;
		height: 13px;
		border-radius: 50%;
		border: 1px solid var(--lamp-deep);
		background: var(--paper);
		box-sizing: border-box;
	}
	.stair li:last-child .nose {
		background: var(--lamp-deep);
	}

	/* ── the reward beside it, on the same ground ──────────────────────────────────────────── */
	.bonus {
		margin-left: clamp(24px, 3vw, 48px);
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		border-bottom: 0;
		padding: clamp(24px, 2.4vw, 36px);
	}
	.aside-label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	.bonus h2 {
		margin-top: 6px;
		font-size: clamp(20px, 1.6vw, 23px);
		color: var(--paper-ink);
	}
	.bonus p:not(.aside-label) {
		margin-top: 12px;
		color: var(--paper-ink-2);
		font-size: 15px;
	}
	.bonus ul {
		list-style: none;
		margin: 18px 0 0;
		padding: 0;
		border-top: 1px solid var(--paper-rule);
	}
	.bonus li {
		padding: 9px 0;
		border-bottom: 1px solid var(--paper-rule);
		font-weight: var(--fw-ui);
	}
	.bonus li:last-child {
		border-bottom: 0;
	}

	/* ── how the credits are counted ───────────────────────────────────────────────────────── */
	.rules {
		list-style: none;
		margin: clamp(24px, 3vw, 40px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	.rules li {
		border-top: 1px solid var(--paper-ink-3);
		padding-top: 16px;
	}
	.rules h3 {
		display: flex;
		gap: 12px;
		font-size: 18px;
		font-weight: var(--fw-item);
		letter-spacing: -0.01em;
	}
	.rules h3 .num {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
		font-size: var(--fs-small);
		padding-top: 3px;
	}
	.rules p {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	.see {
		margin-top: clamp(32px, 3.4vw, 48px);
		color: var(--paper-ink-2);
	}

	@media (max-width: 1100px) {
		.site {
			grid-template-columns: minmax(0, 1fr);
			border-bottom: 0;
		}
		.stair {
			border-bottom: 1px solid var(--paper-ink);
		}
		.bonus {
			margin: clamp(40px, 6vw, 64px) 0 0;
			border-bottom: 1px solid var(--paper-rule);
		}
		.bonus li:last-child {
			border-bottom: 0;
		}
	}
	@media (max-width: 860px) {
		.rules {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	/* on a phone the stair is drawn small, each tread named on it, and the three lines follow below */
	@media (max-width: 720px) {
		.site {
			--rise: 30px;
		}
		.stair {
			grid-template-rows: auto auto auto auto;
			row-gap: 0;
		}
		.stair li {
			display: grid;
			grid-column: 1 / -1;
			grid-row: 1 / -1;
			grid-template-columns: subgrid;
			grid-template-rows: subgrid;
		}
		.at {
			grid-row: 1;
			align-self: end;
			margin-bottom: calc(var(--rise) * var(--k) + 10px);
			font-size: 13px;
			font-weight: var(--fw-ui);
			letter-spacing: 0;
			padding-right: 6px;
		}
		.mass {
			grid-row: 1;
			align-self: end;
			background: repeating-linear-gradient(135deg, transparent 0 6px, rgb(29 34 40 / 0.2) 6px 7px);
			border-bottom: 1px solid var(--paper-ink);
		}
		.stair li:nth-child(1) :is(.at, .mass) {
			grid-column: 1;
		}
		.stair li:nth-child(2) :is(.at, .mass) {
			grid-column: 2;
		}
		.stair li:nth-child(3) :is(.at, .mass) {
			grid-column: 3;
		}
		.line {
			grid-column: 1 / -1;
			margin: 0;
			padding: 18px 0 0;
			max-width: none;
		}
		.stair li:nth-child(1) .line {
			grid-row: 2;
			padding-top: 24px;
		}
		.stair li:nth-child(2) .line {
			grid-row: 3;
		}
		.stair li:nth-child(3) .line {
			grid-row: 4;
		}
		.tag {
			display: block;
			font-size: var(--fs-small);
			font-weight: var(--fw-ui);
			color: var(--lamp-deep);
			margin-bottom: 2px;
		}
		/* the lines below the stair stand under the ground, not on it: each tread hatches its own mass */
		.stair {
			border-bottom: 0;
		}
		.stair::before {
			display: none;
		}
	}
</style>
