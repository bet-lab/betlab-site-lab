<script lang="ts">
	// H1 — one world in the haze. The page does not scroll down so much as the camera drifts
	// sideways through one continuous fog at one height; a single thread of light runs through every
	// scene, catches on whatever comes out of the haze, and settles under the one door at the end.
	// See notes/h1-haze-v2.md.
	import '@fontsource-variable/instrument-sans/wght.css';
	import '@fontsource-variable/spline-sans-mono/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/brand/Wordmark.svelte';
	import { lab, nav } from '#lib/content.js';
	import Header from '#lib/h1-haze-v2/Header.svelte';
	import Stage from '#lib/h1-haze-v2/Stage.svelte';
	import { MOBILE_QUERY, mediaUrl, scenes } from '#lib/h1-haze-v2/scenes.js';

	// The end of the page. The footer does not come after the last screen: it rises into that
	// screen's empty lower half (bright air under the door), so reaching the very bottom does not
	// push the closing line, the door and its line off the top. Only where the screen is too short
	// for both does the last screen lift, by just enough (`lift`), and never past the navigation;
	// if that is not enough, the navigation steps aside; if even that is not enough, the footer
	// follows the last screen instead of covering it.
	let lift = $state(0);
	let keepNav = $state(true);
	/** Top of `el` inside `section`, from the layout offsets (the door's rise transform aside). */
	function topIn(el: HTMLElement, section: HTMLElement) {
		let y = 0;
		let n: HTMLElement | null = el;
		while (n && n !== section) {
			y += n.offsetTop;
			n = n.offsetParent as HTMLElement | null;
		}
		return y;
	}
	const fit: Attachment<HTMLElement> = (footer) => {
		let raf = 0;
		const update = () => {
			raf = 0;
			const section = document.getElementById('doors');
			const closing = section?.querySelector<HTMLElement>('.closing');
			const note = section?.querySelector<HTMLElement>('.note');
			const bar = document.querySelector<HTMLElement>('header.bar');
			if (!section || !closing || !note || !bar) return;
			const h = section.offsetHeight;
			const foot = footer.offsetHeight;
			const top = topIn(closing, section);
			const bottom = topIn(note, section) + note.offsetHeight;
			// Air between the note and the footer: 28px, closer only on very short screens.
			const gap = Math.round(Math.min(28, Math.max(16, h * 0.08)));
			const need = Math.max(0, bottom + gap - (h - foot));
			keepNav = top - need >= bar.offsetHeight + 12;
			// Too short to hold both even with the navigation aside: the footer never covers the
			// words, it simply follows the last screen as a page would.
			lift = keepNav || need <= top - 12 ? need : foot;
			footer.style.marginTop = `${Math.round(lift - foot)}px`;
		};
		const queue = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		const ro = new ResizeObserver(queue);
		ro.observe(footer);
		ro.observe(document.documentElement);
		const section = document.getElementById('doors');
		if (section) ro.observe(section);
		document.fonts?.ready.then(queue);
		update();
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			footer.style.marginTop = '';
		};
	};

	// The navigation stays over the last screen while the closing line keeps clear of it; where the
	// screen is too short for that, it steps aside as the footer comes up (the footer carries the
	// same index).
	let away = $state(false);
	const watch: Attachment<HTMLElement> = (main) => {
		let raf = 0;
		const update = () => {
			raf = 0;
			const foot = main.nextElementSibling;
			away = !keepNav && !!foot && foot.getBoundingClientRect().top < innerHeight - 4;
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

	function toDoor(e: MouseEvent) {
		const door = document.querySelector<HTMLElement>('[data-door]');
		if (!door) return;
		e.preventDefault();
		door.focus();
	}
</script>

<svelte:head>
	<title>betlab · Building Energy Technology lab</title>
	<meta
		name="description"
		content="betlab, the Building Energy Technology lab at Chonnam National University: reading, forecasting and improving how buildings and cities use energy."
	/>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href={mediaUrl(scenes[0].plate, false)} media="not all and {MOBILE_QUERY}" />
	<link rel="preload" as="image" href={mediaUrl(scenes[0].plate, true)} media={MOBILE_QUERY} />
</svelte:head>

<div class="haze" id="top">
	<a class="skip" href="#doors" onclick={toDoor}>Skip to Research</a>
	<Header {away} />

	<main {@attach watch}>
		<Stage />
	</main>

	<footer {@attach fit}>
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

	/* It rises over the last screen (see `fit`): the bright air shows through its top edge, so
	   there is no seam where it meets the haze, and it hides the scene rail under it. */
	footer {
		position: relative;
		z-index: 5;
		padding: 40px var(--gutter) 64px;
		background: linear-gradient(rgb(243 244 245 / 0), var(--bright) 40px);
		color: var(--ink);
	}
	.foot-main {
		display: flex;
		justify-content: space-between;
		gap: 48px;
		padding-top: 32px;
		border-top: 1px solid var(--rule);
	}
	/* The wordmark sits on the baseline of the line of type it took the place of, in that line's box. */
	.mark {
		margin: 0 0 14px;
		font-size: 20px;
		line-height: 1;
	}
	.mark :global(svg) {
		display: inline-block;
		height: var(--wordmark-s);
	}
	.where span {
		display: block;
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
	/* Phones: low enough to share the last screen with the door, the index in one wrapping row. */
	@media (max-width: 700px) {
		footer {
			padding: 36px var(--gutter) 28px;
		}
		.foot-main {
			flex-direction: column;
			gap: 18px;
			padding-top: 22px;
		}
		.mark {
			margin-bottom: 10px;
		}
		.where {
			font-size: 13px;
			line-height: 1.5;
		}
		footer ul {
			display: flex;
			flex-wrap: wrap;
			gap: 8px 20px;
		}
	}
	/* A phone held sideways: one low band, the address beside the index. */
	@media (max-height: 520px) and (orientation: landscape) {
		footer {
			padding: 14px var(--gutter) 14px;
		}
		.foot-main {
			flex-direction: row;
			align-items: flex-end;
			gap: 24px;
			padding-top: 14px;
		}
		.mark {
			margin-bottom: 6px;
			font-size: 18px;
		}
		.mark :global(svg) {
			height: var(--wordmark-xs);
		}
		.where {
			font-size: 12px;
			line-height: 1.45;
		}
		footer ul {
			display: grid;
			grid-template-columns: repeat(4, auto);
			gap: 6px 28px;
		}
		footer a {
			font-size: 13px;
		}
	}
	/* A small phone held sideways: two columns of links leave the address room to keep its lines. */
	@media (max-width: 700px) and (max-height: 520px) and (orientation: landscape) {
		footer ul {
			grid-template-columns: repeat(2, auto);
			gap: 4px 24px;
		}
	}
	/* Very short screens (a phone held sideways with the browser bars out): the address runs on
	   one line and the band is as low as it can be, so the door still has the screen above it. */
	@media (max-height: 300px) {
		footer {
			padding: 8px var(--gutter) 8px;
		}
		.foot-main {
			flex-direction: row;
			flex-wrap: wrap;
			align-items: flex-end;
			gap: 6px 24px;
			padding-top: 8px;
		}
		.who {
			flex: 1 1 13rem;
			min-width: 0;
		}
		footer nav {
			flex: 0 1 15rem;
		}
		.mark {
			margin-bottom: 4px;
			font-size: 16px;
		}
		.mark :global(svg) {
			height: var(--wordmark-xs);
		}
		.where {
			font-size: 12px;
			line-height: 1.4;
		}
		.where span {
			display: inline;
		}
		.where span + span::before {
			content: ' · ';
		}
		footer ul {
			display: flex;
			flex-wrap: wrap;
			gap: 2px 18px;
		}
		footer a {
			font-size: 12px;
		}
	}
</style>
