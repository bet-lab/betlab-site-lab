<script lang="ts">
	// The research areas as doors: a strip of each area's frame, side by side. The one under the
	// pointer opens wider. A door's frame is the same frame its page opens with.
	import type { Topic } from '#lib/site/topics.js';
	import { getSite, media } from './context.js';
	import { scenes, still } from './film/index.js';
	import { carry } from './motion.js';

	let { items, tall = false }: { items: Topic[]; tall?: boolean } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<ul class="doors" class:tall>
	{#each items as topic (topic.id)}
		{@const f = scenes[topic.id]}
		<li>
			<a href={site.to(`research/${topic.slug}/`)} onclick={(e) => carry(e.currentTarget.querySelector<HTMLElement>('.shot'))}>
				<span class="shot">
					<img
						src={media(still(topic.id, tall ? 'l' : 's'))}
						alt=""
						loading="lazy"
						decoding="async"
						style:--fx="{(tall ? f.focusTall[0] : f.focus[0]) * 100}%"
						style:--fy="{(tall ? f.focusTall[1] : f.focus[1]) * 100}%"
					/>
				</span>
				<span class="words">
					<strong lang="en">{topic.name}</strong>
					<span>{topic.about[lang]}</span>
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.doors {
		display: flex;
		gap: 10px;
	}
	li {
		flex: 1 1 0;
		min-width: 0;
		transition: flex-grow 0.5s var(--ease);
	}
	a {
		display: grid;
		gap: 12px;
	}
	.shot {
		position: relative;
		display: block;
		height: clamp(150px, 20vh, 210px);
		overflow: hidden;
		border-radius: 4px;
		background: var(--film-2);
	}
	.tall .shot {
		height: var(--door, clamp(300px, 52vh, 520px));
	}
	/* The frame keeps its size while the door opens: more of it comes into view on both sides. */
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: var(--fx) var(--fy);
		transition: scale 0.7s var(--ease);
	}
	.words {
		display: grid;
		gap: 3px;
	}
	strong {
		font-size: 17px;
		line-height: 1.25;
		font-weight: 480;
		letter-spacing: -0.006em;
		text-decoration: underline transparent;
		text-underline-offset: 0.22em;
		text-decoration-thickness: 1px;
		transition: text-decoration-color 0.18s var(--ease);
	}
	.words span {
		font-size: 14px;
		line-height: 1.42;
		opacity: 0.74;
	}
	a:hover strong,
	a:focus-visible strong {
		text-decoration-color: currentColor;
	}
	a:hover img,
	a:focus-visible img {
		scale: 1.03;
	}
	@media (hover: hover) and (min-width: 901px) {
		.tall li:has(a:hover),
		.tall li:has(a:focus-visible) {
			flex-grow: 1.9;
		}
	}
	@media (max-width: 900px) {
		.doors {
			flex-direction: column;
			gap: 18px;
		}
		.shot,
		.tall .shot {
			height: auto;
			aspect-ratio: 16 / 7;
		}
		a {
			gap: 9px;
		}
	}
</style>
