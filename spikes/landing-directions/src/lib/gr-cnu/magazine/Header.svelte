<script lang="ts">
	// The fixed header: the name as text on the left, the four sections and the way to apply on the
	// right. On a narrow screen the menu is a sheet that opens under the bar.
	import { AFFILIATION, APPLY, NAME, NAV } from './copy.js';

	import type { Attachment } from 'svelte/attachments';

	let open = $state(false);
	let y = $state(0);
	const scrolled = $derived(y > 8);

	// Escape closes the sheet and hands the focus back to the button that opened it.
	const onkeydown = (e: KeyboardEvent) => {
		if (!open || e.key !== 'Escape') return;
		open = false;
		document.querySelector<HTMLElement>('[data-menu-toggle]')?.focus();
	};

	// The sheet belongs to the narrow layout: a window grown wider closes it.
	const narrowOnly: Attachment<HTMLElement> = () => {
		const wide = matchMedia('(min-width: 761px)');
		const close = () => (open = false);
		wide.addEventListener('change', close);
		return () => wide.removeEventListener('change', close);
	};

	// While the sheet is open the page behind it does not scroll, and takes neither focus nor clicks.
	const lock: Attachment<HTMLElement> = () => {
		const behind = document.querySelector<HTMLElement>('.mz > main');
		if (behind) behind.inert = true;
		document.documentElement.style.overflow = 'hidden';
		return () => {
			if (behind) behind.inert = false;
			document.documentElement.style.overflow = '';
		};
	};
</script>

<svelte:window bind:scrollY={y} {onkeydown} />

<header class="head" class:scrolled class:open {@attach narrowOnly}>
	<div class="mz-wrap bar">
		<a class="mark" href="#top" onclick={() => (open = false)}>
			<span class="name">{NAME}</span>
			<span class="of">{AFFILIATION}</span>
		</a>
		<nav class="menu" aria-label="주 메뉴">
			{#each NAV as item (item.href)}
				<a href={item.href}>{item.label}</a>
			{/each}
			<a class="apply" href={APPLY.href}>{APPLY.label}</a>
		</nav>
		<button class="toggle" type="button" data-menu-toggle aria-expanded={open} aria-controls="mz-sheet" onclick={() => (open = !open)}>
			{open ? '닫기' : '메뉴'}
		</button>
	</div>
</header>

{#if open}
	<nav id="mz-sheet" class="sheet" aria-label="메뉴" {@attach lock}>
		<ul>
			{#each NAV as item (item.href)}
				<li><a href={item.href} onclick={() => (open = false)}>{item.label}</a></li>
			{/each}
		</ul>
		<a class="mz-act" href={APPLY.href} onclick={() => (open = false)}>{APPLY.label}</a>
	</nav>
{/if}

<style>
	.head {
		position: fixed;
		inset: 0 0 auto;
		z-index: 30;
		height: var(--head);
		background: var(--paper);
		border-bottom: 1px solid transparent;
		transition: border-color 0.2s;
	}

	.head.scrolled,
	.head.open {
		border-bottom-color: var(--rule);
	}

	.bar {
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
	}

	.mark {
		display: flex;
		align-items: baseline;
		gap: 12px;
		text-decoration: none;
		min-width: 0;
	}

	.name {
		font-family: var(--serif);
		font-weight: 700;
		font-size: 18px;
		letter-spacing: -0.03em;
		white-space: nowrap;
	}

	.of {
		font-size: 13px;
		color: var(--ink-2);
		white-space: nowrap;
	}

	.menu {
		display: flex;
		align-items: center;
		gap: 30px;
		font-size: 15px;
	}

	.menu a {
		text-decoration: none;
		padding: 10px 0;
		background: linear-gradient(var(--pink), var(--pink)) 0 calc(100% - 6px) / 0 2px no-repeat;
		transition: background-size 0.25s;
	}

	.menu a:hover {
		background-size: 100% 2px;
	}

	.menu .apply {
		padding: 9px 16px;
		background: var(--pink);
		font-weight: 500;
		transition: background-color 0.2s, color 0.2s;
	}

	.menu .apply:hover {
		background: var(--ink);
		color: var(--paper);
	}

	.toggle {
		display: none;
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		color: inherit;
		background: none;
		border: 0;
		padding: 0 4px;
		min-width: 48px;
		min-height: 44px;
		margin-right: -4px;
		cursor: pointer;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}

	.sheet {
		position: fixed;
		inset: var(--head) 0 0;
		z-index: 29;
		background: var(--paper);
		padding: 28px var(--gutter) 32px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		overflow-y: auto;
	}

	.sheet li {
		border-bottom: 1px solid var(--rule);
	}

	.sheet li a {
		display: block;
		padding: 18px 0;
		font-family: var(--serif);
		font-weight: 700;
		font-size: 26px;
		letter-spacing: -0.03em;
		text-decoration: none;
	}

	.sheet .mz-act {
		justify-content: center;
		min-height: 52px;
		font-size: 16px;
	}

	@media (max-width: 980px) {
		.of {
			display: none;
		}

		.menu {
			gap: 22px;
		}
	}

	@media (max-width: 760px) {
		.menu {
			display: none;
		}

		.toggle {
			display: block;
		}

		.name {
			font-size: 16px;
		}
	}

	@media (min-width: 761px) {
		.sheet {
			display: none;
		}
	}
</style>
