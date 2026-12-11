<script lang="ts">
	// The lab's members as equals: four names of one size, each written in dots and each a door to
	// the person's own page. Pointing at a name (or reaching it with the keyboard) lights it.
	import { people } from '#lib/site/people.js';
	import { getSite } from '../context.js';
	import DotName from './DotName.svelte';
	import { HOME } from './roster.js';

	const site = getSite();
	let on: string | null = $state(null);
	let focused: string | null = $state(null);
	/** the name lit by the pointer, or else by the keyboard; the others step back */
	const lit = $derived(on ?? focused);
</script>

<svelte:head>
	<title>People · betlab</title>
</svelte:head>

<section class="wrap list">
	<h1 lang="en">People</h1>
	<ul>
		{#each people as p (p.slug)}
			<li>
				<a
					href={site.to(`${HOME}${p.slug}/`)}
					data-pa-person={p.slug}
					onpointerenter={(e) => {
						if (e.pointerType === 'mouse') on = p.slug;
					}}
					onpointerleave={() => {
						if (on === p.slug) on = null;
					}}
					onpointerdown={() => (on = p.slug)}
					onfocus={() => (focused = p.slug)}
					onblur={() => {
						if (focused === p.slug) focused = null;
					}}
				>
					<h2 lang="en"><DotName person={p} kind="list" lit={lit === p.slug} dim={lit !== null && lit !== p.slug} /></h2>
					<p class="role" lang="en">{p.role}</p>
					{#if p.interest}<p class="interest" lang="en">{p.interest}</p>{/if}
				</a>
			</li>
		{/each}
	</ul>
</section>

<style>
	.list {
		animation: pa-in 0.5s var(--ease) both;
		padding-top: calc(var(--head) + clamp(40px, 6.4vw, 92px));
		padding-bottom: clamp(56px, 7vw, 112px);
	}
	h1 {
		font-family: var(--display);
		font-size: clamp(28px, 2.6vw, 40px);
		line-height: 1.1;
		font-weight: 340;
		letter-spacing: -0.02em;
		color: var(--ink-2);
	}
	ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: clamp(32px, 4vw, 72px);
		margin-top: clamp(28px, 3.4vw, 52px);
	}
	li {
		border-top: 1px dotted var(--rule);
	}
	a {
		display: block;
		height: 100%;
		padding: clamp(26px, 2.6vw, 40px) 0 clamp(34px, 3.4vw, 56px);
	}
	h2 {
		font-size: clamp(44px, 6.1vw, 128px);
		line-height: 1;
	}
	.role {
		margin-top: clamp(16px, 1.5vw, 24px);
		font-size: 17px;
		line-height: 1.45;
		color: var(--ink-2);
		transition: color 0.25s;
	}
	.interest {
		margin-top: 2px;
		font-size: 16px;
		line-height: 1.45;
		color: var(--ink-3);
		transition: color 0.25s;
	}
	.role,
	.interest {
		text-wrap: balance;
	}
	a:hover .role,
	a:focus-visible .role {
		color: var(--ink);
	}
	a:hover .interest,
	a:focus-visible .interest {
		color: var(--ink-2);
	}
	a:focus-visible {
		outline-offset: 6px;
	}
	/* back from a person's page by pointer: the link holds the focus for the keys, without a ring */
	/* the mark is set by the roster, not in this markup */
	a:global([data-pa-quiet]):focus-visible {
		outline-color: transparent;
	}
	/* the page's text comes in by itself: the site's cross-fade is skipped between People pages */
	@keyframes pa-in {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.list {
			animation: none;
		}
	}
	@media (max-width: 900px) {
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
		h2 {
			font-size: clamp(40px, 12.4vw, 76px);
		}
		a {
			padding: 22px 0 28px;
		}
	}
</style>
