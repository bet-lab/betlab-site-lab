<script lang="ts">
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { NAV } from './content.js';

	let { el = $bindable() }: { el?: HTMLElement } = $props();

	const year = new Date().getFullYear();
</script>

<footer bind:this={el}>
	<div class="row">
		<a class="home" href="#top" aria-label="dartwork, back to the top"><Wordmark height={20} /></a>
		<nav aria-label="Footer">
			{#each NAV as item (item.label)}
				<a href={item.href}>{item.label}</a>
			{/each}
			<a href="#contact">Contact</a>
		</nav>
	</div>
	<div class="row legal">
		<p>© {year} Dartwork Co., Ltd. All rights reserved.</p>
		<p>Seoul, South Korea</p>
	</div>
</footer>

<style>
	footer {
		position: relative;
		z-index: 2;
		padding: 22px var(--gutter) 30px;
		border-top: 1px solid var(--line);
		color: var(--text-2);
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px 40px;
		flex-wrap: wrap;
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		color: var(--text);
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 28px;
	}
	nav a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: var(--text-2);
		font-size: 14.5px;
		font-weight: 500;
		text-decoration: none;
		transition: color 0.2s ease;
	}
	nav a:hover {
		color: var(--text);
	}
	.legal {
		margin-top: 10px;
		color: var(--text-3);
		font-size: 13.5px;
	}
	.legal p {
		margin: 0;
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
</style>
