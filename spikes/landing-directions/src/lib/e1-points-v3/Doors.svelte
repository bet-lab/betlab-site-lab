<script lang="ts">
	// A row of doors: one research area each, the still of its place above its name. Pressing one
	// carries its picture to the head of that area's page. The row takes as many as it is given, all in
	// one row; on a phone window, and for five on a tablet held upright, they stand as a list.
	import type { Topic } from '#lib/site/topics.js';
	import { getSite, still } from './context.js';
	import { say } from './copy.js';
	import Short from './Short.svelte';

	let { items }: { items: Topic[] } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<ul class="doors" class:five={items.length > 4} style:--n={items.length}>
	{#each items as topic (topic.id)}
		<li>
			<a href={site.to(`research/${topic.slug}/`)}>
				<span class="pic" data-e1v3-pic>
					<img src={still(topic.id, 'door')} alt={say.scenes[topic.id][lang]} width="600" height="750" loading="lazy" decoding="async" />
				</span>
				<span class="txt">
					<strong lang="en">{topic.name}</strong>
					<em><Short text={topic.about[lang]} max={24} soft /></em>
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.doors {
		display: grid;
		/* one row whatever the width: wrapping left the last door alone on a row of its own */
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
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
		/* a place is at night on either ground of the page, and so is what its picture lets through */
		background: var(--under-pic);
		color: var(--on-pic);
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
	a:focus-visible img {
		opacity: 1;
		transform: scale(1.03);
	}
	@media (hover: hover) {
		a:hover img {
			opacity: 1;
			transform: scale(1.03);
		}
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
	a:active strong {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (hover: hover) {
		a:hover strong {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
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
	/* five in a row on a tablet held upright would be narrow (129px at 768): they stand as the list a
	   phone has, as the doors at the end of the stage do in a window as tall as wide; four still fit a row */
	@media (max-width: 900px) {
		.five {
			grid-template-columns: 1fr;
			gap: 0;
		}
		.five li {
			border-top: 1px dotted var(--rule);
		}
		.five li:last-child {
			border-bottom: 1px dotted var(--rule);
		}
		.five a {
			display: grid;
			grid-template-columns: 104px minmax(0, 1fr);
			gap: 16px;
			padding-block: 14px;
			align-items: center;
		}
		.five .txt {
			padding-top: 0;
		}
	}
</style>
