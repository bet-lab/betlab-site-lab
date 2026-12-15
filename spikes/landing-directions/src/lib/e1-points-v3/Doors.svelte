<script lang="ts">
	// A row of doors: one research area each, the still of its place above its name. Pressing one
	// carries its picture to the head of that area's page. The row takes as many as it is given.
	import type { Topic } from '#lib/site/topics.js';
	import { getSite, still } from './context.js';
	import { sceneOf } from './copy.js';
	import { DAY_PLACES } from './theme.svelte.js';

	let { items }: { items: Topic[] } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<ul class="doors">
	{#each items as topic (topic.id)}
		<li>
			<a href={site.to(`research/${topic.slug}/`)}>
				<span class="pic" data-e1v3-pic>
					<!-- a place with a day plate has its still by night and by day: style lays out the one of the ground shown -->
					{#each DAY_PLACES.has(topic.id) ? [false, true] : [false] as lit (lit)}
						<img
							class={DAY_PLACES.has(topic.id) ? (lit ? 'by-day' : 'at-night') : undefined}
							src={still(topic.id, 'door', false, lit)}
							alt={sceneOf(topic.id, lit)[lang]}
							width="600"
							height="750"
							loading="lazy"
							decoding="async"
						/>
					{/each}
				</span>
				<span class="txt">
					<strong lang="en">{topic.name}</strong>
					<em>{topic.about[lang]}</em>
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.doors {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
		gap: clamp(14px, 1.7vw, 26px);
	}
	a {
		display: block;
		height: 100%;
	}
	.pic {
		display: block;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background: var(--bg-2);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0.84;
		transition:
			opacity 0.35s,
			transform 0.9s var(--ease);
	}
	a:hover img,
	a:focus-visible img {
		opacity: 1;
		transform: scale(1.03);
	}
	.txt {
		display: block;
		padding-top: 14px;
	}
	strong {
		display: block;
		font-family: var(--display);
		font-size: clamp(18px, 1.5vw, 21px);
		line-height: 1.18;
		font-weight: 430;
		letter-spacing: -0.012em;
		text-wrap: balance;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	a:hover strong {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	em {
		display: block;
		margin-top: 6px;
		font-style: normal;
		font-size: 15px;
		line-height: 1.42;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	@media (max-width: 700px) {
		.doors {
			grid-template-columns: 1fr;
			gap: 0;
		}
		li {
			border-top: 1px dotted var(--rule);
		}
		li:last-child {
			border-bottom: 1px dotted var(--rule);
		}
		a {
			display: grid;
			grid-template-columns: 104px minmax(0, 1fr);
			gap: 16px;
			padding-block: 14px;
			align-items: center;
		}
		.txt {
			padding-top: 0;
		}
	}
</style>
