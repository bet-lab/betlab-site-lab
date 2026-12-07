<script lang="ts">
	// The site header: the wordmark, the sections, and the language. It has no band behind it;
	// the page fades its own text out before it reaches the header. On a narrow screen the
	// sections fold into a panel that opens over the page. None of the sections has a page in
	// this study, so every link goes back to the top.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav } from '#lib/content.js';

	let open = $state(false);
	let toggle: HTMLButtonElement | undefined = $state();

	/** While the panel is open the page behind it holds still and is out of reach of the
	 *  keyboard; Escape, or widening the window past the point where the sections fit in the
	 *  header, puts it away. */
	const panel: Attachment<HTMLElement> = (node) => {
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		// everything beside the header and the panel: the skip link, the page, the footer
		const behind = [...(node.parentElement?.children ?? [])].filter(
			(el): el is HTMLElement =>
				el instanceof HTMLElement && el !== node && el.tagName !== 'HEADER' && !el.inert
		);
		for (const el of behind) el.inert = true;
		// the same width the stylesheet folds the header at
		const mq = matchMedia('(max-width: 860px)');
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			open = false;
			toggle?.focus();
		};
		const onWide = () => {
			if (!mq.matches) open = false;
		};
		addEventListener('keydown', onKey);
		mq.addEventListener('change', onWide);
		return () => {
			root.style.overflow = was;
			for (const el of behind) el.inert = false;
			removeEventListener('keydown', onKey);
			mq.removeEventListener('change', onWide);
		};
	};
</script>

<header>
	<a class="home" href="#top" aria-label="{lab.name}, home" onclick={() => (open = false)}>
		<Wordmark size={['m', 's']} />
	</a>
	<nav class="row" aria-label="Sections">
		{#each nav as item (item.id)}
			<a href="#top">{item.en}</a>
		{/each}
	</nav>
	<div class="lang" role="group" aria-label="Language">
		<a href="#top" aria-current="true" lang="en">EN</a>
		<a href="#top" lang="ko">KO</a>
	</div>
	<button
		class="toggle"
		type="button"
		bind:this={toggle}
		aria-expanded={open}
		aria-controls={open ? 'mn-panel' : undefined}
		onclick={() => (open = !open)}
	>
		{open ? 'Close' : 'Menu'}
	</button>
</header>

{#if open}
	<div class="panel" id="mn-panel" {@attach panel}>
		<nav aria-label="Sections">
			{#each nav as item (item.id)}
				<a href="#top" onclick={() => (open = false)}>{item.en}</a>
			{/each}
		</nav>
		<div class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en" onclick={() => (open = false)}>EN</a>
			<a href="#top" lang="ko" onclick={() => (open = false)}>KO</a>
		</div>
	</div>
{/if}

<style>
	header {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 30;
		display: flex;
		align-items: center;
		gap: 40px;
		height: var(--mn-head);
		padding: 0 var(--mn-gut);
		color: var(--mn-ink);
		pointer-events: none;
	}
	header > * {
		pointer-events: auto;
	}
	.home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-right: auto;
		color: inherit;
	}
	.row {
		display: flex;
		gap: clamp(18px, 2.2vw, 34px);
	}
	.row a,
	.toggle {
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 480;
		line-height: 44px;
		color: inherit;
		text-decoration: none;
	}
	.row a {
		background: linear-gradient(currentColor, currentColor) left 31px / 0 1.5px no-repeat;
		transition: background-size 0.25s cubic-bezier(0.3, 0, 0.2, 1);
	}
	.row a:hover {
		background-size: 100% 1.5px;
	}
	/* the language: the one in use in full ink, the other waiting in grey */
	.lang {
		display: flex;
		gap: 14px;
		font-size: 0.9375rem;
		font-weight: 480;
		line-height: 44px;
	}
	.lang a {
		color: var(--mn-ink-3);
		text-decoration: none;
		transition: color 0.2s ease;
	}
	.lang a[aria-current],
	.lang a:hover {
		color: var(--mn-ink);
	}
	.toggle {
		display: none;
		min-width: 44px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		text-align: right;
	}

	.panel {
		position: fixed;
		inset: 0;
		z-index: 29;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: calc(var(--mn-head) + 28px) var(--mn-gut) 36px;
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--mn-paper);
		color: var(--mn-ink);
	}
	.panel nav {
		display: flex;
		flex-direction: column;
	}
	.panel nav a {
		padding: 11px 0;
		font-size: 2rem;
		font-weight: 440;
		line-height: 1.15;
		letter-spacing: -0.022em;
		color: inherit;
		text-decoration: none;
	}
	.panel .lang {
		gap: 20px;
		font-size: 1rem;
	}

	@media (max-width: 860px) {
		.row,
		header > .lang {
			display: none;
		}
		.home {
			--wordmark-pick: 1;
		}
		.toggle {
			display: block;
		}
	}
	/* a phone held sideways: the sections stand in two columns so the whole panel fits */
	@media (max-height: 520px) {
		.panel {
			padding-top: calc(var(--mn-head) + 6px);
			padding-bottom: 14px;
		}
		.panel nav {
			display: grid;
			/* down the first column, then the second, in the order of the header */
			grid-auto-flow: column;
			grid-template-rows: repeat(4, auto);
			grid-auto-columns: minmax(0, 1fr);
			column-gap: 24px;
		}
		.panel nav a {
			padding: 6px 0;
			font-size: 1.5rem;
		}
	}
</style>
