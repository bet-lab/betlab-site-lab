<script lang="ts">
	// 머리줄: 화면 전체 폭. 왼쪽에 글자 워드마크, 가운데에 메뉴 넷, 오른쪽 끝에 로그인(누를 곳 없는 글자)과 지원 안내.
	// 760px 아래에서는 「메뉴」 글자 버튼이 화면 전체 패널을 연다.
	import { apply, menu, site } from './copy.js';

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
		const wide = window.matchMedia('(min-width: 760px)');
		const onWide = () => {
			if (wide.matches) close();
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') close(true);
		};
		const behind = document.querySelector<HTMLElement>('.points > main');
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

<header>
	<a class="brand" href="#top" onclick={() => close()}>
		<span class="name">{site.name}</span>
		<span class="belongs">{site.belongs}</span>
	</a>

	<nav class="menu" aria-label="주 메뉴">
		{#each menu as item (item.href)}
			<a href={item.href}>{item.label}</a>
		{/each}
	</nav>

	<div class="end">
		<span class="login">로그인</span>
		<a class="apply" href={apply.href}>{apply.label}</a>
	</div>

	<button
		bind:this={toggle}
		class="toggle"
		type="button"
		aria-expanded={open}
		aria-controls="points-menu"
		onclick={() => (open ? close() : (open = true))}
	>
		{open ? '닫기' : '메뉴'}
	</button>
</header>

{#if open}
	<nav id="points-menu" class="panel" aria-label="주 메뉴" bind:this={panel}>
		{#each menu as item (item.href)}
			<a href={item.href} onclick={() => close()}>{item.label}</a>
		{/each}
		<a class="apply" href={apply.href} onclick={() => close()}>{apply.label}</a>
		<span class="login">로그인</span>
	</nav>
{/if}

<style>
	header {
		position: fixed;
		z-index: 30;
		inset: 0 0 auto;
		height: var(--head);
		padding: 0 var(--gutter);
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 24px;
		color: var(--ink);
		background: var(--paper);
		border-bottom: 1px solid var(--rule);
	}
	.brand {
		justify-self: start;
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
		font-size: 16px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.015em;
		white-space: nowrap;
	}
	.belongs {
		font-size: 13px;
		color: var(--ink-2);
		white-space: nowrap;
	}
	.menu {
		display: flex;
		align-items: center;
		gap: clamp(18px, 2.4vw, 36px);
	}
	.menu a,
	.panel a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
		text-decoration: none;
		text-underline-offset: 6px;
		text-decoration-thickness: 1px;
	}
	.menu a:hover {
		text-decoration-line: underline;
	}
	.end {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 22px;
	}
	.login {
		font-size: var(--fs-menu);
		font-weight: var(--fw-ui);
		color: var(--ink-2);
	}
	.end .apply {
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		padding: 0 16px;
		border: 1px solid var(--ink);
		color: var(--ink);
		font-size: var(--fs-menu);
		font-weight: var(--fw-item);
		text-decoration: none;
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}
	.end .apply:hover {
		background: var(--ink);
		color: var(--paper);
	}
	.toggle {
		display: none;
	}

	.panel {
		position: fixed;
		z-index: 29;
		inset: var(--head) 0 0;
		padding: 24px var(--gutter);
		display: flex;
		flex-direction: column;
		background: var(--paper);
		overflow-y: auto;
	}
	.panel a {
		min-height: 56px;
		font-size: 20px;
		border-bottom: 1px solid var(--rule);
	}
	.panel .apply {
		margin-top: 28px;
		justify-content: center;
		border: 1px solid var(--ink);
		font-size: var(--fs-menu);
		font-weight: var(--fw-item);
	}
	.panel .login {
		margin-top: 18px;
		text-align: center;
		min-height: 44px;
		line-height: 44px;
	}

	@media (max-width: 1080px) {
		.belongs {
			display: none;
		}
	}
	@media (max-width: 759px) {
		header {
			grid-template-columns: 1fr auto;
		}
		.menu,
		.end {
			display: none;
		}
		.name {
			font-size: 15px;
		}
		.toggle {
			display: inline-flex;
			align-items: center;
			justify-content: flex-end;
			min-height: 44px;
			min-width: 44px;
			padding: 0;
			border: 0;
			background: none;
			color: var(--ink);
			font: inherit;
			font-size: var(--fs-menu);
			cursor: pointer;
		}
	}
</style>
