<script lang="ts">
	// The header across the whole width: the name in letters on the left, the four parts of the site
	// in the middle, the sign-in (a word, not yet a door) and the application notice (a link) on the
	// right. Clear over the walk, it takes the ground once the walk has gone by. On a narrow screen the
	// parts fold into a sheet behind a button.
	import { tick } from 'svelte';
	import { APPLY, LOGIN, NAV, SITE } from './copy.js';

	let solid = $state(false);
	let open = $state(false);
	let sheet = $state<HTMLDialogElement>();
	let opener = $state<HTMLButtonElement>();
	let brand = $state<HTMLAnchorElement>();

	$effect(() => {
		const stage = document.querySelector<HTMLElement>('[data-stage-end]');
		const check = () => {
			const end = stage ? stage.getBoundingClientRect().bottom : 0;
			solid = end < 64;
		};
		check();
		addEventListener('scroll', check, { passive: true });
		addEventListener('resize', check);
		return () => {
			removeEventListener('scroll', check);
			removeEventListener('resize', check);
		};
	});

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

<header class:solid>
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
		<button class="fold" type="button" bind:this={opener} aria-haspopup="dialog" aria-expanded={open} onclick={() => (open = true)}
			>메뉴</button
		>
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
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 24px;
		height: var(--head-h);
		box-sizing: border-box;
		padding: 0 var(--pad);
		font-size: var(--fs-menu);
		color: var(--ink);
		text-shadow: 0 1px 12px rgb(0 0 0 / 0.45);
		transition: background-color 240ms ease;
	}
	/* over a bright sky the name must still read: a shade that fades down from the top edge */
	header::before {
		content: '';
		position: absolute;
		inset: 0 0 -56px 0;
		z-index: -1;
		background: linear-gradient(180deg, rgb(7 12 19 / 0.6), rgb(7 12 19 / 0.28) 50%, rgb(7 12 19 / 0));
		pointer-events: none;
		transition: opacity 240ms ease;
	}
	header.solid {
		background: rgb(11 20 32 / 0.96);
		text-shadow: none;
	}
	header.solid::before {
		opacity: 0;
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
		font-weight: var(--fw-body);
		color: var(--ink-2);
		letter-spacing: 0;
	}
	nav {
		display: flex;
		gap: 32px;
	}
	nav a {
		text-decoration: none;
		font-weight: var(--fw-ui);
		padding: 12px 0;
		transition: color 160ms ease;
	}
	nav a:hover {
		color: var(--glow);
	}
	.ways {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 26px;
	}
	.login {
		color: var(--ink-2);
	}
	.apply {
		font-weight: var(--fw-item);
		padding: 12px 0;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.36em;
		text-decoration-color: rgb(226 164 110 / 0.75);
		transition: text-decoration-color 160ms ease, color 160ms ease;
	}
	.apply:hover {
		color: var(--glow);
		text-decoration-color: var(--glow);
	}
	.fold {
		display: none;
		font: inherit;
		font-weight: var(--fw-ui);
		color: inherit;
		background: none;
		border: 1px solid rgb(238 240 242 / 0.32);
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
		background: var(--ground);
		color: var(--ink);
		font-family: var(--font);
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.6);
	}
	.sheet {
		display: flex;
		flex-direction: column;
		height: 100%;
		box-sizing: border-box;
		padding: 0 var(--pad) 32px;
	}
	.sheet .top {
		height: var(--head-h);
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.sheet .fold {
		display: block;
	}
	.sheet nav {
		flex-direction: column;
		gap: 0;
		margin-top: 40px;
	}
	.sheet nav a {
		font-size: 22px;
		font-weight: var(--fw-head);
		letter-spacing: -0.02em;
		padding: 14px 0;
		border-bottom: 1px solid var(--rule);
	}
	.sheet .bottom {
		margin-top: auto;
		display: flex;
		align-items: center;
		gap: 26px;
		font-size: var(--fs-small);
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
</style>
