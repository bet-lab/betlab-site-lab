<script lang="ts">
	// Under the opened building: the five areas again, each with the picture of its place and the latest paper of the
	// lab's in it. The dots of the building come down and gather into the pictures (Opened.svelte, drawn.ts); without
	// them the pictures are simply there.
	import { venueName, keepUnits } from '#lib/people-kit/words.js';
	import { t } from '#lib/site/copy.js';
	import { topics, worksOf, type TopicId } from '#lib/site/topics.js';
	import { linkOf, type Work } from '#lib/site/works.js';
	import { getSite, still } from '../context.js';
	import { titleParts, venueParts, type Part } from '../paper.js';
	import Parts from '../Parts.svelte';
	import { sceneOf } from '../results.js';

	let {
		pics = $bindable([]),
		heads = $bindable([])
	}: { /** the frames of the five pictures */ pics?: HTMLElement[]; /** the words over them */ heads?: HTMLElement[] } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	/** The latest journal paper of each area. One that belongs to two areas stands once, in the later of them. */
	const papers = new Map<TopicId, Work>();
	for (const { id } of topics.toReversed()) {
		const w = worksOf(id).find((w) => w.type === 'journal' && ![...papers.values()].includes(w));
		if (w) papers.set(id, w);
	}
	/** (in the narrowest columns, where a phrase may break, a word is still not cut at its hyphen) */
	const whole = (parts: Part[]): Part[] => parts.map((p) => ({ ...p, text: p.text.replace(/-(?=\S)/g, '-\u2060'), inner: p.inner && whole(p.inner) }));
</script>

<section class="wrap places">
	<div class="sec-head">
		<h2 class="h-sec" bind:this={heads[0]}>{t.areas[lang]}</h2>
		<a class="link" href={site.to('publications/')} bind:this={heads[1]}>{t.allPapers[lang]}</a>
	</div>
	<ul>
		{#each topics as x, i (x.id)}
			{@const w = papers.get(x.id)}
			<li>
				<a class="door" href={site.to(`research/${x.slug}/`)}>
					<span class="pic" data-e1v4-pic bind:this={pics[i]}>
						<img src={still(x.id, 'door')} alt={sceneOf(x.id, lang)} width="780" height="975" loading="lazy" decoding="async" />
					</span>
					<h3 class="cardname" lang="en">{x.name}</h3>
				</a>
				{#if w}
					{@const href = linkOf(w)}
					<div class="paper" lang="en">
						{#if href}
							<a class="title" {href} rel="external"><Parts parts={whole(titleParts(keepUnits(w.title), lang))} /></a>
						{:else}
							<span class="title"><Parts parts={whole(titleParts(keepUnits(w.title), lang))} /></span>
						{/if}
						<p><Parts parts={whole(venueParts(venueName(w.venue), undefined, lang))} /></p>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</section>

<style>
	.places {
		position: relative;
		padding-top: clamp(28px, 4vw, 60px);
		padding-bottom: clamp(72px, 8vw, 128px);
	}
	.sec-head {
		margin-bottom: 24px;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: clamp(16px, 1.9vw, 34px);
	}
	/* the names take the height of the longest, so that the papers under them start on one line */
	li {
		display: grid;
		grid-template-rows: subgrid;
		grid-row: span 2;
		row-gap: 0;
	}
	.door {
		display: block;
	}
	.pic {
		display: block;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		color: var(--on-pic);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0.84;
		transition:
			opacity 0.35s,
			transform 0.9s var(--ease);
	}
	.door:focus-visible img {
		opacity: 1;
		transform: scale(1.03);
	}
	@media (hover: hover) {
		.door:hover img {
			opacity: 1;
			transform: scale(1.03);
		}
	}
	/* (over the shared type, whichever sheet comes last) */
	.door h3 {
		margin-top: 16px;
		font-family: var(--display);
		font-size: clamp(18px, 1.5vw, 23px);
		line-height: 1.2;
		font-weight: 430;
		letter-spacing: -0.012em;
		text-wrap: balance;
	}
	/* (the width a phrase of the title is measured against, see Parts) */
	.paper {
		container-type: inline-size;
		margin-top: 14px;
		padding-top: 13px;
		border-top: 1px dotted var(--rule);
	}
	.paper .title {
		display: block;
		font-size: 15.5px;
		line-height: 1.42;
		font-weight: 470;
		color: var(--ink-2);
		text-wrap: pretty;
		hyphens: manual;
	}
	.paper a.title {
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	@media (hover: hover) {
		.paper:hover a.title {
			text-decoration-color: var(--ink-3);
		}
		.paper a.title:hover {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	.paper a.title:active {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	.paper p {
		margin-top: 7px;
		font-size: 14px;
		line-height: 1.45;
		color: var(--ink-3);
		text-wrap: balance;
	}
	/* (a narrow column: a smaller face, so that the phrases stay whole, and one narrower than the longest of them lets
	   it break) */
	@container (width < 238px) {
		.paper .title {
			font-size: 14.5px;
		}
		.paper p {
			font-size: 13.5px;
		}
	}
	@container (width < 203px) {
		.paper :global(.nw) {
			white-space: normal;
		}
	}
	/* a window too narrow for five side by side (a foldable opened, a tablet held upright): a row for each */
	@media (max-width: 1000px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
		li {
			grid-row: auto;
			grid-template-rows: 1fr;
			grid-template-columns: clamp(150px, 21vw, 210px) minmax(0, 1fr) minmax(0, 1.2fr);
			column-gap: clamp(20px, 3.4vw, 34px);
			padding-block: 18px;
			border-top: 1px dotted var(--rule);
		}
		li:last-child {
			border-bottom: 1px dotted var(--rule);
		}
		.door {
			grid-area: 1 / 1 / 2 / 3;
			display: grid;
			grid-template-rows: subgrid;
			grid-template-columns: subgrid;
		}
		.door h3 {
			margin-top: -2px;
			font-size: clamp(20px, 2.7vw, 25px);
		}
		.paper {
			grid-area: 1 / 3;
			margin-top: 1px;
			padding-top: 0;
			border: 0;
		}
	}
	@media (max-width: 599px) {
		li {
			grid-template-rows: auto 1fr;
			/* (on the narrowest phones the picture gives the names the width of "AI-driven forecasting") */
			grid-template-columns: clamp(100px, 47.8vw - 58.5px, 128px) minmax(0, 1fr);
			column-gap: clamp(13px, 4.6vw, 18px);
		}
		.door {
			grid-area: 1 / 1 / span 2 / span 2;
		}
		.pic {
			grid-area: 1 / 1 / span 2;
		}
		.door h3 {
			grid-area: 1 / 2;
			font-size: 18.5px;
		}
		.paper {
			position: relative;
			grid-area: 2 / 2;
			margin-top: 12px;
		}
	}
</style>
