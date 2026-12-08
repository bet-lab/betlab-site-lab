<script lang="ts">
	// The site header: the wordmark and the five sections on the left, the language and Contact
	// on the right. It has no band behind it; whatever scrolls up to it fades out first.
	// Contact opens a small panel with the two ways in. On a narrow window the sections, the
	// language and the two contact links fold into one panel over the page.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf } from '#lib/site/context.js';
	import { lab } from '#lib/site/facts.js';
	import { menu, reach } from './copy.js';

	let folded = $state(false);
	let asking = $state(false);
	let toggle: HTMLButtonElement | undefined = $state();
	let ask: HTMLButtonElement | undefined = $state();

	/** The Contact panel closes on Escape, on a press outside it, and when focus leaves it. */
	const small: Attachment<HTMLElement> = (node) => {
		const holder = node.parentElement!;
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			asking = false;
			ask?.focus();
		};
		const onPress = (e: PointerEvent) => {
			if (!holder.contains(e.target as Node)) asking = false;
		};
		const onFocus = (e: FocusEvent) => {
			if (!holder.contains(e.target as Node)) asking = false;
		};
		addEventListener('keydown', onKey);
		addEventListener('pointerdown', onPress);
		addEventListener('focusin', onFocus);
		return () => {
			removeEventListener('keydown', onKey);
			removeEventListener('pointerdown', onPress);
			removeEventListener('focusin', onFocus);
		};
	};

	/** While the folded panel is open the page behind it holds still and is out of the keyboard's
	 *  reach; Escape, or widening the window to where the header fits, puts it away. */
	const sheet: Attachment<HTMLElement> = (node) => {
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const behind = [...(node.parentElement?.children ?? [])].filter(
			(el): el is HTMLElement =>
				el instanceof HTMLElement && el !== node && el.tagName !== 'HEADER' && !el.inert
		);
		for (const el of behind) el.inert = true;
		// the same width the stylesheet folds the header at
		const mq = matchMedia('(max-width: 899px)');
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			folded = false;
			toggle?.focus();
		};
		const onWide = () => {
			if (!mq.matches) folded = false;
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
	<a class="home" href={addressOf('en')} aria-label="{lab.name}, home" onclick={() => (folded = false)}>
		<Wordmark size={['m', 's']} />
	</a>
	<nav class="row" aria-label="Sections">
		{#each menu as item (item.path)}
			<a href={addressOf('en', item.path)}>{item.name}</a>
		{/each}
	</nav>
	<div class="lang" role="group" aria-label="Language">
		<a href={addressOf('en')} aria-current="true" lang="en">EN</a>
		<a href={addressOf('ko')} lang="ko">KO</a>
	</div>
	<div class="ask">
		<button
			type="button"
			bind:this={ask}
			aria-expanded={asking}
			aria-controls={asking ? 'r1-ask' : undefined}
			onclick={() => (asking = !asking)}
		>
			Contact
		</button>
		{#if asking}
			<div class="ways" id="r1-ask" {@attach small}>
				{#each reach as way (way.path)}
					<a href={addressOf('en', way.path)}>{way.name}</a>
				{/each}
			</div>
		{/if}
	</div>
	<button
		class="toggle"
		type="button"
		bind:this={toggle}
		aria-expanded={folded}
		aria-controls={folded ? 'r1-sheet' : undefined}
		onclick={() => (folded = !folded)}
	>
		{folded ? 'Close' : 'Menu'}
	</button>
</header>

{#if folded}
	<div class="sheet" id="r1-sheet" {@attach sheet}>
		<nav aria-label="Sections">
			{#each menu as item (item.path)}
				<a href={addressOf('en', item.path)}>{item.name}</a>
			{/each}
		</nav>
		<nav class="reach" aria-label="Contact">
			<p>Contact</p>
			{#each reach as way (way.path)}
				<a href={addressOf('en', way.path)}>{way.name}</a>
			{/each}
		</nav>
		<div class="lang" role="group" aria-label="Language">
			<a href={addressOf('en')} aria-current="true" lang="en">EN</a>
			<a href={addressOf('ko')} lang="ko">KO</a>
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
		gap: clamp(18px, 2.4vw, 36px);
		height: var(--head);
		padding: 0 var(--gut);
		color: var(--ink);
		pointer-events: none;
	}
	header > * {
		pointer-events: auto;
	}
	.home {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-right: clamp(8px, 1.6vw, 28px);
		color: inherit;
	}
	.row {
		display: flex;
		gap: clamp(16px, 2vw, 30px);
		margin-right: auto;
	}
	.row a,
	.lang a,
	.ask button,
	.toggle {
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 500;
		line-height: 44px;
		color: inherit;
		text-decoration: none;
		white-space: nowrap;
	}
	.row a,
	.ways a {
		background: linear-gradient(currentColor, currentColor) left 31px / 0 1.5px no-repeat;
		transition: background-size 0.25s cubic-bezier(0.3, 0, 0.2, 1);
	}
	.row a:hover,
	.ways a:hover {
		background-size: 100% 1.5px;
	}
	/* the language in use in full ink and a touch heavier, the other waiting in grey */
	.lang {
		display: flex;
		gap: 12px;
	}
	.lang a {
		font-weight: 400;
		color: var(--ink-3);
		transition: color 0.2s ease;
	}
	.lang a:hover {
		color: var(--ink);
	}
	.lang a[aria-current] {
		font-weight: 500;
		color: var(--ink);
	}
	.ask {
		position: relative;
	}
	.ask button,
	.toggle {
		height: 36px;
		padding: 0 16px;
		line-height: 34px;
		background: none;
		border: 1px solid currentColor;
		border-radius: 0;
		cursor: pointer;
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}
	.ask button:hover,
	.ask button[aria-expanded='true'],
	.toggle:hover {
		color: var(--paper);
		background: var(--ink);
		border-color: var(--ink);
	}
	.ways {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		display: grid;
		min-width: 13.5rem;
		padding: 8px 18px 10px;
		background: var(--paper);
		border: 1px solid var(--ink);
	}
	.ways a {
		justify-self: start;
		font-size: 0.9375rem;
		font-weight: 500;
		line-height: 44px;
		color: var(--ink);
		text-decoration: none;
		white-space: nowrap;
	}
	.toggle {
		display: none;
		margin-left: auto;
	}

	.sheet {
		position: fixed;
		inset: 0;
		z-index: 29;
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding: calc(var(--head) + 12px) var(--gut) 28px;
		overflow-y: auto;
		color: var(--ink);
		background: var(--paper);
	}
	.sheet nav {
		display: grid;
		justify-items: start;
	}
	.sheet nav a {
		font-size: 1.5rem;
		font-weight: 500;
		font-stretch: 92%;
		line-height: 1.2;
		letter-spacing: -0.01em;
		padding: 9px 0;
		color: inherit;
		text-decoration: none;
	}
	.sheet .reach {
		padding-top: 18px;
		border-top: 1px solid var(--rule);
	}
	.sheet .reach p {
		margin: 0 0 2px;
		font-size: 0.875rem;
		color: var(--ink-3);
	}
	.sheet .reach a {
		font-size: 1.125rem;
		padding: 10px 0;
	}
	.sheet .lang {
		gap: 20px;
		margin-top: auto;
	}

	@media (max-width: 899px) {
		.row,
		header > .lang,
		.ask {
			display: none;
		}
		.toggle {
			display: block;
		}
		.home {
			--wordmark-pick: 1;
		}
	}
	@media (max-height: 480px) {
		.sheet {
			flex-flow: row wrap;
			align-content: start;
			gap: 8px 48px;
		}
		.sheet nav a {
			font-size: 1.125rem;
			padding: 6px 0;
		}
		.sheet .reach {
			padding-top: 0;
			border-top: 0;
		}
		.sheet .lang {
			margin-top: 0;
		}
	}
</style>
