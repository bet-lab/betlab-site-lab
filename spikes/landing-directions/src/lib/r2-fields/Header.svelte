<script lang="ts">
	// The site header: the wordmark, the five sections, the language and Contact. It has no band
	// behind it; the page fades its own text out before it reaches the header. Contact opens a
	// small panel with the two ways in. On a narrow screen everything but the wordmark folds into
	// a panel that opens over the page.
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { addressOf } from '#lib/site/context.js';
	import { lab } from '#lib/site/facts.js';

	const sections = [
		{ name: 'Research', href: addressOf('en', 'research/') },
		{ name: 'Publications', href: addressOf('en', 'publications/') },
		{ name: 'Software', href: addressOf('en', 'software/') },
		{ name: 'People', href: addressOf('en', 'people/') },
		{ name: 'News & Blog', href: addressOf('en', 'news/') }
	];
	const ways = [
		{ name: 'Prospective students', href: addressOf('en', 'contact/students/') },
		{ name: 'Collaboration', href: addressOf('en', 'contact/collaboration/') }
	];

	let menu = $state(false);
	let contact = $state(false);
	let menuToggle: HTMLButtonElement | undefined = $state();
	let contactToggle: HTMLButtonElement | undefined = $state();

	/** The Contact panel closes on Escape (focus goes back to its button), on a press anywhere
	 *  outside it, and when the keyboard leaves it. */
	const small: Attachment<HTMLElement> = (node) => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			contact = false;
			contactToggle?.focus();
		};
		const onDown = (e: PointerEvent) => {
			const t = e.target;
			if (t instanceof Node && (node.contains(t) || contactToggle?.contains(t))) return;
			contact = false;
		};
		// the button and the panel together
		const both = node.parentElement ?? node;
		const onOut = (e: FocusEvent) => {
			const to = e.relatedTarget;
			if (to instanceof Node && !both.contains(to)) contact = false;
		};
		addEventListener('keydown', onKey);
		addEventListener('pointerdown', onDown);
		both.addEventListener('focusout', onOut);
		return () => {
			removeEventListener('keydown', onKey);
			removeEventListener('pointerdown', onDown);
			both.removeEventListener('focusout', onOut);
		};
	};

	/** While the folded panel is open the page behind it holds still and is out of reach of the
	 *  keyboard; Escape, or widening the window past the point where the sections fit in the
	 *  header, puts it away. */
	const panel: Attachment<HTMLElement> = (node) => {
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const behind = [...(node.parentElement?.children ?? [])].filter(
			(el): el is HTMLElement =>
				el instanceof HTMLElement && el !== node && el.tagName !== 'HEADER' && !el.inert
		);
		for (const el of behind) el.inert = true;
		// the same width the stylesheet folds the header at
		const mq = matchMedia('(max-width: 900px)');
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape') return;
			menu = false;
			menuToggle?.focus();
		};
		const onWide = () => {
			if (!mq.matches) menu = false;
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
	<a class="home" href={addressOf('en')} aria-label="{lab.name}, home" onclick={() => (menu = false)}>
		<Wordmark size={['m', 's']} />
	</a>
	<nav class="row" aria-label="Sections">
		{#each sections as s (s.name)}
			<a href={s.href}>{s.name}</a>
		{/each}
	</nav>
	<div class="lang" role="group" aria-label="Language">
		<a href={addressOf('en')} aria-current="true" lang="en">EN</a>
		<a href={addressOf('ko')} lang="ko" hreflang="ko">KO</a>
	</div>
	<div class="contact">
		<button
			class="pill"
			type="button"
			bind:this={contactToggle}
			aria-expanded={contact}
			aria-controls={contact ? 'r2-contact' : undefined}
			onclick={() => (contact = !contact)}
		>
			Contact
		</button>
		{#if contact}
			<div class="ways" id="r2-contact" {@attach small}>
				{#each ways as w (w.name)}
					<a href={w.href}>{w.name}</a>
				{/each}
			</div>
		{/if}
	</div>
	<button
		class="toggle"
		type="button"
		bind:this={menuToggle}
		aria-expanded={menu}
		aria-controls={menu ? 'r2-menu' : undefined}
		onclick={() => (menu = !menu)}
	>
		{menu ? 'Close' : 'Menu'}
	</button>
</header>

{#if menu}
	<div class="panel" id="r2-menu" {@attach panel}>
		<nav aria-label="Sections">
			{#each sections as s (s.name)}
				<a href={s.href}>{s.name}</a>
			{/each}
		</nav>
		<nav class="sub" aria-label="Contact">
			{#each ways as w (w.name)}
				<a href={w.href}>{w.name}</a>
			{/each}
		</nav>
		<div class="lang" role="group" aria-label="Language">
			<a href={addressOf('en')} aria-current="true" lang="en">EN</a>
			<a href={addressOf('ko')} lang="ko" hreflang="ko">KO</a>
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
		gap: clamp(20px, 2.6vw, 40px);
		height: var(--r2-head);
		padding: 0 var(--r2-gut);
		color: var(--r2-ink);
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
		gap: clamp(16px, 2.1vw, 32px);
	}
	.row a,
	.lang a,
	.toggle,
	.pill {
		font: inherit;
		font-size: 0.9375rem;
		font-weight: 440;
		line-height: 44px;
		color: inherit;
		text-decoration: none;
		white-space: nowrap;
	}
	.row a {
		text-underline-offset: 0.42em;
		text-decoration-thickness: 1px;
	}
	.row a:hover {
		text-decoration-line: underline;
	}
	.lang {
		display: flex;
		gap: 2px;
	}
	.lang a {
		min-width: 34px;
		text-align: center;
		color: var(--r2-dim);
	}
	.lang a[aria-current] {
		font-weight: 500;
		color: var(--r2-ink);
	}
	.lang a:hover {
		color: var(--r2-ink);
	}
	.contact {
		position: relative;
	}
	.pill,
	.toggle {
		padding: 0 16px;
		line-height: 36px;
		border: 1px solid rgb(230 235 241 / 0.55);
		border-radius: 999px;
		background: none;
		cursor: pointer;
		transition:
			background-color 0.2s,
			color 0.2s;
	}
	.pill:hover,
	.pill[aria-expanded='true'],
	.toggle:hover {
		background: var(--r2-ink);
		color: var(--r2-ground);
	}
	.toggle {
		display: none;
	}
	.ways {
		position: absolute;
		top: calc(100% + 10px);
		right: 0;
		display: grid;
		min-width: 232px;
		padding: 8px;
		border: 1px solid rgb(230 235 241 / 0.22);
		border-radius: 12px;
		background: #11151c;
	}
	.ways a {
		padding: 0 12px;
		border-radius: 6px;
		font-size: 0.9375rem;
		line-height: 44px;
		color: var(--r2-ink);
		text-decoration: none;
	}
	.ways a:hover {
		background: rgb(230 235 241 / 0.1);
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--r2-ink);
		outline-offset: 3px;
		border-radius: 4px;
	}
	.pill:focus-visible,
	.toggle:focus-visible {
		border-radius: 999px;
	}

	.panel {
		position: fixed;
		inset: 0;
		z-index: 25;
		display: flex;
		flex-direction: column;
		gap: 22px;
		overflow-y: auto;
		padding: calc(var(--r2-head) + 20px) var(--r2-gut) 32px;
		background: var(--r2-ground);
		color: var(--r2-ink);
	}
	.panel nav {
		display: grid;
	}
	.panel nav a {
		font-family: var(--r2-display);
		font-size: 1.75rem;
		font-weight: 460;
		line-height: 1.9;
		letter-spacing: -0.01em;
		color: inherit;
		text-decoration: none;
	}
	.panel .sub {
		padding-top: 18px;
		border-top: 1px solid rgb(230 235 241 / 0.2);
	}
	.panel .sub a {
		font-family: inherit;
		font-size: 1.0625rem;
		font-weight: 420;
		line-height: 44px;
		letter-spacing: 0;
	}
	.panel .lang {
		margin-top: auto;
		margin-left: -8px;
	}

	@media (max-width: 900px) {
		.row,
		header > .lang,
		.contact {
			display: none;
		}
		.toggle {
			display: block;
		}
	}
	@media (max-height: 480px) {
		.panel {
			gap: 10px;
		}
		.panel nav a {
			font-size: 1.25rem;
			line-height: 44px;
		}
	}
</style>
