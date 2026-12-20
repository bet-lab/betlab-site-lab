<script lang="ts">
	// 장학 제도: the grants follow the stages a student has passed, drawn as three marks on one pencil
	// line; how the credits are counted and who decides; and the separate reward for work shown outside.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { SCHOLARSHIP } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>장학 제도 — {SITE.name}</title>
	<meta name="description" content={SCHOLARSHIP.lead} />
</svelte:head>

<PageHead title={SCHOLARSHIP.title} lead={SCHOLARSHIP.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="steps-head">
	<h2 class="rule-head" id="steps-head">{SCHOLARSHIP.stepsHead}</h2>
	<ol class="steps">
		{#each SCHOLARSHIP.steps as s (s.name)}
			<li>
				<span class="mark" aria-hidden="true"></span>
				<p class="at"><span class="num">{s.name}</span> · {s.at}</p>
				<p class="line">{s.line}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="body two" aria-label="인정과 장려">
	<div>
		<h2 class="sec-title" id="rules-head">{SCHOLARSHIP.rulesHead}</h2>
		<ul class="rules" aria-labelledby="rules-head">
			{#each SCHOLARSHIP.rules as r (r)}<li>{r}</li>{/each}
		</ul>
	</div>
	<div class="sheet">
		<h2 class="sec-title" id="bonus-head">{SCHOLARSHIP.bonusHead}</h2>
		<p>{SCHOLARSHIP.bonusLine}</p>
		<ul class="bonus" aria-labelledby="bonus-head">
			{#each SCHOLARSHIP.bonus as b (b)}<li>{b}</li>{/each}
		</ul>
	</div>
</section>

<style>
	/* the three stages as marks on one pencil line that runs across the page */
	.steps {
		position: relative;
		list-style: none;
		margin: clamp(40px, 5vw, 64px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	.steps::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 6px;
		height: 1px;
		background: var(--paper-ink);
	}
	.steps li {
		position: relative;
		padding-top: 34px;
	}
	.mark {
		position: absolute;
		left: 0;
		top: 0;
		width: 13px;
		height: 13px;
		border-radius: 50%;
		background: var(--paper);
		border: 1px solid var(--lamp-deep);
		box-sizing: border-box;
	}
	.steps li:last-child .mark {
		background: var(--lamp-deep);
	}
	.at {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.at .num {
		color: var(--lamp-deep);
	}
	.line {
		margin-top: 10px;
		color: var(--paper-ink-2);
		max-width: 22em;
	}
	.two {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 64px);
		align-items: start;
	}
	.rules {
		list-style: none;
		margin: 20px 0 0;
		padding: 0;
		border-top: 1px solid var(--paper-ink-3);
	}
	.rules li {
		padding: 14px 0;
		border-bottom: 1px solid var(--paper-rule);
		color: var(--paper-ink-2);
	}
	.sheet {
		background: rgb(255 255 255 / 0.42);
		border: 1px solid var(--paper-rule);
		padding: clamp(28px, 4vw, 48px);
	}
	.sheet p {
		margin-top: 12px;
		color: var(--paper-ink-2);
	}
	.bonus {
		list-style: none;
		margin: 20px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 8px 28px;
	}
	.bonus li {
		font-size: 17px;
		font-weight: var(--fw-ui);
	}
	@media (max-width: 860px) {
		.steps,
		.two {
			grid-template-columns: minmax(0, 1fr);
		}
		/* the line turns down the left edge, the marks on it */
		.steps::before {
			left: 6px;
			right: auto;
			top: 0;
			bottom: 0;
			width: 1px;
			height: auto;
		}
		.steps li {
			padding: 0 0 0 36px;
		}
	}
</style>
