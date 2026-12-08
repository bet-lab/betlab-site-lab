<script lang="ts">
	// The control that stops and starts the page's own motion, in the header before the links: the
	// header stays on screen, so it is within reach wherever the page is. It says what it will do,
	// not what state it is in: its name changes with it, so it carries no pressed state besides.
	import { motion } from './motion.svelte.js';
</script>

<button class="pause" type="button" aria-label={motion.paused ? 'Play motion' : 'Pause motion'} onclick={() => (motion.paused = !motion.paused)}>
	<svg viewBox="0 0 12 12" aria-hidden="true">
		{#if motion.paused}
			<path d="M3 1.2 10.6 6 3 10.8z" />
		{:else}
			<path d="M2.4 1.5h2.6v9H2.4zM7 1.5h2.6v9H7z" />
		{/if}
	</svg>
</button>

<style>
	/* The links' own colour, and the ground they carry with them. Wider than it looks, and as tall
	   as the links, to be easy to hit; the links start as far from the mark as they are from each
	   other. */
	.pause {
		flex: none;
		display: inline-grid;
		place-items: center;
		width: 32px;
		height: 44px;
		margin: 0 -14px 0 0;
		padding: 0;
		border: 0;
		background: none;
		color: rgb(241 243 246 / 0.94);
		filter: drop-shadow(0 0 6px rgb(5 8 12 / 0.6));
		cursor: pointer;
		/* The header lets the pointer through to the footage, save for what is in it. */
		pointer-events: auto;
		transition: color 0.18s ease;
	}
	.pause svg {
		display: block;
		width: 11px;
		height: 11px;
		fill: currentColor;
	}
	.pause:hover {
		color: var(--warm);
	}
	.pause:focus-visible {
		outline: 2px solid var(--warm);
		outline-offset: 2px;
		border-radius: 4px;
	}
	/* Nothing to stop where nothing runs: where less motion is asked for, and without the script. */
	@media (prefers-reduced-motion: reduce), (scripting: none) {
		.pause {
			display: none;
		}
	}
</style>
