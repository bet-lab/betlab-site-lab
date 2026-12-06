<script lang="ts">
	// M1 v2 — one form, many materials. A single abstract mass stays in the same place for the whole
	// page while scroll changes what it is made of: concrete, glass over a glowing lattice, a wire
	// frame, strands of light, then solid again with the light kept inside. Generated renders and
	// transition clips are the picture; code only plays them.
	// Revision of /m1-material/: a resting material now breathes without going soft, and the phone
	// has a plate composed for a tall screen. See notes/m1-material-v2.md.
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import '@fontsource-variable/red-hat-mono/wght.css';
	import Header from '#lib/m1-material-v2/Header.svelte';
	import Stage from '#lib/m1-material-v2/Stage.svelte';
	import StillList from '#lib/m1-material-v2/StillList.svelte';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab } from '#lib/content.js';
	import { media } from '#lib/m1-material-v2/scenes.js';
</script>

<svelte:head>
	<title>betlab — Building Energy Technology lab</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — one form, many materials."
	/>
	<link rel="icon" href="data:," />
	<link
		rel="preload"
		as="image"
		href={media.still('d', 0)}
		media="(min-aspect-ratio: 62/100)"
		fetchpriority="high"
	/>
	<link
		rel="preload"
		as="image"
		href={media.still('m', 0)}
		media="(max-aspect-ratio: 62/100)"
		fetchpriority="high"
	/>
</svelte:head>

<div class="m1" id="top">
	<a class="skip" href="#m1-end">Skip to the end</a>
	<Header />

	<main>
		<Stage />
		<StillList />
	</main>

	<footer id="m1-end">
		<p class="who">
			<span class="mark"><Wordmark size="xs" label="betlab" /></span>
			<span>{lab.fullName}</span>
		</p>
		<p class="where">{lab.school}, {lab.university} · {lab.city}</p>
		<a class="up" href="#top">Back to top</a>
	</footer>
</div>

<style>
	:global(html) {
		background: #e9e3dc;
	}
	:global(body) {
		margin: 0;
	}
	.m1 {
		--paper: #e9e3dc;
		--ink: #14171c;
		--ink-2: rgba(20, 23, 28, 0.82);
		--ink-3: rgba(20, 23, 28, 0.66);
		--line: rgba(20, 23, 28, 0.22);
		--amber: #f2a53a;
		--pad: clamp(20px, 4.4vw, 72px);
		--sans: 'Hanken Grotesk Variable', 'Helvetica Neue', Arial, sans-serif;
		--mono: 'Red Hat Mono Variable', ui-monospace, 'SFMono-Regular', Menlo, monospace;
		position: relative;
		background: var(--paper);
		color: var(--ink);
		font-family: var(--sans);
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
		text-rendering: optimizeLegibility;
	}
	.skip {
		position: absolute;
		left: 8px;
		top: 8px;
		z-index: 40;
		padding: 8px 12px;
		background: var(--ink);
		color: #fff;
		font: 400 13px/1 var(--sans);
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus {
		transform: none;
	}

	footer {
		position: relative;
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: baseline;
		gap: 12px 48px;
		padding: 34px var(--pad) 56px;
		border-top: 1px solid var(--line);
		font: 400 13px/1.4 var(--sans);
		color: var(--ink-2);
	}
	footer p {
		margin: 0;
	}
	.who {
		display: flex;
		align-items: baseline;
		gap: 14px;
	}
	/* The wordmark keeps the box and the baseline of the line of type it took the place of. */
	.mark {
		display: flex;
		align-items: flex-end;
		box-sizing: border-box;
		height: 18px;
		padding-bottom: 3px;
		color: var(--ink);
	}
	.mark :global(svg) {
		height: var(--wordmark-xs);
	}
	.up {
		font: 500 11px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 5px;
		text-decoration-color: transparent;
		transition: text-decoration-color 0.25s ease;
		padding: 6px 0;
	}
	.up:hover {
		text-decoration-color: currentColor;
	}
	.up:focus-visible {
		outline: 1px solid var(--ink);
		outline-offset: 4px;
	}
	@media (prefers-reduced-motion: reduce) {
		.up {
			transition: none;
		}
	}
	@media (max-width: 860px) {
		footer {
			grid-template-columns: 1fr;
			padding: 26px var(--pad) 64px;
		}
		.who {
			flex-direction: column;
			gap: 8px;
		}
	}
</style>
