<script lang="ts">
	// The menu of a narrow window: six names, each with a page of its own, and the languages, in one
	// column. A research area is chosen on Research, a way to write on Contact. The seven rows lie one over
	// another like strata, from edge to edge, each a little deeper than the one above; they share the
	// window's height evenly and keep a finger's height in a low window, where the sheet scrolls. While it
	// is open the page under it does not scroll, and the keyboard goes round the head line and the sheet.
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { menu, t } from '#lib/site/copy.js';
	import { getSite } from './context.js';

	let {
		here,
		taken,
		langs
	}: {
		here: (id: string) => 'page' | 'true' | undefined;
		/** closes the menu as soon as one of its links is taken */
		taken: Attachment<HTMLElement>;
		langs: Snippet;
	} = $props();

	const site = getSite();
	const names = [...menu, { id: 'contact', path: 'contact/', name: 'Contact' }];

	const over: Attachment<HTMLElement> = (el) => {
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const under = [...document.querySelectorAll<HTMLElement>('.e3 > :is(.skip, main, footer)')].filter((x) => !x.inert);
		for (const x of under) x.inert = true;
		// every step is taken by hand: Safari's own Tab passes over links
		const line = el.closest('header');
		const round = (e: KeyboardEvent) => {
			if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || !line) return;
			const stops = [...line.querySelectorAll<HTMLElement>('a[href], button')].filter((x) => x.getClientRects().length > 0);
			if (!stops.length) return;
			e.preventDefault();
			const i = stops.indexOf(document.activeElement as HTMLElement);
			stops[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
		};
		addEventListener('keydown', round);
		return () => {
			removeEventListener('keydown', round);
			root.style.overflow = was;
			for (const x of under) x.inert = false;
		};
	};
</script>

<nav class="sheet" id="e3-menu" aria-label={t.menuButton[site.lang]} {@attach taken} {@attach over}>
	<ul lang="en">
		{#each names as m, i (m.id)}
			<li style:--deep={i / 6}>
				<a class="name" href={site.to(m.path)} aria-current={here(m.id)}><span>{m.name}</span></a>
			</li>
		{/each}
		<li class="langs" style:--deep={1}>{@render langs()}</li>
	</ul>
</nav>

<style>
	.sheet {
		--full: 100vh;
		--row: calc((var(--full) - var(--head) - env(safe-area-inset-bottom, 0px)) / 7);
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		height: calc(var(--full) - var(--head));
		padding-bottom: env(safe-area-inset-bottom, 0px);
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--deepest);
		--deepest: #d9dfe4;
	}
	@supports (height: 100dvh) {
		.sheet {
			--full: 100dvh;
		}
	}
	ul {
		display: grid;
		grid-template-rows: repeat(7, minmax(44px, 1fr));
		min-height: 100%;
	}
	li {
		display: flex;
		background: color-mix(in srgb, var(--deepest) calc(var(--deep) * 100%), var(--paper));
	}
	.name {
		flex: 1;
		display: flex;
		align-items: center;
		padding-inline: var(--gut);
		font-size: clamp(25px, calc(var(--row) * 0.38), 52px);
		line-height: 1.1;
		font-weight: 300;
		letter-spacing: -0.025em;
	}
	/* the page that is open: the head line's own line under the name */
	.name span {
		padding-bottom: 0.1em;
		background: linear-gradient(currentColor, currentColor) 0 100% / 0% 1.5px no-repeat;
		transition: background-size 0.28s var(--ease);
	}
	.name[aria-current] span {
		background-size: 100% 1.5px;
	}
	@media (hover: hover) {
		.name:hover span {
			background-size: 100% 1.5px;
		}
	}
	/* a row is a link across the whole column: its ring stays inside the row */
	.name:focus-visible {
		outline-offset: -5px;
	}
	.langs {
		align-items: center;
		padding-inline: var(--gut);
		font-size: 17px;
		letter-spacing: 0.03em;
	}
	.langs :global(:is(a, b)) {
		display: grid;
		place-items: center;
		min-width: 44px;
		height: 44px;
	}
	.langs :global(:first-child) {
		justify-content: start;
	}
	.langs :global(b) {
		font-weight: 600;
	}
	.langs :global(a) {
		color: var(--ink-2);
		font-weight: 500;
	}
	.langs :global(a:hover) {
		color: var(--ink);
	}
</style>
