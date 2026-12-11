<script lang="ts">
	// The same content without the pinned stage: the opening form, then each research area's form
	// with its name, one after another. Shown when motion is to be reduced, and when the canvas
	// cannot draw.
	import { emblems, opening, still } from './forms.js';
	import { say, to } from './copy.js';
	import Lines from './Lines.svelte';
	import { TAIL, areaName, openNote, short } from './lines.js';
</script>

<section class="open">
	<img src={still(opening, 1536)} alt={opening.alt} width="1536" height="1536" fetchpriority="high" />
	<div class="w">
		<h1>{say.open}</h1>
		<p><Lines text={say.openNote} keep={openNote} tail={TAIL} /></p>
	</div>
</section>

<section class="areas" aria-label="Research areas">
	<div class="lh" data-under>
		<h2>{say.lineHead}</h2>
		<a href={to('research/')}>{say.allResearch}</a>
	</div>
	<ul>
		{#each emblems as e (e.key)}
			<li data-under>
				<img src={still(e, 768)} alt={e.alt} width="768" height="768" loading="lazy" />
				<div class="w">
					<h3><Lines text={e.topic.name} keep={areaName} /></h3>
					<p><Lines text={e.topic.about.en} keep={short} tail={TAIL} /></p>
					<a class="go" href={to(`research/${e.topic.slug}/`)}>{say.explore}</a>
				</div>
			</li>
		{/each}
	</ul>
</section>

<style>
	img {
		display: block;
		height: auto;
		-webkit-mask-image: linear-gradient(to right, transparent, #000 18%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 14%, #000 94%, transparent);
		mask-image: linear-gradient(to right, transparent, #000 18%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 14%, #000 94%, transparent);
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
	}
	.open {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		align-items: end;
		gap: 0 24px;
		min-height: 100svh;
		box-sizing: border-box;
		padding: var(--em-head) var(--em-gut) 0;
	}
	.open img {
		grid-column: 2;
		grid-row: 1;
		width: min(100%, 100svh - var(--em-head) - 40px);
		align-self: center;
		justify-self: center;
	}
	.open .w {
		grid-column: 1;
		grid-row: 1;
		padding-bottom: 15svh;
	}
	h1,
	h2,
	h3 {
		margin: 0;
		font-stretch: var(--em-wide);
		font-weight: 420;
		letter-spacing: -0.018em;
		line-height: 1.06;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(27px, 2.9vw, 46px);
	}
	h2 {
		font-size: clamp(22px, 2.3vw, 34px);
	}
	h3 {
		font-size: clamp(22px, 2.2vw, 32px);
	}
	p {
		margin: 14px 0 0;
		max-width: 30em;
		font-size: clamp(15px, 1.2vw, 17px);
		line-height: 1.5;
		color: var(--em-ink-2);
	}
	.areas {
		padding: 0 var(--em-gut) clamp(48px, 9vw, 120px);
	}
	/* the heading and its link each stay on one line: the link goes under the heading when both do
	   not fit */
	.lh {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 6px 24px;
	}
	.lh a {
		white-space: nowrap;
	}
	.lh a,
	.go {
		font-size: 15px;
		font-weight: 500;
		color: var(--em-ink);
		text-decoration: underline;
		text-decoration-color: var(--em-glow);
		text-decoration-thickness: 2px;
		text-underline-offset: 6px;
	}
	.lh a:hover,
	.go:hover {
		text-decoration-color: currentColor;
	}
	.go {
		display: inline-block;
		margin-top: 18px;
		padding: 6px 0;
	}
	ul {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 320px) minmax(0, 1fr);
		align-items: center;
		gap: 8px clamp(16px, 5vw, 72px);
		border-top: 1px solid var(--em-line);
	}
	li img {
		width: 100%;
	}
	a:focus-visible {
		outline: 2px solid var(--em-ink);
		outline-offset: 3px;
	}

	@media (max-aspect-ratio: 1/1) {
		.open {
			grid-template-columns: minmax(0, 1fr);
			align-items: start;
			align-content: start;
		}
		.open img {
			grid-column: 1;
			width: min(100%, 100svh - var(--em-head) - 250px);
		}
		.open .w {
			grid-row: 2;
			padding-bottom: 32px;
		}
		li {
			grid-template-columns: 112px minmax(0, 1fr);
			gap: 8px 16px;
			padding: 18px 0;
		}
		li p {
			margin-top: 8px;
		}
		.go {
			margin-top: 8px;
		}
	}

	/* a phone: an area's name is too long for the column beside its picture (lines break where their
	   meaning allows, lines.ts), so it runs over the whole row, with the picture (a little smaller)
	   and the words under it */
	@media (max-aspect-ratio: 1/1) and (max-width: 480px) {
		li {
			grid-template-columns: 96px minmax(0, 1fr);
			grid-template-rows: auto auto 1fr;
			align-items: start;
		}
		li .w {
			display: contents;
		}
		li h3 {
			grid-column: 1 / -1;
			grid-row: 1;
		}
		li img {
			grid-column: 1;
			grid-row: 2 / span 2;
		}
		li p {
			grid-column: 2;
			grid-row: 2;
		}
		li .go {
			grid-column: 2;
			grid-row: 3;
			justify-self: start;
		}
	}
</style>
