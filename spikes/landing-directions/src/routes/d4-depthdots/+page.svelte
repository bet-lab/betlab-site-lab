<script lang="ts">
	// Concept D4 — depth dots. A night photograph opens into a cloud of fine dots that keep their
	// place; the camera moves through their depth at one height, and a thick band of flowing dots
	// carries the light on to the next place. The last cloud closes back into a photograph.
	// See notes/d4-depthdots.md.
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource-variable/ibm-plex-sans/wght.css';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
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
	<title>betlab · D4 — depth dots</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — concept study D4."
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
				<p class="mark">{lab.name}</p>
				<p class="where">
					{lab.fullName}<br />
					{lab.school}, {lab.university}<br />
					{lab.city}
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
		<p class="fine">Concept study D4. Every photograph on this page is generated; none shows a real place.</p>
	</footer>

	<SpikeBadge label="D4" />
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
		padding: 40px var(--gutter) 56px;
		background: var(--bg);
		color: var(--ink);
	}
	.foot-main {
		display: flex;
		justify-content: space-between;
		gap: 48px;
		padding-top: 36px;
		border-top: 1px solid var(--rule);
	}
	.mark {
		margin: 0 0 16px;
		font-family: var(--display);
		font-stretch: 112%;
		font-size: 22px;
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: 1;
	}
	.where {
		margin: 0;
		font-size: 14px;
		line-height: 1.65;
		color: var(--ink-2);
	}
	footer ul {
		display: grid;
		grid-template-columns: repeat(2, auto);
		gap: 10px 56px;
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
	.fine {
		margin: 44px 0 0;
		font-size: 12px;
		line-height: 1.5;
		color: var(--ink-2);
	}
	@media (max-width: 700px) {
		footer {
			padding: 48px var(--gutter) 72px;
		}
		.foot-main {
			flex-direction: column;
			gap: 36px;
		}
		footer ul {
			gap: 12px 40px;
			justify-content: start;
		}
	}
</style>
