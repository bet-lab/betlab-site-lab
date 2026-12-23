<script lang="ts">
	// Contact: the two ways to write to the lab, laid one over the other like the research areas, each a
	// link to its own page beside the strip of the scene that page opens under, and how to reach the lab
	// otherwise.
	import Band from '../Band.svelte';
	import { getSite } from '../context.js';
	import { say } from '../lines.js';
	import Reach from '../Reach.svelte';
	import type { SceneId } from '../scenes.js';
	import { ways } from '#lib/site/copy.js';

	const site = getSite();
	const lang = $derived(site.lang);

	const lead = { en: 'What is your message about?', ko: '어떤 일로 연락하시나요?' };
	const bands: Record<(typeof ways)[number]['id'], SceneId> = { students: 'env', collaboration: 'prob' };
</script>

<svelte:head>
	<title>Contact · betlab</title>
</svelte:head>

<section class="pad pg-top">
	<h1 class="page-h hg" lang="en">Contact</h1>
	<p class="lead hg">{say(lead, lang)}</p>
</section>

<div class="pad cols">
	<ul>
		{#each ways as w (w.id)}
			<li class="hg">
				<a href={site.to(w.path)}>
					<span class="words">
						<strong lang="en">{w.name}</strong>
						<span class="title">{say(w.title, lang)}</span>
					</span>
					<Band id={bands[w.id]} eager class="strip" sizes="(max-width: 599px) 100vw, 50vw" />
				</a>
			</li>
		{/each}
	</ul>
	<aside class="hg"><Reach /></aside>
</div>

<style>
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1.9fr) minmax(0, 0.82fr);
		gap: 56px clamp(40px, 4.4vw, 72px);
		align-items: start;
		margin-top: clamp(44px, 5vw, 80px);
		padding-bottom: clamp(96px, 10vw, 160px);
	}
	li {
		border-top: 1px solid var(--line-2);
	}
	li:last-child {
		border-bottom: 1px solid var(--line-2);
	}
	li a {
		display: grid;
		grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.5fr);
		gap: clamp(20px, 2.6vw, 40px);
		padding: clamp(18px, 1.7vw, 24px) 0;
	}
	.words {
		padding-top: 2px;
	}
	strong {
		display: block;
		font-size: var(--t-2);
		line-height: 1.12;
		font-weight: 300;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.title {
		display: block;
		margin-top: 10px;
		font-size: 16px;
		line-height: 1.45;
		color: var(--ink-2);
		text-wrap: balance;
	}
	li :global(.strip) {
		height: clamp(140px, 13vw, 200px);
	}
	/* the buildings rise a little out of their stratum */
	li a:is(:hover, :focus-visible) :global(.strip .fg) {
		transform: translateY(-3%);
	}
	li a:is(:hover, :focus-visible) strong {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
	}
	@media (max-width: 900px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
		/* the lab's address is the third stratum: its own line closes the second */
		li:last-child {
			border-bottom: 0;
		}
	}
	/* a phone: the strip over the words, low enough for both ways to stand in the first window */
	@media (max-width: 599px) {
		li a {
			grid-template-columns: minmax(0, 1fr);
			gap: 14px;
		}
		li :global(.strip) {
			order: -1;
			height: clamp(120px, 34vw, 160px);
		}
		.title {
			margin-top: 6px;
		}
	}
</style>
