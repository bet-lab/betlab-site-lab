<script lang="ts">
	// The stage without motion, for a reader who has asked for less of it and for a browser that
	// cannot draw the live one. The five scenes follow one another down the page. In each the
	// front line stands still: left of it the scene is read, right of it it is as the eye sees it.
	import { addressOf } from '#lib/site/context.js';
	import { lab } from '#lib/site/facts.js';
	import { media } from './media.js';
	import { full, opening, scenes, tint } from './scenes.js';
</script>

<section class="lead">
	<h1 data-under>{opening}</h1>
	<p data-under>{lab.fullName}, {lab.university}</p>
</section>

{#each scenes as s, i (s.id)}
	<section class="scene" style:--tint={tint(s)} style:--full={full(s)} style:--fx="{s.focus[0] * 100}%" style:--fy="{s.focus[1] * 100}%">
		<div class="frame">
			<picture>
				<source media="(max-aspect-ratio: 62/100)" srcset={media(`${s.id}-p-seen.webp`)} />
				<img src={media(`${s.id}-seen.webp`)} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
			</picture>
			<picture class="read">
				<source media="(max-aspect-ratio: 62/100)" srcset={media(`${s.id}-p-read.webp`)} />
				<img src={media(`${s.id}-read.webp`)} alt={s.alt} loading={i === 0 ? 'eager' : 'lazy'} />
			</picture>
			<span class="front"></span>
		</div>
		<div class="words" data-under>
			<h2><a href={addressOf('en', `research/${s.topic.slug}/`)}>{s.topic.name}</a></h2>
			<p>{s.line}</p>
		</div>
	</section>
{/each}

<style>
	.lead {
		padding: calc(var(--r2-head) + clamp(48px, 12vh, 120px)) var(--r2-gut) clamp(36px, 7vh, 72px);
		color: var(--r2-ink);
	}
	h1,
	h2 {
		margin: 0;
		font-family: var(--r2-display);
		font-weight: 470;
		font-size: clamp(1.875rem, 3.5vw, 3.375rem);
		line-height: 1.08;
		letter-spacing: -0.022em;
		text-wrap: balance;
	}
	h1 {
		max-width: 16em;
	}
	.lead p {
		margin: 18px 0 0;
		color: var(--r2-dim);
	}
	.scene {
		position: relative;
		height: 100vh;
		height: 100svh;
		min-height: 420px;
		color: var(--r2-ink);
	}
	.frame {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: #14181e;
	}
	.frame img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--fx) var(--fy);
	}
	.read img {
		clip-path: inset(0 36% 0 0);
	}
	.front {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 64%;
		width: 1px;
		background: rgb(214 224 236 / 0.9);
	}
	/* the lower left is darkened for the words, as on the live stage */
	.frame::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top right, rgb(8 10 14 / 0.72), rgb(8 10 14 / 0.5) 26%, rgb(8 10 14 / 0) 56%);
	}
	.words {
		position: absolute;
		left: var(--r2-gut);
		bottom: clamp(36px, 11vh, 104px);
		width: min(35rem, 41vw);
	}
	h2 {
		color: var(--tint);
	}
	h2 a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--full);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.16em;
	}
	h2 a:hover {
		text-decoration-color: currentColor;
	}
	h2 a:focus-visible {
		outline: 2px solid var(--r2-ink);
		outline-offset: 6px;
		border-radius: 4px;
	}
	.words p {
		margin: clamp(12px, 1.4vw, 20px) 0 0;
		max-width: 31em;
		font-size: clamp(1rem, 1.18vw, 1.1875rem);
		line-height: 1.5;
		color: var(--r2-soft);
		text-wrap: pretty;
	}

	@media (orientation: portrait) {
		.scene {
			height: auto;
			min-height: 0;
			padding-bottom: clamp(44px, 8vh, 80px);
		}
		.frame {
			position: relative;
			inset: auto;
			height: 62vh;
			height: 62svh;
		}
		.frame img {
			object-position: 82% var(--fy);
		}
		.frame::after {
			content: none;
		}
		.words {
			position: static;
			width: auto;
			padding: 26px var(--r2-gut) 0;
		}
		h1,
		h2 {
			font-size: clamp(1.625rem, 7.2vw, 3rem);
		}
		.words p {
			font-size: clamp(0.9375rem, 4.1vw, 1.25rem);
		}
	}
	@media (max-aspect-ratio: 62/100) {
		.frame img {
			object-position: 50% 50%;
		}
	}
	@media (orientation: landscape) and (max-height: 480px) {
		.lead {
			padding-top: calc(var(--r2-head) + 28px);
		}
		.words {
			bottom: 22px;
			width: min(30rem, 46vw);
		}
		h1,
		h2 {
			font-size: clamp(1.375rem, 3.4vw, 1.875rem);
		}
		.words p {
			margin-top: 8px;
			font-size: 0.9375rem;
			line-height: 1.4;
		}
	}
</style>
