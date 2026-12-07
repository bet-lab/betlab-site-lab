<script lang="ts">
	// The site header: the wordmark, the sections, and the way to start a project. It has no band
	// behind it; the page fades its own text out before it reaches the header. On a narrow screen
	// the sections fold into a panel that opens over the page.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { nav } from './copy.js';

	let open = $state(false);

	/** While the panel is open the page behind it holds still; Escape, or widening the window
	 *  past the point where the sections fit in the header, puts it away. */
	const panel: Attachment<HTMLElement> = () => {
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const mq = matchMedia('(min-width: 861px)');
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') open = false;
		};
		const onWide = () => {
			if (mq.matches) open = false;
		};
		addEventListener('keydown', onKey);
		mq.addEventListener('change', onWide);
		return () => {
			root.style.overflow = was;
			removeEventListener('keydown', onKey);
			mq.removeEventListener('change', onWide);
		};
	};
</script>

<header class:open>
	<a class="home" href="#top" aria-label="dartwork, home" onclick={() => (open = false)}>
		<Wordmark height={18} />
	</a>
	<nav class="row" aria-label="Sections">
		{#each nav as item (item.label)}
			<a href={item.href}>{item.label}</a>
		{/each}
	</nav>
	<a class="start" href="#contact">Start a project</a>
	<button
		class="toggle"
		type="button"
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
			{#each nav as item (item.label)}
				<a href={item.href} onclick={() => (open = false)}>{item.label}</a>
			{/each}
		</nav>
		<a class="start" href="#contact" onclick={() => (open = false)}>Start a project</a>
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
	.start {
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		padding: 0 18px;
		border-radius: 4px;
		background: var(--mn-ink);
		color: var(--mn-paper);
		font-size: 0.9375rem;
		font-weight: 520;
		text-decoration: none;
		transition: background-color 0.2s ease;
	}
	.start:hover {
		background: var(--mn-copper-deep);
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
	.panel .start {
		align-self: flex-start;
		min-height: 48px;
		padding: 0 24px;
		font-size: 1rem;
	}

	@media (max-width: 860px) {
		.row,
		header > .start {
			display: none;
		}
		.toggle {
			display: block;
		}
	}
</style>
