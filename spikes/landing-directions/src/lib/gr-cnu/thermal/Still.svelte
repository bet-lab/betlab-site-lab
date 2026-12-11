<script lang="ts">
	// The stage without motion (reduced motion, or WebGL unable to start): the same words and pictures
	// read in order. Each scene stands as one frame split down a line — heat on the left, the photograph
	// on the right — and the closing picture carries the last heat picture in the camera's screen.
	import Lines from './Lines.svelte';
	import { OPENING, REVEAL, SCENES, SITE } from './copy.js';
	import { media } from './media.js';
	import { PICS, still } from './scenes.js';

	const scr = (cut: 'd' | 'p') => {
		const s = PICS[cut][5].screen!;
		return `left:${s[0] * 100}%;top:${s[1] * 100}%;width:${(s[2] - s[0]) * 100}%;height:${(s[3] - s[1]) * 100}%`;
	};
</script>

<section class="still" aria-label="열로 본 동네">
	<div class="open">
		<picture>
			<source media="(max-aspect-ratio: 17/20)" srcset={media('p/s1.webp')} />
			<img src={media('d/s1.webp')} alt={SCENES[0].alt} width="2720" height="1530" fetchpriority="high" />
		</picture>
		<div class="words">
			<h1 class="hero"><Lines lines={OPENING.title} /></h1>
			<p class="lead"><Lines lines={OPENING.lead} /></p>
		</div>
	</div>
	{#each SCENES as s, i (i)}
		<div class="scene">
			<div class="split">
				<picture>
					<source media="(max-width: 720px)" srcset={media(still('p', i + 1))} />
					<img src={media(still('d', i + 1))} alt={s.alt} loading="lazy" width="1600" height="900" />
				</picture>
				<picture class="heat">
					<source media="(max-width: 720px)" srcset={media(still('p', i + 1, true))} />
					<img src={media(still('d', i + 1, true))} alt="" loading="lazy" width="1600" height="900" />
				</picture>
				<span class="line" aria-hidden="true"></span>
			</div>
			<div class="words">
				<h2 class="scene-t"><Lines lines={s.title} /></h2>
				<p class="line-t">{s.line}</p>
			</div>
		</div>
	{/each}
	<div class="scene reveal">
		<div class="cam d">
			<img src={media('still/d6.webp')} alt={REVEAL.alt} loading="lazy" width="1600" height="900" />
			<div class="screen" style={scr('d')}><img src={media(still('d', 5, true))} alt="" loading="lazy" /></div>
		</div>
		<div class="cam p">
			<div class="inner">
				<img src={media('still/p6.webp')} alt={REVEAL.alt} loading="lazy" width="900" height="1600" />
				<div class="screen" style={scr('p')}><img src={media(still('p', 5, true))} alt="" loading="lazy" /></div>
			</div>
		</div>
		<div class="words">
			<h2 class="say"><Lines lines={REVEAL.title} /></h2>
			<p class="mark">{SITE.name}</p>
			<p class="house">{SITE.house}</p>
		</div>
	</div>
</section>

<style>
	.open {
		position: relative;
		height: 100svh;
		overflow: hidden;
	}
	.open img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 62% 50%;
	}
	.open::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgb(11 11 11 / 0.7), rgb(11 11 11 / 0) 55%);
	}
	.open .words {
		position: absolute;
		z-index: 1;
		left: var(--pad);
		bottom: max(13svh, 96px);
		width: min(31rem, 80vw);
	}
	.hero {
		font-size: var(--fs-hero);
		line-height: 1.28;
	}
	.lead,
	.line-t {
		margin-top: 16px;
		color: var(--ink-2);
		max-width: 27rem;
	}
	.scene {
		max-width: var(--max);
		margin: 0 auto;
		padding: clamp(64px, 8vw, 112px) var(--pad) 0;
		display: grid;
		grid-template-columns: 8fr 4fr;
		gap: clamp(28px, 4vw, 56px);
		align-items: end;
	}
	.split {
		position: relative;
		aspect-ratio: 16 / 9;
		overflow: hidden;
	}
	.split img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.split .heat img {
		clip-path: inset(0 50% 0 0);
	}
	.split .line {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 50%;
		width: 1px;
		background: var(--h5);
	}
	.scene-t {
		font-size: var(--fs-scene);
	}
	.reveal .cam {
		position: relative;
	}
	.reveal .cam img {
		display: block;
		width: 100%;
		height: auto;
	}
	.reveal .cam.p {
		display: none;
	}
	.screen {
		position: absolute;
		overflow: hidden;
		border-radius: 3px;
	}
	.screen img {
		width: 100% !important;
		height: 100% !important;
		object-fit: cover;
	}
	.say {
		font-size: var(--fs-reveal);
	}
	.mark {
		margin-top: 24px;
		font-size: 17px;
		font-weight: var(--fw-mark);
	}
	.house {
		color: var(--ink-3);
		font-size: var(--fs-small);
	}
	/* on a tall screen the words sit low over the facade: the shade comes up from the bottom instead */
	@media (max-aspect-ratio: 17/20) {
		.open::after {
			background: linear-gradient(0deg, rgb(11 11 11 / 0.82), rgb(11 11 11 / 0.55) 30%, rgb(11 11 11 / 0) 58%);
		}
	}
	@media (max-width: 720px) {
		.scene {
			grid-template-columns: 1fr;
			gap: 20px;
		}
		.split {
			aspect-ratio: 4 / 5;
		}
		.reveal .cam.d {
			display: none;
		}
		.reveal .cam.p {
			display: block;
			aspect-ratio: 4 / 5;
			overflow: hidden;
		}
		.reveal .cam.p .inner {
			position: relative;
			transform: translateY(-24%);
		}
	}
</style>
