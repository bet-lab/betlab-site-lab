<script lang="ts">
	// The members, as cards: the lab's own statement, then everyone as a card of one size — a small
	// picture, the name and the position — in groups (faculty, graduate students, …); the research
	// interest is left to the profile. The grid takes as many columns as the window allows and fills
	// them from the left: one member is one card at the same size as forty, and a group appears or goes
	// with its members. The whole card is the way to the member's profile; its picture goes on to the
	// head of that page. Pointed at, a member's ring lights, and so do the rings of the members they have written with,
	// their runs of dots turned to one another.
	import { coauthorsOf, people } from '#lib/site/people.js';
	import { getSite, read } from '../context.js';
	import { listWay } from '#lib/people-kit/back.js';
	import { firstOf, photoOf } from '../people-kit/photos.js';
	import { groupName, groupsOf } from '#lib/people-kit/roster.js';
	import Opening from '../people-kit/Opening.svelte';
	import { frame } from './frame/frame.js';
	import { HERE as here, PREFIX as prefix } from './here.js';
	import { apart, middleOf, restOf, towards } from './orbit.js';

	const site = getSite();
	const lang = $derived(site.lang);
	const groups = groupsOf(people);
	/** the first six members in the list's order, whatever the window (their pictures load at once) */
	const early = firstOf(groups.flatMap((g) => g.people), 6);

	let list: HTMLElement | undefined = $state();
	listWay(here, prefix, () => list, read);

	const wrote = new Map(people.map((p) => [p.slug, coauthorsOf(p).map((q) => q.slug)]));
	/** how far the rings of those who look at one another are turned (degrees), while one of them is pointed at */
	let turns = $state.raw<Record<string, number>>({});
	let asked = '';
	const point = (slug: string) => {
		if (slug === asked) return;
		asked = slug;
		const spot = (s: string) => {
			const pic = list?.querySelector(`[data-member="${s}"] [data-pic]`);
			return pic ? middleOf(pic) : null;
		};
		const own = spot(slug), next: Record<string, number> = {};
		if (own) {
			let near = Infinity;
			for (const s of wrote.get(slug) ?? []) {
				const at = spot(s);
				if (!at) continue;
				next[s] = towards(at, own, restOf(s));
				// (they look at the nearest of them)
				const d = apart(own, at);
				if (d < near) [near, next[slug]] = [d, towards(own, at, restOf(slug))];
			}
		}
		turns = next;
	};
	const leave = () => {
		asked = '';
		turns = {};
	};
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
					<li
						class={['card', { with: p.slug in turns }]}
						data-member={p.slug}
						style:--rest="{restOf(p.slug)}deg"
						style:--turn={p.slug in turns ? `${turns[p.slug]}deg` : null}
						onpointermove={(e) => e.pointerType === 'mouse' && point(p.slug)}
						onpointerleave={(e) => e.pointerType === 'mouse' && leave()}
						onfocusin={(e) => (e.target as Element).matches(':focus-visible') && point(p.slug)}
						onfocusout={leave}
					>
						<div class="pic" class:photo={!!ph} data-pic data-frame="card" {@attach frame}>
							{#if ph}<img {...ph} sizes="(max-width: 295px) calc(41vw - 22.5px), (max-width: 1026px) 99px, (max-width: 1504px) 9.6vw, 145px" alt="" loading={early.has(p.slug) ? 'eager' : 'lazy'} decoding="async" />{/if}
						</div>
						<h3 class="name" lang="en" data-name>
							<a href={site.to(`${here}${p.slug}/`)}>{p.name}</a>
						</h3>
						<p class="role" lang="en" data-role>{p.role}</p>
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
		/* opened by its address (`#…-g-graduate`), the name stands clear of the head line */
		scroll-margin-top: calc(var(--head) + 16px);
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
	/* the frame of the picture (frame/frame.css draws it): smaller than the card; a picture put in
	   later fills its disc at the same size */
	.pic {
		width: min(100%, var(--pic));
		aspect-ratio: 4 / 5;
	}
	/* everyone's run of dots rests in a place of its own (orbit.ts). A member pointed at who has written with nobody here
	   turns it a quarter of the way round; those who have look at one another */
	.card .pic[data-frame='card']::after {
		rotate: var(--turn, var(--rest));
	}
	@media (hover: hover) {
		.card:hover .pic[data-frame='card']::after {
			rotate: var(--turn, calc(var(--rest) + 90deg));
		}
	}
	.card:has(a:focus-visible) .pic[data-frame='card']::after {
		rotate: var(--turn, calc(var(--rest) + 90deg));
	}
	.card.with .pic[data-frame='card']::after {
		opacity: 1;
		filter: brightness(1.18);
	}
	:global(html[data-e1v4-theme='light']) .card.with .pic[data-frame='card']::after {
		filter: brightness(0.82);
	}
	/* an engine without container units (Safari before 16) has no column to size a card by and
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
		/* reached going back up the page, the card stops with its picture and its ring (8 + 2px) clear of the head
		   line: the link sits the picture (4 : 5) and 14px below the card's top */
		scroll-margin-top: calc(var(--head) + 36px + min(var(--card), var(--pic)) * 1.25);
		/* the name alone, back on the list in a window too low for the card (people-kit/back.ts): clear of the head
		   line with room for the ring */
		--clear: 12px;
	}
	/* the keyboard's ring goes round the whole card where the card can tell its link has the focus;
	   elsewhere the link keeps its own */
	@supports selector(:has(a:focus-visible)) {
		.name a:focus-visible {
			outline: none;
		}
		.card:has(a:focus-visible) {
			outline: 2px solid var(--amber);
			outline-offset: 8px;
		}
	}
	.role {
		margin-top: 5px;
		font-size: 14.5px;
		line-height: 1.42;
		color: var(--ink-2);
		text-wrap: balance;
	}
	@media (hover: hover) {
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
		.role {
			font-size: 13.5px;
		}
		.card:has(a:focus-visible) {
			outline-offset: 5px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.name a {
			transition: none;
		}
	}
</style>
