<script lang="ts">
	// 머리줄: 왼쪽에 글자 워드마크, 오른쪽에 메뉴. 첫 장면의 하늘 위에서는 바탕 없이 서고, 그 아래에서는 종이색 바탕을 얻는다.
	import { applyLink, menu, site } from './copy.js';

	let { overPhoto = true }: { overPhoto?: boolean } = $props();

	let open = $state(false);
	let toggle: HTMLButtonElement | undefined = $state();
	let panel: HTMLElement | undefined = $state();

	function close(focus = false) {
		open = false;
		if (focus) toggle?.focus();
	}

	// 열려 있는 동안만 바탕의 스크롤을 잠근다. 창이 넓어져 메뉴가 줄로 돌아오면 닫는다.
	$effect(() => {
		if (!open) return;
		const wide = window.matchMedia('(min-width: 900px)');
		const onWide = () => wide.matches && close();
		const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close(true);
		// 열려 있는 동안 패널 뒤의 쪽은 포커스도 누름도 받지 않는다
		const behind = document.querySelector<HTMLElement>('.overlay > main');
		if (behind) behind.inert = true;
		document.documentElement.style.overflow = 'hidden';
		wide.addEventListener('change', onWide);
		window.addEventListener('keydown', onKey);
		panel?.querySelector('a')?.focus();
		return () => {
			if (behind) behind.inert = false;
			document.documentElement.style.overflow = '';
			wide.removeEventListener('change', onWide);
			window.removeEventListener('keydown', onKey);
		};
	});
</script>

<header class:solid={!overPhoto || open}>
	<a class="brand" href="#top" onclick={() => close()}>
		<span class="name">{site.name}</span>
		<span class="belongs">{site.belongs}</span>
	</a>

	<nav class="menu" aria-label="주 메뉴">
		{#each menu as item (item.href)}
			<a href={item.href}>{item.label}</a>
		{/each}
		<a class="apply" href={applyLink.href}>{applyLink.label}</a>
	</nav>

	<button
		bind:this={toggle}
		class="toggle"
		type="button"
		aria-expanded={open}
		aria-controls="overlay-menu"
		onclick={() => (open ? close() : (open = true))}
	>
		{open ? '닫기' : '메뉴'}
	</button>
</header>

{#if open}
	<nav id="overlay-menu" class="panel" aria-label="주 메뉴" bind:this={panel}>
		{#each menu as item (item.href)}
			<a href={item.href} onclick={() => close()}>{item.label}</a>
		{/each}
		<a class="apply" href={applyLink.href} onclick={() => close()}>{applyLink.label}</a>
	</nav>
{/if}

<style>
	header {
		position: fixed;
		z-index: 30;
		inset: 0 0 auto;
		height: var(--header);
		padding: 0 var(--gutter);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		color: var(--ink);
		border-bottom: 1px solid transparent;
		transition:
			background-color 0.3s ease,
			border-color 0.3s ease;
	}
	header.solid {
		background: var(--paper);
		border-bottom-color: var(--line);
	}
	.brand {
		display: flex;
		align-items: baseline;
		gap: 12px;
		min-height: 44px;
		padding: 10px 0;
		color: inherit;
		text-decoration: none;
		line-height: 1.2;
	}
	.name {
		font-size: 16.5px;
		font-weight: 700;
		letter-spacing: -0.03em;
		white-space: nowrap;
	}
	.belongs {
		font-size: 13px;
		font-weight: 500;
		letter-spacing: -0.01em;
		color: var(--ink-2);
		white-space: nowrap;
	}
	.menu {
		display: flex;
		align-items: center;
		gap: clamp(14px, 2vw, 30px);
	}
	.menu a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 15px;
		font-weight: 550;
		letter-spacing: -0.015em;
		color: var(--ink);
		text-decoration: none;
	}
	.menu a:not(.apply):hover {
		text-decoration: underline;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 6px;
	}
	.apply {
		padding: 0 16px;
		min-height: 40px !important;
		border-radius: 4px;
		background: var(--ink);
		color: #fff !important;
		font-weight: 650 !important;
		transition: background-color 0.2s ease;
	}
	.apply:hover {
		background: #000;
	}
	.toggle {
		display: none;
		min-width: 56px;
		min-height: 44px;
		padding: 0 4px;
		border: 0;
		background: none;
		font: inherit;
		font-size: 15px;
		font-weight: 650;
		letter-spacing: -0.015em;
		color: var(--ink);
		text-align: right;
		cursor: pointer;
	}
	.panel {
		position: fixed;
		z-index: 29;
		inset: 0;
		padding: calc(var(--header) + 28px) var(--gutter) 32px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		background: var(--paper);
		overflow-y: auto;
	}
	.panel a {
		display: flex;
		align-items: center;
		min-height: 60px;
		font-size: 28px;
		font-weight: 700;
		letter-spacing: -0.03em;
		color: var(--ink);
		text-decoration: none;
	}
	.panel .apply {
		margin-top: 22px;
		padding: 0 22px;
		min-height: 54px !important;
		font-size: 18px;
	}

	@media (max-width: 899px) {
		.menu {
			display: none;
		}
		.toggle {
			display: block;
		}
		.brand {
			flex-direction: column;
			align-items: flex-start;
			gap: 2px;
			padding: 6px 0;
		}
		.name {
			font-size: 15px;
		}
		.belongs {
			font-size: 11.5px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		header,
		.apply {
			transition: none;
		}
	}
</style>
