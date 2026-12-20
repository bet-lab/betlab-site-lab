<script lang="ts">
	// 함께하는 기관: a low head, then the four ways read as one walk out of the classroom, left to
	// right along a pencil line — each with the time or place its own line names and a picture of that
	// kind of work. The four kinds of place follow as one ruled row, told by kind only.
	import PartTabs from '#lib/gr-cnu/e1-drawn-v2/PartTabs.svelte';
	import HeadRow from '#lib/gr-cnu/e1-drawn-v2/poc/about/HeadRow.svelte';
	import { WAYS_FLOW, bind } from '#lib/gr-cnu/e1-drawn-v2/poc/about/copy.js';
	import { POSTS } from '#lib/gr-cnu/e1-drawn-v2/content.js';
	import { PARTNERS } from '#lib/gr-cnu/e1-drawn-v2/pages.js';
	import { SITE, own } from '#lib/gr-cnu/e1-drawn-v2/site.js';

	const flow = WAYS_FLOW.map((w) => {
		const way = PARTNERS.ways.find((x) => x.name === w.name)!;
		const post = POSTS.find((p) => p.id === w.photo)!;
		return { ...w, line: way.line, src: own(post.photo), alt: post.alt };
	});
</script>

<svelte:head>
	<title>함께하는 기관 — {SITE.name}</title>
	<meta name="description" content={PARTNERS.lead} />
</svelte:head>

<HeadRow title={PARTNERS.title} lead={PARTNERS.lead} />

<div class="body tabs"><PartTabs /></div>

<section class="body" aria-labelledby="ways-head">
	<h2 class="rule-head" id="ways-head">{PARTNERS.waysHead}</h2>
	<ol class="flow">
		{#each flow as w, i (w.name)}
			<li>
				<div class="stop" aria-hidden="true">
					<span class="dot"></span>
					<span class="n num">{i + 1}</span>
				</div>
				<p class="when">{w.when}</p>
				<figure>
					<img src={w.src} alt={w.alt} loading="lazy" decoding="async" />
				</figure>
				<h3>{w.name}</h3>
				<p class="line">{w.line}</p>
			</li>
		{/each}
	</ol>
</section>

<section class="body" aria-labelledby="kinds-head">
	<h2 class="rule-head" id="kinds-head">{PARTNERS.kindsHead}</h2>
	<ul class="kinds">
		{#each PARTNERS.kinds as k (k.name)}
			<li>
				<h3>{bind(k.name)}</h3>
				<p>{k.line}</p>
			</li>
		{/each}
	</ul>
</section>

<style>
	/* the walk out of the classroom: one pencil line through four stops */
	.flow {
		position: relative;
		list-style: none;
		margin: clamp(28px, 3vw, 40px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(20px, 2.4vw, 36px);
	}
	.flow::before {
		content: '';
		position: absolute;
		left: 4px;
		right: 0;
		top: 5px;
		border-top: 1px solid var(--paper-ink-3);
	}
	.stop {
		position: relative;
		display: flex;
		align-items: center;
		gap: 10px;
		height: 11px;
	}
	.dot {
		width: 11px;
		height: 11px;
		box-sizing: border-box;
		border-radius: 50%;
		border: 1.5px solid var(--lamp-deep);
		background: var(--paper);
	}
	.n {
		padding: 0 6px;
		background: var(--paper);
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		color: var(--lamp-deep);
	}
	.when {
		margin-top: 18px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		color: var(--paper-ink-3);
	}
	figure {
		margin: 10px 0 0;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--paper-rule);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		filter: saturate(0.9);
	}
	.flow h3 {
		margin-top: 18px;
		font-size: 20px;
	}
	.line {
		margin-top: 6px;
		color: var(--paper-ink-2);
	}

	/* the kinds of place: one ruled row, a column each */
	.kinds {
		list-style: none;
		margin: clamp(28px, 3vw, 40px) 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.kinds li {
		padding: 4px clamp(16px, 2vw, 28px) 8px;
		border-left: 1px solid var(--paper-rule);
	}
	.kinds li:first-child {
		padding-left: 0;
		border-left: 0;
	}
	.kinds h3 {
		font-size: var(--fs-head);
	}
	.kinds p {
		margin-top: 10px;
		color: var(--paper-ink-2);
	}
	@media (max-width: 1100px) {
		.flow {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 48px;
		}
		.flow::before {
			display: none;
		}
		.kinds {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: 32px;
		}
		.kinds li:nth-child(odd) {
			padding-left: 0;
			border-left: 0;
		}
		.stop {
			border-top: 1px solid var(--paper-ink-3);
			height: 0;
		}
		.dot {
			margin-top: -1px;
		}
	}
	/* on a phone the line runs down the left, through each stop */
	@media (max-width: 560px) {
		figure {
			aspect-ratio: 4 / 3;
		}
		.flow {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 0;
			padding-left: 26px;
			border-left: 1px solid var(--paper-ink-3);
			margin-left: 5px;
		}
		.flow li {
			padding-bottom: 40px;
		}
		.stop {
			border-top: 0;
			height: 11px;
			margin-left: -32px;
		}
		.when {
			margin-top: -14px;
			margin-left: 26px;
		}
		.kinds {
			grid-template-columns: minmax(0, 1fr);
			row-gap: 0;
		}
		.kinds li,
		.kinds li:nth-child(odd) {
			padding: 18px 0;
			border-left: 0;
			border-top: 1px solid var(--paper-rule);
		}
	}
</style>
