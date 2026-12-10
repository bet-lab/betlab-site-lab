<script lang="ts">
	// The header: the name in letters at the left, the four sections in the middle, the sign-in and
	// the application notice at the right. Its ground is the ground of whatever is under it — over the
	// stage that is the backdrop of the sculpture now on the canvas, so the header has no band of its
	// own. On a small screen the menu is a sheet behind a button.
	import { tick } from 'svelte';
	import { APPLY, NAV, SITE } from './copy.js';

	const SMALL = '(max-width: 899.98px)';

	let tone = $state<'stage' | 'plaster' | 'night'>('stage');
	let open = $state(false);
	let bar = $state<HTMLElement>();
	let sheet = $state<HTMLDialogElement>();
	let opener = $state<HTMLButtonElement>();
	let brand = $state<HTMLAnchorElement>();

	$effect(() => {
		if (!bar) return;
		const el = bar;
		let raf = 0;
		const read = () => {
			raf = 0;
			const y = el.offsetHeight / 2;
			let now = 'stage';
			for (const s of document.querySelectorAll<HTMLElement>('[data-tone]')) {
				if (s.getBoundingClientRect().top <= y) now = s.dataset.tone ?? now;
			}
			tone = now as typeof tone;
		};
		const ask = () => {
			if (!raf) raf = requestAnimationFrame(read);
		};
		addEventListener('scroll', ask, { passive: true });
		addEventListener('resize', ask);
		read();
		return () => {
			removeEventListener('scroll', ask);
			removeEventListener('resize', ask);
			if (raf) cancelAnimationFrame(raf);
		};
	});

	// The sheet is a modal dialog: the browser holds the focus in it and closes it on Escape. The page
	// behind does not scroll while it is open, and a screen grown wide closes it.
	$effect(() => {
		if (!sheet) return;
		const el = sheet;
		if (open && !el.open) el.showModal();
		if (!open && el.open) el.close();
		if (!open) return;
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const small = matchMedia(SMALL);
		const grown = () => {
			if (small.matches) return;
			open = false;
			void tick().then(() => brand?.focus());
		};
		small.addEventListener('change', grown);
		return () => {
			root.style.overflow = was;
			small.removeEventListener('change', grown);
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
	</nav>
	<div class="ways">
		<span class="login">로그인</span>
		<a class="apply" href={APPLY.href}>{APPLY.label}</a>
	</div>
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
	</nav>
	<div class="sheet-ways">
		<a class="apply" href={APPLY.href} onclick={() => shut(false)}>{APPLY.label}</a>
		<span class="login">로그인</span>
	</div>
	<p>{SITE.home}</p>
</dialog>

<style>
	.bar {
		position: fixed;
		z-index: 20;
		inset: 0 0 auto 0;
		height: var(--head);
		padding: 0 var(--gut);
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: 24px;
		background: var(--fm-ground);
		color: var(--fm-ink);
	}
	.bar.plaster {
		--dim: var(--ink-2);
		background: var(--plaster);
		color: var(--ink);
		box-shadow: 0 1px 0 var(--rule);
		transition:
			background-color 0.25s,
			color 0.25s;
	}
	.bar.night {
		--dim: var(--night-ink-2);
		background: var(--night);
		color: var(--night-ink);
	}

	.brand {
		justify-self: start;
		display: flex;
		align-items: baseline;
		gap: 12px;
		min-height: 44px;
		align-content: center;
		padding: 10px 0;
		text-decoration: none;
		white-space: nowrap;
	}
	.name {
		font-size: 16px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.015em;
	}
	.home {
		font-size: 13px;
		font-weight: 400;
		/* dimmed on the plaster and the night; over the stage's mid grounds only the full ink reads */
		color: var(--dim, currentColor);
	}

	.menu {
		display: flex;
		align-items: center;
		gap: clamp(20px, 2.6vw, 40px);
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
	}
	.menu a {
		padding: 10px 0;
		text-decoration: none;
		white-space: nowrap;
	}
	.menu a:hover {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 7px;
	}

	.ways {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 22px;
		font-size: var(--fs-menu);
		white-space: nowrap;
	}
	.login {
		color: var(--dim, currentColor);
	}
	.apply {
		display: inline-block;
		padding: 8px 16px;
		border: 1px solid currentColor;
		font-weight: var(--fw-item);
		text-decoration: none;
		transition:
			background-color 0.2s,
			color 0.2s;
	}
	.apply:hover {
		background: var(--heat);
		border-color: var(--heat);
		color: #1d1410;
	}

	.opener {
		display: none;
		justify-self: end;
		min-width: 56px;
		min-height: 44px;
		margin-right: -10px;
		padding: 0 10px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 15px;
		font-weight: var(--fw-ui);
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
		color: var(--night-ink);
		font-family: inherit;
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
	.top .name {
		font-size: 15px;
	}
	.top button {
		min-width: 56px;
		min-height: 44px;
		margin-right: -10px;
		padding: 0 10px;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 15px;
		font-weight: var(--fw-ui);
		cursor: pointer;
	}
	.sheet nav {
		display: grid;
		margin-top: 6svh;
	}
	.sheet nav a {
		padding: 14px 0;
		font-size: 24px;
		font-weight: var(--fw-head);
		letter-spacing: -0.02em;
		line-height: 1.3;
		text-decoration: none;
		box-shadow: 0 1px 0 rgb(255 255 255 / 0.14);
	}
	.sheet-ways {
		display: flex;
		align-items: center;
		gap: 24px;
		margin-top: 28px;
		font-size: 15px;
	}
	.sheet-ways .apply {
		padding: 12px 20px;
	}
	.sheet p {
		margin: auto 0 0;
		font-size: 14px;
		color: var(--night-ink-2);
	}

	@media (max-width: 1099.98px) {
		.home {
			display: none;
		}
	}
	@media (max-width: 899.98px) {
		.bar {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.menu,
		.ways {
			display: none;
		}
		.opener {
			display: block;
		}
		.name {
			font-size: 15px;
		}
	}
</style>
