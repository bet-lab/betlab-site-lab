<script lang="ts">
	// 정지 구성: 움직임 줄이기를 고른 방문자, WebGL을 쓸 수 없는 화면. 무대 없이 같은 글과 원래 사진이 차례로 선다.
	// 사진은 판의 비율(데스크톱 4:3 · 16:9, 휴대폰 4:5)로 놓고, 화면 전체에 깔지 않는다.
	import Lines from './Lines.svelte';
	import { opening, reveal, scenes, site } from './copy.js';
	import { media } from './media.js';

	const PHONE = '(max-width: 759px)';
	const files = ['s0-town', 's1-facade', 's2-room', 's3-plant', 's4-roofs', 's5-alley'];
</script>

<div class="still">
	<section class="open">
		<div class="words">
			<h1 class="hero"><Lines lines={opening.title} /></h1>
			<p class="text">{opening.text}</p>
		</div>
		<picture class="pic wide">
			<source media={PHONE} srcset={media(`photo/${files[0]}-m.webp`)} />
			<img src={media(`photo/${files[0]}-d.webp`)} alt={opening.alt} />
		</picture>
	</section>

	{#each scenes as scene, i (scene.id)}
		<section class="scene-row">
			<div class="words">
				<h2 class="scene"><Lines lines={scene.title} /></h2>
				<p class="text">{scene.text}</p>
			</div>
			<picture class="pic">
				<source media={PHONE} srcset={media(`photo/${files[i + 1]}-m.webp`)} />
				<img src={media(`photo/${files[i + 1]}-d.webp`)} alt={scene.alt} loading="lazy" />
			</picture>
		</section>
	{/each}

	<section class="reveal">
		<h2 class="say"><Lines lines={reveal.title} /></h2>
		<p class="name">
			<span class="n">{site.name}</span>
			<span class="b">{site.belongs}</span>
		</p>
		{#each reveal.about as para, i (i)}<p class="about">{para}</p>{/each}
		<a class="door" href={reveal.door.href}>{reveal.door.label}</a>
	</section>
</div>

<style>
	.still {
		padding-top: var(--head);
	}
	section {
		padding: 0 var(--gutter);
	}
	.open {
		padding-top: 72px;
	}
	.open .words {
		max-width: 640px;
		margin-bottom: 48px;
	}
	.scene-row {
		display: grid;
		grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
		gap: clamp(32px, 5vw, 80px);
		align-items: center;
		padding-top: 96px;
	}
	.pic {
		display: block;
	}
	.pic img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}
	.pic.wide img {
		aspect-ratio: 16 / 9;
	}
	.hero {
		margin: 0;
		font-size: var(--fs-hero);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.3;
	}
	.scene {
		margin: 0;
		font-size: var(--fs-scene);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.34;
	}
	.text {
		margin: 20px 0 0;
		font-size: var(--fs-body);
		line-height: 1.7;
		color: var(--ink-2);
		max-width: 30em;
		text-wrap: pretty;
	}
	.reveal {
		padding-top: 140px;
		padding-bottom: 40px;
		text-align: center;
		max-width: 680px;
		margin: 0 auto;
	}
	.say {
		margin: 0;
		font-size: var(--fs-reveal);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.32;
	}
	.name {
		margin: 26px 0 30px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.name .n {
		font-size: 17px;
		font-weight: var(--fw-mark);
	}
	.name .b {
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	.about {
		margin: 0 auto 10px;
		max-width: 34em;
		font-size: var(--fs-body);
		line-height: 1.7;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.door {
		display: inline-flex;
		align-items: center;
		min-height: 46px;
		margin-top: 18px;
		padding: 0 24px;
		border: 1px solid var(--ink);
		color: var(--ink);
		font-size: var(--fs-menu);
		font-weight: var(--fw-item);
		text-decoration: none;
	}
	.door:hover {
		background: var(--ink);
		color: var(--paper);
	}
	@media (max-width: 759px) {
		.open {
			padding-top: 40px;
		}
		.open .words {
			margin-bottom: 28px;
		}
		.scene-row {
			grid-template-columns: 1fr;
			gap: 24px;
			padding-top: 72px;
		}
		.scene-row .pic {
			order: -1;
		}
		.pic img,
		.pic.wide img {
			aspect-ratio: 4 / 5;
		}
		.reveal {
			padding-top: 96px;
		}
	}
</style>
