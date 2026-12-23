<script lang="ts">
	// Contact: the two ways to write to the lab, each a door to its own page, and how to reach the lab
	// otherwise. A door is a frame of the film, its colour coming in as it stands on the page: the room
	// someone sits and works in, and the front of a building of offices.
	import { t, ways } from '#lib/site/copy.js';
	import { getSite } from '../context.js';
	import { say } from '../copy.js';
	import type { SceneId } from '../film/types.js';
	import { inkOf } from '../film/index.js';
	import Frame from '../Frame.svelte';
	import Held from '../Held.svelte';
	import { thinned } from '../motion.js';
	import Reach from '../Reach.svelte';

	const site = getSite();
	const lang = $derived(site.lang);
	const frames: Record<(typeof ways)[number]['id'], SceneId> = { students: 'environment', collaboration: 'probabilistic' };
</script>

<svelte:head>
	<title>Contact · betlab</title>
</svelte:head>

<div class="page" {@attach thinned}>
	<header class="wrap page-head">
		<h1 class="t-page" lang="en">Contact</h1>
		<p class="lead"><Held text={say.contactLead[lang]} loose /></p>
	</header>

	<div class="wrap cols">
		<ul class="ways">
			{#each ways as w, i (w.id)}
				<li style:--tone={inkOf(frames[w.id])}>
					<a href={site.to(w.path)}>
						<span class="shot"><Frame id={frames[w.id]} when="now" delay={0.15 + i * 0.16} eager /></span>
						<span class="words">
							<strong class="t-sec" lang="en">{w.name}</strong>
							<span class="title"><Held text={w.title[lang]} /></span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
		<aside><Reach /></aside>
	</div>
</div>

<style>
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 3fr);
		gap: 56px clamp(40px, 5vw, 80px);
		align-items: start;
	}
	.ways {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px 14px;
	}
	.ways a {
		display: grid;
		gap: 16px;
	}
	.shot {
		position: relative;
		display: block;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: 4px;
		background: var(--film);
	}
	.shot :global(.frame) {
		transition: scale 0.7s var(--ease);
	}
	.ways a:is(:hover, :focus-visible) .shot :global(.frame) {
		scale: 1.025;
	}
	.words {
		display: grid;
		gap: 5px;
	}
	/* named in the page's hand, underlined in the colour its frame lays on */
	strong {
		text-decoration: underline transparent;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.18s var(--ease);
	}
	.ways a:is(:hover, :focus-visible) strong {
		text-decoration-color: var(--tone);
	}
	.title {
		color: var(--ink-2);
	}
	/* one hairline over how to reach the lab */
	aside {
		padding-top: 18px;
		border-top: 1px solid var(--line);
	}
	@media (max-width: 900px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
			gap: 44px;
		}
		aside {
			padding-top: 24px;
		}
	}
	/* a phone: the doors one over the other, low enough for both to stand in the first window */
	@media (max-width: 599px) {
		.ways {
			grid-template-columns: minmax(0, 1fr);
			gap: 26px;
		}
		.ways a {
			gap: 12px;
		}
		.shot {
			aspect-ratio: 2 / 1;
		}
	}
</style>
