<script lang="ts">
	// The header across the whole width, the landing's own: the name in letters on the left, the four
	// parts of the site in the middle, the sign-in on the right. Pointing at a part or pressing it opens
	// one panel under the header with every part's pages, the part pointed at lit. A panel a pointer
	// opened folds away when the pointer leaves; one a press opened stays until a press on its part,
	// Escape, a press outside or a move to another page. Over the walk
	// the header is clear and takes the dusk ground once the walk has gone by or the panel opens; on
	// every other page it is the dusk ground from the start. Where the walk's tracing paper lies under
	// it, its words are in the pencil's own ink, up to the very edge of the paper. Signed in, the sign-in
	// becomes the portal and a way out. On a narrow screen the parts and their pages fold into a sheet
	// behind a button.
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import { LOGIN, MENU, PORTAL, SIGNED, SITE, partOf, pathOf, to, visitingPortal, within } from './site.js';
	import { studentKey } from './student/session.js';
	import { paper, type Paper } from './walk/paper.js';

	let { landing = false }: { landing?: boolean } = $props();

	const path = $derived(pathOf(page.url.pathname));
	const here = $derived(partOf(path));

	let over = $state(true);
	let open = $state(false);
	let signed = $state(false);
	let lit = $state(-1);
	let shown = $state(false);
	// how the panel was opened: by a pointer passing over a part, or by a press (a click, a tap, Enter);
	// pressed is the part last pressed, the one a second press folds the panel on
	let held = $state(false);
	let pressed = $state(-1);
	let panel = $state<HTMLElement>();
	let sheet = $state<HTMLDialogElement>();
	let opener = $state<HTMLButtonElement>();
	let brand = $state<HTMLAnchorElement>();
	let bar = $state<HTMLElement>();
	let head = $state<HTMLElement>();
	/** The walk's tracing paper lies under the header, all of it or a part. */
	let papered = $state(false);
	const parts: HTMLButtonElement[] = $state([]);

	const solid = $derived(!landing || !over || shown);

	// the sign-in lives for this tab only; read it again on every page
	$effect(() => {
		void page.url.pathname;
		signed = visitingPortal();
	});

	$effect(() => {
		if (!landing) return;
		const stage = document.querySelector<HTMLElement>('[data-stage-end]');
		const check = () => {
			// Start covering the words as soon as the pin releases. The still version
			// has flowing text from the first scene, so only its opening is transparent.
			over = !!stage && stage.getBoundingClientRect().bottom > innerHeight + 1 &&
				(!stage.hasAttribute('data-still') || scrollY < 12);
		};
		check();
		const size = new ResizeObserver(check);
		if (stage) size.observe(stage);
		addEventListener('scroll', check, { passive: true });
		addEventListener('resize', check);
		return () => {
			size.disconnect();
			removeEventListener('scroll', check);
			removeEventListener('resize', check);
		};
	});

	// over the walk's tracing paper: the edge of the paper passes through each word of the header, and what lies
	// on the paper is in the pencil's ink; the shade behind the words stays on the photograph
	$effect(() => {
		if (!landing || !head) return;
		void signed;
		const el = head;
		const marks = [...el.querySelectorAll<HTMLElement>('.name, .house, .part, .ways > *')].map((mark) => ({ mark, x: 0, w: 0, was: '' }));
		let last: Paper = null;
		const ink = (now: Paper) => {
			last = now;
			papered = !!now;
			if (!now) return;
			for (const m of marks) {
				const [from, to] = [now.from, now.to].map((v) => `${Math.min(m.w + 1, Math.max(-1, v - m.x)).toFixed(1)}px`);
				if (m.was === from + to) continue;
				m.was = from + to;
				m.mark.style.setProperty('--from', from);
				m.mark.style.setProperty('--to', to);
			}
			el.style.setProperty('--shade', now.from <= 0 ? `inset(0 0 0 ${Math.max(0, now.to).toFixed(0)}px)` : `inset(0 ${Math.max(0, now.to - now.from).toFixed(0)}px 0 0)`);
		};
		const place = () => {
			for (const m of marks) {
				const r = m.mark.getBoundingClientRect();
				[m.x, m.w] = [r.left, r.width];
			}
			ink(last);
		};
		place();
		const size = new ResizeObserver(place);
		size.observe(el);
		const deaf = paper.hear(ink);
		return () => {
			size.disconnect();
			deaf();
		};
	});

	// a press anywhere outside the header folds the panel away, for screens without a pointer to move
	// off it; a screen grown narrow, where the panel gives way to the sheet, folds it away too
	$effect(() => {
		if (!shown) return;
		const away = (e: PointerEvent) => {
			if (!bar?.contains(e.target as Node)) hide();
		};
		const narrow = matchMedia('(max-width: 960px)');
		const shrunk = () => {
			if (narrow.matches) hide();
		};
		shrunk();
		document.addEventListener('pointerdown', away);
		narrow.addEventListener('change', shrunk);
		return () => {
			document.removeEventListener('pointerdown', away);
			narrow.removeEventListener('change', shrunk);
		};
	});

	// the sheet is a modal dialog: the browser holds focus in it and closes it on Escape; the page
	// behind does not scroll while it is open, and a screen grown wide closes it
	$effect(() => {
		if (!sheet) return;
		const el = sheet;
		if (open && !el.open) el.showModal();
		if (!open && el.open) el.close();
		if (!open) return;
		const root = document.documentElement;
		const was = root.style.overflow;
		root.style.overflow = 'hidden';
		const wide = matchMedia('(min-width: 961px)');
		const grown = () => {
			if (!wide.matches) return;
			open = false;
			void tick().then(() => brand?.focus());
		};
		wide.addEventListener('change', grown);
		// Back and Forward fold it away too, a move within the page (a #anchor) included
		const moved = () => (open = false);
		addEventListener('popstate', moved);
		return () => {
			root.style.overflow = was;
			wide.removeEventListener('change', grown);
			removeEventListener('popstate', moved);
		};
	});

	// any move to another page — a link in the panel or the sheet, or Back and Forward — folds both away
	afterNavigate(() => {
		open = false;
		hide();
	});

	/** The last thing the visitor did was with the keyboard. */
	let byKey = false;
	function show(i: number) {
		lit = i;
		shown = true;
	}
	function hide() {
		lit = -1;
		shown = false;
		held = false;
		pressed = -1;
	}
	// a second press on the part that opened the panel folds it; a press on any other part opens it, or
	// keeps it open, lit on that part
	function press(i: number) {
		if (shown && held && pressed === i) return hide();
		show(i);
		held = true;
		pressed = i;
	}
	// a pointer passing over a part opens the panel, or moves the light within an open one
	function point(i: number) {
		if (shown) lit = i;
		else show(i);
	}
	// a pointer leaving folds away only a panel it opened, and not while the keyboard is on one of its links
	function leave() {
		if (held || panel?.contains(document.activeElement)) return;
		hide();
	}

	function shut() {
		open = false;
		void tick().then(() => opener?.focus());
	}

	function out() {
		if (visitingPortal()) {
			sessionStorage.removeItem(SIGNED);
			sessionStorage.removeItem(studentKey);
		}
		signed = false;
		open = false;
		void goto(to());
	}

	const current = (p: string) => (path === p ? 'page' : undefined);
	const atPortal = $derived(within(path, PORTAL.path));
</script>

<svelte:window
	onpointerdowncapture={() => (byKey = false)}
	onkeydown={(e) => {
		byKey = true;
		if (e.key !== 'Escape' || !shown) return;
		const back = parts[lit];
		hide();
		back?.focus();
	}}
/>

<div
	class="bar"
	role="presentation"
	bind:this={bar}
	onmouseleave={leave}
	onfocusout={(e) => {
		// to nowhere it goes by the keyboard, off the page, or by a press on what takes none: the panel's own blank, and in Safari any link
		if (e.relatedTarget ? !bar?.contains(e.relatedTarget as Node) : byKey) hide();
	}}
>
	<header class:solid class:papered class:panel-open={shown} bind:this={head}>
		<a class="brand" href={to()} bind:this={brand} aria-current={path === '' ? 'page' : undefined}>
			<span class="name">{SITE.name}</span>
			<span class="house">{SITE.house}</span>
		</a>
		<!-- the panel lies inside the navigation, right after the parts, so the keyboard reaches its links
		     next and they stay within the landmark -->
		<nav aria-label="주 메뉴">
			{#each MENU as m, i (m.label)}
				<button
					type="button"
					class="part"
					class:lit={lit === i}
					class:here={here === i}
					bind:this={parts[i]}
					aria-expanded={shown}
					aria-controls="menu-panel"
					onmouseenter={() => point(i)}
					onclick={() => press(i)}>{m.label}</button
				>
			{/each}
			<div class="panel" id="menu-panel" hidden={!shown} bind:this={panel}>
				<div class="cols" style:--n={MENU.length}>
					{#each MENU as m, i (m.label)}
						<div class="col" class:lit={lit === i} role="presentation" onmouseenter={() => (lit = i)}>
							<h2>{m.label}</h2>
							<ul>
								{#each m.pages as p (p.path)}
									<li>
										<a href={to(p.path)} aria-current={current(p.path)} onfocus={() => (lit = i)}>
											<span class="t">{p.label}</span>
											<span class="l">{p.line}</span>
										</a>
									</li>
								{/each}
							</ul>
						</div>
					{/each}
				</div>
			</div>
		</nav>
		<div class="ways">
			{#if signed}
				<a class="login" class:at={atPortal} href={to(PORTAL.path)} aria-current={current(PORTAL.path)}>{PORTAL.label}</a>
				<button class="out" type="button" onclick={out}>로그아웃</button>
			{:else}
				<a class="login" href={to(LOGIN.path)} aria-current={current(LOGIN.path)}>{LOGIN.label}</a>
			{/if}
			<button class="fold" type="button" bind:this={opener} aria-haspopup="dialog" aria-expanded={open} onclick={() => (open = true)}
				>메뉴</button
			>
		</div>
	</header>
</div>

<dialog
	bind:this={sheet}
	aria-label="메뉴"
	onclose={() => {
		if (open) shut();
	}}
	onclick={(e) => {
		if (e.target === sheet) shut();
	}}
>
	<div class="sheet">
		<div class="top">
			<a class="name" href={to()} onclick={() => (open = false)}>{SITE.name}</a>
			<button type="button" class="fold" onclick={shut}>닫기</button>
		</div>
		<nav aria-label="주 메뉴">
			{#each MENU as m, i (m.label)}
				<section class:here={here === i}>
					<h2>{m.label}</h2>
					<ul>
						{#each m.pages as p (p.path)}
							<li><a href={to(p.path)} aria-current={current(p.path)} onclick={() => (open = false)}>{p.label}</a></li>
						{/each}
					</ul>
				</section>
			{/each}
		</nav>
		<div class="bottom">
			{#if signed}
				<a class="login" href={to(PORTAL.path)} onclick={() => (open = false)}>{PORTAL.label}</a>
				<button class="out" type="button" onclick={out}>로그아웃</button>
			{:else}
				<a class="login" href={to(LOGIN.path)} onclick={() => (open = false)}>{LOGIN.label}</a>
			{/if}
		</div>
	</div>
</dialog>

<style>
	.bar {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 40;
	}
	header {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: clamp(14px, 1.6vw, 24px);
		height: var(--head-h);
		box-sizing: border-box;
		padding-inline: var(--pad);
		font-size: var(--fs-menu);
		color: var(--ink);
		text-shadow: 0 1px 12px rgb(0 0 0 / 0.45);
		transition: background-color 240ms ease;
	}
	/* over a bright sky the name must still read: a shade that fades down from the top edge */
	header::before {
		content: '';
		position: absolute;
		inset: 0 0 -56px 0;
		z-index: -1;
		background: linear-gradient(180deg, rgb(7 12 19 / 0.86), rgb(7 12 19 / 0.72) calc(var(--head-h) - 8px), transparent);
		pointer-events: none;
		transition: opacity 240ms ease;
	}
	header.solid {
		background: var(--ground);
		transition: none;
		text-shadow: none;
	}
	header.solid::before {
		opacity: 0;
	}
	header:not(.solid) :is(.house, .login, .out) {
		color: var(--ink);
	}
	/* on the tracing paper: each word is cut where the paper's two edges are, `--from` and `--to` */
	header.papered:not(.solid)::before {
		clip-path: var(--shade);
	}
	header.papered:not(.solid) :is(.name, .house, .part, .login, .out, .fold) {
		background: linear-gradient(90deg, var(--ink) var(--from), var(--paper-ink) var(--from) var(--to), var(--ink) var(--to));
		-webkit-background-clip: text;
		background-clip: text;
		-webkit-text-fill-color: transparent;
		text-shadow: none;
	}
	header.papered:not(.solid) .fold {
		border-image: linear-gradient(90deg, rgb(238 240 242 / 0.32) var(--from), rgb(29 34 40 / 0.42) var(--from) var(--to), rgb(238 240 242 / 0.32) var(--to)) 1;
	}
	.brand {
		display: flex;
		flex-direction: column;
		text-decoration: none;
		line-height: 1.3;
		justify-self: start;
		justify-content: center;
		min-height: 44px;
		padding: 4px 0;
	}
	.name {
		font-size: 15px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
		text-decoration: none;
	}
	.brand .house {
		font-size: var(--fs-tiny);
		font-weight: var(--fw-body);
		color: var(--ink-2);
		letter-spacing: 0;
	}
	header nav {
		display: flex;
		gap: clamp(28px, 3vw, 44px);
	}
	.part {
		position: relative;
		font: inherit;
		font-weight: var(--fw-ui);
		color: inherit;
		background: none;
		border: 0;
		padding: 12px 0;
		cursor: pointer;
		white-space: nowrap;
		transition: color 160ms ease;
	}
	.part:hover,
	.part.lit {
		color: var(--glow);
	}
	/* the part the page is in, and the part the open panel lights: a pencil line under its name */
	.part.here::after,
	.part.lit::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 4px;
		height: 1px;
		background: var(--glow);
	}
	.panel-open .part.here:not(.lit)::after {
		background: var(--ink-3);
	}
	.ways {
		justify-self: end;
		display: flex;
		align-items: center;
		gap: clamp(16px, 1.8vw, 26px);
	}
	.login {
		color: var(--ink-2);
		text-decoration: none;
		padding: 12px 0;
		transition: color 160ms ease;
	}
	.login:hover,
	.login.at,
	.login[aria-current] {
		color: var(--ink);
	}
	.out {
		font: inherit;
		color: var(--ink-3);
		background: none;
		border: 0;
		padding: 12px 0;
		cursor: pointer;
	}
	.out:hover {
		color: var(--ink);
	}
	.fold {
		display: none;
		font: inherit;
		font-weight: var(--fw-ui);
		color: inherit;
		background: none;
		border: 1px solid rgb(238 240 242 / 0.32);
		min-height: 44px;
		padding: 0 16px;
		cursor: pointer;
	}

	/* the panel under the header: every part's pages, in the order of the parts */
	.panel {
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		/* on a short screen the panel scrolls within itself, since the page under it cannot bring it up */
		max-height: calc(100dvh - var(--head-h));
		box-sizing: border-box;
		overflow-y: auto;
		overscroll-behavior: contain;
		text-shadow: none;
		font-size: var(--fs-body, 16px);
		background: var(--ground);
		border-top: 1px solid var(--rule);
		border-bottom: 1px solid var(--rule);
		color: var(--ink);
	}
	.panel[hidden] {
		display: none;
	}
	.cols {
		display: grid;
		grid-template-columns: repeat(var(--n), minmax(0, 1fr));
		gap: 32px;
		padding: 32px var(--pad) 44px;
	}
	/* a part stands over its pages: larger, lighter and heavier than they are */
	.col h2 {
		font-size: 18px;
		font-weight: var(--fw-mark);
		color: var(--ink);
		letter-spacing: -0.01em;
		line-height: 1.5;
		padding-bottom: 12px;
		border-bottom: 1px solid var(--rule);
		transition: color 160ms ease, border-color 160ms ease;
	}
	.col.lit h2 {
		color: var(--glow);
		border-bottom-color: rgb(226 164 110 / 0.5);
	}
	.col ul {
		list-style: none;
		margin: 18px 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.col a {
		display: block;
		text-decoration: none;
		padding: 4px 0;
	}
	.col .t {
		display: block;
		font-size: var(--fs-menu);
		font-weight: var(--fw-body);
		transition: color 160ms ease;
	}
	.col .l {
		display: block;
		margin-top: 2px;
		font-size: 13px;
		line-height: 1.5;
		color: var(--ink-3);
		text-wrap: balance;
		word-break: keep-all;
	}
	.col a:hover .t,
	.col a:focus-visible .t,
	.col a[aria-current] .t {
		color: var(--glow);
	}

	dialog {
		margin: 0 0 0 auto;
		width: min(100%, 420px);
		max-width: 100%;
		height: 100dvh;
		max-height: 100dvh;
		padding: 0;
		border: 0;
		background: var(--ground);
		color: var(--ink);
		font-family: var(--font);
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.6);
	}
	.sheet {
		display: flex;
		flex-direction: column;
		min-height: 100%;
		box-sizing: border-box;
		padding: 0 var(--pad) 32px;
	}
	.sheet .top {
		flex: none;
		height: var(--head-h);
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.sheet .fold {
		display: block;
	}
	.sheet nav {
		display: flex;
		flex-direction: column;
		margin-top: 8px;
	}
	.sheet section {
		padding: 16px 0 14px;
		border-bottom: 1px solid var(--rule);
	}
	.sheet h2 {
		font-size: 20px;
		font-weight: var(--fw-item);
		letter-spacing: -0.02em;
		line-height: 1.4;
	}
	.sheet section.here h2 {
		color: var(--glow);
	}
	.sheet ul {
		list-style: none;
		margin: 6px 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		column-gap: 20px;
	}
	.sheet li a {
		display: inline-flex;
		align-items: center;
		min-height: 40px;
		font-size: var(--fs-small);
		color: var(--ink-2);
		text-decoration: none;
		white-space: nowrap;
	}
	.sheet li a[aria-current] {
		color: var(--ink);
		text-decoration: underline 1px var(--glow);
		text-underline-offset: 0.36em;
	}
	.sheet .bottom {
		margin-top: auto;
		padding-top: 28px;
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 26px;
		font-size: var(--fs-small);
	}
	@media (max-width: 960px) {
		header {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 12px;
		}
		header > nav,
		header .login,
		header .out,
		.panel {
			display: none;
		}
		header .fold {
			display: block;
		}
	}
	@media (max-width: 360px) {
		.name {
			font-size: 14px;
		}
		.fold {
			padding-inline: 12px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		header,
		header::before {
			transition: none;
		}
	}
</style>
