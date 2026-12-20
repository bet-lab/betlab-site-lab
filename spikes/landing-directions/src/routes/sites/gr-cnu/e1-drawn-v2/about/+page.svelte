<script lang="ts">
	// 사업단 소개: the programme's aim in its own words (the line the landing ends on) and what it does in
	// three short lines, the two majors it joins, and the four teams that run it.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { INTRO } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={INTRO.lead} />
</svelte:head>

<PageHead title={INTRO.title} lead={INTRO.lead} picture={{ src: walk('d/k0d.webp'), alt: REVEAL.alt, pos: '70% 50%' }} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="aim-head">
	<h2 class="rule-head" id="aim-head">{INTRO.aimHead}</h2>
	<p class="motto"><Lines lines={REVEAL.title} /></p>
	<ol class="does">
		{#each INTRO.does as d, i (d.head)}
			<li>
				<span class="n num">{i + 1}</span>
				<h3>{d.head}</h3>
				<p>{d.line}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="body" aria-labelledby="majors-head">
	<div class="intro">
		<h2 class="sec-title" id="majors-head">{INTRO.majorsHead}</h2>
		<p>{INTRO.majorsLead}</p>
	</div>
	<ul class="majors">
		{#each INTRO.majors as m (m.name)}
			<li>
				<span class="side">{m.side}</span>
				<h3>{m.name}</h3>
				<p>{m.line}</p>
			</li>
		{/each}
	</ul>
</section>

<section class="body" aria-labelledby="teams-head">
	<div class="intro">
		<h2 class="sec-title" id="teams-head">{INTRO.teamsHead}</h2>
		<p>{INTRO.teamsLead}</p>
	</div>
	<ul class="teams">
		{#each INTRO.teams as t (t.name)}
			<li>
				<h3>{t.name}</h3>
				<p>{t.line}</p>
			</li>
		{/each}
	</ul>
</section>

<style>
	.motto {
		margin-top: clamp(32px, 4vw, 48px);
		font-size: var(--fs-reveal);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	.does {
		list-style: none;
		margin: clamp(48px, 6vw, 80px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	.does li {
		border-top: 1px solid var(--paper-ink);
		padding-top: 20px;
	}
	.n,
	.side {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	h3 {
		margin-top: 8px;
		font-size: 20px;
	}
	li p {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	/* a section's name and its one line, side by side on a wide screen */
	.intro {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		gap: clamp(16px, 3vw, 48px);
		align-items: baseline;
	}
	.intro p {
		color: var(--paper-ink-2);
		max-width: var(--measure);
	}
	.majors,
	.teams {
		list-style: none;
		margin: clamp(32px, 4vw, 48px) 0 0;
		padding: 0;
		display: grid;
		gap: clamp(24px, 3vw, 48px);
	}
	.majors {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.teams {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.majors li,
	.teams li {
		border-top: 1px solid var(--paper-ink-3);
		padding-top: 20px;
	}
	.majors h3 {
		font-size: var(--fs-head);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
	}
	.teams h3 {
		margin-top: 0;
		font-size: 18px;
	}
	@media (max-width: 1100px) {
		.teams {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 860px) {
		.does,
		.majors,
		.intro {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 560px) {
		.teams {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
