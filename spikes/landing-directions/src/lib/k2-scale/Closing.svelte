<script lang="ts">
	// Ending: the whole zoom folded into one picture — five frames inside each other, city outside,
	// room at the centre — drifting slowly inward as you scroll. Then one action and a flat footer.
	import { lab, nav, join } from '#lib/content.js';
	import { scenes, imageUrl } from './scenes.js';

	let band: HTMLElement | undefined = $state();
	let k = $state(0);

	$effect(() => {
		if (!band) return;
		const el = band;
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		let raf = 0;
		const update = () => {
			raf = 0;
			if (rq.matches) {
				k = 0.5;
				return;
			}
			const r = el.getBoundingClientRect();
			k = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	});

	const nest = [...scenes].reverse();
	const peopleNewsBlog = nav.filter((n) => ['people', 'news', 'blog'].includes(n.id));
</script>

<section class="join" id="join" bind:this={band} aria-labelledby="k2-join-title">
	<div class="nest" aria-hidden="true" style:--k={k}>
		{#each nest as sc, i (sc.id)}
			<div class="frame" style:--f={Math.pow(0.6, i)}>
				<img src={imageUrl(sc.id, i < 2 ? false : true)} alt="" loading="lazy" />
			</div>
		{/each}
	</div>
	<div class="join-copy">
		<h2 id="k2-join-title">Start at<br />any scale.</h2>
		<p>
			Students and collaborators who want to work on buildings, cities and their energy — begin with
			the room you know.
		</p>
		<a class="cta" href="#join">{join.en} {lab.name} <span aria-hidden="true">↗</span></a>
	</div>
</section>

<footer class="foot">
	<div class="foot-grid">
		<div class="ident">
			<p class="mark">betlab</p>
			<p>{lab.fullName}<br />{lab.school}, {lab.university}<br />{lab.city}</p>
			<p class="ko" lang="ko">{lab.nameKo} · {lab.universityKo}</p>
		</div>
		<nav aria-label="Footer">
			<p class="h">Explore</p>
			<ul>
				{#each nav as n (n.id)}<li><a href="#{n.id}">{n.en}</a></li>{/each}
			</ul>
		</nav>
		{#each peopleNewsBlog as n (n.id)}
			<div class="stub" id={n.id}>
				<p class="h">{n.en}</p>
				<p>Page to come.</p>
			</div>
		{/each}
	</div>
	<div class="util">
		<span>betlab · K2 concept study</span>
		<span>Images: Pexels License &amp; NASA, recoloured · <a href="MEDIA.md">sources</a></span>
	</div>
</footer>

<style>
	.join {
		position: relative;
		height: 112svh;
		min-height: 640px;
		overflow: hidden;
		background: var(--ink);
		color: var(--bone);
	}
	.nest {
		position: absolute;
		inset: 0;
		transform: scale(calc(1 + var(--k) * 0.28));
		transform-origin: 62% 52%;
	}
	.frame {
		position: absolute;
		width: calc(var(--f) * 100%);
		height: calc(var(--f) * 100%);
		left: calc(62% - var(--f) * 62%);
		top: calc(52% - var(--f) * 52%);
		outline: 1px solid rgba(240, 232, 216, 0.55);
		overflow: hidden;
		background: var(--ink);
	}
	.frame:first-child {
		outline: 0;
	}
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.frame:last-child {
		outline: 2px solid var(--heat);
	}
	.join::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to right, rgba(8, 13, 16, 0.88) 0%, rgba(8, 13, 16, 0.55) 38%, rgba(8, 13, 16, 0) 62%);
		pointer-events: none;
	}
	.join-copy {
		position: absolute;
		z-index: 2;
		left: var(--gutter);
		bottom: 14svh;
		max-width: 560px;
	}
	h2 {
		margin: 0;
		font-family: var(--display);
		font-variation-settings: 'wdth' 122;
		font-weight: 580;
		font-size: clamp(56px, 9vw, 148px);
		line-height: 0.9;
		letter-spacing: -0.04em;
	}
	.join-copy p {
		margin: 28px 0 0;
		max-width: 380px;
		font-size: 17px;
		line-height: 1.5;
		color: rgba(240, 232, 216, 0.88);
	}
	.cta {
		display: inline-flex;
		align-items: center;
		gap: 22px;
		margin-top: 30px;
		height: 60px;
		padding: 0 24px;
		background: var(--bone);
		color: var(--bone-ink);
		font-family: var(--mono);
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-decoration: none;
	}
	.cta:hover {
		background: var(--heat);
	}
	.cta:focus-visible,
	.foot a:focus-visible {
		outline: 2px solid var(--heat);
		outline-offset: 3px;
	}

	.foot {
		background: var(--ink);
		color: var(--bone);
		padding: 80px var(--gutter) 40px;
		border-top: 1px solid var(--line);
	}
	.foot-grid {
		display: grid;
		grid-template-columns: 2fr 1fr 1fr 1fr 1fr;
		gap: 28px;
	}
	.mark {
		margin: 0 0 14px;
		font-family: var(--display);
		font-variation-settings: 'wdth' 125;
		font-weight: 650;
		font-size: 44px;
		letter-spacing: -0.04em;
	}
	.foot p {
		margin: 0;
		font-size: 14px;
		line-height: 1.5;
		color: rgba(240, 232, 216, 0.82);
	}
	.foot .ko {
		margin-top: 10px;
		color: rgba(240, 232, 216, 0.66);
	}
	.h {
		margin-bottom: 10px !important;
		font-family: var(--mono);
		font-size: 11px !important;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgba(240, 232, 216, 0.6) !important;
	}
	.foot ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.foot a {
		color: var(--bone);
		text-decoration: none;
		font-size: 14px;
	}
	.foot a:hover {
		text-decoration: underline;
	}
	.util {
		display: flex;
		justify-content: space-between;
		gap: 20px;
		flex-wrap: wrap;
		margin-top: 120px;
		padding-top: 18px;
		border-top: 1px solid var(--line);
		font-family: var(--mono);
		font-size: 11px;
		color: rgba(240, 232, 216, 0.62);
	}
	.util a {
		font-size: 11px;
		color: inherit;
	}
	@media (max-width: 759px) {
		.join {
			height: 100svh;
		}
		.nest {
			transform-origin: 50% 36%;
		}
		.frame {
			left: calc(50% - var(--f) * 50%);
			top: calc(36% - var(--f) * 36%);
		}
		.join::after {
			background: linear-gradient(to top, rgba(8, 13, 16, 0.92) 0%, rgba(8, 13, 16, 0.6) 42%, rgba(8, 13, 16, 0) 66%);
		}
		.join-copy {
			right: var(--gutter);
			bottom: 9svh;
		}
		.foot-grid {
			grid-template-columns: 1fr 1fr;
		}
		.ident {
			grid-column: 1 / -1;
		}
		.util {
			margin-top: 64px;
			margin-bottom: 28px;
		}
	}
</style>
