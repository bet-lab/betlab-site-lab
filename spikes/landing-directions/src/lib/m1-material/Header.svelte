<script lang="ts">
	// Top navigation: ink on the light field, no bar behind it. Below 1080px the menu folds into a
	// full-screen sheet. Links have no pages yet, so they point at #top.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav, join } from '#lib/content.js';

	let open = $state(false);

	const close = () => (open = false);
	const onKey = (e: KeyboardEvent) => {
		if (e.key === 'Escape') close();
	};

	$effect(() => {
		// Lock the page behind the open sheet.
		document.documentElement.style.overflow = open ? 'hidden' : '';
		return () => {
			document.documentElement.style.overflow = '';
		};
	});

	$effect(() => {
		// The sheet and its close button exist only below the breakpoint (see the media query in the
		// styles). Widening past it with the sheet open would leave the page locked with no way out.
		const wide = matchMedia('(min-width: 1081px)');
		const onChange = () => {
			if (wide.matches) close();
		};
		wide.addEventListener('change', onChange);
		return () => wide.removeEventListener('change', onChange);
	});
</script>

<svelte:window onkeydown={onKey} />

<header class="bar" class:open>
	<a class="mark" href="#top" aria-label="{lab.name} — home"><Wordmark size="s" /></a>

	<nav class="links" aria-label="Primary">
		{#each nav as item (item.id)}
			<a href="#top">{item.en}</a>
		{/each}
	</nav>

	<div class="tools">
		<p class="lang" aria-label="Language">
			<a href="#top" aria-current="true">EN</a><span aria-hidden="true">/</span><a
				href="#top"
				lang="ko">KO</a
			>
		</p>
		<a class="join" href="#top">{join.en}</a>
	</div>

	<button
		class="menu"
		type="button"
		aria-expanded={open}
		aria-controls="m1-sheet"
		onclick={() => (open = !open)}
	>
		<span class="sr">{open ? 'Close menu' : 'Open menu'}</span>
		<span class="bars" aria-hidden="true"><i></i><i></i></span>
	</button>
</header>

<div id="m1-sheet" class="sheet" class:open inert={!open}>
	<nav aria-label="Primary, full">
		{#each nav as item, i (item.id)}
			<a href="#top" style:--i={i} onclick={close}>{item.en}</a>
		{/each}
	</nav>
	<div class="sheet-foot">
		<p class="lang">
			<a href="#top" aria-current="true" onclick={close}>EN</a><span aria-hidden="true">/</span><a
				href="#top"
				lang="ko"
				onclick={close}>KO</a
			>
		</p>
		<a class="join" href="#top" onclick={close}>{join.en}</a>
	</div>
</div>

<style>
	.bar {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 30;
		height: 76px;
		padding: 0 var(--pad);
		display: flex;
		align-items: center;
		gap: 40px;
		color: var(--ink);
	}
	/* The wordmark keeps the box and the baseline of the line of type it took the place of. */
	.mark {
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 33px;
		padding: 6px 0 8px;
		color: inherit;
		text-decoration: none;
	}
	.mark :global(svg) {
		height: var(--wordmark-s);
	}
	.links {
		margin-left: auto;
		display: flex;
		gap: clamp(18px, 2.1vw, 32px);
	}
	.links a {
		position: relative;
		padding: 8px 0;
		font: 400 14px/1 var(--sans);
		letter-spacing: -0.005em;
		color: var(--ink-2);
		text-decoration: none;
		transition: color 0.25s ease;
	}
	.links a::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 2px;
		height: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: 0 50%;
		transition: transform 0.4s cubic-bezier(0.16, 0.84, 0.24, 1);
	}
	.links a:hover,
	.links a:focus-visible {
		color: var(--ink);
	}
	.links a:hover::after,
	.links a:focus-visible::after {
		transform: scaleX(1);
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 22px;
	}
	.lang {
		margin: 0;
		display: flex;
		align-items: center;
		gap: 6px;
		font: 500 11px/1 var(--mono);
		letter-spacing: 0.09em;
		color: var(--ink-3);
	}
	.lang a {
		color: inherit;
		text-decoration: none;
		padding: 6px 0;
	}
	.lang a[aria-current='true'],
	.lang a:hover {
		color: var(--ink);
	}
	.join {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 18px;
		border: 1px solid var(--ink);
		font: 400 14px/1 var(--sans);
		color: var(--ink);
		text-decoration: none;
		transition:
			background-color 0.3s ease,
			color 0.3s ease;
	}
	.join:hover,
	.join:focus-visible {
		background: var(--ink);
		color: #fff;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 1px solid var(--ink);
		outline-offset: 4px;
	}

	.menu {
		display: none;
		margin-left: auto;
		width: 44px;
		height: 44px;
		margin-right: -10px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink);
		cursor: pointer;
	}
	.bars {
		display: grid;
		gap: 7px;
		justify-items: center;
	}
	.bars i {
		display: block;
		width: 22px;
		height: 1.5px;
		background: currentColor;
		transition: transform 0.45s cubic-bezier(0.16, 0.84, 0.24, 1);
	}
	.bar.open .bars i:first-child {
		transform: translateY(4.25px) rotate(45deg);
	}
	.bar.open .bars i:last-child {
		transform: translateY(-4.25px) rotate(-45deg);
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.sheet {
		position: fixed;
		inset: 0;
		z-index: 20;
		padding: 104px var(--pad) 52px;
		display: none;
		flex-direction: column;
		justify-content: space-between;
		background: var(--paper);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.3s ease,
			visibility 0s 0.3s;
	}
	.sheet.open {
		opacity: 1;
		visibility: visible;
		transition: opacity 0.3s ease;
	}
	.sheet nav {
		display: grid;
	}
	.sheet nav a {
		padding: 11px 0;
		border-bottom: 1px solid var(--line);
		font: 300 30px/1.1 var(--sans);
		letter-spacing: -0.025em;
		color: var(--ink);
		text-decoration: none;
		opacity: 0;
		transform: translateY(12px);
		transition:
			opacity 0.2s ease,
			transform 0.2s ease;
	}
	.sheet.open nav a {
		opacity: 1;
		transform: none;
		transition:
			opacity 0.5s ease calc(var(--i) * 40ms + 80ms),
			transform 0.7s cubic-bezier(0.16, 0.84, 0.24, 1) calc(var(--i) * 40ms + 80ms);
	}
	.sheet-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	@media (max-width: 1080px) {
		.links,
		.tools {
			display: none;
		}
		.menu {
			display: grid;
			place-items: center;
		}
		.sheet {
			display: flex;
		}
		.bar {
			height: 64px;
		}
	}
</style>
