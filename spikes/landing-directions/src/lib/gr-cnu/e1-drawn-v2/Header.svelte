<script lang="ts">
	// The header across the whole width, the landing's own: the name in letters on the left, the four
	// parts of the site in the middle, the sign-in and the application notice on the right. Over the
	// walk it is clear and takes the dusk ground once the walk has gone by; on every other page it is
	// the dusk ground from the start. Signed in, the sign-in becomes the portal and a way out. On a
	// narrow screen the parts fold into a sheet behind a button.
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import { APPLY, LOGIN, NAV, PORTAL, SIGNED, SITE, pathOf, to, visitingPortal, within } from './site.js';
	import { studentKey } from './student/session.js';

	let { landing = false }: { landing?: boolean } = $props();

	const path = $derived(pathOf(page.url.pathname));

	let over = $state(true);
	let open = $state(false);
	let signed = $state(false);
	let sheet = $state<HTMLDialogElement>();
	let opener = $state<HTMLButtonElement>();
	let brand = $state<HTMLAnchorElement>();

	const solid = $derived(!landing || !over);

	// the sign-in lives for this tab only; read it again on every page
	$effect(() => {
		void page.url.pathname;
		signed = visitingPortal();
	});

	$effect(() => {
		if (!landing) return;
		const stage = document.querySelector<HTMLElement>('[data-stage-end]');
		const check = () => {
			// Start covering the words as soon as the pin releases. The still version
			// has flowing text from the first scene, so only its opening is transparent.
			over = !!stage && stage.getBoundingClientRect().bottom > innerHeight + 1 &&
				(!stage.hasAttribute('data-still') || scrollY < 12);
		};
		check();
		const size = new ResizeObserver(check);
		if (stage) size.observe(stage);
		addEventListener('scroll', check, { passive: true });
		addEventListener('resize', check);
		return () => {
			size.disconnect();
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
		// Back and Forward fold it away too, a move within the page (a #anchor) included
		const moved = () => (open = false);
		addEventListener('popstate', moved);
		return () => {
			root.style.overflow = was;
			wide.removeEventListener('change', grown);
			removeEventListener('popstate', moved);
		};
	});

	// any move to another page — a link in the sheet, or Back and Forward — folds the sheet away
	afterNavigate(() => {
		open = false;
	});

	function shut() {
		open = false;
		void tick().then(() => opener?.focus());
	}

	function out() {
		if (visitingPortal()) {
			sessionStorage.removeItem(SIGNED);
			sessionStorage.removeItem(studentKey);
		}
		signed = false;
		open = false;
		void goto(to());
	}

	const current = (p: string) => (path === p ? 'page' : within(path, p) ? 'true' : undefined);
</script>

<header class:solid>
	<a class="brand" href={to()} bind:this={brand} aria-current={path === '' ? 'page' : undefined}>
		<span class="name">{SITE.name}</span>
		<span class="house">{SITE.house}</span>
	</a>
	<nav aria-label="주 메뉴">
		{#each NAV as n (n.path)}
			<a href={to(n.path)} aria-current={current(n.path)}>{n.label}</a>
		{/each}
	</nav>
	<div class="ways">
		{#if signed}
			<a class="login" href={to(PORTAL.path)} aria-current={current(PORTAL.path)}>{PORTAL.label}</a>
			<button class="out" type="button" onclick={out}>로그아웃</button>
		{:else}
			<a class="login" href={to(LOGIN.path)} aria-current={current(LOGIN.path)}>{LOGIN.label}</a>
		{/if}
		<a class="apply" href={to(APPLY.path)} aria-current={current(APPLY.path)}>{APPLY.label}</a>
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
			{#each NAV as n (n.path)}
				<a href={to(n.path)} aria-current={current(n.path)} onclick={() => (open = false)}>{n.label}</a>
			{/each}
		</nav>
		<div class="bottom">
			<a class="apply" href={to(APPLY.path)} onclick={() => (open = false)}>{APPLY.label}</a>
			{#if signed}
				<a class="login" href={to(PORTAL.path)} onclick={() => (open = false)}>{PORTAL.label}</a>
				<button class="out" type="button" onclick={out}>로그아웃</button>
			{:else}
				<a class="login" href={to(LOGIN.path)} onclick={() => (open = false)}>{LOGIN.label}</a>
			{/if}
		</div>
	</div>
</dialog>

<style>
	header {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 40;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: clamp(14px, 1.6vw, 24px);
		height: var(--head-h);
		box-sizing: border-box;
		padding-inline: max(var(--pad), calc((100% - var(--max)) / 2 + var(--pad)));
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
		background: linear-gradient(180deg, rgb(7 12 19 / 0.86), rgb(7 12 19 / 0.72) calc(var(--head-h) - 8px), transparent);
		pointer-events: none;
		transition: opacity 240ms ease;
	}
	header.solid {
		background: var(--ground);
		transition: none;
		text-shadow: none;
	}
	header.solid::before {
		opacity: 0;
	}
	header:not(.solid) :is(.house, .login, .out) {
		color: var(--ink);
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
		gap: clamp(20px, 2.25vw, 32px);
	}
	nav a {
		position: relative;
		text-decoration: none;
		font-weight: var(--fw-ui);
		padding: 12px 0;
		transition: color 160ms ease;
	}
	nav a:hover {
		color: var(--glow);
	}
	/* the part the page is in: a pencil line under its name */
	header nav a[aria-current]::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 4px;
		height: 1px;
		background: var(--glow);
	}
	.ways {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: clamp(16px, 1.8vw, 26px);
	}
	.login {
		color: var(--ink-2);
		text-decoration: none;
		padding: 12px 0;
		transition: color 160ms ease;
	}
	.login:hover,
	.login[aria-current] {
		color: var(--ink);
	}
	.out {
		font: inherit;
		color: var(--ink-3);
		background: none;
		border: 0;
		padding: 12px 0;
		cursor: pointer;
	}
	.out:hover {
		color: var(--ink);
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
	.apply:hover,
	.apply[aria-current] {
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
		flex-shrink: 0;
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
		margin-top: clamp(12px, 5svh, 40px);
	}
	.sheet nav a {
		font-size: 22px;
		font-weight: var(--fw-head);
		letter-spacing: -0.02em;
		padding: 14px 0;
		border-bottom: 1px solid var(--rule);
	}
	.sheet nav a[aria-current] {
		color: var(--glow);
	}
	.sheet .bottom {
		margin-top: auto;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 26px;
		font-size: var(--fs-small);
	}
	@media (max-width: 960px) {
		header {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 12px;
		}
		header > nav,
		header .login,
		header .out,
		header .apply {
			display: none;
		}
		header .fold {
			display: block;
		}
	}
	@media (max-width: 360px) {
		.name {
			font-size: 14px;
		}
		.fold {
			padding-inline: 12px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		header, header::before {
			transition: none;
		}
	}
</style>
