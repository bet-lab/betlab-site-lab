<script lang="ts">
	// The members, as cards: the lab's own statement, then everyone as a card of one size — a small
	// picture, the name, the position, the research interest — in groups (faculty, graduate students,
	// …). The grid takes as many columns as the window allows and fills them from the left: one member
	// is one card at the same size as forty, and a group appears or goes with its members. The whole
	// card is the way to the member's profile; its picture goes on to the head of that page.
	// The words fade under the head line as the site's words do (`hg`); the card itself and its picture
	// do not, so the card's focus ring and the frame's own motion stay whole.
	import { people } from '#lib/site/people.js';
	import { listWay } from '#lib/people-kit/back.js';
	import { groupName, groupsOf } from '#lib/people-kit/roster.js';
	import { getSite, read } from '../context.js';
	import { frame } from './frame/frame.js';
	import { HERE as here, PREFIX as prefix } from './here.js';
	import Opening from './Opening.svelte';
	import { firstOf, photoOf } from './photos.js';

	const site = getSite();
	const lang = $derived(site.lang);
	const groups = groupsOf(people);
	/** the first six members in the list's order, whatever the window (their pictures load at once) */
	const early = firstOf(groups.flatMap((g) => g.people), 6);

	let list: HTMLElement | undefined = $state();
	listWay(here, prefix, () => list, read);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<Opening />

<div class="pad groups" bind:this={list}>
	{#each groups as g (g.group)}
		<section class="group" data-group={g.group} aria-labelledby="{prefix}-g-{g.group}">
			<h2 class="gname hg" id="{prefix}-g-{g.group}" data-group-name>{groupName(g.group, lang)}</h2>
			<ul class="cards">
				{#each g.people as p (p.slug)}
					{@const ph = photoOf(p)}
					<li class="card" data-member={p.slug}>
						<div class="pic" class:photo={!!ph} data-pic data-frame="card" {@attach frame}>
							{#if ph}<img {...ph} sizes="(max-width: 295px) calc(41vw - 22.5px), (max-width: 1026px) 99px, (max-width: 1504px) 9.6vw, 145px" alt="" loading={early.has(p.slug) ? 'eager' : 'lazy'} decoding="async" />{/if}
						</div>
						<h3 class="name" lang="en" data-name>
							<a href={site.to(`${here}${p.slug}/`)}><span class="hg">{p.name}</span></a>
						</h3>
						<p class="role hg" lang="en" data-role>{p.role}</p>
						{#if p.interest}
							<p class="interest hg" lang="en" data-interest>{p.interest}</p>
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	/* the words fade as they cross the head line (`exit-crossing`, as on the profile and the opening): in a window lower
	   than a two-line role the site's `exit` range would begin only when the role's foot came into it */
	@supports (animation-timeline: view()) {
		.groups :global(.hg) {
			animation-range: exit-crossing 0% exit-crossing calc(100% + 44px);
		}
	}
	/* One grid of columns for the whole list; the groups are laid into it one after another, so a
	   small group shares a row with the next one and a large one takes whole rows of its own. Every
	   card has the width of a column, whatever the number of members. */
	.groups {
		/* the site's third ink (#6a707a) reads 4.48 : 1 on the paper, under the 4.5 small text needs; on this page it is
		   taken one step darker, the same grey (4.97 : 1) */
		--ink-3: #636973;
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
		padding-bottom: clamp(96px, 10vw, 160px);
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
	/* the group's name over a hairline as wide as its cards, as the site names a list: the name takes no
	   width of its own (the cards set it), and a name longer than one card goes on to a second line */
	.gname {
		width: 0;
		min-width: 100%;
		text-wrap: balance;
		padding-bottom: 12px;
		margin-bottom: 20px;
		border-bottom: 1px solid var(--line-2);
		font-size: 14.5px;
		line-height: 1.3;
		font-weight: 500;
		letter-spacing: 0;
		color: var(--ink-3);
		/* opened by its address (`#…-g-graduate`), the name stands clear of the head line, where words fade (44px) */
		scroll-margin-top: calc(var(--head) + 52px);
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
	/* the frame of the picture (#lib/people-kit/frame/frame.css draws it): smaller than the card; a
	   picture put in later fills its disc at the same size */
	.pic {
		width: min(100%, var(--pic));
		aspect-ratio: 4 / 5;
	}
	/* an engine without container units (older than the build's targets, which all have them; kept as E1 v2
	   keeps it — see the note's "older engines") has no column to size a card by and
	   sizes it by what it holds: there a frame with a picture keeps the width it has elsewhere (its
	   own, or below a 295px window that of a card of two columns: half the window less the side and
	   the gap), so that the card is as wide whichever file the browser chose and the `sizes` above
	   hold; a card without a picture is as wide as its words */
	@supports not (width: 1cqi) {
		.pic.photo {
			width: min(var(--pic), 50vw - 27.5px);
		}
	}
	.name {
		margin-top: 14px;
		font-size: clamp(17px, 1.3vw, 20px);
		line-height: 1.24;
		font-weight: 400;
		letter-spacing: -0.012em;
	}
	.name span {
		display: inline-block;
		text-wrap: balance;
	}
	/* the whole card answers to the name's link; it lies over the words under the name too, which fade under the
	   head line by a mask (and so stand in a layer of their own) */
	.name a::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	/* reached going back up the page, the card stops with its picture and its ring (8 + 2px) clear of the head line,
	   which the picture passes under: the link sits the picture (4 : 5) and 14px below the card's top */
	.name a {
		scroll-margin-top: calc(var(--head) + 36px + min(var(--card), var(--pic)) * 1.25);
		/* the name alone, back on the list in a window too low for the card (people-kit/back.ts): clear of the head
		   line's fade (44px) with room for the ring */
		--clear: 52px;
	}
	/* an engine without container units: the picture is as wide as said above (`.pic.photo`), and the margin
	   measures it so — with `--card` the declaration above would not hold there, and would leave no margin */
	@supports not (width: 1cqi) {
		.name a {
			scroll-margin-top: calc(var(--head) + 36px + min(var(--pic), 50vw - 27.5px) * 1.25);
		}
	}
	/* the keyboard's ring goes round the whole card where the card can tell its link has the focus;
	   elsewhere the link keeps its own */
	@supports selector(:has(a:focus-visible)) {
		.name a:focus-visible {
			outline: none;
		}
		.card:has(a:focus-visible) {
			outline: 2px solid var(--ink);
			outline-offset: 8px;
			border-radius: 2px;
		}
	}
	.role {
		margin-top: 5px;
		font-size: 14.5px;
		line-height: 1.42;
		font-weight: 500;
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
	/* as the site's names of a link: a line under the name while the card is pointed at or reached */
	.name a:focus-visible span {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.18em;
	}
	@media (hover: hover) {
		.card:hover .name span {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.18em;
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
</style>
