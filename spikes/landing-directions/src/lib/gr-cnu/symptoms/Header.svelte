<script lang="ts">
	// The header across the whole width, on the paper: the name in letters on the left, the four parts of
	// the site, then the sign-in (a word, not yet a door) and the application notice. On a phone the parts
	// fold into a sheet behind a button.
	import { tick } from 'svelte';
	import { APPLY, LOGIN, NAV, SITE } from './copy.js';

	let open = $state(false);
	let sheet = $state<HTMLDialogElement>();
	let opener = $state<HTMLButtonElement>();
	let brand = $state<HTMLAnchorElement>();

	// the sheet is a modal dialog: the browser holds focus in it and closes it on Escape; the page
	// behind does not scroll while it is open, and a screen grown wide closes it
	$effect(() => {
		if (!sheet) return;
		const el = sheet;
		if (open && !el.open) el.showModal();
		if (!open && el.open) el.close();
		if (!open) return;
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const wide = matchMedia('(min-width: 961px)');
		const grown = () => {
			if (!wide.matches) return;
			open = false;
			void tick().then(() => brand?.focus());
		};
		wide.addEventListener('change', grown);
		return () => {
			root.style.overflow = was;
			wide.removeEventListener('change', grown);
		};
	});

	function shut() {
		open = false;
		void tick().then(() => opener?.focus());
	}
</script>

<header>
	<a class="brand" href="#top" bind:this={brand}>
		<span class="name">{SITE.name}</span>
		<span class="house">{SITE.house}</span>
	</a>
	<nav aria-label="주 메뉴">
		{#each NAV as n (n.label)}
			<a href={n.href}>{n.label}</a>
		{/each}
	</nav>
	<div class="ways">
		<span class="login">{LOGIN}</span>
		<a class="apply" href={APPLY.href}>{APPLY.label}</a>
		<button class="fold" type="button" bind:this={opener} aria-haspopup="dialog" aria-expanded={open} onclick={() => (open = true)}>메뉴</button>
	</div>
</header>

<dialog
	bind:this={sheet}
	aria-label="메뉴"
	onclose={() => {
		if (open) shut();
	}}
	onclick={(e) => {
		if (e.target === sheet) shut();
	}}
>
	<div class="sheet">
		<div class="top">
			<span class="name">{SITE.name}</span>
			<button type="button" class="fold" onclick={shut}>닫기</button>
		</div>
		<nav aria-label="주 메뉴">
			{#each NAV as n (n.label)}
				<a href={n.href} onclick={() => (open = false)}>{n.label}</a>
			{/each}
		</nav>
		<div class="bottom">
			<a class="apply" href={APPLY.href} onclick={() => (open = false)}>{APPLY.label}</a>
			<span class="login">{LOGIN}</span>
		</div>
	</div>
</dialog>

<style>
	header {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 40;
		height: var(--head-h);
		box-sizing: border-box;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 24px;
		padding: 0 var(--pad);
		font-size: var(--fs-small);
		background: color-mix(in srgb, var(--paper) 94%, transparent);
		border-bottom: 1px solid var(--rule);
	}
	.brand {
		display: flex;
		flex-direction: column;
		text-decoration: none;
		line-height: 1.3;
		justify-self: start;
		justify-content: center;
		min-height: 44px;
		padding: 4px 0;
	}
	.name {
		font-size: 15px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.brand .house {
		font-size: var(--fs-tiny);
		color: var(--ink-3);
		letter-spacing: 0;
	}
	nav {
		display: flex;
		gap: 32px;
	}
	nav a {
		text-decoration: none;
		font-weight: var(--fw-ui);
		padding: 10px 0;
		color: var(--ink-2);
		transition: color 160ms ease;
	}
	nav a:hover {
		color: var(--accent);
	}
	.ways {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 22px;
	}
	.login {
		color: var(--ink-3);
		font-weight: var(--fw-ui);
	}
	.apply {
		text-decoration: none;
		font-weight: var(--fw-item);
		padding: 9px 18px;
		background: var(--accent);
		color: #f4f2ee;
		transition: background-color 160ms ease;
	}
	.apply:hover {
		background: var(--accent-2);
	}
	.fold {
		display: none;
		font: inherit;
		font-weight: var(--fw-ui);
		color: inherit;
		background: none;
		border: 1px solid var(--rule);
		min-height: 44px;
		padding: 0 16px;
		cursor: pointer;
	}
	dialog {
		margin: 0 0 0 auto;
		width: min(100%, 420px);
		max-width: 100%;
		height: 100dvh;
		max-height: 100dvh;
		padding: 0;
		border: 0;
		background: var(--paper);
		color: var(--ink);
		font-family: var(--font);
	}
	dialog::backdrop {
		background: rgb(28 27 25 / 0.45);
	}
	.sheet {
		display: flex;
		flex-direction: column;
		height: 100%;
		box-sizing: border-box;
		padding: 10px var(--pad) 32px;
		overflow-y: auto;
	}
	.sheet .top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: 44px;
	}
	.sheet .fold {
		display: block;
	}
	.sheet nav {
		flex-direction: column;
		gap: 0;
		margin-top: 36px;
	}
	.sheet nav a {
		font-size: 22px;
		font-weight: var(--fw-head);
		letter-spacing: -0.02em;
		color: var(--ink);
		padding: 14px 0;
		border-bottom: 1px solid var(--rule);
	}
	.sheet .bottom {
		margin-top: auto;
		padding-top: 32px;
		display: flex;
		align-items: center;
		gap: 22px;
		font-size: var(--fs-small);
	}
	.sheet .apply {
		padding: 12px 18px;
	}
	@media (max-width: 960px) {
		header {
			grid-template-columns: 1fr auto;
		}
		header > nav,
		header .login,
		header .apply {
			display: none;
		}
		header .fold {
			display: block;
		}
	}
	@media (max-height: 520px) and (orientation: landscape) {
		.brand .house {
			display: none;
		}
		.sheet nav {
			margin-top: 12px;
		}
		.sheet nav a {
			font-size: 18px;
			padding: 8px 0;
		}
	}
</style>
