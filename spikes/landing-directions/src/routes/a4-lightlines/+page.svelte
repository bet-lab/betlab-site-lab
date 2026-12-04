<script lang="ts">
	// A4 — a district drawn in light. One fixed dark stage; the light changes: the district waits in
	// the dark, its edges switch on, light runs between its roofs, a fan of strands rises from one
	// tower, then everything settles into quiet lines. Generated renders and clips give the depth,
	// reflections and bloom; code draws the crisp running points and lines exactly on top of them.
	// See notes/a4-lightlines.md.
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Header from '#lib/a4-lightlines/Header.svelte';
	import Stage from '#lib/a4-lightlines/Stage.svelte';
	import StillList from '#lib/a4-lightlines/StillList.svelte';
	import { lab } from '#lib/content.js';
	import { media } from '#lib/a4-lightlines/scenes.js';
	import { DOORS_AT } from '#lib/a4-lightlines/timeline.js';
</script>

<svelte:head>
	<title>betlab · A4 — a district drawn in light</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — landing study A4."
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

	<main lang="en" style:--doors-at={DOORS_AT + 0.32}>
		<!-- Where Join leads: the doors. Outside the stage so it still exists when reduced motion
		     hides the stage and shows the still list (its own place is set in the styles). -->
		<span class="doors-anchor" id="a4-doors" aria-hidden="true"></span>
		<Stage />
		<StillList />
	</main>

	<footer id="a4-end">
		<p class="who">
			<span class="mark">{lab.name}</span>
			<span>{lab.fullName}</span>
		</p>
		<p class="where">{lab.school}, {lab.university} · {lab.city}</p>
		<a class="up" href="#top">Back to top</a>
	</footer>

	<SpikeBadge label="A4" note="이미지·영상은 생성물 · 문구는 제안" />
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
	/* moving stage: the scroll at which the doors have come in */
	.doors-anchor {
		position: absolute;
		left: 0;
		top: calc(var(--doors-at) * 100svh);
		width: 1px;
		height: 1px;
	}
	/* still list: the last picture (76px header room, then one screen per picture) */
	@media (prefers-reduced-motion: reduce) {
		.doors-anchor {
			top: calc(76px + 4 * 100svh);
		}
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

	footer {
		position: relative;
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: baseline;
		gap: 12px 48px;
		padding: 36px var(--gutter) 60px;
		border-top: 1px solid rgba(166, 205, 225, 0.18);
		font-size: 14px;
		line-height: 1.45;
		color: var(--text-2);
	}
	footer p {
		margin: 0;
	}
	.who {
		display: flex;
		align-items: baseline;
		gap: 16px;
	}
	.mark {
		font-family: var(--display);
		font-stretch: 118%;
		font-size: 20px;
		font-weight: 400;
		line-height: 1;
		color: var(--text);
		text-transform: none;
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
	@media (max-width: 860px) {
		footer {
			grid-template-columns: 1fr;
			padding: 28px var(--gutter) 64px;
		}
		.who {
			flex-direction: column;
			gap: 8px;
		}
	}
</style>
