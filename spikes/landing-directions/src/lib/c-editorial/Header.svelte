<script lang="ts">
	// Fixed 56px header. Over the dark top of the object it is white on a scrim + soft focus;
	// it slides away while scrolling down and returns on paper (black type) when scrolling up.
	// Phones get a menu button that opens a full-screen paper panel.
	import { onMount, tick } from 'svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { join, nav, papers } from '#lib/content.js';

	let { onPaperAfter = 200 }: { onPaperAfter?: number } = $props();

	const news = papers.find((p) => p.venue === 'Applied Energy' && p.year === 2026);
	const newsHref = news?.doi ? `https://doi.org/${news.doi}` : '#news';

	let open = $state(false);
	let hidden = $state(false);
	let onPaper = $state(false);
	function close(focusButton = true) {
		open = false;
		if (focusButton) document.getElementById('c-menu-btn')?.focus();
	}

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			document.querySelector<HTMLElement>('#c-menu a')?.focus();
		}
	}

	onMount(() => {
		let last = window.scrollY;
		let ticking = false;
		const update = () => {
			ticking = false;
			const y = window.scrollY;
			onPaper = y > onPaperAfter;
			if (Math.abs(y - last) > 4) {
				hidden = y > last && y > 80;
				last = y;
			}
		};
		const onScroll = () => {
			if (!ticking) {
				ticking = true;
				requestAnimationFrame(update);
			}
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape' && open) close();
		};
		const onResize = () => {
			if (window.innerWidth > 1023 && open) close(false);
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('keydown', onKey);
		window.addEventListener('resize', onResize);
		update();
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('resize', onResize);
		};
	});
</script>

{#snippet arrowUpRight()}
	<svg class="arr" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
		<path d="M2 8 L8 2 M3.4 2 H8 V6.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="square" />
	</svg>
{/snippet}

<div class="veil" class:off={onPaper || open || hidden} aria-hidden="true">
	<div class="soft"></div>
	<div class="scrim"></div>
</div>

<header class="bar" class:hide={hidden && !open} class:paper={onPaper || open} class:open>
	<div class="dispatch">
		<a class="news" href={newsHref} rel="external">
			<span>New in Applied Energy</span>
			<span class="sep" aria-hidden="true">—</span>
			<span class="sub">privacy-preserving transfer learning</span>
			{@render arrowUpRight()}
		</a>
	</div>
	<div class="row">
		<a class="brand" href="#top" aria-label="betlab home">
			<svg class="mark" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
				<mask id="c-mark-cut">
					<rect width="24" height="24" fill="#fff" />
					<path d="M4 16.5 H7.5 L9.5 8.5 L12 13 L14.5 11 L17 12.5 H20" fill="none" stroke="#000" stroke-width="1.6" />
				</mask>
				<rect width="24" height="24" fill="currentColor" mask="url(#c-mark-cut)" />
			</svg>
			<span class="word"><Wordmark size="xs" /></span>
		</a>

		<nav class="links" aria-label="Main">
			<ul>
				{#each nav as item (item.id)}
					<li><a href="#{item.id}">{item.en}</a></li>
				{/each}
			</ul>
			<span class="lang" role="group" aria-label="Language">
				<a href="#top" aria-current="true" lang="en">EN</a><span aria-hidden="true">/</span><a href="#ko" lang="ko">KO</a>
			</span>
			<a class="join" href="#join">
				{join.en}
				<svg width="6" height="7" viewBox="0 0 7 8" aria-hidden="true"><path d="M0 0 L7 4 L0 8 Z" fill="currentColor" /></svg>
			</a>
		</nav>

		<button
			class="menu-btn"
			type="button"
			aria-expanded={open}
			aria-controls="c-menu"
			id="c-menu-btn"
			onclick={toggle}
		>
			<span class="label">{open ? 'Close' : 'Menu'}</span>
			<span class="lines" aria-hidden="true"><i></i><i></i></span>
		</button>
	</div>
</header>

<div id="c-menu" class="panel" hidden={!open}>
	<nav aria-label="Main (menu)">
		<ul>
			{#each nav as item, i (item.id)}
				<li>
					<a href="#{item.id}" onclick={() => close(false)}>
						<span class="idx" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{item.en}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	<div class="panel-foot">
		<span class="lang" role="group" aria-label="Language">
			<a href="#top" aria-current="true" lang="en">EN</a><span aria-hidden="true">/</span><a href="#ko" lang="ko">KO</a>
		</span>
		<a class="action" href="#join" onclick={() => close(false)}>
			{join.en} the lab
			<svg width="7" height="8" viewBox="0 0 7 8" aria-hidden="true"><path d="M0 0 L7 4 L0 8 Z" fill="currentColor" /></svg>
		</a>
	</div>
</div>

<style>
	.veil {
		position: fixed;
		inset: 0 0 auto 0;
		height: 232px;
		z-index: 40;
		pointer-events: none;
		transition: opacity 0.3s cubic-bezier(0.23, 1, 0.32, 1);
	}
	.veil.off {
		opacity: 0;
	}
	.soft,
	.scrim {
		position: absolute;
		inset: 0;
	}
	.soft {
		backdrop-filter: blur(14px);
		-webkit-backdrop-filter: blur(14px);
		mask-image: linear-gradient(#000 0, #000 88px, rgba(0, 0, 0, 0.55) 128px, rgba(0, 0, 0, 0.22) 176px, transparent 232px);
		-webkit-mask-image: linear-gradient(#000 0, #000 88px, rgba(0, 0, 0, 0.55) 128px, rgba(0, 0, 0, 0.22) 176px, transparent 232px);
	}
	.scrim {
		background-image: linear-gradient(
			rgba(0, 0, 0, 0.8) 0,
			rgba(0, 0, 0, 0.68) 88px,
			rgba(0, 0, 0, 0.5) 116px,
			rgba(0, 0, 0, 0.32) 148px,
			rgba(0, 0, 0, 0.18) 180px,
			rgba(0, 0, 0, 0.08) 206px,
			transparent 232px
		);
	}

	.bar {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 50;
		color: var(--c-reverse);
		transition:
			transform 0.35s cubic-bezier(0.23, 1, 0.32, 1),
			color 0.3s cubic-bezier(0.23, 1, 0.32, 1),
			background-color 0.3s cubic-bezier(0.23, 1, 0.32, 1);
	}
	.bar.hide {
		transform: translateY(-100%);
	}
	.bar.paper {
		color: var(--c-ink);
		background: rgba(237, 238, 236, 0.94);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
	}
	.bar.paper::after {
		content: '';
		position: absolute;
		inset: auto 0 0 0;
		border-bottom: 0.5px solid var(--c-hairline);
	}
	.bar.open {
		background: var(--c-paper);
		backdrop-filter: none;
		-webkit-backdrop-filter: none;
	}

	.dispatch {
		display: flex;
		justify-content: center;
		align-items: center;
		height: 32px;
		padding: 0 24px;
	}
	.row {
		position: relative;
		height: 56px;
		padding: 0 24px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
	}

	a {
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 1px solid currentColor;
		outline-offset: 4px;
	}

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		flex: none;
	}
	.mark {
		display: block;
	}
	/* The logo keeps the box of the line of type it took the place of, centred beside the symbol. */
	.word {
		display: flex;
		align-items: center;
		height: 17px;
	}
	.word :global(svg) {
		height: var(--wordmark-xs);
	}

	.news {
		display: inline-flex;
		align-items: center;
		column-gap: 8px;
		white-space: nowrap;
		font: 400 13px/1.4 var(--c-mono);
		letter-spacing: -0.02em;
		transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.news .sep,
	.news .sub {
		opacity: 0.78;
	}
	.news:hover .sub,
	.links a:hover {
		opacity: 0.64;
	}
	.arr {
		flex: none;
	}

	.links {
		display: flex;
		align-items: center;
		gap: 24px;
		font: 400 16px/1.2 var(--c-sans);
		letter-spacing: -0.02em;
	}
	.links ul {
		display: flex;
		gap: 22px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.links a {
		transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.lang {
		display: inline-flex;
		gap: 3px;
		font: 400 13px/1 var(--c-mono);
		letter-spacing: 0;
	}
	.lang span {
		opacity: 0.6;
	}
	.lang a:not([aria-current]) {
		opacity: 0.78;
	}
	.lang a[aria-current] {
		text-decoration: underline;
		text-underline-offset: 4px;
		text-decoration-thickness: 1px;
	}
	/* Join: a compact action slot, reversed over the dark object, black on paper */
	.links .join {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 32px;
		padding: 0 16px;
		background: var(--c-reverse);
		color: var(--c-ink);
		font: 400 13px/0.85 var(--c-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		transition:
			background-color 0.3s cubic-bezier(0.23, 1, 0.32, 1),
			color 0.3s cubic-bezier(0.23, 1, 0.32, 1),
			transform 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	}
	.links .join:hover {
		opacity: 1;
	}
	.links .join:active {
		transform: scale(0.98);
	}
	.paper .links .join {
		background: var(--c-ink);
		color: var(--c-reverse);
	}

	.menu-btn {
		display: none;
		align-items: center;
		gap: 10px;
		height: 44px;
		margin-right: -8px;
		padding: 0 8px;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: inherit;
		font: 400 13px/1 var(--c-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		cursor: pointer;
	}
	.lines {
		display: grid;
		gap: 5px;
		width: 22px;
	}
	.lines i {
		display: block;
		height: 1px;
		background: currentColor;
		transition: transform 0.3s cubic-bezier(0.23, 1, 0.32, 1);
	}
	.open .lines i:first-child {
		transform: translateY(3px) rotate(45deg);
	}
	.open .lines i:last-child {
		transform: translateY(-3px) rotate(-45deg);
	}

	.panel {
		position: fixed;
		inset: 0;
		z-index: 45;
		padding: 112px 20px 32px;
		box-sizing: border-box;
		background: var(--c-paper);
		color: var(--c-ink);
		display: flex;
		flex-direction: column;
		overflow-y: auto;
	}
	.panel[hidden] {
		display: none;
	}
	.panel ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.panel li a {
		display: flex;
		align-items: baseline;
		gap: 16px;
		padding: 12px 0 11px;
		border-bottom: 0.5px solid var(--c-hairline);
		font: 400 27px/1.32 var(--c-sans);
		letter-spacing: -0.02em;
	}
	.panel .idx {
		font: 400 12px/1 var(--c-mono);
		color: var(--c-paragraph);
		width: 20px;
	}
	.panel-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 28px;
		gap: 16px;
	}
	.panel-foot .lang {
		font-size: 14px;
	}
	.action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		height: 44px;
		padding: 0 28px;
		background: var(--c-ink);
		color: var(--c-reverse);
		font: 400 14px/0.85 var(--c-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}
	.action:active {
		transform: scale(0.98);
	}

	@media (prefers-reduced-motion: reduce) {
		.bar,
		.veil,
		.lines i,
		.links .join {
			transition: none;
		}
	}
	@media (max-width: 1023px) {
		.links {
			display: none;
		}
		.menu-btn {
			display: inline-flex;
		}
		.row {
			padding: 0 20px;
		}
	}
	@media (max-width: 699px) {
		.dispatch {
			height: auto;
			min-height: 44px;
			padding: 8px 20px 0;
			box-sizing: border-box;
		}
		.news {
			white-space: normal;
			justify-content: center;
			flex-wrap: wrap;
			text-align: center;
			font-size: 12px;
			line-height: 1.45;
			column-gap: 6px;
		}
	}
</style>
