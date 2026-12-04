<script lang="ts">
	// B4 — footage with measurement on it. Four locked-off shots in one grade; three hairline
	// leaders stay on screen and re-attach as the shot under them cuts. See notes/b4-footage.md.
	import '@fontsource-variable/onest/wght.css';
	import '@fontsource-variable/archivo/wdth.css';
	import Header from '#lib/b4-footage/Header.svelte';
	import Stage from '#lib/b4-footage/Stage.svelte';
	import { EXIT_AT, TALL_QUERY, cuts, media } from '#lib/b4-footage/cuts.js';
	import { scrollTopFor } from '#lib/b4-footage/engine.js';

	let live = $state(false);
	// While the phone menu is open everything behind its sheet is inert: Tab must not walk off the
	// last menu link into links the sheet is covering.
	let menuOpen = $state(false);

	// "#research" is the way on at the end of the pinned stage. On an earlier cut it is not shown
	// (and a hidden link cannot take focus), so: scroll to where it is, and focus it once it is there.
	function toResearch(e: MouseEvent) {
		const door = document.querySelector<HTMLElement>('[data-door]');
		if (!door) return;
		e.preventDefault();
		const track = door.closest<HTMLElement>('[data-track]');
		if (!live || !track) {
			door.focus(); // the still column: the link is in the flow, focusing scrolls to it
			return;
		}
		scrollTo({ top: scrollTopFor(track, EXIT_AT + 0.2) });
		// The door is tried each frame until it can take focus — but only while focus is still where
		// the visitor left it (on this link). The moment they move it, press a key or click, the
		// focus is theirs and the trying stops: it must never be pulled back.
		const origin = document.activeElement;
		const until = performance.now() + 3000;
		let theirs = false;
		const takeOver = () => (theirs = true);
		const inputs = ['keydown', 'pointerdown', 'touchstart'] as const;
		for (const type of inputs) addEventListener(type, takeOver, { capture: true, passive: true });
		const done = () => {
			for (const type of inputs) removeEventListener(type, takeOver, { capture: true });
		};
		const tryFocus = () => {
			if (theirs || document.activeElement !== origin || performance.now() > until) return done();
			door.focus({ preventScroll: true });
			if (document.activeElement === door) return done();
			requestAnimationFrame(tryFocus);
		};
		requestAnimationFrame(tryFocus);
	}
</script>

<svelte:head>
	<title>betlab — Building Energy Technology lab</title>
	<meta
		name="description"
		content="betlab is the Building Energy Technology lab at the School of Architecture, Chonnam National University."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href={media(`${cuts[0].id}.webp`)} media="not all and {TALL_QUERY}" fetchpriority="high" />
	<link rel="preload" as="image" href={media(`${cuts[0].id}-tall.webp`)} media={TALL_QUERY} fetchpriority="high" />
</svelte:head>

<div class="b4" id="top">
	<a class="skip" href="#research" inert={menuOpen} onclick={toResearch}>Skip to the research</a>
	<Header pinned={live} bind:open={menuOpen} />

	<main lang="en" inert={menuOpen}>
		<Stage bind:live />
	</main>
</div>

<style>
	:global(body) {
		margin: 0;
		background: #10151a;
	}
	.b4 {
		/* all from the plates: louvre shadow, lamp light, cloud grey, a lit window far off */
		--ground: #10151a;
		--text: #f4f1ec;
		--text-2: #b7c0cc;
		--line: #f7f5f1;
		--focus: #e6c9a3;
		--rule: rgb(244 241 236 / 0.16);
		--gutter: clamp(20px, 5vw, 72px);
		--tagface: 'Archivo Variable', 'Arial Narrow', system-ui, sans-serif;
		font-family: 'Onest Variable', system-ui, -apple-system, 'Segoe UI', sans-serif;
		font-weight: 400;
		color: var(--text);
		background: var(--ground);
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.skip {
		position: fixed;
		left: 12px;
		top: 12px;
		z-index: 100;
		padding: 10px 14px;
		background: var(--text);
		color: var(--ground);
		font-size: 14px;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}
</style>
