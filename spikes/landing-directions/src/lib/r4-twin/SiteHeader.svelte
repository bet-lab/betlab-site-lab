<script lang="ts">
	// The head line: the wordmark and the five menu names on the left, the language pair and the
	// Contact button on the right. It has no band behind it; the page fades its own text out before
	// it reaches the line. Contact opens a small sheet with the two ways to write to the lab. On a
	// narrow screen the menu folds into a sheet that opens over the page.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf } from '#lib/site/context.js';
	import { menu, ways } from '#lib/site/copy.js';
	import { lab } from '#lib/site/facts.js';

	type Open = 'contact' | 'menu' | null;
	let open: Open = $state(null);
	let contactButton: HTMLButtonElement | undefined = $state();
	let contactWrap: HTMLElement | undefined = $state();
	let menuButton: HTMLButtonElement | undefined = $state();
	let sheet: HTMLElement | undefined = $state();

	const toggle = (which: Exclude<Open, null>) => (open = open === which ? null : which);

	const head: Attachment<HTMLElement> = (node) => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape' || !open) return;
			const back = open === 'contact' ? contactButton : menuButton;
			open = null;
			back?.focus();
		};
		// a press outside what is open closes it
		const onDown = (e: PointerEvent) => {
			if (!open || !(e.target instanceof Node)) return;
			const inside = open === 'contact' ? contactWrap?.contains(e.target) : node.contains(e.target) || sheet?.contains(e.target);
			if (!inside) open = null;
		};
		// and so does keyboard focus that moves on, so the focus never rests under the sheet
		const onFocusIn = (e: FocusEvent) => {
			if (open !== 'contact' || !(e.target instanceof Node)) return;
			if (!contactWrap?.contains(e.target)) open = null;
		};
		// the wide and the narrow window have different things to open
		const narrow = matchMedia('(max-width: 900px)');
		const onWidth = () => (open = null);
		addEventListener('keydown', onKey);
		addEventListener('pointerdown', onDown);
		addEventListener('focusin', onFocusIn);
		narrow.addEventListener('change', onWidth);
		return () => {
			removeEventListener('keydown', onKey);
			removeEventListener('pointerdown', onDown);
			removeEventListener('focusin', onFocusIn);
			narrow.removeEventListener('change', onWidth);
		};
	};

	/** While the menu sheet is open the page behind it holds still and is out of the keyboard's reach. */
	const hold: Attachment<HTMLElement> = (node) => {
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const behind = [...(node.parentElement?.children ?? [])].filter(
			(el): el is HTMLElement => el instanceof HTMLElement && el !== node && el.tagName !== 'HEADER' && !el.inert
		);
		for (const el of behind) el.inert = true;
		return () => {
			root.style.overflow = was;
			for (const el of behind) el.inert = false;
		};
	};
</script>

<header {@attach head}>
	<a class="home" href={addressOf('en')} aria-label="{lab.name}, home" onclick={() => (open = null)}>
		<Wordmark size={['m', 's']} />
	</a>
	<nav class="row" aria-label="Main">
		{#each menu as item (item.id)}
			<a href={addressOf('en', item.path)}>{item.name}</a>
		{/each}
	</nav>
	<div class="lang wide" role="group" aria-label="Language">
		<b aria-current="true">EN</b>
		<a href={addressOf('ko')} hreflang="ko" lang="ko" aria-label="한국어">KO</a>
	</div>
	<div class="contact wide" bind:this={contactWrap}>
		<button
			bind:this={contactButton}
			type="button"
			class="ask"
			aria-expanded={open === 'contact'}
			aria-controls="tw-contact"
			onclick={() => toggle('contact')}>Contact</button
		>
		{#if open === 'contact'}
			<div class="ways" id="tw-contact">
				{#each ways as way (way.id)}
					<a href={addressOf('en', way.path)}>
						<strong>{way.name}</strong>
						<span>{way.title.en}</span>
					</a>
				{/each}
			</div>
		{/if}
	</div>
	<button
		bind:this={menuButton}
		type="button"
		class="fold"
		aria-expanded={open === 'menu'}
		aria-controls="tw-menu"
		onclick={() => toggle('menu')}>{open === 'menu' ? 'Close' : 'Menu'}</button
	>
</header>

{#if open === 'menu'}
	<div class="sheet" id="tw-menu" bind:this={sheet} {@attach hold}>
		<nav aria-label="Main">
			{#each menu as item (item.id)}
				<a href={addressOf('en', item.path)}>{item.name}</a>
			{/each}
		</nav>
		<div class="foot">
			<div class="asks">
				<p>Contact</p>
				{#each ways as way (way.id)}
					<a href={addressOf('en', way.path)}>{way.name}</a>
				{/each}
			</div>
			<div class="lang" role="group" aria-label="Language">
				<b aria-current="true">EN</b>
				<a href={addressOf('ko')} hreflang="ko" lang="ko" aria-label="한국어">KO</a>
			</div>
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
		gap: clamp(20px, 2.4vw, 36px);
		height: var(--tw-head);
		padding: 0 var(--tw-gut);
		color: var(--tw-ink);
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
	.fold,
	.ask,
	.lang {
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 450;
		line-height: 44px;
		color: inherit;
		text-decoration: none;
		white-space: nowrap;
	}
	/* a menu name is underlined by a hairline that draws in from the left */
	.row a {
		background: linear-gradient(currentColor, currentColor) left 32px / 0 1px no-repeat;
		transition: background-size 0.28s cubic-bezier(0.3, 0, 0.2, 1);
	}
	.row a:hover,
	.row a:focus-visible {
		background-size: 100% 1px;
	}

	.lang {
		display: flex;
		gap: 12px;
	}
	.lang b {
		font-weight: 650;
	}
	.lang a {
		color: var(--tw-ink-2);
		text-decoration: none;
		transition: color 0.2s ease;
	}
	.lang a:hover {
		color: var(--tw-ink);
	}

	.contact {
		position: relative;
	}
	.ask {
		height: 36px;
		padding: 0 16px;
		border: 1px solid var(--tw-ink);
		border-radius: 2px;
		background: none;
		line-height: 34px;
		cursor: pointer;
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}
	.ask:hover,
	.ask[aria-expanded='true'] {
		background: var(--tw-ink);
		color: var(--tw-paper);
	}
	.ways {
		position: absolute;
		top: calc(100% + 10px);
		right: 0;
		width: 288px;
		padding: 6px 0;
		border: 1px solid var(--tw-ink);
		border-radius: 2px;
		background: var(--tw-sheet);
	}
	.ways a {
		display: block;
		padding: 12px 18px 13px;
		color: inherit;
		text-decoration: none;
	}
	.ways a + a {
		border-top: 1px solid var(--tw-rule);
	}
	.ways strong {
		display: block;
		font-size: 1rem;
		font-weight: 560;
		line-height: 1.3;
	}
	.ways span {
		display: block;
		margin-top: 2px;
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--tw-ink-2);
	}
	.ways a:hover strong {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
	}

	.fold {
		display: none;
		min-width: 44px;
		margin-left: auto;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		text-align: right;
	}

	.sheet {
		position: fixed;
		inset: 0;
		z-index: 29;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 28px;
		padding: calc(var(--tw-head) + 24px) var(--tw-gut) 32px;
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--tw-paper);
		color: var(--tw-ink);
	}
	.sheet nav {
		display: flex;
		flex-direction: column;
	}
	.sheet nav a {
		padding: 10px 0;
		font-size: 1.875rem;
		font-weight: 450;
		line-height: 1.15;
		letter-spacing: -0.02em;
		color: inherit;
		text-decoration: none;
	}
	.foot {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
	}
	.asks p {
		margin: 0 0 2px;
		font-size: 0.875rem;
		color: var(--tw-ink-2);
	}
	.asks a {
		display: block;
		font-size: 1.0625rem;
		font-weight: 450;
		line-height: 44px;
		color: inherit;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 5px;
	}

	@media (max-width: 900px) {
		.row,
		.wide {
			display: none;
		}
		.home {
			--wordmark-pick: 1;
		}
		.fold {
			display: block;
		}
	}
	/* a phone held sideways: the menu stands in two columns so the whole sheet fits */
	@media (max-height: 520px) {
		.sheet {
			padding-top: calc(var(--tw-head) + 4px);
			padding-bottom: 12px;
			gap: 8px;
		}
		.sheet nav {
			display: grid;
			grid-auto-flow: column;
			grid-template-rows: repeat(3, auto);
			grid-auto-columns: minmax(0, 1fr);
			column-gap: 24px;
		}
		.sheet nav a {
			padding: 5px 0;
			font-size: 1.375rem;
		}
		.asks {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			column-gap: 20px;
		}
	}
</style>
