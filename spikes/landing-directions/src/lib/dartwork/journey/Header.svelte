<script lang="ts">
	// The bar across the top. Over the building it takes the picture's tone (pale type in the dark
	// halls, dark type in the bright ones); below the building it sits on the page's light ground.
	// On phones the links fold into a sheet.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { contact } from './content.js';

	type Link = { name: string; href: string; hall?: number };

	let {
		dark = true,
		pinned = false,
		onhall
	}: {
		/** The ground under the bar is dark. */
		dark?: boolean;
		/** The bar stays at the top of the window while the page moves. */
		pinned?: boolean;
		/** A link that leads into the building: walk to that hall. Return true if handled. */
		onhall?: (hall: number) => boolean;
	} = $props();

	const links: Link[] = [
		{ name: 'About', href: '#about' },
		{ name: 'Products', href: '#jr-hall-3', hall: 3 }
	];

	let open = $state(false);
	let opener: HTMLElement | undefined;

	// The page behind the open sheet does not scroll.
	$effect(() => {
		if (!open) return;
		const was = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.overflow = was;
		};
	});

	function show(e: MouseEvent) {
		opener = e.currentTarget as HTMLElement;
		open = true;
	}
	function hide(back = true) {
		if (!open) return;
		open = false;
		if (back) opener?.focus();
	}
	function follow(e: MouseEvent, link: Link) {
		hide(false);
		if (link.hall !== undefined && onhall?.(link.hall)) e.preventDefault();
	}
	function onKey(e: KeyboardEvent) {
		if (e.key === 'Escape') hide();
	}

	// The open sheet takes focus and keeps the tab order inside itself.
	const hold: Attachment<HTMLElement> = (el) => {
		const stops = () => [...el.querySelectorAll<HTMLElement>('a, button')];
		stops()[0]?.focus();
		const onTab = (e: KeyboardEvent) => {
			if (e.key !== 'Tab') return;
			const all = stops();
			const first = all[0];
			const last = all[all.length - 1];
			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first.focus();
			}
		};
		el.addEventListener('keydown', onTab);
		return () => el.removeEventListener('keydown', onTab);
	};
</script>

<svelte:window onkeydown={onKey} />

<header class="bar" class:dark class:pinned>
	<a class="home" href="#top" aria-label="dartwork, home"><Wordmark height={19} /></a>

	<nav class="links" aria-label="Main">
		{#each links as link (link.name)}
			<a href={link.href} onclick={(e) => follow(e, link)}>{link.name}</a>
		{/each}
	</nav>

	<a class="talk" href="#contact">Contact</a>

	<button
		class="menu"
		type="button"
		aria-expanded={open}
		aria-controls="jr-sheet"
		onclick={show}
	>
		Menu
	</button>
</header>

{#if open}
	<div class="sheet" id="jr-sheet" role="dialog" aria-modal="true" aria-label="Menu" tabindex="-1" {@attach hold}>
		<div class="top">
			<a class="home" href="#top" aria-label="dartwork, home" onclick={() => hide(false)}>
				<Wordmark height={19} />
			</a>
			<button class="menu" type="button" onclick={() => hide()}>Close</button>
		</div>
		<nav aria-label="Main">
			{#each links as link (link.name)}
				<a href={link.href} onclick={(e) => follow(e, link)}>{link.name}</a>
			{/each}
		</nav>
		<p class="reach">
			<a href="#contact" onclick={() => hide(false)}>Contact</a>
			<a href="mailto:{contact.email}">{contact.email}</a>
		</p>
	</div>
{/if}

<style>
	.bar {
		position: absolute;
		z-index: 30;
		top: 0;
		right: 0;
		left: 0;
		display: flex;
		align-items: center;
		gap: clamp(20px, 2.6vw, 40px);
		height: var(--jr-bar);
		padding: 0 var(--jr-gutter);
		color: var(--jr-ink);
		transition: color 0.35s ease;
	}
	.bar.pinned {
		position: fixed;
	}
	.bar.dark {
		color: var(--jr-chalk);
	}
	.home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-right: auto;
		color: inherit;
	}
	.links {
		display: flex;
		gap: clamp(18px, 2.2vw, 34px);
	}
	.links a,
	.talk {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		font-size: 14.5px;
		font-weight: 450;
		letter-spacing: 0.002em;
		text-decoration: none;
	}
	.links a {
		background: linear-gradient(currentColor, currentColor) left calc(50% + 0.82em) / 0 1px no-repeat;
		transition: background-size 0.22s ease;
	}
	.links a:hover {
		background-size: 100% 1px;
	}
	.talk {
		min-height: 38px;
		padding: 0 16px;
		border: 1px solid color-mix(in srgb, currentColor 46%, transparent);
		border-radius: 2px;
		font-weight: 500;
		transition:
			background-color 0.18s ease,
			color 0.18s ease,
			border-color 0.18s ease;
	}
	.talk:hover {
		border-color: var(--jr-signal);
		background: var(--jr-signal);
		color: var(--jr-ink);
	}
	.menu {
		display: none;
		min-height: 44px;
		margin-right: -8px;
		padding: 0 8px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--jr-signal);
		outline-offset: 4px;
	}
	.bar:not(.dark) a:focus-visible,
	.bar:not(.dark) button:focus-visible {
		outline-color: var(--jr-ink);
	}

	.sheet {
		position: fixed;
		z-index: 40;
		inset: 0;
		display: flex;
		flex-direction: column;
		overflow-y: auto;
		padding: 0 var(--jr-gutter) 32px;
		background: var(--jr-night);
		color: var(--jr-chalk);
		outline: none;
		animation: jr-sheet 0.22s ease both;
	}
	@keyframes jr-sheet {
		from {
			opacity: 0;
		}
	}
	.sheet .top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: none;
		height: var(--jr-bar);
	}
	.sheet .menu {
		display: block;
	}
	.sheet nav {
		display: grid;
		margin-top: 18px;
	}
	.sheet nav a {
		display: flex;
		align-items: center;
		min-height: 58px;
		border-bottom: 1px solid rgb(243 242 236 / 0.14);
		color: inherit;
		font-size: 27px;
		font-weight: 420;
		letter-spacing: -0.02em;
		text-decoration: none;
	}
	.reach {
		display: grid;
		gap: 4px;
		margin: auto 0 0;
		padding-top: 28px;
	}
	.reach a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		justify-self: start;
		color: inherit;
		font-size: 17px;
		text-decoration: underline;
		text-decoration-color: var(--jr-signal);
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.3em;
	}

	@media (max-width: 960px) {
		.links,
		.talk {
			display: none;
		}
		.menu {
			display: block;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.sheet {
			animation: none;
		}
		.bar,
		.links a,
		.talk {
			transition: none;
		}
	}
</style>
