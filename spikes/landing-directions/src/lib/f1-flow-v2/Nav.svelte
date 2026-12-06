<script lang="ts">
	// Compact identity + text links (Channel-style small navigation). Phone: a Menu button opens
	// a full-screen list; Escape or a link closes it.
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { join } from '#lib/content.js';

	// The landing keeps only its two doors; both targets sit in the closing scene.
	const items = [{ id: 'research', en: 'Research' }];
	let open = $state(false);

	function onkey(e: KeyboardEvent) {
		if (e.key === 'Escape') open = false;
	}
</script>

<svelte:window onkeydown={onkey} />

<header class="nav" class:open>
	<a class="mark" href="#top" aria-label="betlab, back to top"><Wordmark size="s" /></a>
	<nav aria-label="Primary">
		<ul>
			{#each items as n (n.id)}
				<li><a href="#{n.id}">{n.en}</a></li>
			{/each}
		</ul>
	</nav>
	<a class="join" href="#join">{join.en}</a>
	<button
		class="menu"
		type="button"
		aria-expanded={open}
		aria-controls="f1-menu"
		onclick={() => (open = !open)}>{open ? 'Close' : 'Menu'}</button
	>
</header>

{#if open}
	<div class="sheet" id="f1-menu">
		<ul>
			{#each items as n, i (n.id)}
				<li>
					<a href="#{n.id}" onclick={() => (open = false)}
						><span class="i">0{i + 1}</span>{n.en}</a
					>
				</li>
			{/each}
			<li>
				<a href="#join" onclick={() => (open = false)}><span class="i">0{items.length + 1}</span>{join.en}</a>
			</li>
		</ul>
	</div>
{/if}

<style>
	.nav {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 30;
		display: flex;
		align-items: baseline;
		gap: 40px;
		padding: 22px 56px 40px;
		background: linear-gradient(to bottom, rgba(7, 9, 11, 0.94) 0, rgba(7, 9, 11, 0.88) 55%, rgba(7, 9, 11, 0));
		font: 400 13px/1 var(--sans);
	}
	a {
		color: var(--silver);
		text-decoration: none;
	}
	a:hover {
		color: #fff;
	}
	a:focus-visible,
	button:focus-visible {
		outline: 1px solid var(--ember);
		outline-offset: 4px;
	}
	/* The line of type the wordmark took the place of is still set; it stands on its baseline. It
	   is taller than that type was, and takes no room above the baseline, so the line keeps its
	   height and the wordmark rises out of it. */
	.mark {
		font: 500 17px/1 var(--sans);
	}
	.mark :global(svg) {
		display: inline-block;
		vertical-align: baseline;
		margin-top: calc(-1 * var(--wordmark-s));
	}
	ul {
		display: flex;
		gap: 26px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	nav a {
		color: var(--muted);
	}
	nav a:hover {
		color: var(--silver);
	}
	.join {
		margin-left: auto;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		text-decoration-color: color-mix(in srgb, currentColor 58%, transparent);
		transition: text-decoration-color 0.25s ease, color 0.25s ease;
	}
	.join:hover {
		text-decoration-color: var(--ember);
	}
	.menu {
		display: none;
		margin-left: auto;
		padding: 6px 0;
		border: 0;
		background: none;
		color: var(--silver);
		font: inherit;
		cursor: pointer;
	}
	.sheet {
		position: fixed;
		inset: 0;
		z-index: 29;
		padding: 96px 16px 32px;
		background: rgba(7, 9, 11, 0.97);
	}
	.sheet ul {
		flex-direction: column;
		gap: 0;
	}
	.sheet li {
		border-top: 1px solid var(--rule);
	}
	.sheet a {
		display: flex;
		gap: 18px;
		padding: 18px 0;
		font: 400 24px/1.1 var(--sans);
	}
	.i {
		width: 28px;
		color: var(--ember);
		font: 400 12px/2 var(--mono);
	}
	@media (max-width: 760px) {
		.nav {
			padding: 16px 16px 32px;
			align-items: center;
		}
		nav,
		.join {
			display: none;
		}
		.menu {
			display: block;
		}
		.open {
			background: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.join {
			transition: none;
		}
	}
</style>
