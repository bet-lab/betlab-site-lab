<script lang="ts">
	// 찾아오는 길: a low head, then a visit told in the order to take it — call the office first, find the
	// place, read the school's own pages — three steps joined by one pencil line, each holding the one
	// thing to press. The neighbourhood at dusk, once the work is done, closes the page.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import HeadRow from '#lib/gr-cnu/e1-drawn-v2/poc/about/HeadRow.svelte';
	import { VISIT_STEPS } from '#lib/gr-cnu/e1-drawn-v2/poc/about/copy.js';
	import { LOCATION } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { AFTER } from '#lib/gr-cnu/e1-drawn-v2/walk/copy.js';
	import { SITE, walk } from '#lib/gr-cnu/e1-drawn-v2/site.js';
</script>

<svelte:head>
	<title>찾아오는 길 — {SITE.name}</title>
	<meta name="description" content={LOCATION.lead} />
</svelte:head>

<HeadRow title={LOCATION.title} lead={LOCATION.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="steps-head">
	<h2 class="sr" id="steps-head">찾아오기 전에</h2>
	<ol class="steps">
		<li>
			<span class="n num" aria-hidden="true">1</span>
			<h3>{VISIT_STEPS[0]}</h3>
			<p class="k">{LOCATION.phone.label}</p>
			<a class="v under num" href="tel:{LOCATION.phone.tel}">{LOCATION.phone.number}</a>
			<p class="note">{LOCATION.visit}</p>
		</li>
		<li>
			<span class="n num" aria-hidden="true">2</span>
			<h3>{VISIT_STEPS[1]}</h3>
			<p class="k">{#each LOCATION.place as p (p)}<span class="unit">{p}</span>{' '}{/each}</p>
			<address class="v">{#each LOCATION.address as p (p)}<span class="unit">{p}</span>{' '}{/each}</address>
			<a class="go under" href={LOCATION.map.href} target="_blank" rel="noopener noreferrer"
				>{LOCATION.map.label}<span class="sr"> (새 창)</span></a
			>
		</li>
		<li>
			<span class="n num" aria-hidden="true">3</span>
			<h3>{VISIT_STEPS[2]}</h3>
			<p class="k">홈페이지</p>
			<a class="v under" href={LOCATION.home.href} target="_blank" rel="noopener noreferrer"
				>{LOCATION.home.label}<span class="sr"> (새 창)</span></a
			>
		</li>
	</ol>
</section>

<figure class="body view">
	<img src={walk('d/k6f.webp')} alt={AFTER.alt} loading="lazy" decoding="async" />
</figure>

<style>
	/* three steps on one pencil line, the line running through their numbers */
	.steps {
		position: relative;
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		--g: clamp(24px, 3.4vw, 56px);
		gap: var(--g);
	}
	/* the line stops under the last number */
	.steps::before {
		content: '';
		position: absolute;
		left: 0;
		right: calc((100% - 2 * var(--g)) / 3 - var(--fs-hero) * 0.6);
		top: calc(var(--fs-hero) * 0.62);
		border-top: 1px solid var(--paper-ink-3);
	}
	.steps li {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}
	.n {
		position: relative;
		margin-left: -14px;
		padding-inline: 14px;
		background: var(--paper);
		font-size: var(--fs-hero);
		font-weight: 300;
		line-height: 1.2;
		color: var(--lamp-deep);
	}
	.steps h3 {
		margin-top: clamp(18px, 2vw, 28px);
		font-size: 20px;
	}
	.k {
		margin-top: clamp(18px, 2vw, 26px);
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	.v {
		margin-top: 4px;
		padding: 4px 0;
		font-size: var(--fs-head);
		font-style: normal;
		letter-spacing: var(--ls-head);
		line-height: var(--lh-head);
	}
	address.v {
		padding: 0;
	}
	.note {
		margin-top: 14px;
		color: var(--paper-ink-2);
		max-width: 24em;
	}
	.go {
		margin-top: 12px;
		padding: 8px 0;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
	}
	.view {
		margin-block: 0;
		padding-top: 0;
	}
	.view img {
		display: block;
		width: 100%;
		aspect-ratio: 21 / 8;
		object-fit: cover;
		object-position: 50% 62%;
		filter: saturate(0.9);
	}
	@media (max-width: 860px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
			padding-left: 0;
		}
		.steps::before {
			display: none;
		}
		.steps li {
			display: grid;
			grid-template-columns: 2.2em minmax(0, 1fr);
			align-items: baseline;
			column-gap: 12px;
			padding: 22px 0 28px;
			border-top: 1px solid var(--paper-ink-3);
		}
		.steps li > :not(.n) {
			grid-column: 2;
			justify-self: start;
		}
		.n {
			grid-row: 1 / span 5;
			margin-left: 0;
			padding: 0;
			font-size: var(--fs-head);
		}
		.steps h3 {
			margin-top: 0;
		}
		.view img {
			aspect-ratio: 4 / 3;
		}
	}
</style>
