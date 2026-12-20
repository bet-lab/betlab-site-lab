<script lang="ts">
	// 장학 제도 as three sheets of tracing paper laid one over another: each stage a sheet that slides up
	// over the last and stays, its name showing at the top edge, so the three end in a stack. On each
	// sheet what a stage counts is written again, the earlier stages' part faint as if seen through the
	// paper and the stage's own part in pencil.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SCHOLARSHIP } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, own } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const layers = POSTS.find((p) => p.id === 'a04')!;
	/** what each stage adds to what is counted, read from its line */
	const ADDS = [['관련 교과의 학점'], ['심화 교과의 학점'], ['심화 코어의 이수', '비교과 기준']];
	const upto = (i: number) => ADDS.slice(0, i + 1).flatMap((items, at) => items.map((text) => ({ text, mine: at === i })));
</script>

<svelte:head>
	<title>장학 제도 — {SITE.name}</title>
	<meta name="description" content={SCHOLARSHIP.lead} />
</svelte:head>

<PageHead title={SCHOLARSHIP.title} lead={SCHOLARSHIP.lead} picture={{ src: own(layers.photo), alt: layers.alt, pos: '50% 58%' }} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="steps-head">
	<h2 class="rule-head" id="steps-head">{SCHOLARSHIP.stepsHead}</h2>
	<ol class="sheets">
		{#each SCHOLARSHIP.steps as s, i (s.name)}
			<li class="leaf" style:--i={i}>
				<p class="edge"><span class="num">{s.name}</span><span class="at">{s.at}</span></p>
				<div class="inside">
					<p class="line">{s.line}</p>
					<div class="count">
						<p class="label">이 단계까지 셈하는 것</p>
						<ul>
							{#each upto(i) as item (item.text)}
								<li class:mine={item.mine}>{item.text}</li>
							{/each}
						</ul>
					</div>
				</div>
			</li>
		{/each}
	</ol>
</section>

<section class="body after" aria-label="인정과 장려">
	<div>
		<h2 class="sec-title" id="rules-head">{SCHOLARSHIP.rulesHead}</h2>
		<ol class="rules" aria-labelledby="rules-head">
			{#each SCHOLARSHIP.rules as r, i (r)}
				<li><span class="num">{i + 1}</span><p>{r}</p></li>
			{/each}
		</ol>
	</div>
	<div class="bonus">
		<h2 class="sec-title" id="bonus-head">{SCHOLARSHIP.bonusHead}</h2>
		<p>{SCHOLARSHIP.bonusLine}</p>
		<ul aria-labelledby="bonus-head">
			{#each SCHOLARSHIP.bonus as b (b)}<li>{b}</li>{/each}
		</ul>
	</div>
</section>

<style>
	/* ── the sheets: each slides over the one before and stays, its edge showing ───────────── */
	.sheets {
		--edge: 60px;
		list-style: none;
		margin: clamp(32px, 4vw, 56px) 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: clamp(28px, 3vw, 44px);
	}
	.leaf {
		position: sticky;
		top: calc(var(--head-h) + 20px + var(--i) * var(--edge));
		/* laid by hand, each a little to the right of the last */
		margin-left: calc(var(--i) * clamp(12px, 2.4vw, 40px));
		min-height: clamp(220px, 17vw, 260px);
		box-sizing: border-box;
		background: rgb(246 245 241 / 0.9);
		-webkit-backdrop-filter: blur(2.5px);
		backdrop-filter: blur(2.5px);
		border: 1px solid var(--paper-rule);
		border-top-color: var(--paper-ink-3);
	}
	.edge {
		display: flex;
		align-items: baseline;
		gap: 14px;
		height: var(--edge);
		box-sizing: border-box;
		padding: 16px clamp(24px, 3vw, 44px) 0;
		font-size: 19px;
		letter-spacing: var(--ls-head);
	}
	.edge .num {
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.edge .at {
		color: var(--paper-ink);
	}
	.inside {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(24px, 4vw, 72px);
		padding: clamp(16px, 2vw, 28px) clamp(24px, 3vw, 44px) clamp(28px, 3vw, 44px);
	}
	.line {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
		color: var(--paper-ink);
		max-width: 17em;
	}
	.label {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		padding-bottom: 10px;
		border-bottom: 1px solid var(--paper-rule);
	}
	.count ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.count li {
		display: flex;
		align-items: baseline;
		gap: 12px;
		padding: 10px 0;
		border-bottom: 1px solid var(--paper-rule);
		/* the earlier stages' part, seen faintly through the sheet */
		color: rgb(29 34 40 / 0.36);
	}
	.count li::before {
		content: '';
		flex: none;
		width: 9px;
		height: 1px;
		background: currentColor;
		transform: translateY(-4px);
	}
	.count li.mine {
		color: var(--paper-ink);
		font-weight: var(--fw-ui);
	}
	.count li.mine::before {
		background: var(--lamp-deep);
		height: 2px;
	}

	/* ── how they are counted, and the reward apart ────────────────────────────────────────── */
	.after {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(32px, 5vw, 96px);
		align-items: start;
	}
	.rules {
		list-style: none;
		margin: 20px 0 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	.rules li {
		display: grid;
		grid-template-columns: 36px minmax(0, 1fr);
		align-items: baseline;
		padding: 15px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.rules .num {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.rules p {
		color: var(--paper-ink-2);
	}
	.bonus p {
		margin-top: 14px;
		color: var(--paper-ink-2);
	}
	.bonus ul {
		list-style: none;
		margin: 22px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		border-top: 1px solid var(--paper-ink-3);
	}
	.bonus li {
		padding: 14px 0;
		border-bottom: 1px solid var(--paper-rule);
		font-weight: var(--fw-ui);
	}
	.bonus li:nth-child(odd) {
		padding-right: 16px;
		border-right: 1px solid var(--paper-rule);
	}
	.bonus li:nth-child(even) {
		padding-left: 20px;
	}

	@media (max-width: 860px) {
		.inside,
		.after {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 720px) {
		.sheets {
			--edge: 52px;
		}
		.leaf {
			top: calc(var(--head-h) + 12px + var(--i) * var(--edge));
			min-height: 0;
		}
		.edge {
			padding-top: 14px;
			font-size: 17px;
		}
		.line {
			font-size: 20px;
		}
	}
</style>
