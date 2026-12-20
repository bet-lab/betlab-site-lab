<script lang="ts">
	// 함께하는 기관: the kinds of places outside the school the programme works with, and the ways it works
	// with them. The places are told by kind; no partner is named.
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PARTNERS } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, own } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const site = POSTS.find((p) => p.id === 'a10')!;
</script>

<svelte:head>
	<title>함께하는 기관 — {SITE.name}</title>
	<meta name="description" content={PARTNERS.lead} />
</svelte:head>

<PageHead title={PARTNERS.title} lead={PARTNERS.lead} picture={{ src: own(site.photo), alt: site.alt, pos: '50% 40%' }} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="kinds-head">
	<h2 class="rule-head" id="kinds-head">{PARTNERS.kindsHead}</h2>
	<ul class="kinds">
		{#each PARTNERS.kinds as k (k.name)}
			<li>
				<h3>{k.name}</h3>
				<p>{k.line}</p>
			</li>
		{/each}
	</ul>
</section>

<section class="body" aria-labelledby="ways-head">
	<h2 class="rule-head" id="ways-head">{PARTNERS.waysHead}</h2>
	<ol class="ways">
		{#each PARTNERS.ways as w, i (w.name)}
			<li>
				<span class="n num">{i + 1}</span>
				<h3>{w.name}</h3>
				<p>{w.line}</p>
			</li>
		{/each}
	</ol>
</section>

<style>
	.kinds {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.kinds li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		gap: clamp(12px, 3vw, 48px);
		align-items: baseline;
		padding: clamp(18px, 2vw, 26px) 0;
		border-bottom: 1px solid var(--paper-rule);
	}
	.kinds h3 {
		font-size: clamp(18px, 1.5vw, 21px);
	}
	.kinds p,
	.ways p {
		color: var(--paper-ink-2);
	}
	.ways {
		list-style: none;
		margin: clamp(32px, 4vw, 48px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(24px, 3vw, 48px);
	}
	.ways li {
		border-top: 1px solid var(--paper-ink);
		padding-top: 20px;
	}
	.n {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	.ways h3 {
		margin-top: 8px;
		font-size: 20px;
	}
	.ways p {
		margin-top: 10px;
	}
	@media (max-width: 1100px) {
		.ways {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 720px) {
		.kinds li {
			grid-template-columns: minmax(0, 1fr);
			gap: 6px;
		}
	}
	@media (max-width: 560px) {
		.ways {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
