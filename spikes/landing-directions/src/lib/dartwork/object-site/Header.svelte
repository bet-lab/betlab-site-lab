<script lang="ts">
	// The head line of every page: the wordmark on the left, the menu and the Contact button on the
	// right. The menu name that gathers the five fields (Fields, About or Works, by the arrangement)
	// opens a panel: what that page holds, and the five fields (a mouse resting on it, a click, or
	// the keyboard; Escape closes it). On a narrow screen the menu is a sheet over the whole page.
	// Over the landing's stage the line stays clear; on the other pages it takes the graphite ground
	// once the page has moved under it.
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { FIELDS } from './content.js';
	import { PANEL } from './site/copy.js';
	import { CONTACT, getSite, type MenuItem } from './site/nav.js';
	import Crop from './site/Crop.svelte';
	import Name from './site/Name.svelte';

	const site = getSite();
	const spec = site.spec;

	type Open = 'fields' | 'menu' | null;
	let open: Open = $state(null);
	let moved = $state(false);

	/** The page under the root that is open ('' is the landing). */
	const here = $derived.by(() => {
		const path = page.url.pathname;
		return path.startsWith(spec.root) ? path.slice(spec.root.length) : '';
	});
	const landing = $derived(here === '');
	/** A field's page belongs to the menu name that gathers the five fields. */
	const current = (item: MenuItem) =>
		here.startsWith(item.path) || (item.panel && here.startsWith('fields/')) ? 'page' : undefined;
	const solid = $derived(open !== null || (!landing && moved));

	let fieldsLink: HTMLAnchorElement | undefined = $state();
	let fieldsPanel: HTMLElement | undefined = $state();
	let menuButton: HTMLButtonElement | undefined = $state();

	let timer: ReturnType<typeof setTimeout> | undefined;
	const wait = (ms: number, then: () => void) => {
		clearTimeout(timer);
		timer = setTimeout(then, ms);
	};
	const close = () => {
		clearTimeout(timer);
		open = null;
	};
	afterNavigate(close);

	// The name over the panel is a link to its page, so the page is reached without JavaScript too;
	// here a plain click opens the panel instead (the panel links the page), a click meant for a new
	// tab or window still follows the link.
	const toggleFields = (e: MouseEvent) => {
		if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		clearTimeout(timer);
		open = open === 'fields' ? null : 'fields';
	};
	const toggleMenu = () => {
		// Safari does not focus a pressed button, so closing hands the focus back itself.
		if (open === 'menu') menuButton?.focus();
		clearTimeout(timer);
		open = open === 'menu' ? null : 'menu';
	};

	// A mouse resting on "About" opens the panel; leaving the name and the panel closes it a moment
	// later, unless the keyboard is inside it by then.
	const enterFields = (e: PointerEvent) => {
		if (e.pointerType === 'mouse' && open !== 'menu') wait(90, () => (open = 'fields'));
	};
	const leaveFields = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse') return;
		if (open === 'fields') {
			wait(240, () => {
				if (!fieldsPanel?.contains(document.activeElement)) close();
			});
		} else clearTimeout(timer);
	};
	const stayFields = (e: PointerEvent) => {
		if (e.pointerType === 'mouse' && open === 'fields') clearTimeout(timer);
	};
	// Keyboard focus on "About" opens the panel, so its links come next with Tab.
	// Focus handed back on closing does not open it again.
	let handing = false;
	const focusFields = (e: FocusEvent) => {
		const el = e.currentTarget as HTMLElement;
		if (!handing && el.matches(':focus-visible') && open === null) open = 'fields';
	};

	const watch: Attachment<HTMLElement> = (node) => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== 'Escape' || !open) return;
			const back = open === 'fields' ? fieldsLink : menuButton;
			close();
			handing = true;
			back?.focus();
			handing = false;
		};
		const onDown = (e: PointerEvent) => {
			if (open && !node.contains(e.target as Node)) close();
		};
		// Focus that lands outside what is open closes it.
		const onFocusIn = (e: FocusEvent) => {
			const now = e.target;
			if (!open || !(now instanceof Node)) return;
			const inside = open === 'fields' ? now === fieldsLink || fieldsPanel?.contains(now) : node.contains(now);
			if (!inside) close();
		};
		let raf = 0;
		const onScroll = () => {
			if (raf) return;
			raf = requestAnimationFrame(() => {
				raf = 0;
				moved = window.scrollY > 8;
			});
		};
		const wide = matchMedia('(min-width: 1000px)');
		const onWide = () => close();
		addEventListener('keydown', onKey);
		addEventListener('pointerdown', onDown);
		addEventListener('focusin', onFocusIn);
		addEventListener('scroll', onScroll, { passive: true });
		wide.addEventListener('change', onWide);
		onScroll();
		return () => {
			removeEventListener('keydown', onKey);
			removeEventListener('pointerdown', onDown);
			removeEventListener('focusin', onFocusIn);
			removeEventListener('scroll', onScroll);
			wide.removeEventListener('change', onWide);
			if (raf) cancelAnimationFrame(raf);
			clearTimeout(timer);
		};
	};

	// The open sheet covers the page: the page behind it does not scroll.
	$effect(() => {
		if (open !== 'menu') return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		return () => {
			root.style.overflow = before;
		};
	});
</script>

<div class="head" class:solid class:landing {@attach watch}>
	<header>
		<a class="home" href={site.to()} aria-label="dartwork, home">
			<Wordmark height={18} />
		</a>

		<nav class="bar" aria-label="Main">
			{#each spec.menu as item (item.path)}
				{#if item.panel}
					{@const words = PANEL[item.panel]}
					<a
						class="menu-name"
						class:here={current(item)}
						href={site.to(item.path)}
						aria-expanded={open === 'fields'}
						aria-controls="dw-fields-panel"
						bind:this={fieldsLink}
						onclick={toggleFields}
						onfocus={focusFields}
						onpointerenter={enterFields}
						onpointerleave={leaveFields}
					>
						{item.label}
					</a>
					<div
						class="panel"
						id="dw-fields-panel"
						class:open={open === 'fields'}
						inert={open !== 'fields'}
						bind:this={fieldsPanel}
						onpointerenter={stayFields}
						onpointerleave={leaveFields}
						role="region"
						aria-label={item.label}
					>
						<div class="panel-in">
							<div class="panel-lead">
								<p>{words.lead}</p>
								<div class="panel-links">
									<!-- Leadership and History are places on About: on that page the browser only scrolls, no
									     navigation ends, so the panel is closed by the click itself. -->
									{#each words.links as link (link.path)}
										<a href={site.to(link.path)} aria-current={here === link.path ? 'page' : undefined} onclick={close}
											>{link.label}</a
										>
									{/each}
								</div>
							</div>
							<ul>
								{#each FIELDS as f (f.slug)}
									<li>
										<a href={site.fieldHref(f)} aria-current={here === `fields/${f.slug}/` ? 'page' : undefined}>
											<span class="thumb"><Crop id={f.plate} sizes="(min-width: 1200px) 220px, 18vw" /></span>
											<span class="field-name"><Name text={f.name} /></span>
										</a>
									</li>
								{/each}
							</ul>
						</div>
					</div>
				{:else}
					<a class="menu-name" href={site.to(item.path)} aria-current={current(item)}>{item.label}</a>
				{/if}
			{/each}
		</nav>
		<a class="contact" href={site.to(CONTACT.path)} aria-current={current(CONTACT)}>Contact</a>

		<button
			class="toggle"
			type="button"
			aria-expanded={open === 'menu'}
			aria-controls="dw-site-menu"
			bind:this={menuButton}
			onclick={toggleMenu}
		>
			{open === 'menu' ? 'Close' : 'Menu'}
		</button>
	</header>

	<div class="sheet" id="dw-site-menu" class:open={open === 'menu'} inert={open !== 'menu'}>
		<nav aria-label="Menu">
			{#each spec.menu as item (item.path)}
				<a href={site.to(item.path)} aria-current={here === item.path ? 'page' : undefined}>{item.label}</a>
				{#if item.panel}
					<ul class="sub">
						{#each FIELDS as f (f.slug)}
							<li>
								<a href={site.fieldHref(f)} aria-current={here === `fields/${f.slug}/` ? 'page' : undefined}
									><Name text={f.name} /></a
								>
							</li>
						{/each}
					</ul>
				{/if}
			{/each}
			<a href={site.to(CONTACT.path)} aria-current={current(CONTACT)}>Contact</a>
		</nav>
	</div>
</div>

<style>
	.head {
		position: fixed;
		z-index: 30;
		inset: 0 0 auto 0;
		color: var(--text);
	}
	header {
		position: relative;
		z-index: 2;
		height: var(--header);
		display: flex;
		align-items: center;
		gap: 40px;
		padding: 0 max(24px, 4vw);
		border-bottom: 1px solid transparent;
		transition:
			background-color 0.25s ease,
			border-color 0.25s ease;
	}
	.solid header {
		border-bottom-color: var(--line);
		background: var(--ink);
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: inherit;
	}
	.bar {
		display: flex;
		gap: 30px;
		margin-left: auto;
	}
	.menu-name {
		padding: 10px 0;
		border: 0;
		background: none;
		color: var(--text-2);
		font: inherit;
		font-size: 14.5px;
		font-weight: 500;
		text-decoration: none;
		cursor: pointer;
		transition: color 0.2s ease;
	}
	.menu-name:hover,
	.menu-name[aria-expanded='true'],
	.menu-name[aria-current='page'],
	.menu-name.here {
		color: var(--text);
	}
	.menu-name[aria-current='page'],
	.menu-name.here {
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.5);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.5em;
	}
	.contact {
		display: inline-flex;
		align-items: center;
		height: 36px;
		padding: 0 14px;
		border: 1px solid rgb(255 244 230 / 0.28);
		border-radius: 6px;
		color: var(--text);
		font-size: 14.5px;
		font-weight: 500;
		text-decoration: none;
		transition:
			border-color 0.2s ease,
			background-color 0.2s ease;
	}
	.contact:hover,
	.contact[aria-current='page'] {
		border-color: rgb(255 244 230 / 0.66);
		background: rgb(255 244 230 / 0.07);
	}
	.toggle {
		display: none;
		margin-left: auto;
		height: 44px;
		padding: 0 2px;
		border: 0;
		background: none;
		color: var(--text);
		font: inherit;
		font-size: 15px;
		font-weight: 500;
		cursor: pointer;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	.contact:focus-visible {
		border-radius: 6px;
	}

	/* ---- The panel of the five fields. ---- */
	.panel {
		position: absolute;
		z-index: 1;
		inset: 100% 0 auto 0;
		border-bottom: 1px solid var(--line);
		background: var(--ink);
		opacity: 0;
		visibility: hidden;
		translate: 0 -6px;
		transition:
			opacity 0.2s ease,
			translate 0.2s ease,
			visibility 0s linear 0.2s;
	}
	.panel.open {
		opacity: 1;
		visibility: visible;
		translate: 0 0;
		transition:
			opacity 0.2s ease,
			translate 0.2s ease,
			visibility 0s;
	}
	.panel-in {
		display: grid;
		grid-template-columns: minmax(180px, 1fr) 5fr;
		gap: clamp(24px, 3vw, 48px);
		padding: 28px max(24px, 4vw) 36px;
	}
	.panel-lead {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 14px;
	}
	.panel-lead p {
		max-width: 12em;
		margin: 0;
		color: var(--text-2);
		font-size: 15px;
		line-height: 1.45;
		text-wrap: balance;
	}
	.panel-links {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 10px;
	}
	.panel-lead a {
		color: var(--text);
		font-size: 15px;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.25em;
		transition: text-decoration-color 0.2s ease;
	}
	.panel-lead a:hover {
		text-decoration-color: #fff;
	}
	.panel ul {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: clamp(12px, 1.4vw, 20px);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.panel li a {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 12px;
		color: var(--text-2);
		font-size: 14.5px;
		font-weight: 500;
		line-height: 1.3;
		text-decoration: none;
		transition: color 0.2s ease;
	}
	.thumb {
		--r: 1.5;
		display: block;
		border-radius: 4px;
		overflow: hidden;
		outline: 1px solid transparent;
		transition: outline-color 0.2s ease;
	}
	.panel li a:hover,
	.panel li a[aria-current='page'] {
		color: var(--text);
	}
	.panel li a:hover .thumb,
	.panel li a[aria-current='page'] .thumb {
		outline-color: rgb(255 244 230 / 0.4);
	}
	.field-name {
		text-wrap: balance;
	}
	/* Under 1280px a column is narrower than "Model predictive control"; there a name breaks between
	   its words as well as after its "·". */
	@media (max-width: 1279.98px) {
		.field-name :global(.nw) {
			white-space: normal;
		}
	}
	/* Under 1000px the lead column leaves the five columns narrower than "Thermodynamics"; the lead
	   moves above them and they take the full width. */
	@media (max-width: 999.98px) {
		.panel-in {
			grid-template-columns: minmax(0, 1fr);
			gap: 22px;
		}
		.panel-lead {
			flex-direction: row;
			align-items: baseline;
			gap: 24px;
		}
		.panel-links {
			flex-direction: row;
			gap: 20px;
		}
		.panel-lead p {
			max-width: none;
		}
	}

	/* ---- The sheet on a narrow screen. ---- */
	.sheet {
		position: fixed;
		z-index: 1;
		inset: 0;
		display: none;
		padding: calc(var(--header) + 20px) max(24px, 4vw) 40px;
		overflow-y: auto;
		background: var(--ink);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.25s ease,
			visibility 0s linear 0.25s;
	}
	.sheet.open {
		opacity: 1;
		visibility: visible;
		transition:
			opacity 0.25s ease,
			visibility 0s;
	}
	.sheet nav {
		display: grid;
	}
	.sheet nav > a {
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
		color: var(--text);
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.02em;
		text-decoration: none;
	}
	.sheet a[aria-current='page'] {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.sheet .sub {
		margin: 0;
		padding: 6px 0 10px;
		border-bottom: 1px solid var(--line);
		list-style: none;
	}
	.sheet .sub a {
		display: block;
		padding: 9px 0;
		color: var(--text-2);
		font-size: 17px;
		font-weight: 500;
		text-decoration: none;
	}

	/* Seven names and Contact need about 900px; below 1000px the menu folds into the sheet. */
	@media (max-width: 999.98px) {
		.bar,
		.contact,
		.panel {
			display: none;
		}
		.toggle {
			display: block;
		}
		.sheet {
			display: block;
		}
		/* The line itself is clear over the sheet, which brings its own ground. */
		.solid header {
			background: var(--ink);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		header,
		.panel,
		.panel.open,
		.sheet,
		.sheet.open {
			transition: none;
		}
	}
</style>
