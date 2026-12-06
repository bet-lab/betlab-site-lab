<script lang="ts">
	// A4 — a district drawn in light. One fixed dark stage; the light changes: the district waits in
	// the dark, its edges switch on, light runs between its roofs, a fan of strands rises from one
	// tower, then everything settles into quiet lines that gather into one door. Generated renders
	// and clips give the depth, reflections and bloom; code draws the crisp running points and lines
	// exactly on top of them. The page carries no maker's notes (no media credits, no study badge):
	// what has to change before a real site is listed in notes/a4-lightlines.md and MEDIA.md.
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import Header from '#lib/a4-lightlines/Header.svelte';
	import Stage from '#lib/a4-lightlines/Stage.svelte';
	import StillList from '#lib/a4-lightlines/StillList.svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab } from '#lib/content.js';
	import { media } from '#lib/a4-lightlines/scenes.js';
</script>

<svelte:head>
	<title>betlab — Building Energy Technology lab</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at the School of Architecture, Chonnam National University, Gwangju."
	/>
	<link rel="icon" href="data:," />
	<link
		rel="preload"
		as="image"
		href={media.still('d', 0)}
		media="(min-aspect-ratio: 21/20)"
		fetchpriority="high"
	/>
	<link
		rel="preload"
		as="image"
		href={media.still('m', 0)}
		media="(max-aspect-ratio: 21/20)"
		fetchpriority="high"
	/>
</svelte:head>

<div class="a4" id="top">
	<a class="skip" href="#a4-end">Skip to the end</a>
	<Header />

	<main lang="en">
		<Stage />
		<StillList />
	</main>

	<footer id="a4-end">
		<p class="who">
			<span class="mark"><Wordmark size="s" /></span>
			<span>{lab.fullName}</span>
		</p>
		<p class="where">{lab.school}, {lab.university} · {lab.city}</p>
		<a class="up" href="#top">Back to top</a>
	</footer>
</div>

<style>
	:global(html) {
		background: #04101f;
	}
	:global(body) {
		margin: 0;
	}
	.a4 {
		--bg: #04101f;
		--text: #e8eff5;
		--text-2: rgba(232, 239, 245, 0.82);
		--text-3: rgba(214, 228, 238, 0.66);
		--amber: #e4a556;
		--ice: #a6cde1;
		--gutter: clamp(20px, 4.4vw, 72px);
		--display: 'Archivo Variable', 'Helvetica Neue', Arial, sans-serif;
		--sans: 'IBM Plex Sans Variable', 'Helvetica Neue', Arial, sans-serif;
		position: relative;
		background: var(--bg);
		color: var(--text);
		font-family: var(--sans);
		font-weight: 400;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	main {
		position: relative;
	}
	.skip {
		position: absolute;
		left: 8px;
		top: 8px;
		z-index: 80;
		padding: 8px 12px;
		background: var(--text);
		color: var(--bg);
		font: 500 13px/1 var(--sans);
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus {
		transform: none;
	}

	/* The footer sits in the dark floor of the last screen instead of after it: it is laid over the
	   bottom of the page (absolute, so it takes no room in the flow) and grows upward only as tall
	   as its own lines need, so its text never spills out of its box. The page ends where the last
	   screen ends; nothing pushes the last line and the door up at the very end, and the light line
	   into the door stays attached. The same holds for the still list, whose last picture also ends
	   in floor. */
	footer {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 2;
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: end;
		gap: 10px 48px;
		padding: 40px var(--gutter) 26px;
		background: linear-gradient(to bottom, rgba(4, 16, 31, 0), rgba(4, 16, 31, 0.84) 62%);
		font-size: 14px;
		line-height: 1.45;
		color: var(--text-2);
		/* the footer box (its clear, fading top included) lets clicks through to the door above;
		   only its own lines and link take them */
		pointer-events: none;
	}
	footer > * {
		pointer-events: auto;
	}
	footer p {
		margin: 0;
	}
	.who {
		display: flex;
		align-items: baseline;
		gap: 16px;
	}
	/* The wordmark sits on the baseline of the line of type it took the place of, in that line's box. */
	.mark {
		font-family: var(--display);
		font-size: 20px;
		line-height: 1;
		color: var(--text);
	}
	.mark :global(svg) {
		display: inline-block;
		height: var(--wordmark-s);
	}
	.up {
		position: relative;
		padding: 6px 0;
		font-size: 14px;
		font-weight: 500;
		color: var(--text);
		text-decoration: none;
	}
	.up::after {
		content: '';
		position: absolute;
		inset: auto 0 2px;
		height: 1px;
		background: var(--amber);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.up:hover::after,
	.up:focus-visible::after {
		transform: scaleX(1);
	}
	.up:focus-visible {
		outline: 1px solid var(--amber);
		outline-offset: 4px;
	}
	/* narrow screens: the wordmark over the lab's name beside Back to top, the address below */
	@media (max-width: 860px) {
		footer {
			grid-template-columns: 1fr auto;
			gap: 8px 20px;
			padding: 44px var(--gutter) 22px;
			font-size: 13px;
		}
		.who {
			flex-direction: column;
			align-items: flex-start;
			gap: 4px;
		}
		.mark {
			font-size: 18px;
		}
		.mark :global(svg) {
			height: var(--wordmark-xs);
		}
		.where {
			grid-column: 1 / -1;
			grid-row: 2;
			font-size: 12.5px;
			color: var(--text-3);
		}
		.up {
			grid-row: 1;
			grid-column: 2;
			font-size: 13px;
		}
	}
	/* a phone held sideways: one low row (the address drops to a second short row when the
	   window is too narrow for it) */
	@media (max-height: 520px) and (min-aspect-ratio: 21/20) {
		footer {
			grid-template-columns: auto 1fr auto;
			gap: 2px 22px;
			padding: 16px var(--gutter) 10px;
			font-size: 12px;
			line-height: 1.35;
		}
		.who {
			flex-direction: row;
			align-items: baseline;
			gap: 12px;
		}
		.mark {
			font-size: 16px;
		}
		.mark :global(svg) {
			height: var(--wordmark-xs);
		}
		.where {
			grid-column: 2;
			grid-row: 1;
			font-size: 12px;
		}
		.up {
			grid-column: 3;
			font-size: 12px;
			padding: 4px 0;
		}
	}
	@media (max-height: 520px) and (min-aspect-ratio: 21/20) and (max-width: 759px) {
		footer {
			grid-template-columns: 1fr auto;
		}
		.where {
			grid-column: 1 / -1;
			grid-row: 2;
			font-size: 11px;
		}
		.up {
			grid-column: 2;
		}
	}
	/* a very short sideways window: one row, smaller; below 210px the address steps aside so the
	   door keeps the room above the footer */
	@media (max-height: 260px) and (min-aspect-ratio: 21/20) {
		footer {
			padding: 8px var(--gutter) 6px;
			font-size: 11px;
		}
		.mark {
			font-size: 14px;
		}
		.mark :global(svg) {
			height: var(--wordmark-xs);
		}
		.where {
			font-size: 10.5px;
		}
		.up {
			font-size: 11px;
			padding: 2px 0;
		}
	}
	@media (max-height: 210px) and (min-aspect-ratio: 21/20) {
		.where {
			display: none;
		}
	}
</style>
