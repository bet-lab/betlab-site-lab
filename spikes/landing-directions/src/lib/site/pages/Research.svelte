<script lang="ts">
	// The research page: every area as one row — its drawing, its name, what it is about. A row is
	// a link to the area's own page. The list takes as many areas as there are.
	import TopicArt from '../TopicArt.svelte';
	import { getSite } from '../context.js';
	import { t } from '../copy.js';
	import { topics } from '../topics.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>Research · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">Research</h1>
	<p class="lead">{t.researchLead[lang]}</p>
</section>

<ul class="wrap list">
	{#each topics as topic (topic.id)}
		<li>
			<a href={site.to(`research/${topic.slug}/`)} style:--h={topic.hue}>
				<span class="tile"><TopicArt id={topic.id} /></span>
				<span class="name" lang="en">{topic.name}</span>
				<span class="text">
					<strong>{topic.about[lang]}</strong>
					<span>{topic.lead[lang]}</span>
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.list {
		border-top: 1px solid var(--line);
	}
	.list li {
		border-bottom: 1px solid var(--line);
	}
	.list a {
		display: grid;
		grid-template-columns: 132px minmax(0, 1fr) minmax(0, 1.05fr);
		align-items: center;
		gap: 40px;
		padding: 28px 0;
	}
	.tile {
		display: grid;
		place-items: center;
		width: 132px;
		aspect-ratio: 1;
		border-radius: 20px;
		background: hsl(var(--h) 44% 13%);
		color: hsl(var(--h) 78% 82%);
		transition: background 0.24s var(--ease);
	}
	.tile :global(svg) {
		width: 76%;
		height: 76%;
	}
	.name {
		font-size: clamp(26px, 2.5vw, 36px);
		line-height: 1.12;
		font-weight: 560;
		letter-spacing: -0.024em;
		text-wrap: balance;
	}
	.text strong {
		display: block;
		font-size: 18px;
		font-weight: 560;
		letter-spacing: -0.008em;
	}
	.text span {
		display: block;
		margin-top: 8px;
		font-size: 16px;
		line-height: 1.5;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.list a:hover .tile {
		background: hsl(var(--h) 50% 19%);
	}
	.list a:hover .name {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.16em;
	}
	@media (max-width: 900px) {
		.list a {
			grid-template-columns: 88px minmax(0, 1fr);
			gap: 12px 20px;
			align-items: start;
		}
		.tile {
			width: 88px;
			border-radius: 16px;
			grid-row: span 2;
		}
		.text {
			grid-column: 2;
		}
	}
</style>
