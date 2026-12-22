<script lang="ts">
	// The research page: the areas laid one over another like strata. Each is a row with its name
	// and what it is about beside a strip of its scene; a row is a link to the area's own page. The
	// list takes as many areas as there are.
	import Band from '../Band.svelte';
	import { getSite } from '../context.js';
	import { say } from '../lines.js';
	import { sceneOf } from '../scenes.js';
	import { t } from '#lib/site/copy.js';
	import { topics } from '#lib/site/topics.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>Research · betlab</title>
</svelte:head>

<section class="pad pg-top head">
	<h1 class="page-h hg" lang="en">Research</h1>
	<p class="lead hg">{say(t.researchLead, lang)}</p>
</section>

<ul class="pad list">
	{#each topics as topic (topic.id)}
		<li class="hg">
			<a href={site.to(`research/${topic.slug}/`)}>
				<span class="words">
					<span class="name" lang="en">{topic.name}</span>
					<span class="about">{say(topic.about, lang)}</span>
					<span class="text">{say(topic.lead, lang)}</span>
				</span>
				<Band id={sceneOf[topic.id]} sizes="(max-width: 900px) 100vw, 62vw" class="strip" />
			</a>
		</li>
	{/each}
</ul>

<style>
	.head {
		padding-bottom: clamp(48px, 5.6vw, 88px);
	}
	.list {
		padding-bottom: clamp(96px, 10vw, 160px);
	}
	.list li {
		border-top: 1px solid var(--line-2);
	}
	.list li:last-child {
		border-bottom: 1px solid var(--line-2);
	}
	.list a {
		display: grid;
		grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.6fr);
		gap: clamp(28px, 4vw, 64px);
		padding: clamp(20px, 2vw, 28px) 0;
	}
	.words {
		display: flex;
		flex-direction: column;
		padding-top: 2px;
	}
	.name {
		font-size: var(--t-2);
		line-height: 1.12;
		font-weight: 300;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.about {
		text-wrap: balance;
		margin-top: 14px;
		font-size: 16px;
		line-height: 1.45;
		font-weight: 500;
	}
	.text {
		margin-top: 8px;
		max-width: 28em;
		font-size: 15px;
		line-height: 1.6;
		color: var(--ink-3);
		text-wrap: pretty;
	}
	.list :global(.strip) {
		height: clamp(168px, 16.5vw, 268px);
	}
	/* the buildings rise a little out of their stratum */
	.list a:hover :global(.strip .fg) {
		transform: translateY(-3%);
	}
	.list a:hover .name {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
	}
	@media (max-width: 900px) {
		.list a {
			grid-template-columns: 1fr;
			gap: 16px;
		}
		.list :global(.strip) {
			order: -1;
			height: clamp(150px, 42vw, 220px);
		}
		.text {
			display: none;
		}
	}
</style>
