<script lang="ts">
	// The menu of a narrow window: six names, each with a page of its own, and the languages, in one
	// column. A research area is chosen on Research, a way to write on Contact. The seven rows share the
	// window's height evenly, each under a hairline of its own, the way the frames stand in their strip;
	// they keep a finger's height in a low window, where the sheet scrolls. While it is open the page
	// under it neither scrolls nor takes the focus (the head line goes round itself and the sheet).
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { menu, t } from '#lib/site/copy.js';
	import { getSite } from './context.js';

	let {
		current,
		follow,
		langs
	}: {
		current: (id: string) => 'page' | 'true' | undefined;
		/** a press on a link: one that leads to the page already open closes the menu */
		follow: (e: MouseEvent) => void;
		langs: Snippet;
	} = $props();

	const site = getSite();
	const names = [...menu, { id: 'contact', path: 'contact/', name: 'Contact' }];

	const over: Attachment<HTMLElement> = (el) => {
		el.addEventListener('click', follow);
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const under = [...document.querySelectorAll<HTMLElement>('.e2v3 > :is(.skip, main, footer)')].filter((x) => !x.inert);
		for (const x of under) x.inert = true;
		return () => {
			el.removeEventListener('click', follow);
			root.style.overflow = was;
			for (const x of under) x.inert = false;
		};
	};
</script>

<nav class="sheet" id="e2-menu" aria-label={t.menuButton[site.lang]} {@attach over}>
	<ul class="wrap" lang="en">
		{#each names as m (m.id)}
			<li>
				<a class="name" href={site.to(m.path)} aria-current={current(m.id)}><span>{m.name}</span></a>
			</li>
		{/each}
		<li class="langs">{@render langs()}</li>
	</ul>
</nav>

<style>
	.sheet {
		--row: calc((100vh - var(--head) - env(safe-area-inset-bottom, 0px)) / 7);
		position: relative;
		height: calc(100vh - var(--head));
		padding-bottom: env(safe-area-inset-bottom, 0px);
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--film);
		color: #fff;
	}
	/* (the window without the browser's own bars, where the engine knows it) */
	@supports (height: 100dvh) {
		.sheet {
			--row: calc((100dvh - var(--head) - env(safe-area-inset-bottom, 0px)) / 7);
			height: calc(100dvh - var(--head));
		}
	}
	ul {
		display: grid;
		grid-template-rows: repeat(7, minmax(44px, 1fr));
		min-height: 100%;
	}
	li {
		display: flex;
		border-top: 1px solid rgb(255 255 255 / 0.18);
	}
	.name {
		flex: 1;
		display: flex;
		align-items: flex-start;
		padding-top: clamp(5px, calc(var(--row) * 0.13), 18px);
		font-size: clamp(25px, calc(var(--row) * 0.4), 54px);
		line-height: 1.16;
		font-weight: 440;
		font-stretch: 86%;
		letter-spacing: -0.014em;
	}
	/* The page that is open, and the one pointed at or reached: the head line's own line under the name. */
	.name span {
		position: relative;
	}
	.name span::after {
		content: '';
		position: absolute;
		inset: auto 0 -0.08em;
		height: 2px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.22s var(--ease);
	}
	.name[aria-current] span::after,
	.name:focus-visible span::after {
		transform: scaleX(1);
	}
	@media (hover: hover) {
		.name:hover span::after {
			transform: scaleX(1);
		}
	}
	/* a row is a link across the whole column: its ring stays inside the row */
	.name:focus-visible {
		outline-offset: -4px;
	}
	/* (its words hang from the rule as the names do, the first line of theirs in the middle of 44px) */
	.langs {
		align-items: flex-start;
		padding-top: clamp(0px, calc(var(--row) * 0.36 - 22px), 27px);
		font-size: 17px;
		letter-spacing: 0.02em;
	}
	.langs :global(:is(a, b)) {
		display: grid;
		place-items: center;
		min-width: 44px;
		height: 44px;
	}
	.langs :global(b) {
		font-weight: 500;
	}
	.langs :global(:first-child) {
		justify-content: start;
	}
	.langs :global(a) {
		opacity: 0.78;
	}
	.langs :global(a:is(:hover, :focus-visible)) {
		opacity: 1;
	}
</style>
