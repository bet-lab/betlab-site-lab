<script lang="ts">
	// Fixed header: wordmark, the agreed menu, EN/KO and a Join key. On phones a Menu button opens
	// a full-screen sheet index that closes on a link, on Escape, or on the close button.
	import { join, nav } from '#lib/content.js';

	let { current = '' }: { current?: string } = $props();
	let open = $state(false);
	let menuBtn: HTMLButtonElement | undefined = $state();

	const close = () => {
		open = false;
		menuBtn?.focus();
	};
	const onKey = (e: KeyboardEvent) => {
		if (open && e.key === 'Escape') close();
	};
</script>

<svelte:window onkeydown={onKey} />

<header class="hdr">
	<a class="mark" href="#top" aria-label="betlab, back to the top">
		<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
			<rect x="0.75" y="0.75" width="20.5" height="20.5" fill="none" stroke="currentColor" stroke-width="1.5" />
			<path d="M4 15 H9 V7 H13 V15 H18" fill="none" stroke="currentColor" stroke-width="1.5" />
			<rect x="15" y="4" width="3" height="3" fill="#ff8a4c" />
		</svg>
		<span>betlab</span>
	</a>
	<nav class="menu" aria-label="Main">
		<ul>
			{#each nav as item (item.id)}
				<li>
					<a href="#{item.id}" aria-current={current === item.id ? 'true' : undefined}>{item.en}</a>
				</li>
			{/each}
		</ul>
	</nav>
	<div class="right">
		<span class="lang"><b>EN</b><a href="#ko" lang="ko">KO</a></span>
		<a class="key" href="#join">
			<span>{join.en}</span>
			<span class="sq" aria-hidden="true">
				<svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 10 L10 2 M4 2 H10 V8" fill="none" stroke="currentColor" stroke-width="1.6" /></svg>
			</span>
		</a>
		<button
			class="burger"
			bind:this={menuBtn}
			aria-expanded={open}
			aria-controls="k4-menu"
			onclick={() => (open = !open)}
		>
			Menu
		</button>
	</div>
</header>

{#if open}
	<div class="sheet-menu" id="k4-menu" role="dialog" aria-modal="true" aria-label="Menu">
		<div class="sm-top">
			<span class="sm-k">SHEET INDEX</span>
			<button class="burger on" onclick={close}>Close</button>
		</div>
		<ol>
			{#each nav as item, i (item.id)}
				<li>
					<a href="#{item.id}" onclick={() => (open = false)}>
						<span class="n">{String(i + 1).padStart(2, '0')}</span>{item.en}
					</a>
				</li>
			{/each}
			<li>
				<a href="#join" onclick={() => (open = false)}><span class="n">08</span>{join.en}</a>
			</li>
		</ol>
		<p class="sm-lang"><b>EN</b> · <a href="#ko" lang="ko" onclick={() => (open = false)}>한국어</a></p>
	</div>
{/if}

<style>
	.hdr {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 40;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		height: 64px;
		padding: 0 28px;
		color: var(--k4-text);
		background: rgba(10, 58, 47, 0.9);
		border-bottom: 1px solid rgba(242, 241, 227, 0.12);
		backdrop-filter: blur(6px);
	}
	a {
		color: inherit;
	}
	.mark {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
		font: 700 19px/1 var(--k4-sans);
		letter-spacing: -0.03em;
	}
	.menu ul {
		display: flex;
		gap: 2px;
		margin: 0;
		padding: 3px;
		list-style: none;
		background: rgba(10, 58, 47, 0.72);
		border: 1px solid rgba(242, 241, 227, 0.18);
	}
	.menu a {
		display: block;
		padding: 8px 11px;
		font: 500 13px/1 var(--k4-sans);
		text-decoration: none;
		color: rgba(242, 241, 227, 0.82);
	}
	.menu a:hover {
		color: #fff;
	}
	.menu a[aria-current='true'] {
		background: var(--k4-text);
		color: var(--k4-field);
	}
	.right {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.lang {
		display: inline-flex;
		gap: 8px;
		font: 500 12px/1 var(--k4-mono);
		letter-spacing: 0.06em;
	}
	.lang b {
		font-weight: 500;
		color: var(--k4-pin);
	}
	.lang a {
		text-decoration: none;
		opacity: 0.82;
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: 18px;
		height: 38px;
		padding: 3px 3px 3px 14px;
		box-sizing: border-box;
		background: var(--k4-text);
		color: var(--k4-field);
		border-radius: 2px;
		text-decoration: none;
		font: 600 13px/1 var(--k4-sans);
	}
	.sq {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		background: var(--k4-field);
		color: var(--k4-pin);
		border-radius: 1px;
	}
	.key:hover .sq {
		background: var(--k4-pin);
		color: var(--k4-field);
	}
	.burger {
		display: none;
		height: 38px;
		padding: 0 14px;
		background: transparent;
		color: var(--k4-text);
		border: 1px solid rgba(242, 241, 227, 0.5);
		border-radius: 2px;
		font: 500 12px/1 var(--k4-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		cursor: pointer;
	}
	a:focus-visible,
	.burger:focus-visible {
		outline: 2px solid var(--k4-pin);
		outline-offset: 3px;
	}

	.sheet-menu {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		flex-direction: column;
		padding: 14px 16px 28px;
		background: var(--k4-field);
		color: var(--k4-text);
		background-image:
			linear-gradient(rgba(242, 241, 227, 0.06) 1px, transparent 1px),
			linear-gradient(90deg, rgba(242, 241, 227, 0.06) 1px, transparent 1px);
		background-size: 48px 48px;
	}
	.sm-top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		height: 38px;
	}
	.sm-k {
		font: 500 11px/1 var(--k4-mono);
		letter-spacing: 0.1em;
		color: var(--k4-pin);
	}
	.sheet-menu .burger {
		display: inline-block;
	}
	.sheet-menu ol {
		margin: 32px 0 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid rgba(242, 241, 227, 0.25);
	}
	.sheet-menu li a {
		display: flex;
		align-items: baseline;
		gap: 16px;
		padding: 14px 0;
		border-bottom: 1px solid rgba(242, 241, 227, 0.25);
		font: 400 30px/1 var(--k4-sans);
		letter-spacing: -0.02em;
		text-decoration: none;
	}
	.sheet-menu .n {
		font: 500 11px/1 var(--k4-mono);
		color: var(--k4-pin);
	}
	.sm-lang {
		margin-top: auto;
		font: 500 13px/1 var(--k4-mono);
	}
	.sm-lang b {
		color: var(--k4-pin);
		font-weight: 500;
	}

	@media (max-width: 1080px) {
		.menu,
		.lang {
			display: none;
		}
		.burger {
			display: inline-block;
		}
	}
	@media (max-width: 759px) {
		.hdr {
			padding: 0 16px;
			height: 56px;
		}
		.key {
			display: none;
		}
	}
</style>
