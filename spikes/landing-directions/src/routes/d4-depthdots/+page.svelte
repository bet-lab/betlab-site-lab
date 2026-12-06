<script lang="ts">
	// D4 — depth dots. A night photograph opens into a cloud of fine dots that keep their place; the
	// camera moves through their depth at one height, and a thick band of flowing dots carries the
	// light on to the next place. The last cloud closes back into a photograph.
	// The page carries no maker's notes on screen (no badge, no media or technique labels): what
	// must change before a real site is listed in notes/d4-depthdots.md, media in static/…/MEDIA.md.
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav } from '#lib/content.js';
	import Nav from '#lib/d4-depthdots/Nav.svelte';
	import Stage from '#lib/d4-depthdots/Stage.svelte';
	import { MOBILE_QUERY, mediaUrl, photos } from '#lib/d4-depthdots/scenes.js';

	function toResearch(e: MouseEvent) {
		const door = document.querySelector<HTMLElement>('[data-door]');
		if (!door) return;
		e.preventDefault();
		door.focus();
	}
</script>

<svelte:head>
	<title>betlab — Building Energy Technology lab</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University, models, forecasts and improves how buildings, cities and their energy systems use energy."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href={mediaUrl(photos[0].d)} media="not all and {MOBILE_QUERY}" />
	<link rel="preload" as="image" href={mediaUrl(photos[0].m ?? photos[0].d)} media={MOBILE_QUERY} />
</svelte:head>

<div class="dots" id="top">
	<a class="skip" href="#close" onclick={toResearch}>Skip to the research link</a>
	<Nav />

	<main lang="en">
		<Stage />
	</main>

	<footer>
		<div class="foot-main">
			<div class="who">
				<p class="mark"><Wordmark size="s" /></p>
				<p class="where">
					<span>{lab.fullName}</span>
					<span>{lab.school}, {lab.university}</span>
					<span>{lab.city}</span>
				</p>
			</div>
			<nav aria-label="Index">
				<ul>
					{#each nav as item (item.id)}
						<li><a href="#top">{item.en}</a></li>
					{/each}
				</ul>
			</nav>
		</div>
	</footer>
</div>

<style>
	:global(body) {
		margin: 0;
		background: #02091b;
	}
	.dots {
		--bg: #02091b;
		--ink: #f2efe6;
		--ink-2: #a9b6cc;
		--accent: #dc9a3b;
		--rule: rgb(242 239 230 / 0.16);
		--gutter: clamp(22px, 5.6vw, 92px);
		--display: 'Archivo Variable', 'IBM Plex Sans Variable', system-ui, sans-serif;
		/* Height of the footer. It rises over the bottom of the last pinned screen instead of pushing
		   that screen up, so the closing sentence and its link stay where they are (Stage.svelte). */
		--foot: 200px;
		font-family: 'IBM Plex Sans Variable', system-ui, -apple-system, 'Segoe UI', sans-serif;
		font-weight: 400;
		color: var(--ink);
		background: var(--bg);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--ink);
		color: var(--bg);
		font-size: 14px;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	footer {
		position: relative;
		z-index: 4;
		box-sizing: border-box;
		height: var(--foot);
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 0 var(--gutter);
		/* The street fades into the footer rather than meeting a hard edge. The fade is inside the
		   footer's own box, so nothing of it shows before the footer starts to rise. */
		background: linear-gradient(rgb(2 9 27 / 0), var(--bg) 40px);
		color: var(--ink);
	}
	.foot-main {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 48px;
		padding-top: 28px;
		border-top: 1px solid var(--rule);
	}
	/* The wordmark sits on the baseline of the line of type it took the place of, in that line's box. */
	.mark {
		margin: 0 0 14px;
		font-family: var(--display);
		font-size: 22px;
		line-height: 1;
	}
	.mark :global(svg) {
		display: inline-block;
		height: var(--wordmark-s);
	}
	.where {
		margin: 0;
		font-size: 14px;
		line-height: 1.6;
		color: var(--ink-2);
	}
	.where span {
		display: block;
	}
	footer ul {
		display: grid;
		grid-template-columns: repeat(4, auto);
		gap: 10px 40px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	footer a {
		color: var(--ink);
		font-size: 14px;
		text-decoration: none;
	}
	footer a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
		text-decoration-thickness: 1px;
	}
	footer a:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
	}
	@media (max-width: 700px) {
		.dots {
			--foot: 224px;
		}
		.foot-main {
			flex-direction: column;
			gap: 16px;
			padding-top: 22px;
		}
		.mark {
			margin-bottom: 10px;
			font-size: 20px;
		}
		.where {
			font-size: 13px;
			line-height: 1.5;
		}
		footer ul {
			display: flex;
			flex-wrap: wrap;
			gap: 6px 18px;
		}
	}
	@media (max-width: 380px) {
		.dots {
			--foot: 244px;
		}
	}
	/* Short screens — phones held sideways, and short portrait windows — get one low band, so the
	   closing sentence and its link keep room above the footer at the end of the page. */
	@media (max-height: 520px) and (orientation: landscape), (max-height: 600px) and (orientation: portrait) {
		.dots {
			--foot: 104px;
		}
		.foot-main {
			flex-direction: column;
			gap: 10px;
			padding-top: 16px;
		}
		.who {
			display: flex;
			align-items: baseline;
			gap: 18px;
		}
		.mark {
			margin: 0;
			font-size: 18px;
		}
		.mark :global(svg) {
			height: var(--wordmark-xs);
		}
		.where {
			display: flex;
			flex-wrap: wrap;
			font-size: 12.5px;
		}
		/* the separator ends the part before it, so a wrapped line never starts with a dot */
		.where span:not(:last-child)::after {
			content: '·';
			margin: 0 8px;
		}
		footer ul {
			display: flex;
			flex-wrap: wrap;
			gap: 4px 20px;
		}
		footer a {
			font-size: 13px;
		}
	}
	@media (max-height: 600px) and (orientation: portrait) {
		.dots {
			--foot: 150px;
		}
	}
	/* Very short portrait windows (near-square): name, affiliation and address flow as one small
	   paragraph above the index, so the band stays low enough for the closing link above it. */
	@media (max-height: 420px) and (orientation: portrait) {
		.dots {
			--foot: 124px;
		}
		.foot-main {
			gap: 6px;
			padding-top: 10px;
		}
		.who {
			display: block;
			line-height: 1.35;
		}
		.mark {
			display: inline;
			margin-right: 10px;
			font-size: 15px;
		}
		.where {
			display: inline;
			font-size: 11.5px;
			line-height: 1.35;
		}
		.where span {
			display: inline;
		}
		footer ul {
			gap: 0 14px;
		}
		footer a {
			font-size: 12px;
		}
	}
	/* Short landscape windows: a narrow one wraps the address, so the band is a little taller; a very
	   short one (300px or less) gets the lowest band, so the closing sentence and its link still fit
	   between the navigation and the footer. */
	@media (max-height: 520px) and (orientation: landscape) and (max-width: 520px) {
		.dots {
			--foot: 124px;
		}
		.foot-main {
			gap: 6px;
			padding-top: 12px;
		}
	}
	@media (max-height: 300px) and (orientation: landscape) {
		.dots {
			--foot: 84px;
		}
		.foot-main {
			gap: 4px;
			padding-top: 8px;
		}
		.mark {
			font-size: 15px;
		}
		.where {
			font-size: 11px;
		}
		footer ul {
			gap: 0 14px;
		}
		footer a {
			font-size: 11.5px;
		}
	}
	@media (max-height: 300px) and (orientation: landscape) and (max-width: 520px) {
		.dots {
			--foot: 96px;
		}
	}
	/* Landscape windows narrower than any phone held sideways: the address and the index wrap to more
	   lines, so the band grows to hold them and its type steps down. */
	@media (max-height: 520px) and (orientation: landscape) and (max-width: 420px) {
		.dots {
			--foot: 136px;
		}
		.foot-main {
			gap: 4px;
			padding-top: 8px;
		}
		.mark {
			font-size: 15px;
		}
		.where {
			font-size: 11px;
		}
		footer ul {
			gap: 0 12px;
		}
		footer a {
			font-size: 12px;
		}
	}
	@media (max-height: 300px) and (orientation: landscape) and (max-width: 420px) {
		.dots {
			--foot: 112px;
		}
	}
</style>
