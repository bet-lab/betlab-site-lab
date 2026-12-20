<script lang="ts">
	// 사업단 소개: the programme's aim in its own words (the line the landing ends on), what it does in
	// three short lines, and where it is.
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
	import { REVEAL } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import PageHead from '#lib/gr-cnu/e1-drawn-v2/PageHead.svelte';
	import { ABOUT_PAGE } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>사업단 소개 — {SITE.name}</title>
	<meta name="description" content={ABOUT_PAGE.lead} />
</svelte:head>

<PageHead
	title={ABOUT_PAGE.title}
	lead={ABOUT_PAGE.lead}
	picture={{ src: walk('d/k0d.webp'), alt: REVEAL.alt, pos: '70% 50%' }}
/>

<section class="body aim" aria-labelledby="aim-head">
	<h2 class="rule-head" id="aim-head">{ABOUT_PAGE.aimHead}</h2>
	<p class="motto"><Lines lines={REVEAL.title} /></p>
	<ol class="does">
		{#each ABOUT_PAGE.does as d, i (d.head)}
			<li>
				<span class="n num">{i + 1}</span>
				<h3>{d.head}</h3>
				<p>{d.line}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="body where" aria-labelledby="where-head">
	<h2 class="rule-head" id="where-head">{ABOUT_PAGE.whereHead}</h2>
	<address>
		<span class="place">{#each ABOUT_PAGE.where.place as p (p)}<span class="unit">{p}</span>{' '}{/each}</span>
		<span class="addr">{#each ABOUT_PAGE.where.address as p (p)}<span class="unit">{p}</span>{' '}{/each}</span>
	</address>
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
	.n {
		font-size: var(--fs-small);
		color: var(--lamp-deep);
		font-weight: var(--fw-ui);
	}
	h3 {
		margin-top: 8px;
		font-size: 20px;
	}
	.does p {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	.where {
		padding-top: 0;
	}
	address {
		margin-top: 24px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		font-style: normal;
	}
	.place {
		font-size: 20px;
		font-weight: var(--fw-item);
	}
	.addr {
		color: var(--paper-ink-2);
	}
	@media (max-width: 860px) {
		.does {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
