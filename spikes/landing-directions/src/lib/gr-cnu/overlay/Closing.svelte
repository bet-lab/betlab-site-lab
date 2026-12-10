<script lang="ts">
	// 끝: 첫 화면과 같은 건물 · 같은 구도, 고친 뒤의 저녁. 붉은색은 없고 표식은 고친 자리의 이름으로 선다.
	import { closing, menu, site } from './copy.js';
	import { media } from './media.js';
	import Spot from './Spot.svelte';

	let el: HTMLElement | undefined = $state();
	let seen = $state(false);

	$effect(() => {
		if (!el) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) seen = true;
			},
			{ threshold: 0.4 }
		);
		observer.observe(el);
		return () => observer.disconnect();
	});
</script>

<section id="apply" class="closing" aria-labelledby="apply-title" bind:this={el}>
	<div class="stage">
		<div class="frame wide">
			<img src={media('dusk.webp')} alt={closing.alt} loading="lazy" decoding="async" />
			<ul aria-label={closing.spotsLabel}>
				{#each closing.spots as s, i (s.name)}
					<Spot x={s.x} y={s.y} name={s.name} side={s.side} shown={seen} delay={200 + i * 130} />
				{/each}
			</ul>
		</div>
		<div class="frame tall">
			<img src={media('dusk-phone.webp')} alt={closing.alt} loading="lazy" decoding="async" />
			<ul aria-label={closing.spotsLabel}>
				{#each closing.spotsPhone as s, i (s.name)}
					<Spot x={s.x} y={s.y} name={s.name} side={s.side} shown={seen} delay={200 + i * 130} />
				{/each}
			</ul>
		</div>

		<div class="copy">
			<h2 id="apply-title">
				{#each closing.title as line (line)}<span>{line}</span>{/each}
			</h2>
			<p>{closing.body}</p>
			<div class="actions">
				<a class="primary" href={closing.primary.href}>{closing.primary.label}</a>
				<a class="secondary" href={closing.secondary.href}>{closing.secondary.label}</a>
			</div>
		</div>
	</div>

	<footer>
		<div class="who">
			<span class="name">{site.name}</span>
			<span class="belongs">{site.belongs}</span>
		</div>
		<nav aria-label="끝 줄 메뉴">
			{#each menu as item (item.href)}
				<a href={item.href}>{item.label}</a>
			{/each}
		</nav>
	</footer>
</section>

<style>
	.closing {
		background: var(--dusk);
		scroll-margin-top: 0;
	}
	.closing {
		--foot: 92px;
		--stage: max(calc(100svh - var(--foot)), 600px);
	}
	.stage {
		position: relative;
		height: var(--stage);
		overflow: hidden;
		--ratio: 1.7778;
	}
	.frame {
		position: absolute;
	}
	.frame.wide {
		width: max(100%, calc(var(--stage) * var(--ratio)));
		aspect-ratio: 16 / 9;
		left: 0;
		top: calc((var(--stage) - max(var(--stage), 100vw / var(--ratio))) * 0.2);
	}
	.frame.tall {
		display: none;
	}
	.frame img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.frame ul {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
	}
	.copy {
		position: absolute;
		left: var(--gutter);
		top: clamp(112px, 20svh, 200px);
		width: min(31vw, 440px);
		color: var(--ink);
	}
	h2 {
		margin: 0;
		font-size: clamp(32px, 3.5vw, 52px);
		font-weight: 700;
		line-height: 1.22;
		letter-spacing: -0.035em;
	}
	h2 span {
		display: block;
	}
	.copy p {
		margin: 20px 0 0;
		max-width: 21em;
		font-size: clamp(15.5px, 1.22vw, 17.5px);
		line-height: 1.7;
		letter-spacing: -0.012em;
		color: #111519;
	}
	.actions {
		margin-top: 30px;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 26px;
	}
	.primary {
		display: inline-flex;
		align-items: center;
		min-height: 52px;
		padding: 0 24px;
		border-radius: 4px;
		background: var(--ink);
		color: #fff;
		font-size: 16.5px;
		font-weight: 650;
		letter-spacing: -0.015em;
		text-decoration: none;
		transition: background-color 0.2s ease;
	}
	.primary:hover {
		background: #000;
	}
	.secondary {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		font-size: 16.5px;
		font-weight: 650;
		letter-spacing: -0.015em;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 5px;
	}
	.secondary:hover {
		text-decoration-thickness: 2.5px;
	}

	footer {
		min-height: var(--foot);
		background: var(--ink);
		color: #fff;
		padding: 20px var(--gutter);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 12px 32px;
	}
	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 12px;
	}
	.name {
		font-size: 15.5px;
		font-weight: 700;
		letter-spacing: -0.03em;
	}
	.belongs {
		font-size: 13.5px;
		color: #c3cad0;
	}
	footer nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 22px;
	}
	footer a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		min-width: 44px;
		font-size: 14.5px;
		font-weight: 500;
		color: #e6eaed;
		text-decoration: none;
	}
	footer a:hover {
		text-decoration: underline;
		text-underline-offset: 5px;
	}

	@media (max-aspect-ratio: 1/1), (max-width: 899px) {
		.closing {
			background: var(--paper);
		}
		.stage {
			height: auto;
			overflow: visible;
			display: flex;
			flex-direction: column;
		}
		.frame.wide {
			display: none;
		}
		.frame.tall {
			display: block;
			position: relative;
			width: 100%;
			aspect-ratio: 1 / 1;
			max-height: 92svh;
			--spot-size: 12px;
		}
		.frame.tall img {
			object-position: 50% 0;
		}
		.copy {
			position: static;
			width: auto;
			padding: 40px var(--gutter) 56px;
		}
		.copy p {
			color: var(--ink-2);
		}
		h2 {
			font-size: clamp(28px, 7.6vw, 44px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.primary {
			transition: none;
		}
	}
</style>
