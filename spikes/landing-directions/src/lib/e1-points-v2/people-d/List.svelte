<script lang="ts">
	// D, cards: the lab's own statement, then everyone as a card of one size — the picture, the name,
	// the position, the research interest — in groups (faculty, graduate students, …). The grid takes
	// as many columns as the window allows and fills them from the left: one member is one card at the
	// same size as forty, and a group appears or goes with its members. The whole card is the way to
	// the member's profile; its picture goes on to the head of that page.
	import { lab } from '#lib/site/facts.js';
	import { people } from '#lib/site/people.js';
	import { getSite } from '../context.js';
	import { comeBack, leave } from '../people-kit/back.js';
	import { groupName, groupsOf, photoOf, statementParts } from '../people-kit/roster.js';
	import { HERE, PREFIX } from './here.js';

	const site = getSite();
	const lang = $derived(site.lang);
	const groups = groupsOf(people);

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

<div class="wrap groups" bind:this={list}>
	{#each groups as g (g.group)}
		<section class="group" data-group={g.group} aria-labelledby="pd-g-{g.group}">
			<h2 class="gname" id="pd-g-{g.group}" data-group-name>{groupName(g.group, lang)}</h2>
			<ul class="cards">
				{#each g.people as p (p.slug)}
					{@const src = photoOf(p)}
					<li class="card" data-member={p.slug}>
						<div class="pic" data-pic>
							{#if src}<img {src} alt="" loading="lazy" decoding="async" />{/if}
						</div>
						<h3 class="name" lang="en" data-name>
							<a href={site.to(`${HERE}${p.slug}/`)} onclick={() => leave(HERE, PREFIX, p.slug, list)}>{p.name}</a>
						</h3>
						<p class="role" lang="en" data-role>{p.role}</p>
						{#if p.interest}
							<p class="interest" lang="en" data-interest>{p.interest}</p>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.statement {
		display: grid;
		gap: 18px;
		max-width: 62ch;
		margin-top: 30px;
		font-size: clamp(19px, 1.65vw, 23px);
		line-height: 1.52;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.statement p:first-child {
		color: var(--ink);
	}

	/* One grid of columns for the whole list; the groups are laid into it one after another, so a
	   small group shares a row with the next one and a large one takes whole rows of its own. Every
	   card has the width of a column, whatever the number of members. */
	.groups {
		--cols: 5;
		--gap: clamp(16px, 1.7vw, 28px);
		--card: calc((100cqi - (var(--cols) - 1) * var(--gap)) / var(--cols) - 0.5px);
		container-type: inline-size;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: clamp(56px, 5vw, 80px) var(--gap);
		padding-bottom: clamp(24px, 4vw, 56px);
	}
	@media (min-width: 1600px) {
		.groups {
			--cols: 6;
		}
	}
	@media (max-width: 1180px) {
		.groups {
			--cols: 4;
		}
	}
	@media (max-width: 900px) {
		.groups {
			--cols: 3;
		}
	}
	@media (max-width: 640px) {
		.groups {
			--cols: 2;
			--gap: 14px;
		}
	}
	.group {
		flex: 0 1 auto;
		min-width: 0;
	}
	/* the group's name over a fine rule as wide as its cards */
	.gname {
		padding-bottom: 12px;
		margin-bottom: 20px;
		border-bottom: 1px dotted var(--rule);
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
		white-space: nowrap;
	}
	.cards {
		display: flex;
		flex-wrap: wrap;
		gap: 48px var(--gap);
	}
	.card {
		flex: none;
		position: relative;
		width: var(--card);
	}
	/* the frame of the picture: one step lighter than the night, lit softly from above; a picture
	   put in later covers it at the same size */
	.pic {
		position: relative;
		aspect-ratio: 4 / 5;
		overflow: hidden;
		background:
			linear-gradient(180deg, rgb(235 230 220 / 0.05), rgb(235 230 220 / 0) 72%),
			#0e1722;
		box-shadow: inset 0 0 0 1px rgb(235 230 220 / 0.07);
		transition: background-color 0.3s var(--ease);
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 32%;
		transition: opacity 0.3s var(--ease);
	}
	.name {
		margin-top: 18px;
		font-family: var(--display);
		font-size: clamp(18px, 1.55vw, 24px);
		line-height: 1.2;
		font-weight: 400;
		letter-spacing: -0.014em;
		text-wrap: balance;
	}
	/* the whole card answers to the name's link */
	.name a::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.name a {
		transition: color 0.2s;
	}
	.name a:focus-visible {
		outline: none;
	}
	.card:has(a:focus-visible) {
		outline: 2px solid var(--amber);
		outline-offset: 8px;
	}
	.role {
		margin-top: 6px;
		font-size: 15px;
		line-height: 1.42;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.interest {
		margin-top: 6px;
		font-size: 14.5px;
		line-height: 1.42;
		color: var(--ink-3);
		text-wrap: balance;
	}
	@media (hover: hover) {
		.card:hover .pic {
			background-color: #131e2b;
		}
		.card:hover .pic img {
			opacity: 0.92;
		}
		.card:hover .name a {
			color: var(--amber);
		}
	}

	@media (max-width: 640px) {
		.cards {
			row-gap: 36px;
		}
		.name {
			margin-top: 12px;
		}
		.role,
		.interest {
			font-size: 14px;
		}
		.card:has(a:focus-visible) {
			outline-offset: 5px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pic,
		.pic img,
		.name a {
			transition: none;
		}
	}
	.nw {
		white-space: nowrap;
	}
</style>
