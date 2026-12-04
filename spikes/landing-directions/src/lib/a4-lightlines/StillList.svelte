<script lang="ts">
	// Reduced motion: no pinned stage and no running light. The five states are laid out one after
	// another as still pictures, each with its line of copy, and the doors come at the end.
	import { lab } from '#lib/content.js';
	import { scenes, doors, media } from './scenes.js';
</script>

<section class="stills" aria-label="A district drawn in light, in five still pictures">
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
					<nav class="doors" aria-label="Where to go next">
						{#each doors as d (d.id)}
							<a class="door" href="#top">
								<span class="door-name">{d.name}</span>
								<span class="door-note">{d.note}</span>
							</a>
						{/each}
					</nav>
				{/if}
			</figcaption>
		</figure>
	{/each}
	<p class="credit">Generated images</p>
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
	.doors {
		display: grid;
		margin-top: 32px;
	}
	.door {
		display: grid;
		gap: 4px;
		padding: 16px 0 18px;
		border-bottom: 1px solid rgba(166, 205, 225, 0.3);
		color: var(--text);
		text-decoration: none;
	}
	.door:focus-visible {
		outline: 1px solid var(--amber);
		outline-offset: 6px;
	}
	.door-name {
		font-family: var(--display);
		font-stretch: 112%;
		font-size: 20px;
	}
	.door-note {
		font-size: 14px;
		color: var(--text-3);
	}
	.credit {
		margin: 0;
		padding: 12px var(--gutter);
		font-size: 11px;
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
	}
</style>
