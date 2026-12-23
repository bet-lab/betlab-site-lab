<script lang="ts">
	// The hub's frame around every working page the registry lists (registry.ts): the project switch
	// and the project's pages. The root layout puts a listed page in it; a study page never is. It
	// brings its own small stylesheet (shell.css, no Tailwind reset), so it sits on the board, on the
	// Tailwind pages and on pages with styles of their own alike, and changes nothing inside them.
	// A sidebar: the project switch over the project's pages, folding to a rail of icons; on a tablet
	// it is a rail that opens over the page; on a phone, a drawer under a one-line bar.
	import { onMount, tick, type Snippet } from 'svelte';
	import { browser } from '$app/env';
	import PanelLeft from '@lucide/svelte/icons/panel-left';
	import PanelLeftClose from '@lucide/svelte/icons/panel-left-close';
	import PanelLeftOpen from '@lucide/svelte/icons/panel-left-open';
	import shellCss from './shell.css?url';
	import ProjectSwitch from './ProjectSwitch.svelte';
	import { rememberProject } from './home.js';
	import { hubName } from './registry.js';
	import { pathOf, type HubHere, type HubPage } from './projects.js';

	let { here, children }: { here: HubHere; children: Snippet } = $props();

	// Every listed page stands at /<kind>/<project>/<page>/, three steps under the site's root.
	const root = '../../../';
	// The stylesheet: relative on the server (prerender), as Vite gives it in the browser; decided by
	// `browser`, never by testing the URL (see Board.svelte).
	const cssHref = browser ? shellCss : shellCss.startsWith('/') ? `../../..${shellCss}` : shellCss;

	// The widths, as in shell.css.
	const phoneQuery = '(max-width: 767px)';
	const tabletQuery = '(min-width: 768px) and (max-width: 1023px)';

	// The rail: `hub-rail` on <html>, set before the first paint by the script in the head, so a folded
	// sidebar never shows unfolded first. On a desktop it is this browser's choice (a convenience:
	// without storage it opens unfolded). On a tablet the sidebar is always a rail first; unfolding it
	// lays it over the page for the moment, and it folds again on Escape or a click on the page.
	const railKey = 'hub-sidebar';
	// It also notes whether the focus is in the sidebar until the app takes over, because a browser
	// drops the focus of an element that a resize hides.
	const foldScript = `<script>try{var s=null;try{s=localStorage.getItem('${railKey}')}catch(e){}if(s==='rail'||matchMedia('${tabletQuery}').matches)document.documentElement.classList.add('hub-rail');window.__hubFocus=function(e){window.__hubInSide=!!(e.target.closest&&e.target.closest('.hub-side'))};addEventListener('focusin',window.__hubFocus,true)}catch(e){}<\/script>`;

	const isRail = () => document.documentElement.classList.contains('hub-rail');
	const isTablet = () => matchMedia(tabletQuery).matches;
	const setRail = (on: boolean) => document.documentElement.classList.toggle('hub-rail', on);

	function storedRail() {
		try {
			return localStorage.getItem(railKey) === 'rail';
		} catch {
			return false;
		}
	}

	function fold() {
		const on = !isRail();
		setRail(on);
		if (isTablet()) return;
		try {
			localStorage.setItem(railKey, on ? 'rail' : 'open');
		} catch {
			// Storage blocked: the fold lasts for this page only.
		}
	}

	// On a phone the sidebar is a drawer, and while it is open the page behind it is inert: opening it
	// moves the focus in, closing it (the scrim, Escape) brings the focus back to the button. Closed,
	// it is hidden and inert, so the keyboard never lands on its links, not even while it slides out.
	let phone = $state(false);
	let drawer = $state(false);
	let opener = $state<HTMLButtonElement>();
	let side = $state<HTMLElement>();
	let folder = $state<HTMLButtonElement>();
	let switchOpen = $state(false);

	async function openDrawer() {
		drawer = true;
		await tick();
		(side?.querySelector<HTMLElement>('.hub-page[aria-current="page"]') ?? side?.querySelector<HTMLElement>('a, button'))?.focus();
	}

	async function closeDrawer() {
		drawer = false;
		// The bar stops being inert only once the page is updated.
		await tick();
		opener?.focus();
	}

	const inProjectList = (t: EventTarget | null) => t instanceof Element && t.closest('.hub-pop') !== null;
	const inSide = (t: EventTarget | null) => t instanceof Node && !!side?.contains(t);
	const unfocused = (t: EventTarget | null) => t === document.body || t === document.documentElement || t === document;

	// An arrow pressed with Alt, Ctrl or Command is the browser's (back, forward, an end of the page), wherever the keyboard
	// is: the tabs, the lists, the strips and the sliders of a page move by an arrow alone and take one with a key held as
	// well, so they never see it. A text keeps it, and so does a choice, which Alt with ↓ and ↑ opens and closes.
	const browsersArrow = (e: KeyboardEvent) =>
		e.key.startsWith('Arrow') &&
		(e.altKey || e.ctrlKey || e.metaKey) &&
		!(e.target instanceof Element && e.target.closest('input, textarea, [contenteditable], [data-select-trigger], [data-select-content]'));

	// Escape closes the top layer only. It is the frame's when the focus is in the sidebar (or nowhere):
	// the drawer or the unfolded tablet sidebar closes. Anywhere else (the project list, a dialog of the
	// page) it is left to that layer. Taken in the capture phase, so the page's own shortcuts (the board
	// leaves its triage on Escape) never see the Escape that closed the frame.
	function onkeydowncapture(e: KeyboardEvent) {
		if (browsersArrow(e)) return e.stopPropagation();
		if (e.key !== 'Escape' || e.defaultPrevented || switchOpen || inProjectList(e.target)) return;
		if (!inSide(e.target) && !unfocused(e.target)) return;
		if (drawer) {
			e.preventDefault();
			e.stopPropagation();
			closeDrawer();
		} else if (isTablet() && !isRail()) {
			e.preventDefault();
			e.stopPropagation();
			setRail(true);
			if (side?.contains(document.activeElement)) folder?.focus();
		}
	}

	// A press on the page folds the unfolded tablet sidebar back, and so does the focus leaving it, so
	// the keyboard never lands on what the sidebar covers.
	function onpointerdowncapture(e: PointerEvent) {
		if (!isTablet() || isRail() || inProjectList(e.target) || inSide(e.target)) return;
		setRail(true);
	}

	function onfocusout(e: FocusEvent) {
		const to = e.relatedTarget;
		if (!to || !isTablet() || isRail() || inSide(to) || inProjectList(to)) return;
		setRail(true);
	}

	// A press inside a frame of the page (a live preview) reaches neither listener above: the window
	// only loses the focus to the frame. (Safari does not focus a pressed button, so there may be no
	// focusout either.)
	function onblur() {
		setTimeout(() => {
			const a = document.activeElement;
			if (a instanceof HTMLIFrameElement && !inSide(a) && isTablet() && !isRail()) setRail(true);
		});
	}

	// Keys pressed in the sidebar are the sidebar's: they never reach the page's own shortcuts (the board
	// rates and files the shown element on digits and letters). Escape goes on, for the layers above.
	const ownKeys = (e: KeyboardEvent) => {
		if (e.key !== 'Escape') e.stopPropagation();
	};
	// On the sidebar as a plain listener: it only fences keys off, it makes nothing interactive.
	const fenceKeys = (node: HTMLElement) => {
		node.addEventListener('keydown', ownKeys);
		return () => node.removeEventListener('keydown', ownKeys);
	};

	onMount(() => {
		rememberProject(here.project);
		const phoneMedia = matchMedia(phoneQuery);
		const tabletMedia = matchMedia(tabletQuery);
		// Crossing to another width closes what was open in the sidebar; a focus left in the now hidden
		// sidebar goes to the phone's opener.
		const onPhone = async () => {
			const was = phone;
			phone = phoneMedia.matches;
			if (phone === was) return;
			switchOpen = false;
			if (!phone) drawer = false;
			else if (!drawer && (inSide(document.activeElement) || inProjectList(document.activeElement))) {
				await tick();
				opener?.focus();
			}
		};
		// Also once now: the width may have changed between the head script and this.
		const onTablet = () => setRail(tabletMedia.matches || storedRail());
		phone = phoneMedia.matches;
		onTablet();
		// A focus left in the sidebar by a resize to a phone before this ran goes to the opener, also when
		// the browser has already dropped it to the page.
		const w = window as typeof window & { __hubFocus?: (e: FocusEvent) => void; __hubInSide?: boolean };
		const wasInSide = inSide(document.activeElement) || (document.activeElement === document.body && !!w.__hubInSide);
		if (w.__hubFocus) removeEventListener('focusin', w.__hubFocus, true);
		if (phone && wasInSide) void tick().then(() => opener?.focus());
		phoneMedia.addEventListener('change', onPhone);
		tabletMedia.addEventListener('change', onTablet);
		return () => {
			phoneMedia.removeEventListener('change', onPhone);
			tabletMedia.removeEventListener('change', onTablet);
		};
	});
</script>

<svelte:head>
	<link rel="stylesheet" href={cssHref} />
	{@html foldScript}
</svelte:head>

<svelte:window {onkeydowncapture} {onpointerdowncapture} {onblur} />

<div class="hub" data-sveltekit-reload>
	<div class="hub-bar" inert={phone && drawer}>
		<button class="hub-icon-button" type="button" aria-label="탐색 열기" aria-expanded={drawer} bind:this={opener} onclick={openDrawer}>
			<PanelLeft size={18} aria-hidden="true" />
		</button>
		<span class="hub-bar-where"><span class="hub-bar-project">{here.project.name}</span><span aria-hidden="true">/</span>{here.page.label}</span>
	</div>
	{#if drawer}<button class="hub-scrim" type="button" aria-label="탐색 닫기" tabindex="-1" onclick={closeDrawer}></button>{/if}
	<aside class="hub-side" data-open={drawer || undefined} inert={phone && !drawer} aria-label="{hubName} 탐색" bind:this={side} {onfocusout} {@attach fenceKeys}>
		<div class="hub-side-head">
			<ProjectSwitch {here} {root} bind:open={switchOpen} onkeydown={ownKeys} />
		</div>
		{#snippet pageLink(g: HubPage)}
			<a
				class="hub-page"
				href="{root}{pathOf(here.project, g)}/"
				aria-current={g.slug === here.page.slug ? 'page' : undefined}
				title="{g.label} — {g.about}"
				data-hub-page={g.slug}
			>
				<g.icon class="hub-page-icon" size={16} aria-hidden="true" />
				<span class="hub-page-label">{g.label}</span>
			</a>
		{/snippet}
		<div class="hub-navs">
			<nav class="hub-pages" aria-label="{here.project.name} 페이지">
				{#each here.project.pages as g (g.slug)}{@render pageLink(g)}{/each}
			</nav>
			{#if here.project.shared.length > 0}
				<!-- The common library: the same in every project (registry.ts, shared). -->
				<nav class="hub-pages hub-shared" aria-labelledby="hub-shared-title">
					<span class="hub-group-title" id="hub-shared-title">공통</span>
					{#each here.project.shared as g (g.slug)}{@render pageLink(g)}{/each}
				</nav>
			{/if}
		</div>
		<div class="hub-side-foot">
			<!-- Both faces are in the page; shell.css shows the one the rail calls for, so the button is
			     right before the script runs. -->
			<button class="hub-fold" type="button" onclick={fold} bind:this={folder} data-hub-fold>
				<span class="hub-fold-face hub-fold-close" title="사이드바 접기">
					<PanelLeftClose size={16} aria-hidden="true" /><span class="hub-sr">사이드바 </span><span>접기</span>
				</span>
				<span class="hub-fold-face hub-fold-open" title="사이드바 펴기">
					<PanelLeftOpen size={16} aria-hidden="true" /><span class="hub-sr">사이드바 펴기</span>
				</span>
			</button>
		</div>
	</aside>
	<div class="hub-main" inert={phone && drawer}>{@render children()}</div>
</div>
