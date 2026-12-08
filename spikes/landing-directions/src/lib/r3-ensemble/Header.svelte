<script lang="ts">
	// The head line: the wordmark and the menu on the left, the language pair and Contact on the
	// right. It has no band behind it: the page fades its own text and strands out before they
	// reach it. Research opens a sheet with the five research areas, each with its shape of the
	// bundle; Contact opens the two ways to write to the lab. On a narrow window everything folds
	// into one panel.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab } from '#lib/site/facts.js';
	import { addressOf } from '#lib/site/context.js';
	import { topics } from '#lib/site/topics.js';
	import Fig from './Fig.svelte';
	import { lines, menu, ways, words } from './copy.js';
	import { areaShapes } from './shapes.js';

	type Open = 'research' | 'contact' | 'menu' | null;
	let open: Open = $state(null);
	let researchButton: HTMLButtonElement | undefined = $state();
	let contactButton: HTMLButtonElement | undefined = $state();
	let menuButton: HTMLButtonElement | undefined = $state();

	const SHOWN = [1, 0.35, 0.3, 0.3, 1];
	const toggle = (which: Exclude<Open, null>) => (open = open === which ? null : which);

	const head: Attachment<HTMLElement> = (node) => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape' || !open) return;
			const back = open === 'research' ? researchButton : open === 'contact' ? contactButton : menuButton;
			open = null;
			back?.focus();
		};
		const onDown = (e: PointerEvent) => {
			if (open && !node.contains(e.target as Node)) open = null;
		};
		// keyboard focus that lands outside what is open closes it
		const onFocusIn = (e: FocusEvent) => {
			if (open && open !== 'menu' && e.target instanceof Node && !node.contains(e.target)) open = null;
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

	/** While the narrow window's panel is open the page behind holds still and is out of reach. */
	const cover: Attachment<HTMLElement> = (node) => {
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const holder = node.closest('header')?.parentElement;
		const behind = [...(holder?.children ?? [])].filter(
			(el): el is HTMLElement => el instanceof HTMLElement && el.tagName !== 'HEADER' && !el.inert
		);
		for (const el of behind) el.inert = true;
		return () => {
			root.style.overflow = was;
			for (const el of behind) el.inert = false;
		};
	};
</script>

<header class:sheet={open === 'research'} {@attach head}>
	<div class="bar">
		<a class="mark" href="#top" aria-label="{lab.name}, home" onclick={() => (open = null)}><Wordmark size={['m', 's']} /></a>

		<nav class="main" aria-label="Main">
			<button
				bind:this={researchButton}
				type="button"
				class="item"
				class:on={open === 'research'}
				aria-expanded={open === 'research'}
				aria-controls="r3-research"
				onclick={() => toggle('research')}>Research</button
			>
			{#each menu as m (m.path)}
				<a class="item" href={addressOf('en', m.path)}>{m.name}</a>
			{/each}
		</nav>

		<div class="right">
			<span class="lang" role="group" aria-label="Language">
				<b aria-current="true">EN</b>
				<a href={addressOf('ko')} hreflang="ko" lang="ko" aria-label="한국어">KO</a>
			</span>
			<span class="contact">
				<button
					bind:this={contactButton}
					type="button"
					class="pill"
					aria-expanded={open === 'contact'}
					aria-controls="r3-contact"
					onclick={() => toggle('contact')}>Contact</button
				>
				{#if open === 'contact'}
					<div class="ways" id="r3-contact">
						{#each ways as w (w.path)}
							<a href={addressOf('en', w.path)}><strong>{w.name}</strong><span>{w.about}</span></a>
						{/each}
					</div>
				{/if}
			</span>
			<button
				bind:this={menuButton}
				type="button"
				class="item menu"
				aria-expanded={open === 'menu'}
				aria-controls="r3-menu"
				onclick={() => toggle('menu')}>{open === 'menu' ? 'Close' : 'Menu'}</button
			>
		</div>
	</div>

	{#if open === 'research'}
		<div class="areas" id="r3-research">
			<div class="intro">
				<p>{words.areasPanel}</p>
				<a class="text" href={addressOf('en', 'research/')}>{words.allAreas}</a>
			</div>
			<ul>
				{#each topics as topic, i (topic.id)}
					<li>
						<a href={addressOf('en', `research/${topic.slug}/`)}>
							<span class="fig"><Fig shape={areaShapes[i % areaShapes.length]} phase={SHOWN[i % SHOWN.length]} w={176} h={112} box count={70} points={56} weight={0.8} /></span>
							<span class="txt"><strong>{topic.name}</strong><span>{lines[topic.id]}</span></span>
						</a>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	{#if open === 'menu'}
		<div class="panel" id="r3-menu" {@attach cover}>
			<nav aria-label="Research areas">
				<a class="big" href={addressOf('en', 'research/')}>Research</a>
				{#each topics as topic (topic.id)}
					<a class="sub" href={addressOf('en', `research/${topic.slug}/`)}>{topic.name}</a>
				{/each}
			</nav>
			<nav aria-label="Main">
				{#each menu as m (m.path)}
					<a class="big" href={addressOf('en', m.path)}>{m.name}</a>
				{/each}
			</nav>
			<nav aria-label="Contact">
				{#each ways as w (w.path)}
					<a class="sub" href={addressOf('en', w.path)}>{w.name}</a>
				{/each}
			</nav>
			<span class="lang" role="group" aria-label="Language">
				<b aria-current="true">EN</b>
				<a href={addressOf('ko')} hreflang="ko" lang="ko" aria-label="한국어">KO</a>
			</span>
		</div>
	{/if}
</header>

<style>
	header {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 30;
		color: var(--ink);
		pointer-events: none;
	}
	header.sheet {
		background: var(--paper);
		box-shadow: 0 1px 0 rgb(22 27 51 / 0.14);
		pointer-events: auto;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: clamp(28px, 3.4vw, 52px);
		height: var(--head);
		padding: 0 var(--gut);
	}
	.bar > * {
		pointer-events: auto;
	}
	.mark {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
	}
	.main {
		display: flex;
		gap: clamp(16px, 2vw, 30px);
		margin-right: auto;
	}
	.item {
		padding: 0;
		border: 0;
		background: linear-gradient(currentColor, currentColor) left 31px / 0 1px no-repeat;
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 420;
		line-height: 44px;
		color: inherit;
		text-decoration: none;
		cursor: pointer;
		transition: background-size 0.25s cubic-bezier(0.3, 0, 0.2, 1);
	}
	.item:hover,
	.item.on {
		background-size: 100% 1px;
	}
	.right {
		display: flex;
		align-items: center;
		gap: clamp(16px, 1.8vw, 26px);
		margin-left: auto;
	}
	.lang {
		display: inline-flex;
		gap: 12px;
		font-size: 0.875rem;
		line-height: 44px;
		letter-spacing: 0.02em;
	}
	.lang b {
		font-weight: 620;
	}
	.lang a {
		color: var(--ink-3);
		text-decoration: none;
		transition: color 0.2s ease;
	}
	.lang a:hover {
		color: var(--ink);
	}
	.contact {
		position: relative;
	}
	.pill {
		min-height: 38px;
		padding: 0 17px;
		border: 1px solid var(--ink);
		border-radius: 999px;
		background: none;
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 420;
		color: inherit;
		cursor: pointer;
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}
	.pill:hover,
	.pill[aria-expanded='true'] {
		background: var(--ink);
		color: var(--paper);
	}
	.ways {
		position: absolute;
		top: calc(100% + 12px);
		right: 0;
		display: grid;
		width: min(20rem, calc(100vw - 2 * var(--gut)));
		border: 1px solid rgb(22 27 51 / 0.16);
		background: var(--paper);
	}
	.ways a {
		display: grid;
		gap: 3px;
		padding: 15px 18px 16px;
		color: inherit;
		text-decoration: none;
		transition: background-color 0.2s ease;
	}
	.ways a + a {
		border-top: 1px solid rgb(22 27 51 / 0.12);
	}
	.ways a:hover {
		background: rgb(22 27 51 / 0.05);
	}
	.ways strong {
		font-size: 1rem;
		font-weight: 460;
	}
	.ways span {
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--ink-2);
	}
	.menu {
		display: none;
		min-width: 44px;
		text-align: right;
	}

	/* the research areas: the same five shapes as the page, small */
	.areas {
		display: grid;
		grid-template-columns: minmax(0, 0.78fr) minmax(0, 3.2fr);
		gap: 40px clamp(32px, 5vw, 88px);
		max-height: calc(100svh - var(--head));
		padding: 20px var(--gut) 34px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.intro p {
		max-width: 15em;
		margin: 6px 0 18px;
		font-size: 1.375rem;
		font-weight: 340;
		font-stretch: 112%;
		line-height: 1.22;
		letter-spacing: -0.012em;
	}
	.text {
		color: inherit;
		font-size: 0.9375rem;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.3em;
	}
	.areas ul {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 8px clamp(14px, 1.6vw, 26px);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.areas li a {
		display: grid;
		gap: 10px;
		padding: 0 0 8px;
		color: inherit;
		text-decoration: none;
	}
	.fig {
		display: block;
		aspect-ratio: 176 / 112;
		overflow: hidden;
	}
	.txt {
		display: grid;
		gap: 4px;
	}
	.txt strong {
		font-size: 0.9375rem;
		font-weight: 480;
		line-height: 1.25;
		text-decoration: underline transparent;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.28em;
		transition: text-decoration-color 0.2s ease;
	}
	.areas li a:hover strong {
		text-decoration-color: currentColor;
	}
	.txt span {
		font-size: 0.8125rem;
		line-height: 1.4;
		color: var(--ink-2);
	}

	.panel {
		position: fixed;
		inset: 0;
		z-index: -1;
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding: calc(var(--head) + 16px) var(--gut) 32px;
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--paper);
		pointer-events: auto;
	}
	.panel nav {
		display: grid;
	}
	.panel a {
		color: inherit;
		text-decoration: none;
	}
	.big {
		padding: 7px 0;
		font-size: 1.75rem;
		font-weight: 340;
		font-stretch: 112%;
		line-height: 1.15;
		letter-spacing: -0.018em;
	}
	.sub {
		padding: 7px 0;
		font-size: 1.0625rem;
		line-height: 1.3;
		color: var(--ink-2);
	}
	.panel .lang {
		margin-top: auto;
		font-size: 1rem;
	}

	@media (max-width: 900px) {
		.main,
		.right > .lang,
		.contact {
			display: none;
		}
		.mark {
			--wordmark-pick: 1;
		}
		.menu {
			display: block;
		}
	}
	@media (max-height: 520px) {
		.panel {
			display: grid;
			grid-template-columns: 1.2fr 1fr;
			align-content: start;
			gap: 14px 28px;
			padding-top: calc(var(--head) + 4px);
			padding-bottom: 16px;
		}
		.big {
			padding: 4px 0;
			font-size: 1.375rem;
		}
		.sub {
			padding: 4px 0;
			font-size: 0.9375rem;
		}
	}
</style>
