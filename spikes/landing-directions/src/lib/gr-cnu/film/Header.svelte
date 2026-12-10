<script lang="ts">
	// The header: the name in letters, the house it belongs to, the four sections and the door to
	// the application notice. It is clear over the film and takes the ground of whatever section is
	// under it after that. On a small screen the menu is a sheet behind a button.
	import { tick } from 'svelte';
	import { APPLY, NAV, SITE } from './copy.js';
	import { SMALL, onframe } from './view.svelte.js';

	let tone = $state<'film' | 'night' | 'paper'>('film');
	let open = $state(false);
	let bar = $state<HTMLElement>();
	let sheet = $state<HTMLDialogElement>();
	let opener = $state<HTMLButtonElement>();
	let brand = $state<HTMLAnchorElement>();

	// The ground under the header: the last toned section whose top has passed the header's middle.
	// The film is clear ground only while it fills the screen; once its lower edge has come up into
	// view the picture is sliding away under the header, and the header takes the dark.
	$effect(() => {
		if (!bar) return;
		const el = bar;
		return onframe(() => {
			const y = el.offsetHeight / 2;
			let now: string | undefined;
			for (const s of document.querySelectorAll<HTMLElement>('[data-tone]')) {
				const box = s.getBoundingClientRect();
				if (box.top > y) continue;
				now = s.dataset.tone;
				if (now === 'film' && box.bottom < innerHeight - 1) now = 'night';
			}
			tone = now === 'paper' ? 'paper' : now === 'night' ? 'night' : 'film';
		});
	});

	// The sheet is a modal dialog: the browser holds the focus in it and closes it on Escape. The
	// page behind does not scroll while it is open, and a screen grown wide closes it.
	$effect(() => {
		if (!sheet) return;
		const el = sheet;
		if (open && !el.open) el.showModal();
		if (!open && el.open) el.close();
		if (!open) return;
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const wide = matchMedia(SMALL);
		// The button that opened it is gone on a wide screen: the focus goes to the name instead.
		const grown = () => {
			if (wide.matches) return;
			open = false;
			void tick().then(() => brand?.focus());
		};
		wide.addEventListener('change', grown);
		return () => {
			root.style.overflow = was;
			wide.removeEventListener('change', grown);
		};
	});

	async function shut(back = true) {
		open = false;
		if (!back) return;
		await tick();
		opener?.focus();
	}
</script>

<header class="bar {tone}" bind:this={bar}>
	<a class="brand" href="#top" bind:this={brand}>
		<span class="name">{SITE.name}</span>
		<span class="home">{SITE.home}</span>
	</a>
	<nav class="menu" aria-label="주 메뉴">
		{#each NAV as item (item.href)}
			<a href={item.href}>{item.label}</a>
		{/each}
		<a class="apply" href={APPLY.href}>{APPLY.label}</a>
	</nav>
	<button class="opener" type="button" aria-haspopup="dialog" aria-expanded={open} bind:this={opener} onclick={() => (open = true)}>메뉴</button>
</header>

<dialog class="sheet" bind:this={sheet} aria-label="메뉴" onclose={() => (open = false)}>
	<div class="top">
		<span class="name">{SITE.name}</span>
		<button type="button" onclick={() => shut()}>닫기</button>
	</div>
	<nav aria-label="주 메뉴">
		{#each NAV as item (item.href)}
			<a href={item.href} onclick={() => shut(false)}>{item.label}</a>
		{/each}
		<a class="apply" href={APPLY.href} onclick={() => shut(false)}>{APPLY.label}</a>
	</nav>
	<p>{SITE.home}</p>
</dialog>

<style>
	.bar {
		position: fixed;
		z-index: 20;
		inset: 0 0 auto 0;
		height: var(--head);
		padding: 0 var(--gut);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		color: var(--snow);
		transition:
			background-color 0.2s,
			color 0.2s;
	}
	.bar.night {
		background: var(--night);
		box-shadow: 0 1px 0 var(--hair-night);
	}
	.bar.paper {
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 1px 0 var(--rule);
	}
	.bar.paper :focus-visible {
		outline-color: var(--blue);
	}

	.brand {
		display: grid;
		align-content: center;
		min-height: 44px;
		line-height: 1.25;
	}
	.name {
		font-size: 1.0625rem;
		font-weight: 700;
		letter-spacing: -0.02em;
	}
	.home {
		font-size: 0.8125rem;
		font-weight: 500;
		opacity: 0.86;
	}

	.menu {
		display: flex;
		align-items: center;
		gap: clamp(18px, 2.4vw, 34px);
		font-size: 0.9375rem;
		font-weight: 600;
	}
	.menu a {
		padding: 10px 0;
	}
	.menu a:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}
	.apply {
		padding: 9px 16px !important;
		background: var(--lamp);
		color: var(--ink);
	}
	.menu .apply:hover {
		text-decoration: none;
		background: #f8d59c;
	}
	.paper .apply {
		background: var(--ink);
		color: var(--paper);
	}
	.paper .menu .apply:hover {
		background: #263241;
	}

	.opener {
		display: none;
		min-width: 56px;
		min-height: 44px;
		margin-right: -10px;
		padding: 0 10px;
		border: 0;
		background: none;
		font-size: 1rem;
		font-weight: 600;
		cursor: pointer;
	}

	.sheet {
		inset: 0;
		width: 100%;
		height: 100dvh;
		max-width: none;
		max-height: none;
		margin: 0;
		padding: 0 var(--gut) 28px;
		border: 0;
		background: var(--night);
		color: var(--snow);
	}
	.sheet:not([open]) {
		display: none;
	}
	.sheet[open] {
		display: flex;
		flex-direction: column;
	}
	.sheet::backdrop {
		background: var(--night);
	}
	.top {
		height: var(--head);
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.top button {
		min-width: 56px;
		min-height: 44px;
		margin-right: -10px;
		padding: 0 10px;
		border: 0;
		background: none;
		font-size: 1rem;
		font-weight: 600;
		cursor: pointer;
	}
	.sheet nav {
		display: grid;
		margin-top: 8svh;
	}
	.sheet nav a {
		padding: 14px 0;
		font-size: 1.75rem;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.3;
		box-shadow: 0 1px 0 var(--hair-night);
	}
	.sheet nav .apply {
		margin-top: 28px;
		padding: 16px 20px !important;
		font-size: 1.25rem;
		text-align: center;
		box-shadow: none;
	}
	.sheet p {
		margin-top: auto;
		font-size: 0.875rem;
		color: var(--mist);
	}

	@media (max-width: 899.98px) {
		.menu {
			display: none;
		}
		.opener {
			display: block;
		}
		.name {
			font-size: 1rem;
		}
		.home {
			font-size: 0.75rem;
		}
	}
</style>
