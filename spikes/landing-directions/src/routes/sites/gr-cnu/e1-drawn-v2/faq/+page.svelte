<script lang="ts">
	// 자주 묻는 질문: the questions themselves, large, on plain paper. Each opens on its answer; there is no picture.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import { GROUPS, OPEN } from '#lib/gr-cnu/e1-drawn-v2/faq/copy.js';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, to } from '#lib/gr-cnu/e1-drawn-v2/site.js';
	import Lines from '#lib/gr-cnu/e1-drawn-v2/walk/Lines.svelte';
</script>

<svelte:head>
	<title>자주 묻는 질문 — {SITE.name}</title>
	<meta name="description" content={OPEN.lead.join(' ')} />
</svelte:head>

<div class="page">
	<div class="tabs"><PartTabs /></div>
	<div class="open">
		<h1><Lines lines={OPEN.title} /></h1>
		<p>{#each OPEN.lead as l, i (i)}{i ? ' ' : ''}<span class="ln">{l}</span>{/each}</p>
		<p class="other">{OPEN.other}<br /><a class="under" href="mailto:{LOCATION.mail}">{LOCATION.mail}</a></p>
	</div>
	<div class="list">
		{#each GROUPS as g, i (g.name)}
			<section aria-labelledby="faq-{i}">
				<h2 id="faq-{i}">{g.name}</h2>
				<ul>
					{#each g.of as q (q.q)}
						<li>
							<details>
								<summary><span class="q">{q.q}</span><span class="mark" aria-hidden="true"></span></summary>
								<div class="said">
									<p>{q.a}</p>
									{#if q.more}<a class="under" href={to(q.more.path)}>{q.more.label}</a>{/if}
								</div>
							</details>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	</div>
</div>

<style>
	.page {
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		/* the title as high as on the pages beside this one */
		--cq: calc((100svh - var(--head-h)) / 100);
		--air: clamp(4px, var(--cq), 12px);
		--top: calc(clamp(192px, 26 * var(--cq), 252px) - clamp(18px, 2.6 * var(--cq), 30px) - 1.34 * var(--fs-hero) - var(--air) - 1.7 * var(--fs-body));
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
		column-gap: clamp(32px, 4vw, 64px);
		padding: calc(var(--head-h) + var(--top)) var(--side) clamp(64px, 7.4vw, 112px);
		background: var(--paper);
		color: var(--paper-ink);
		--ring: var(--lamp-deep);
	}
	.tabs {
		position: absolute;
		inset: var(--head-h) 0 auto 0;
		padding-inline: var(--side);
		--paper-rule: transparent;
	}
	.tabs :global(.strip) {
		margin-bottom: 0;
	}
	h1 {
		font-size: var(--fs-hero);
		font-weight: var(--fw-scene);
	}
	.open p {
		margin-top: var(--air);
	}
	.open .other {
		margin-top: clamp(20px, 2.4vw, 32px);
		font-size: var(--fs-small);
		color: var(--paper-ink-2);
	}
	.other a {
		display: inline-block;
		padding-block: 6px;
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}
	section + section {
		margin-top: clamp(32px, 3.4vw, 52px);
	}
	h2 {
		padding-bottom: 12px;
		border-bottom: 1px solid var(--paper-ink-3);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.5;
		color: var(--lamp-deep);
	}
	section:first-of-type h2 {
		/* on the line of the title */
		padding-top: calc(0.67 * var(--fs-hero) - 0.75 * var(--fs-small));
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li {
		border-bottom: 1px solid var(--paper-rule);
	}
	summary {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 17px;
		gap: 24px;
		align-items: center;
		padding: clamp(13px, 1.25vw, 19px) 0;
		cursor: pointer;
		list-style: none;
		scroll-margin: calc(var(--head-h) + 16px) 0 16px;
		-webkit-tap-highlight-color: rgb(29 34 40 / 0.07);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.q {
		font-size: clamp(18px, calc(12px + 0.9vw), 25px);
		font-weight: var(--fw-item);
		letter-spacing: -0.018em;
		line-height: 1.45;
		text-wrap: balance;
	}
	/* a pointer's, not a finger's: it would stay on the question last tapped */
	@media (hover: hover) {
		summary:hover .q {
			text-decoration: underline var(--lamp-deep) 1px;
			text-underline-offset: 0.3em;
		}
	}
	/* open and shut: a pencil cross that loses its upright */
	.mark {
		position: relative;
		width: 17px;
		height: 17px;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		left: 0;
		top: 8px;
		width: 17px;
		height: 1px;
		background: var(--paper-ink);
	}
	.mark::after {
		transform: rotate(90deg);
	}
	details[open] .mark::after {
		display: none;
	}
	.said {
		max-width: 38em;
		padding: 0 41px clamp(14px, 1.6vw, 24px) 0;
		color: var(--paper-ink-2);
	}
	/* an answer fills its column, where the pages' short paragraphs are evened out */
	.said p {
		font-size: 17px;
		line-height: 1.75;
		text-wrap: pretty;
	}
	.said a {
		display: inline-flex;
		align-items: center;
		min-height: 36px;
		margin-top: 2px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink);
	}

	@media (max-width: 859px) {
		.page {
			display: block;
		}
		.open {
			margin-bottom: clamp(28px, 5vw, 44px);
		}
		section:first-of-type h2 {
			padding-top: 0;
		}
	}
	@media (max-width: 639px) {
		.page {
			--top: 67px;
		}
		.said {
			padding-right: 0;
		}
		.said p {
			font-size: var(--fs-body);
			line-height: var(--lh-body);
		}
	}
	/* a phone lying down */
	@media (max-height: 460px) and (min-aspect-ratio: 1/1) {
		.page {
			--top: 64px;
		}
		.tabs :global(.strip .tabs a) {
			padding-block: 9px 7px;
		}
	}
	@media (pointer: coarse) {
		.other a {
			padding-block: 11px;
		}
		.said a {
			min-height: 44px;
			margin-top: 0;
		}
	}
</style>
