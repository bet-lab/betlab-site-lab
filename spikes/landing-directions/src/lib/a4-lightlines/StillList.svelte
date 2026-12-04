<script lang="ts">
	// Reduced motion: no pinned stage and no running light. The five states are laid out one after
	// another as still pictures, each with its line of copy, and the one door comes at the end (its
	// rule already lit: the line that runs into it on the moving stage cannot move here).
	import { lab } from '#lib/content.js';
	import { scenes, door, media } from './scenes.js';
</script>

<section class="stills" aria-label="A district drawn in light">
	{#each scenes as s, i (s.id)}
		<figure class="still">
			<picture>
				<source media="(max-aspect-ratio: 21/20)" srcset={media.still('m', i)} />
				<img
					src={media.still('d', i)}
					alt={s.alt}
					width="2688"
					height="1520"
					decoding="async"
				/>
			</picture>
			<figcaption class="c{i}">
				{#if i === 0}
					<h1 class="line lead">{s.line}</h1>
					<p class="who">{lab.fullName}, {lab.university}</p>
				{:else}
					<p class="line">{s.line}</p>
				{/if}
				{#if i === scenes.length - 1}
					<a class="door" href="#top">
						<span class="door-name">{door.name}</span>
						<span class="door-note">{door.note}</span>
					</a>
				{/if}
			</figcaption>
		</figure>
	{/each}
</section>

<style>
	.stills {
		display: none;
		background: var(--bg);
		padding-top: 76px;
	}
	@media (prefers-reduced-motion: reduce) {
		.stills {
			display: block;
		}
	}
	.still {
		position: relative;
		margin: 0;
		min-height: 100svh;
	}
	.still img {
		display: block;
		width: 100%;
		height: 100svh;
		object-fit: cover;
		object-position: 72% 50%;
	}
	figcaption {
		position: absolute;
		left: var(--gutter);
		top: 34%;
		width: min(31vw, 460px);
	}
	.line {
		margin: 0;
		font-family: var(--display);
		font-stretch: 118%;
		font-weight: 280;
		font-size: clamp(22px, 1.9vw, 30px);
		line-height: 1.24;
		color: var(--text);
	}
	.line.lead {
		font-size: clamp(30px, 3.05vw, 48px);
		line-height: 1.1;
	}
	.who {
		margin: 22px 0 0;
		font-size: 14px;
		color: var(--text-3);
	}
	/* the one door, as on the moving stage: a larger row with its rule lit */
	.door {
		display: grid;
		gap: 6px;
		margin-top: 40px;
		padding: 18px 0 22px;
		border-bottom: 1px solid var(--ice);
		color: var(--text);
		text-decoration: none;
		transition: border-color 0.45s ease;
	}
	.door:hover,
	.door:focus-visible {
		border-bottom-color: var(--amber);
	}
	.door:focus-visible {
		outline: 1px solid var(--amber);
		outline-offset: 6px;
	}
	.door-name {
		font-family: var(--display);
		font-stretch: 112%;
		font-size: 25px;
		font-weight: 300;
		line-height: 1.15;
	}
	.door-note {
		font-size: 14px;
		line-height: 1.45;
		color: var(--text-3);
	}
	@media (max-aspect-ratio: 3/2) {
		figcaption {
			top: 14%;
			width: min(46vw, 480px);
		}
		figcaption.c3 {
			top: 29%;
			width: min(24vw, 280px);
		}
	}
	/* a phone held sideways: smaller type and a higher place, so the door stays clear of the footer
	   that rests in the floor of the last picture */
	@media (max-height: 520px) and (min-aspect-ratio: 21/20) {
		figcaption {
			top: 22%;
			width: clamp(210px, 30vw, 300px);
		}
		figcaption.c3 {
			top: 28%;
		}
		.line {
			font-size: 17px;
		}
		.line.lead {
			font-size: 23px;
		}
		.who {
			margin-top: 10px;
			font-size: 12px;
		}
		.door {
			gap: 3px;
			margin-top: 14px;
			padding: 9px 0 11px;
		}
		.door-name {
			font-size: 17px;
		}
		.door-note {
			font-size: 12px;
			text-wrap: balance;
		}
	}
	@media (max-aspect-ratio: 21/20) {
		.still img {
			object-position: 50% 58%;
		}
		figcaption {
			top: 12%;
			width: calc(100vw - 2 * var(--gutter));
		}
		/* the fan fills the sky in this picture: its line goes below, on the floor */
		figcaption.c3 {
			top: auto;
			bottom: 9%;
			width: calc(100vw - 2 * var(--gutter));
		}
		.line {
			font-size: clamp(20px, 5.6vw, 28px);
		}
		.line.lead {
			font-size: clamp(27px, 7.6vw, 40px);
		}
		.door {
			margin-top: 22px;
			padding: 14px 0 16px;
			max-width: 560px;
		}
		.door-name {
			font-size: 21px;
		}
		.door-note {
			font-size: 13px;
		}
	}
	/* a very short sideways window: the last caption starts right under the bar, smaller */
	@media (max-height: 360px) and (min-aspect-ratio: 21/20) {
		figcaption.c4 {
			top: 66px;
		}
		figcaption.c4 .line {
			font-size: 15px;
		}
		.door {
			margin-top: 10px;
			padding: 6px 0 8px;
		}
		.door-name {
			font-size: 15px;
		}
		.door-note {
			font-size: 11.5px;
		}
	}
	/* the shortest sideways windows: the last line and the door right under a lower bar, smaller
	   still; below 210px the door's note steps aside */
	@media (max-height: 260px) and (min-aspect-ratio: 21/20) {
		figcaption.c4 {
			top: 52px;
		}
		figcaption.c4 .line {
			font-size: 13px;
		}
		.door {
			gap: 2px;
			margin-top: 6px;
			padding: 4px 0 6px;
		}
		.door-name {
			font-size: 14px;
		}
		.door-note {
			font-size: 11px;
		}
	}
	@media (max-height: 210px) and (min-aspect-ratio: 21/20) {
		.door-note {
			display: none;
		}
	}
</style>
