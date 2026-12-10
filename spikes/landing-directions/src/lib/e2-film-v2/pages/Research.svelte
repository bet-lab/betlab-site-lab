<script lang="ts">
	// The research areas, one row each: the area's frame of the film, its name, what it is about, and
	// how many of the lab's publications fall in it. The frame is the door to the area's page.
	import { t } from '#lib/site/copy.js';
	import { topics, worksOf } from '#lib/site/topics.js';
	import { getSite, media } from '../context.js';
	import { pictures, say } from '../copy.js';
	import { inkOf, scenes, still } from '../film/index.js';
	import { carry, thinned } from '../motion.js';

	const site = getSite();
	const lang = $derived(site.lang);
</script>

<svelte:head>
	<title>Research · betlab</title>
</svelte:head>

<div class="page" {@attach thinned}>
	<header class="wrap page-head">
		<h1 class="t-page" lang="en">Research</h1>
		<p class="lead">{t.researchLead[lang]} {say.areasLead[lang]}</p>
	</header>

	<ul class="wrap areas">
		{#each topics as topic (topic.id)}
			{@const f = scenes[topic.id]}
			<li style:--tone={inkOf(topic.id)}>
				<a class="shot" href={site.to(`research/${topic.slug}/`)} tabindex="-1" aria-hidden="true" onclick={(e) => carry(e, e.currentTarget)}>
					<img
						src={media(still(topic.id))}
						alt=""
						loading="lazy"
						decoding="async"
						style:object-position="{f.focus[0] * 100}% {f.focus[1] * 100}%"
					/>
				</a>
				<div class="words">
					<h2 class="t-sec" lang="en">
						<a href={site.to(`research/${topic.slug}/`)} onclick={(e) => carry(e, e.currentTarget.closest('li')?.querySelector<HTMLElement>('.shot'))}
							>{topic.name}</a
						>
					</h2>
					<p class="about">{topic.about[lang]}</p>
					<p class="lead-in">{topic.lead[lang]}</p>
					<p class="count">
						<a class="link" href="{site.to('publications/')}?area={topic.slug}">{t.count[lang](worksOf(topic.id).length)}</a>
					</p>
					<p class="sees">{pictures[topic.id][lang]}</p>
				</div>
			</li>
		{/each}
	</ul>
</div>

<style>
	.areas {
		display: grid;
		gap: clamp(56px, 6vw, 88px);
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
		gap: clamp(28px, 4vw, 64px);
		align-items: end;
	}
	.shot {
		display: block;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border-radius: 4px;
		background: var(--film);
	}
	.shot img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: scale 0.7s var(--ease);
	}
	li:has(a:hover) .shot img,
	li:has(a:focus-visible) .shot img {
		scale: 1.025;
	}
	.words {
		display: grid;
		gap: 10px;
		padding-bottom: 4px;
	}
	h2 a {
		text-decoration: underline transparent;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
		transition: text-decoration-color 0.18s var(--ease);
	}
	li:has(a:hover) h2 a,
	h2 a:focus-visible {
		text-decoration-color: var(--tone);
	}
	.about {
		font-size: 18px;
		line-height: 1.4;
	}
	.lead-in {
		color: var(--ink-2);
		font-size: 16px;
		line-height: 1.55;
		max-width: 33em;
		text-wrap: pretty;
	}
	.count {
		margin-top: 6px;
		font-size: 15.5px;
	}
	.sees {
		margin-top: 14px;
		padding-top: 14px;
		border-top: 1px solid var(--line);
		font-size: 14px;
		line-height: 1.5;
		color: var(--ink-2);
		max-width: 36em;
	}
	@media (max-width: 900px) {
		li {
			grid-template-columns: 1fr;
			gap: 18px;
		}
	}
</style>
