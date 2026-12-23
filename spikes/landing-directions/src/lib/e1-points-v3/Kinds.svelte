<script lang="ts">
	// Up to 900px, over a long list of publications: its kinds as a row of links that stays under the head line
	// while the list is read. The kind being read stands over the line of dots that marks a place on this site,
	// with its year at the row's end (where the years have no column of their own). Before the list begins
	// nothing is marked, and the row is a row of links. A wider window has no such row: the years stand in a
	// column that stays.
	import { page } from '$app/state';

	let { label, items }: { label: string; items: readonly { id: string; name: string; full: string }[] } = $props();

	let row = $state<HTMLElement>();
	let kind = $state<string>();
	let year = $state<string>();

	$effect(() => {
		// read again when a choice has changed the list
		const ids = items.map((x) => x.id);
		const named = page.url.hash;
		const narrow = matchMedia('(max-width: 900px)');
		let frame = 0;
		const read = () => {
			frame = 0;
			if (!row || !narrow.matches) return;
			const line = row.getBoundingClientRect().bottom;
			// a kind is read from where a link to it comes to rest (its heading 20px under the row) …
			const kinds = ids.map((id) => document.getElementById(id)).filter((e) => e !== null);
			const top = (e: HTMLElement) => e.getBoundingClientRect().top - line;
			let part = kinds.findLast((e) => top(e) <= 24);
			// … but in a tall window the page may end before the last ones get there. They share its end: read there is the
			// one the address names (a link to it was pressed), or else, once the list has begun, the last
			if (document.documentElement.scrollHeight - innerHeight - scrollY < 2) {
				const rest = kinds.filter((e) => top(e) > 16 && top(e) + line < innerHeight);
				part = rest.find((e) => `#${e.id}` === named) ?? (part && rest.at(-1)) ?? part;
			}
			// … and a year from where its own heading has gone under the row
			const years = [...(part?.querySelectorAll<HTMLElement>('[data-year]') ?? [])];
			kind = part?.id;
			year = years.findLast((e) => e.getBoundingClientRect().bottom <= line + 6)?.dataset.year;
		};
		const soon = () => (frame ||= requestAnimationFrame(read));
		soon();
		addEventListener('scroll', soon, { passive: true });
		addEventListener('resize', soon);
		return () => {
			cancelAnimationFrame(frame);
			removeEventListener('scroll', soon);
			removeEventListener('resize', soon);
		};
	});
</script>

<nav class="kinds" aria-label={label} bind:this={row}>
	{#each items as x (x.id)}
		<a href="#{x.id}" aria-label={x.full} aria-current={kind === x.id ? 'location' : undefined}><span>{x.name}</span></a>
	{/each}
	<!-- the year's own heading says it to a screen reader -->
	<p class="now" aria-hidden="true">{year ?? ''}</p>
</nav>

<style>
	.kinds {
		display: none;
	}
	@media (max-width: 900px) {
		/* the page's own ground, whole and as wide as the window: nothing of the list shows through or beside it */
		.kinds {
			/* half the room between two words: it is theirs to be pressed, the shortest being 26px wide */
			--half: clamp(7px, 2.5vw, 14px);
			position: sticky;
			top: calc(var(--head) - 1px);
			z-index: 10;
			display: flex;
			align-items: center;
			height: 44px;
			margin-inline: calc(-1 * var(--pad));
			padding-inline: calc(var(--pad) - var(--half)) var(--pad);
			background: var(--bg);
			border-bottom: 1px dotted var(--rule);
		}
	}
	.kinds a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding-inline: var(--half);
		font-size: 15px;
		font-weight: 480;
		white-space: nowrap;
		color: var(--ink-2);
		transition: color 0.2s;
	}
	.kinds a[aria-current] {
		color: var(--ink);
	}
	@media (hover: hover) {
		.kinds a:not([aria-current]):hover {
			color: var(--amber);
		}
		.kinds a:not([aria-current]):hover span {
			text-decoration-color: var(--amber);
		}
	}
	/* the row is in sight where it stands: the keyboard reaching it does not move the page (what stops under the row
	   has a stop of its own, which is not for the row) */
	.kinds a[href] {
		scroll-margin-top: calc(var(--head) - 2px);
	}
	/* the keyboard's ring goes round the word (round the link, as high as the row, the head line would cut it);
	   its foot runs where the dots are */
	.kinds a:focus-visible {
		outline: 0;
	}
	.kinds a:focus-visible span {
		outline: 2px solid var(--amber);
		outline-offset: 4px;
	}
	/* a link has a link's line; the place being read, the line of dots in its stead */
	a span {
		position: relative;
		text-decoration: underline;
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		transition: text-decoration-color 0.2s;
	}
	a[aria-current] span {
		text-decoration-color: transparent;
	}
	a span::after {
		content: '';
		position: absolute;
		inset: auto 0 -6px;
		height: 2px;
		background: radial-gradient(circle at 1px 1px, var(--amber) 0.95px, transparent 1.15px) 0 0 / 5px 2px repeat-x;
		clip-path: inset(0 100% 0 0);
		transition: clip-path 0.36s var(--ease);
	}
	a[aria-current] span::after {
		clip-path: inset(0);
	}
	.now {
		margin-left: auto;
		font-family: var(--display);
		font-size: 19px;
		line-height: 1;
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}
	/* the years have their column */
	@container pubs (width >= 620px) {
		.now {
			display: none;
		}
	}
	/* a phone held sideways: the list keeps the little height there is */
	@media (max-width: 900px) and (max-height: 480px) {
		.kinds {
			position: static;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		a,
		a span::after {
			transition: none;
		}
	}
</style>
