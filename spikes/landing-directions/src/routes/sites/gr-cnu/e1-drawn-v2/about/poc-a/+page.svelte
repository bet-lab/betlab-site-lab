<script lang="ts">
	// 사업단 소개: the aim stands large on the dark wall beside the dusk window, the first thing on the
	// page; below it the page reads as one column — what the programme does, the two majors it joins,
	// the four teams that run it — each part named in the margin on its left.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import Pencil from '#lib/gr-cnu/e1-drawn-v2/poc/about/Pencil.svelte';
	import { bind, sentences } from '#lib/gr-cnu/e1-drawn-v2/poc/about/copy.js';
	import { INTRO } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={INTRO.lead} />
</svelte:head>

<div class="stand">
	<img src={walk('d/k0d.webp')} alt={REVEAL.alt} decoding="async" fetchpriority="high" />
	<div class="words">
		<h1>사업단 소개</h1>
		<p class="motto"><Lines lines={REVEAL.title} /></p>
		<Pencil />
		<p class="lead">{#each sentences(INTRO.lead) as s, i (i)}<span class="s">{s}</span>{' '}{/each}</p>
	</div>
</div>

<div class="body tabs"><PartTabs /></div>

<div class="body read">
	<section aria-labelledby="does-head">
		<h2 id="does-head">하는 일</h2>
		<ol class="does">
			{#each INTRO.does as d, i (d.head)}
				<li>
					<span class="n num" aria-hidden="true">{i + 1}</span>
					<h3>{d.head}</h3>
					<p>{bind(d.line)}</p>
				</li>
			{/each}
		</ol>
	</section>

	<section aria-labelledby="majors-head">
		<h2 id="majors-head">{INTRO.majorsHead}</h2>
		<div>
			<p class="say">{INTRO.majorsLead}</p>
			<dl class="rows">
				{#each INTRO.majors as m (m.name)}
					<div>
						<dt>{m.name}</dt>
						<dd>{m.line}</dd>
					</div>
				{/each}
			</dl>
		</div>
	</section>

	<section aria-labelledby="teams-head">
		<h2 id="teams-head">{INTRO.teamsHead}</h2>
		<div>
			<p class="say">{INTRO.teamsLead}</p>
			<dl class="rows">
				{#each INTRO.teams as t (t.name)}
					<div>
						<dt>{t.name}</dt>
						<dd>{t.line}</dd>
					</div>
				{/each}
			</dl>
		</div>
	</section>
</div>

<style>
	/* the dusk window across the whole width; its dark wall on the left holds the words */
	.stand {
		position: relative;
		display: flex;
		align-items: flex-end;
		min-height: clamp(600px, 90vh, 880px);
		padding-top: var(--head-h);
		box-sizing: border-box;
		background: var(--ground);
		color: var(--ink);
		overflow: hidden;
	}
	.stand img {
		position: absolute;
		inset: var(--head-h) 0 0 0;
		width: 100%;
		height: calc(100% - var(--head-h));
		object-fit: cover;
		object-position: 58% 50%;
		filter: saturate(0.9) brightness(0.94);
	}
	.stand::after {
		content: '';
		position: absolute;
		inset: 0;
		background:
			linear-gradient(90deg, rgb(11 20 32 / 0.9) 0%, rgb(11 20 32 / 0.62) 24%, rgb(11 20 32 / 0) 46%),
			linear-gradient(0deg, rgb(11 20 32 / 0.55) 0%, rgb(11 20 32 / 0) 34%);
		pointer-events: none;
	}
	.words {
		position: relative;
		z-index: 1;
		box-sizing: border-box;
		width: 100%;
		max-width: var(--max);
		margin-inline: auto;
		padding: 0 var(--pad) clamp(56px, 9vh, 104px);
	}
	h1 {
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		color: var(--ink-2);
		margin-bottom: clamp(18px, 2.4vw, 28px);
	}
	.motto {
		font-size: var(--fs-hero);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
		text-shadow: 0 1px 18px rgb(0 0 0 / 0.35);
	}
	.words :global(.pa-pencil) {
		margin: 24px 0 24px;
	}
	.lead {
		color: var(--ink-2);
		max-width: 25em;
	}
	.s {
		display: block;
	}

	/* one column: each part's name stands in the margin on its left, over a pencil rule */
	.read {
		display: flex;
		flex-direction: column;
		gap: clamp(64px, 7vw, 104px);
	}
	section {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		gap: clamp(16px, 3vw, 48px);
		border-top: 1px solid var(--paper-ink-3);
		padding-top: 18px;
	}
	h2 {
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
		letter-spacing: 0;
		line-height: 1.5;
	}
	.does {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: clamp(32px, 3.6vw, 48px);
	}
	.does li {
		position: relative;
	}
	.n {
		position: absolute;
		left: -2.2em;
		top: 0.5em;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--lamp-deep);
	}
	.does h3 {
		font-size: var(--fs-head);
	}
	.does p {
		margin-top: 8px;
		color: var(--paper-ink-2);
		max-width: var(--measure);
	}
	.say {
		font-size: 20px;
		line-height: 1.55;
		letter-spacing: var(--ls-head);
		max-width: 30em;
	}
	.rows {
		margin: clamp(24px, 3vw, 36px) 0 0;
	}
	.rows div {
		display: grid;
		grid-template-columns: minmax(0, 13em) minmax(0, 1fr);
		gap: 6px 24px;
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.rows div:first-child {
		border-top: 1px solid var(--paper-rule);
	}
	dt {
		font-size: 17px;
		font-weight: var(--fw-item);
	}
	dd {
		color: var(--paper-ink-2);
	}
	@media (max-width: 860px) {
		section {
			grid-template-columns: minmax(0, 1fr);
		}
		.n {
			position: static;
			display: block;
			margin-bottom: 4px;
		}
		.rows div {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 720px) {
		.stand {
			min-height: min(88vh, 760px);
		}
		.stand img {
			object-position: 74% 50%;
		}
		.stand::after {
			background: linear-gradient(0deg, rgb(11 20 32 / 0.94) 0%, rgb(11 20 32 / 0.8) 38%, rgb(11 20 32 / 0) 70%);
		}
		.say {
			font-size: 18px;
		}
	}
</style>
