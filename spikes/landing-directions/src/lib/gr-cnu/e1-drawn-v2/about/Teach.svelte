<script lang="ts">
	// The three kinds of education, each a picture of the same building being learned from: over it on the
	// studio desk, beside it on the scaffold, and before it on a board in a hall full of other schools.
	import Lines from '../walk/Lines.svelte';
	import { to } from '../site.js';
	import { LESSONS, TEACH, mine } from './copy.js';

	const SIZE = { desk: [1920, 1454], site: [1680, 1120], world: [1680, 1120] } as const;
</script>

<section class="teach" aria-labelledby="about-teach">
	<h2 id="about-teach">{TEACH.head}</h2>
	{#each LESSONS as l, i (l.pic)}
		<article class={l.pic}>
			<div class="pic">
				<img src={mine(l.pic)} alt={l.alt} width={SIZE[l.pic][0]} height={SIZE[l.pic][1]} loading="lazy" decoding="async" />
			</div>
			<div class="words" class:beside={i === 0}>
				<h3><span class="key">{l.key}</span><Lines lines={l.head} /></h3>
				<p>{l.line}</p>
				<a class="under" href={to(l.link.path)}>{l.link.label}</a>
			</div>
		</article>
	{/each}
</section>

<style>
	.teach {
		--side: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
		--gut: clamp(24px, 3vw, 44px);
		--step: clamp(52px, 6vw, 88px);
		display: grid;
		grid-template-columns: var(--side) repeat(12, minmax(0, 1fr)) var(--side);
		padding-block: clamp(64px, 8vw, 116px) clamp(64px, 8.4vw, 120px);
		background: var(--ground);
		color: var(--ink);
	}
	h2 {
		grid-area: 1 / 2 / 2 / 6;
		font-size: var(--fs-head);
		font-weight: var(--fw-scene);
	}
	/* the desk first and largest, out to the edge of the screen, its words beside it */
	.desk {
		grid-area: 1 / 2 / 2 / -1;
		display: grid;
		grid-template-columns: subgrid;
	}
	.desk .pic {
		grid-area: 1 / 5 / 2 / -1;
		aspect-ratio: 1920 / 1454;
	}
	.desk .words {
		grid-area: 1 / 1 / 2 / 5;
		align-self: end;
		padding-right: var(--gut);
	}
	/* the picture, the head, the words and the link of the two each on one line, also where one has more to say */
	.site,
	.world {
		display: grid;
		grid-row: 2 / span 4;
		grid-template-rows: subgrid;
		margin-top: var(--step);
	}
	.site {
		grid-column: 2 / 8;
		padding-right: calc(var(--gut) / 2);
	}
	.world {
		grid-column: 8 / 14;
		padding-left: calc(var(--gut) / 2);
	}
	.pic {
		overflow: hidden;
		aspect-ratio: 3 / 2;
		background: var(--ground-2);
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* the one picture by daylight, held down to the evening round it */
	.site img {
		filter: brightness(0.92);
	}
	.words {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}
	.words:not(.beside) {
		display: grid;
		grid-row: span 3;
		grid-template-rows: subgrid;
		justify-items: start;
		margin-top: 24px;
	}
	.key {
		display: block;
		margin-bottom: 8px;
		font-size: var(--fs-small);
		font-weight: var(--fw-ui);
		letter-spacing: 0;
		line-height: 1.5;
		color: var(--ink-3);
	}
	h3 {
		font-size: clamp(20px, 1.65vw, 24px);
		font-weight: var(--fw-item);
	}
	.desk h3 {
		font-size: var(--fs-head);
	}
	p {
		margin: 12px 0 18px;
		max-width: 32em;
		color: var(--ink-2);
	}
	.words .under {
		font-size: var(--fs-small);
		font-weight: var(--fw-item);
		text-decoration-color: var(--glow);
	}
	.teach .words .under:hover {
		color: var(--glow);
		text-decoration-color: var(--glow);
	}
	@media (max-width: 960px) {
		.desk {
			grid-row: 2;
			grid-column: 1 / -1;
			display: block;
		}
		.desk .words {
			padding: 24px var(--side) 0;
		}
		.site,
		.world {
			grid-row: 3 / span 4;
		}
		h2 {
			grid-area: 1 / 2 / 2 / -2;
			margin-bottom: calc(var(--step) - 28px);
		}
	}
	@media (max-width: 720px) {
		.desk h3 {
			font-size: 20px;
		}
		.site,
		.world {
			display: block;
			grid-row: 3;
			grid-column: 1 / -1;
			padding: 0;
		}
		.world {
			grid-row: 4;
		}
		.words:not(.beside) {
			display: flex;
			margin-top: 18px;
			padding-inline: var(--side);
		}
		.desk .words {
			padding-top: 18px;
		}
	}
</style>
