<script lang="ts">
	// The bar across the top: the name set as type, and the places on this page. On a narrow screen
	// the places fold into a sheet that the button opens; Escape, a link, or a wider window closes it.
	import { MediaQuery } from 'svelte/reactivity';
	import { applyLink, menu, site } from './copy.js';

	// the same query the style sheet folds the menu on
	const narrow = new MediaQuery('max-width: 899px');
	let asked = $state(false);
	// the sheet is only ever open on a narrow screen, whatever was asked for
	const open = $derived(asked && narrow.current);

	const shut = (refocus = false) => {
		asked = false;
		if (refocus) document.getElementById('sx-toggle')?.focus();
	};

	// while the sheet is open, the page behind it takes neither focus nor clicks
	$effect(() => {
		if (!open) return;
		const behind = document.querySelector<HTMLElement>('.sx > main');
		if (!behind) return;
		behind.inert = true;
		return () => {
			behind.inert = false;
		};
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && open) shut(true);
	}}
	onresize={() => {
		if (!narrow.current) asked = false;
	}}
/>

<header class:sx-open={open}>
	<a class="mark" href="#top" onclick={() => shut()}>
		<span class="name">{site.name}</span>
		<span class="home">{site.home}</span>
	</a>

	<nav class="wide" aria-label="주 메뉴">
		{#each menu as m (m.href)}
			<a href={m.href}>{m.text}</a>
		{/each}
		<a class="apply" href={applyLink.href}>{applyLink.text}</a>
	</nav>

	<button id="sx-toggle" class="toggle" type="button" aria-expanded={open} aria-controls="sx-menu" onclick={() => (asked = !open)}>
		<span class="bars" aria-hidden="true"></span>
		<span class="word">{open ? '닫기' : '메뉴'}</span>
	</button>

	<nav id="sx-menu" class="sheet" aria-label="주 메뉴" hidden={!open}>
		{#each menu as m (m.href)}
			<a href={m.href} onclick={() => shut()}>{m.text}</a>
		{/each}
		<a class="apply" href={applyLink.href} onclick={() => shut()}>{applyLink.text}</a>
	</nav>
</header>

<style>
	:global(html:has(.sx-open)) {
		overflow: hidden;
	}

	header {
		position: fixed;
		z-index: 20;
		inset: 0 0 auto 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: var(--sx-bar);
		padding: 0 var(--sx-edge);
		background: var(--sx-paper);
		border-bottom: 1px solid var(--sx-line);
	}

	.mark {
		display: flex;
		align-items: baseline;
		gap: 12px;
		color: var(--sx-ink);
		text-decoration: none;
	}
	.name {
		font-size: 17px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.home {
		font-size: 14px;
		color: var(--sx-soft);
	}

	.wide {
		display: flex;
		align-items: center;
		gap: 34px;
	}
	.wide a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 16px;
		font-weight: 500;
		color: var(--sx-ink);
		text-decoration: none;
		text-underline-offset: 7px;
	}
	.wide a:hover {
		text-decoration: underline;
		text-decoration-thickness: 2px;
	}
	.wide .apply {
		min-height: 40px;
		margin-left: 6px;
		padding: 0 18px;
		border: 1px solid var(--sx-ink);
		transition:
			background 0.15s linear,
			color 0.15s linear;
	}
	.wide .apply:hover {
		color: var(--sx-paper);
		text-decoration: none;
		background: var(--sx-ink);
	}

	.toggle,
	.sheet {
		display: none;
	}

	@media (max-width: 899px) {
		.wide {
			display: none;
		}
		.mark {
			flex-direction: column;
			align-items: flex-start;
			gap: 1px;
		}
		.name {
			font-size: 15px;
		}
		.home {
			font-size: 12px;
		}

		.toggle {
			display: inline-flex;
			align-items: center;
			gap: 10px;
			min-width: 44px;
			min-height: 44px;
			margin-right: -6px;
			padding: 0 6px;
			font: inherit;
			font-size: 14px;
			font-weight: 500;
			color: var(--sx-ink);
			background: none;
			border: 0;
			cursor: pointer;
		}
		.bars {
			position: relative;
			width: 20px;
			height: 10px;
			border-top: 1.5px solid var(--sx-ink);
			border-bottom: 1.5px solid var(--sx-ink);
		}
		.sx-open .bars {
			height: 0;
			border-bottom: 0;
		}

		.sheet:not([hidden]) {
			position: fixed;
			inset: var(--sx-bar) 0 0 0;
			display: flex;
			flex-direction: column;
			padding: 12px var(--sx-edge) 32px;
			overflow-y: auto;
			background: var(--sx-paper);
		}
		.sheet a {
			display: flex;
			align-items: center;
			min-height: 64px;
			font-size: 24px;
			font-weight: 600;
			letter-spacing: -0.01em;
			color: var(--sx-ink);
			text-decoration: none;
			border-bottom: 1px solid var(--sx-line);
		}
		.sheet .apply {
			justify-content: center;
			min-height: 56px;
			margin-top: 28px;
			font-size: 18px;
			color: var(--sx-paper);
			background: var(--sx-ink);
			border-bottom: 0;
		}
	}
</style>
