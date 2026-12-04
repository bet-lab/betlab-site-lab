<script lang="ts">
	// Concept H1 — one world in the haze. The page does not scroll down so much as the camera drifts
	// sideways through one continuous fog at one height; a single thread of light runs through every
	// scene, catches on whatever comes out of the haze, and settles under the two doors at the end.
	// See notes/h1-haze-v2.md.
	import '@fontsource-variable/instrument-sans/wght.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import { lab, nav } from '#lib/content.js';
	import Header from '#lib/h1-haze-v2/Header.svelte';
	import Stage from '#lib/h1-haze-v2/Stage.svelte';
	import { MOBILE_QUERY, mediaUrl, scenes } from '#lib/h1-haze-v2/scenes.js';

	// Once the pinned stage lets go and scrolls away, the fixed navigation would sit on top of the
	// doors as they pass under it: it steps aside there (the footer carries the same index).
	let away = $state(false);
	const watch: Attachment<HTMLElement> = (main) => {
		let raf = 0;
		const update = () => {
			raf = 0;
			away = main.getBoundingClientRect().bottom < innerHeight - 24;
		};
		const on = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', on);
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', on);
			removeEventListener('resize', on);
		};
	};

	function toDoors(e: MouseEvent) {
		const door = document.querySelector<HTMLElement>('[data-door]');
		if (!door) return;
		e.preventDefault();
		door.focus();
	}
</script>

<svelte:head>
	<title>betlab · H1 v2 — one world in the haze</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University — concept study H1 v2."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href={mediaUrl(scenes[0].plate, false)} media="not all and {MOBILE_QUERY}" />
	<link rel="preload" as="image" href={mediaUrl(scenes[0].plate, true)} media={MOBILE_QUERY} />
</svelte:head>

<div class="haze" id="top">
	<a class="skip" href="#doors" onclick={toDoors}>Skip to Research and Join</a>
	<Header {away} />

	<main {@attach watch}>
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
		<p class="fine">Concept study H1 v2 · every picture on this page is generated, not a real building</p>
	</footer>

	<SpikeBadge label="H1 v2" />
</div>

<style>
	:global(body) {
		margin: 0;
	}
	.haze {
		--fog: #e6e9f1;
		--bright: #f3f4f5;
		--ink: #14181c;
		--ink-2: #3d4650;
		--rule: rgb(20 24 28 / 0.16);
		--focus: #a85a08;
		--gutter: clamp(22px, 6.4vw, 104px);
		--mono: 'Spline Sans Mono Variable', ui-monospace, 'SFMono-Regular', Menlo, monospace;
		font-family: 'Instrument Sans Variable', system-ui, -apple-system, 'Segoe UI', sans-serif;
		font-weight: 400;
		color: var(--ink);
		background: var(--bright);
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
		color: #f1f3f6;
		font-size: 14px;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	footer {
		position: relative;
		padding: 40px var(--gutter) 52px;
		background: var(--bright);
		color: var(--ink);
	}
	.foot-main {
		display: flex;
		justify-content: space-between;
		gap: 48px;
		padding-top: 32px;
		border-top: 1px solid var(--rule);
	}
	.mark {
		margin: 0 0 14px;
		font-size: 20px;
		font-weight: 500;
		letter-spacing: -0.03em;
		line-height: 1;
	}
	.where {
		margin: 0;
		font-size: 14px;
		line-height: 1.6;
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
		outline: 2px solid var(--focus);
		outline-offset: 4px;
	}
	.fine {
		margin: 40px 0 0;
		font: 400 10px/1.5 var(--mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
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
		.fine {
			margin-top: 40px;
		}
	}
</style>
