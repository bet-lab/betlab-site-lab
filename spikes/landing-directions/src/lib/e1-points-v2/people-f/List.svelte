<script lang="ts">
	// F, the wall: everyone as an upright picture of one size, set close together in one wall that takes
	// as many columns as the window allows, the name and position small under each. Pointing at a
	// picture (or reaching it with the keyboard) brings up, over it, the research interest and the signs
	// of the research areas; on a touch screen they stand under the position. The groups are a choice
	// above the wall (all, or one group), made from the members themselves: one group, no choice. The
	// whole picture is the way to the member's profile, and the same frame opens it.
	import { t } from '#lib/site/copy.js';
	import { lab } from '#lib/site/facts.js';
	import { areasOf, people } from '#lib/site/people.js';
	import { topics } from '#lib/site/topics.js';
	import AreaMark from '../AreaMark.svelte';
	import { getSite } from '../context.js';
	import { comeBack, leave } from '../people-kit/back.js';
	import { groupName, groupsOf, photoOf, statementParts } from '../people-kit/roster.js';
	import { say } from './copy.js';
	import { HERE, PREFIX } from './here.js';

	const site = getSite();
	const lang = $derived(site.lang);
	const groups = groupsOf(people);
	const tiles = people.map((p) => ({ p, areas: areasOf(p).map((id) => topics.find((x) => x.id === id)!) }));

	/** the group shown alone, or none (everyone) */
	let only = $state<string | null>(null);

	let list: HTMLElement | undefined = $state();
	comeBack(HERE, PREFIX, () => list);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<section class="wrap opening">
	<h1 class="h-page" lang="en">People</h1>
	<div class="statement" lang="en">
		{#each lab.statement as p (p)}
			<p>{#each statementParts(p) as part, i (i)}{#if part.keep}<span class="nw">{part.text}</span>{:else}{part.text}{/if}{/each}</p>
		{/each}
	</div>
</section>

<div class="wrap wall-wrap">
	{#if groups.length > 1}
		<div class="chips" role="group" aria-label={say.groups[lang]} data-choice>
			<button type="button" class="chip" aria-pressed={only === null} onclick={() => (only = null)}>{say.everyone[lang]}</button>
			{#each groups as g (g.group)}
				<button type="button" class="chip" aria-pressed={only === g.group} onclick={() => (only = g.group)} data-group-name>{groupName(g.group, lang)}</button>
			{/each}
		</div>
	{/if}

	<ul class="wall" aria-label={t.members[lang]} bind:this={list}>
		{#each tiles as { p, areas } (p.slug)}
			{@const src = photoOf(p)}
			<li class="tile" data-member={p.slug} data-group={p.group} hidden={only !== null && p.group !== only}>
				<div class="pic" data-pic>
					{#if src}<img {src} alt="" loading="lazy" decoding="async" />{/if}
				</div>
				<h2 class="name" lang="en" data-name>
					<a href={site.to(`${HERE}${p.slug}/`)} onclick={() => leave(HERE, PREFIX, p.slug, list)}>{p.name}</a>
				</h2>
				<p class="role" lang="en" data-role>{p.role}</p>
				{#if p.interest || areas.length}
					<div class="over">
						{#if p.interest}
							<p class="interest" lang="en" data-interest>{p.interest}</p>
						{/if}
						{#if areas.length}
							<span class="areas" role="img" aria-label={areas.map((a) => a.name).join(', ')}>
								{#each areas as a (a.id)}
									<AreaMark area={a.id} />
								{/each}
							</span>
						{/if}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.statement {
		display: grid;
		gap: 14px;
		max-width: 60ch;
		margin-top: 26px;
		font-size: clamp(17px, 1.35vw, 19.5px);
		line-height: 1.55;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.statement p:first-child {
		color: var(--ink);
	}

	.wall-wrap {
		padding-bottom: clamp(56px, 7vw, 112px);
	}
	.chips {
		margin-bottom: 28px;
	}

	/* one wall, as many columns as fit, the pictures close together */
	.wall {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(calc(50% - 4px), 164px), 1fr));
		gap: 30px 8px;
	}
	.tile {
		position: relative;
		display: flex;
		flex-direction: column;
	}
	.tile[hidden] {
		display: none;
	}
	/* the frame: an even grain, like paper waiting for its print; a picture covers it */
	.pic {
		aspect-ratio: 3 / 4;
		overflow: hidden;
		background-color: #0d1520;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.92 0 0 0 0 0.9 0 0 0 0 0.86 0.13 0 0 0 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
		background-size: 180px 180px;
		transition: filter 0.3s var(--ease);
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
	}
	.name {
		margin-top: 12px;
		font-family: var(--display);
		font-size: clamp(17px, 1.4vw, 20px);
		line-height: 1.22;
		font-weight: 400;
		letter-spacing: -0.01em;
		text-wrap: balance;
	}
	.name a {
		transition: color 0.2s;
	}
	/* the whole tile answers to the name's link */
	.name a::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	.name a:focus-visible {
		outline: none;
	}
	.tile:has(a:focus-visible) {
		outline: 2px solid var(--amber);
		outline-offset: 5px;
	}
	.role {
		margin-top: 4px;
		font-size: 14px;
		line-height: 1.4;
		color: var(--ink-3);
		text-wrap: balance;
	}

	/* what the person works on, over the picture's lower part while it is pointed at or reached */
	.over {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		aspect-ratio: 3 / 4;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		gap: 10px;
		padding: 14px 14px 13px;
		background: linear-gradient(to top, rgb(6 13 22 / 0.94), rgb(6 13 22 / 0.78) 46%, rgb(6 13 22 / 0) 82%);
		opacity: 0;
		transform: translateY(6px);
		transition:
			opacity 0.28s var(--ease),
			transform 0.28s var(--ease);
		pointer-events: none;
	}
	.interest {
		font-size: 14.5px;
		line-height: 1.38;
		color: var(--ink);
		text-wrap: balance;
	}
	.areas {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.areas :global(.mark) {
		color: var(--ink-2);
	}
	@media (hover: hover) {
		.tile:hover .over {
			opacity: 1;
			transform: none;
		}
		.tile:hover .name a {
			color: var(--amber);
		}
		.tile:hover .pic {
			filter: brightness(1.18);
		}
	}
	.tile:has(a:focus-visible) .over {
		opacity: 1;
		transform: none;
	}
	/* no pointer to bring it up: it stands under the position */
	@media (hover: none) {
		.over {
			position: static;
			aspect-ratio: auto;
			gap: 6px;
			margin-top: 6px;
			padding: 0;
			background: none;
			opacity: 1;
			transform: none;
		}
		.interest {
			font-size: 13.5px;
			color: var(--ink-2);
		}
	}
	@media (max-width: 640px) {
		.wall {
			gap: 26px 8px;
		}
		.name {
			margin-top: 10px;
		}
		.role {
			font-size: 13.5px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.over,
		.pic,
		.name a {
			transition: none;
		}
		.over {
			transform: none;
		}
	}
	.nw {
		white-space: nowrap;
	}
</style>
