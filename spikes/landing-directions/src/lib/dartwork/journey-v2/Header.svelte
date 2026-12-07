<script lang="ts">
	// The bar across the top. It is the building's lintel: solid, the colour of the page's ground,
	// with the picture starting under it, so no light in a hall ever runs behind a link. On phones
	// the links fold into a sheet.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { contact } from './content.js';

	type Link = { name: string; href: string; view?: number };

	let {
		onview
	}: {
		/** A link that leads to a view of the building: walk there. Return true if handled. */
		onview?: (view: number) => boolean;
	} = $props();

	const links: Link[] = [
		{ name: 'Fields', href: '#fields', view: 1 },
		{ name: 'About', href: '#about', view: 6 },
		{ name: 'Open source', href: '#open-source', view: 7 }
	];
	const talk: Link = { name: 'Contact', href: '#contact', view: 8 };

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
		if (link.view !== undefined && onview?.(link.view)) e.preventDefault();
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

<header class="bar">
	<a class="home" href="#top" aria-label="dartwork, home"><Wordmark height={19} /></a>

	<nav class="links" aria-label="Main">
		{#each links as link (link.name)}
			<a href={link.href} onclick={(e) => follow(e, link)}>{link.name}</a>
		{/each}
	</nav>

	<a class="talk" href={talk.href} onclick={(e) => follow(e, talk)}>{talk.name}</a>

	<button class="menu" type="button" aria-expanded={open} aria-controls="jv-sheet" onclick={show}>Menu</button>
</header>

{#if open}
	<div class="sheet" id="jv-sheet" role="dialog" aria-modal="true" aria-label="Menu" tabindex="-1" {@attach hold}>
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
			<a href={talk.href} onclick={(e) => follow(e, talk)}>{talk.name}</a>
			<a href="mailto:{contact.email}">{contact.email}</a>
		</p>
	</div>
{/if}

<style>
	.bar {
		position: fixed;
		z-index: 30;
		top: 0;
		right: 0;
		left: 0;
		display: flex;
		align-items: center;
		gap: clamp(20px, 2.6vw, 40px);
		height: var(--jv-bar);
		padding: 0 var(--jv-gutter);
		background: var(--jv-night);
		color: var(--jv-chalk);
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
		border: 1px solid rgb(243 242 236 / 0.46);
		border-radius: 2px;
		font-weight: 500;
		transition:
			background-color 0.18s ease,
			color 0.18s ease,
			border-color 0.18s ease;
	}
	.talk:hover {
		border-color: var(--jv-signal);
		background: var(--jv-signal);
		color: var(--jv-ink);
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
		outline: 2px solid var(--jv-signal);
		outline-offset: 4px;
	}

	.sheet {
		position: fixed;
		z-index: 40;
		inset: 0;
		display: flex;
		flex-direction: column;
		overflow-y: auto;
		padding: 0 var(--jv-gutter) 32px;
		background: var(--jv-night);
		color: var(--jv-chalk);
		outline: none;
		animation: jv-sheet 0.22s ease both;
	}
	@keyframes jv-sheet {
		from {
			opacity: 0;
		}
	}
	.sheet .top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex: none;
		height: var(--jv-bar);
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
		text-decoration-color: var(--jv-signal);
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
		.links a,
		.talk {
			transition: none;
		}
	}
</style>
