<script lang="ts">
	// The stage without motion (reduced motion, or WebGL unable to start): the same words and pictures
	// read in order. The opening shows the frosted facade; each scene stands as one picture of its
	// symptom at its height, made from the same photographs; the close is the clear neighbourhood.
	import Lines from './Lines.svelte';
	import { OPENING, REVEAL, SCENES, SITE } from './copy.js';
	import { media } from './media.js';

	const SIZES = '(max-width: 720px) 100vw, 60vw';
</script>

<section class="still" aria-label="다섯 가지 증상">
	<div class="row open">
		<div class="words">
			<h1 class="hero"><Lines lines={OPENING.title} /></h1>
			<p class="lead">{OPENING.lead}</p>
		</div>
		<div class="plate">
			<img
				src={media('d/s1-frost.webp')}
				srcset="{media('p/s1-frost.webp')} 1440w, {media('d/s1-frost.webp')} 2048w"
				sizes={SIZES}
				alt="눈 내린 겨울 저녁, 서리가 고르게 앉은 4층 벽돌 다세대의 정면."
				width="2048"
				height="1536"
				fetchpriority="high"
			/>
		</div>
	</div>
	{#each SCENES as s, i (i)}
		<div class="row">
			<div class="words">
				<h2 class="scene"><Lines lines={s.title} /></h2>
				<p class="line">{s.line}</p>
			</div>
			<div class="plate">
				<img
					src={media(`still/d${i + 1}.webp`)}
					srcset="{media(`still/p${i + 1}.webp`)} 1000w, {media(`still/d${i + 1}.webp`)} 1600w"
					sizes={SIZES}
					alt={s.alt}
					loading="lazy"
					width="1600"
					height="1200"
				/>
			</div>
		</div>
	{/each}
	<div class="close">
		<img
			src={media('d/s0-clear.webp')}
			srcset="{media('p/s0-clear.webp')} 1440w, {media('d/s0-clear.webp')} 2048w"
			sizes="100vw"
			alt={REVEAL.alt}
			loading="lazy"
			width="2048"
			height="1152"
		/>
		<div class="words">
			<h2 class="say"><Lines lines={REVEAL.title} /></h2>
			<p class="mark">{SITE.name}</p>
			<p class="house">{SITE.house}</p>
		</div>
	</div>
</section>

<style>
	.still {
		padding-top: var(--head-h);
	}
	.row {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(28px, 4vw, 56px) var(--pad) 0;
		display: grid;
		grid-template-columns: clamp(300px, 31vw, 470px) 1fr;
		gap: clamp(32px, 4vw, 64px);
		align-items: end;
	}
	.row + .row {
		padding-top: clamp(64px, 8vw, 112px);
	}
	.plate {
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: var(--paper-2);
	}
	.plate img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.hero {
		font-size: var(--fs-hero);
		line-height: 1.28;
	}
	.scene {
		font-size: var(--fs-scene);
	}
	.lead,
	.line {
		margin-top: 18px;
		color: var(--ink-2);
		max-width: 26rem;
	}
	.close {
		position: relative;
		margin-top: clamp(64px, 8vw, 112px);
		height: min(100svh, 56.25vw);
		min-height: 420px;
		overflow: hidden;
	}
	.close img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 42% 55%;
	}
	.close::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgb(238 235 229 / 0.6), rgb(238 235 229 / 0.3) 30%, rgb(238 235 229 / 0) 48%);
	}
	.close .words {
		position: absolute;
		z-index: 1;
		left: var(--pad);
		right: var(--pad);
		top: clamp(28px, 5vw, 64px);
	}
	.say {
		font-size: var(--fs-reveal);
	}
	.mark {
		margin-top: 24px;
		font-size: 17px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.house {
		color: var(--ink-2);
		font-size: var(--fs-small);
	}
	@media (min-width: 721px) {
		.close .words {
			left: auto;
		}
	}
	@media (max-width: 720px) {
		.row {
			grid-template-columns: 1fr;
			gap: 20px;
		}
		.row .plate {
			order: -1;
			margin: 0 calc(-1 * var(--pad));
		}
		.row + .row {
			padding-top: 56px;
		}
		.close {
			height: 120vw;
		}
		.close img {
			object-position: 36% 55%;
		}
	}
</style>
