<script lang="ts">
	// D, cards: the lab's own statement, then everyone as a card of one size — a small picture, the name,
	// the position, the research interest — in groups (faculty, graduate students, …). The grid takes
	// as many columns as the window allows and fills them from the left: one member is one card at the
	// same size as forty, and a group appears or goes with its members. The whole card is the way to
	// the member's profile; its picture goes on to the head of that page. Other candidates' profiles
	// open from this same list under their own address (`here`) and pictures' prefix (`prefix`).
	import { people } from '#lib/site/people.js';
	import { getSite } from '../context.js';
	import { comeBack, leave } from '../people-kit/back.js';
	import { firstOf, photoOf } from '../people-kit/photos.js';
	import { groupName, groupsOf } from '../people-kit/roster.js';
	import Opening from '../people-kit/Opening.svelte';
	import { HERE, PREFIX } from './here.js';

	let { here = HERE, prefix = PREFIX }: { here?: string; prefix?: string } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	const groups = groupsOf(people);
	/** the first row of cards on a wide window */
	const early = firstOf(groups.flatMap((g) => g.people), 6);

	let list: HTMLElement | undefined = $state();
	// the address does not change while a list stands
	// svelte-ignore state_referenced_locally
	comeBack(here, prefix, () => list);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<Opening />

<div class="wrap groups" bind:this={list}>
	{#each groups as g (g.group)}
		<section class="group" data-group={g.group} aria-labelledby="{prefix}-g-{g.group}">
			<h2 class="gname" id="{prefix}-g-{g.group}" data-group-name>{groupName(g.group, lang)}</h2>
			<ul class="cards">
				{#each g.people as p (p.slug)}
					{@const ph = photoOf(p)}
					<li class="card" data-member={p.slug}>
						<div class="pic" data-pic>
							{#if ph}<img {...ph} sizes="(max-width: 1026px) 120px, (max-width: 1504px) 11.7vw, 176px" alt={p.name} loading={early.has(p.slug) ? 'eager' : 'lazy'} decoding="async" />{/if}
						</div>
						<h3 class="name" lang="en" data-name>
							<a href={site.to(`${here}${p.slug}/`)} onclick={() => leave(here, prefix, p.slug, list)}>{p.name}</a>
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
	/* One grid of columns for the whole list; the groups are laid into it one after another, so a
	   small group shares a row with the next one and a large one takes whole rows of its own. Every
	   card has the width of a column, whatever the number of members. */
	.groups {
		--cols: 6;
		--gap: clamp(16px, 1.7vw, 28px);
		/* the picture's width: smaller than the card, so the pictures stay a part of the list */
		--pic: clamp(120px, 11.7vw, 176px);
		--card: calc((100cqi - (var(--cols) - 1) * var(--gap)) / var(--cols) - 0.5px);
		container-type: inline-size;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: clamp(56px, 5vw, 80px) var(--gap);
		padding-bottom: clamp(24px, 4vw, 56px);
	}
	@media (max-width: 1279px) {
		.groups {
			--cols: 5;
		}
	}
	@media (max-width: 1023px) {
		.groups {
			--cols: 4;
		}
	}
	@media (max-width: 760px) {
		.groups {
			--cols: 3;
		}
	}
	@media (max-width: 560px) {
		.groups {
			--cols: 2;
			--gap: 14px;
		}
	}
	.group {
		flex: 0 1 auto;
		min-width: 0;
		/* a word wider than a card (a very long name) breaks rather than runs out */
		overflow-wrap: break-word;
	}
	/* the group's name over a fine rule as wide as its cards: the name takes no width of its own (the
	   cards set it), and a name longer than one card goes on to a second line */
	.gname {
		width: 0;
		min-width: 100%;
		text-wrap: balance;
		padding-bottom: 12px;
		margin-bottom: 20px;
		border-bottom: 1px dotted var(--rule);
		font-size: 14px;
		line-height: 1.3;
		font-weight: 520;
		letter-spacing: 0.01em;
		color: var(--ink-3);
	}
	.cards {
		display: flex;
		flex-wrap: wrap;
		gap: 40px var(--gap);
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
		width: min(100%, var(--pic));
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
		margin-top: 14px;
		font-family: var(--display);
		font-size: clamp(17px, 1.3vw, 20px);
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
		margin-top: 5px;
		font-size: 14.5px;
		line-height: 1.42;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.interest {
		margin-top: 5px;
		font-size: 14px;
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

	@media (max-width: 560px) {
		.cards {
			row-gap: 36px;
		}
		.name {
			margin-top: 12px;
		}
		.role,
		.interest {
			font-size: 13.5px;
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
</style>
