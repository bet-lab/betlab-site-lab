<script lang="ts">
	// dartwork landing — one desk, photographed from above, stays on screen for the whole page.
	// Only the way of looking changes: a glass lens crosses the desk and reads the same objects as
	// heat, as molecules, as an estimate, as groups, as flow. See notes/dartwork/lens.md.
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { mount } from '#lib/dartwork/lens/engine.js';
	import { media } from '#lib/dartwork/lens/media.js';
	import { page as route } from '$app/state';
	import { LENGTH, SCENES, sceneAt, view, wordsAt, wordsBox } from '#lib/dartwork/lens/score.js';

	// A url() inside a custom property is resolved against the stylesheet that reads it, not the
	// page, so the pictures the stylesheet shows are addressed from the root of the site.
	const rooted = (name: string): string => new URL(media(name), route.url.href).pathname;

	const eyes = [
		{
			id: 'heat',
			name: 'Heat',
			text: 'Every object here is giving heat away or taking it in. We work out where it goes, and how fast.'
		},
		{
			id: 'molecules',
			name: 'Molecules',
			text: 'Close enough, a material is an arrangement of atoms. Change the arrangement and you change what the material can do.'
		},
		{
			id: 'inference',
			name: 'Inference',
			text: 'A measurement is never the thing itself. We start from noisy evidence and narrow it down until the estimate holds still.'
		},
		{
			id: 'learning',
			name: 'Learning',
			text: 'Nobody labelled this desk. Shown enough of it, a model finds for itself which things belong together.'
		},
		{
			id: 'control',
			name: 'Control',
			text: 'Knowing how a system behaves is half the work. The other half is steering it, continuously, to where it should be.'
		}
	];

	/** the moving picture is ready; it cannot be drawn at all; the visitor asked for no motion */
	let ready = $state(false);
	let undrawable = $state(false);
	let still = $state(false);
	/** the scene the scroll is in (0 the opening, 1–5 the readings, 6 the end) */
	let active = $state(0);

	const year = new Date().getFullYear();

	const go = (e: MouseEvent, n: number) => {
		e.preventDefault();
		const h = document.querySelector<HTMLElement>('.ln .stage')?.clientHeight ?? innerHeight;
		const at = n >= SCENES.length - 1 ? LENGTH : n === 0 ? 0 : SCENES[n].from + 0.45;
		scrollTo({ top: at * h, behavior: still ? 'auto' : 'smooth' });
	};

	const page: Attachment<HTMLElement> = (root) => {
		const stage = root.querySelector<HTMLElement>('.stage')!;
		const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
		const words = root.querySelector<HTMLElement>('.words')!;
		const blocks = [...root.querySelectorAll<HTMLElement>('.block')];
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		let unmount = () => {};
		let raf = 0;
		let hard = false;

		const place = () => {
			const v = view(stage.clientWidth, stage.clientHeight);
			const b = wordsBox(v);
			words.style.left = `${b.left}px`;
			words.style.width = `${b.width}px`;
			root.classList.toggle('tall', v.portrait);
		};
		const tick = () => {
			raf = 0;
			const p = Math.max(0, -stage.parentElement!.getBoundingClientRect().top / stage.clientHeight);
			active = sceneAt(p);
			blocks.forEach((el, n) => {
				const o = wordsAt(n, p, hard);
				el.style.opacity = o.toFixed(3);
				el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
			});
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(tick);
		};
		const onResize = () => {
			place();
			onScroll();
		};
		const start = () => {
			unmount();
			// a local copy: reading the state here would make the whole attachment run again
			const quiet = mq.matches;
			hard = quiet;
			still = quiet;
			ready = false;
			unmount = mount(canvas, stage, {
				desk: media('desk.webp'),
				map: media('desk-map.png'),
				still: quiet,
				onready: () => (ready = true),
				onfail: () => (undrawable = true)
			});
			onScroll();
		};

		place();
		start();
		mq.addEventListener('change', start);
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onResize);

		return () => {
			unmount();
			mq.removeEventListener('change', start);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onResize);
			if (raf) cancelAnimationFrame(raf);
		};
	};
</script>

<svelte:head>
	<title>dartwork: one problem, seen five ways</title>
	<meta
		name="description"
		content="dartwork solves engineering problems on contract, across molecules, heat, inference, learning and control."
	/>
	<link rel="icon" href="data:," />
</svelte:head>

<div class="ln" id="top" class:still {@attach page}>
	<a class="skip" href="#contact" onclick={(e) => go(e, 6)}>Skip to contact</a>

	<header>
		<a class="home" href="#top" aria-label="dartwork, home" onclick={(e) => go(e, 0)}>
			<Wordmark height={18} />
		</a>
		<nav class="eyes" aria-label="Fields">
			{#each eyes as eye, i (eye.id)}
				<a href="#{eye.id}" class:on={active === i + 1} onclick={(e) => go(e, i + 1)}>{eye.name}</a>
			{/each}
		</nav>
		<nav class="side" aria-label="Company">
			<a class="oss" href="#contact" onclick={(e) => go(e, 6)}>Open source</a>
			<a href="mailto:contact@dartwork.io">Contact</a>
		</nav>
	</header>

	<main lang="en">
		<div class="track" style:--len={LENGTH}>
			<div class="stage">
				<div
					class="desk"
					style:--wide={`url("${rooted('desk.webp')}")`}
					style:--tall={`url("${rooted('desk-portrait.webp')}")`}
				></div>
				<canvas class:on={ready && !undrawable} aria-hidden="true"></canvas>

				<div class="words">
					<section class="block open">
						<h1>One problem, seen five ways.</h1>
						<p>
							dartwork is a group of specialists who solve engineering problems on contract, across
							molecules, heat, inference, learning and control.
						</p>
					</section>

					{#each eyes as eye (eye.id)}
						<section class="block" aria-labelledby="h-{eye.id}">
							<h2 id="h-{eye.id}">{eye.name}</h2>
							<p>{eye.text}</p>
						</section>
					{/each}

					<section class="block end" aria-labelledby="h-contact">
						<h2 id="h-contact">Show us what you are looking at.</h2>
						<p>
							Specialists set the question and check the answer. AI agents do the legwork in between.
						</p>
						<a class="mail" href="mailto:contact@dartwork.io">contact@dartwork.io</a>
						<dl>
							<dt>Open source</dt>
							<dd>
								<a href="https://mpl.dartwork.io/">dartwork-mpl</a><span>MIT</span>
							</dd>
							<dd><a href="https://github.com/dartworklabs/limn">Limn</a></dd>
						</dl>
						<small>© {year} dartwork</small>
					</section>
				</div>
			</div>

			{#each eyes as eye, i (eye.id)}
				<span class="mark" id={eye.id} style:--at={SCENES[i + 1].from + 0.45}></span>
			{/each}
			<span class="mark" id="contact" style:--at={LENGTH}></span>
		</div>
	</main>
</div>

<style>
	.ln {
		--ink: #f4f5f7;
		--ink-2: #c3c6ce;
		--desk: #232325;
		--gut: max(24px, 4vw);
		--head: 68px;
		--full: 100vh;
		position: relative;
		background: var(--desk);
		color: var(--ink);
		font-family: 'Hanken Grotesk Variable', system-ui, sans-serif;
		font-weight: 400;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	@supports (height: 100lvh) {
		.ln {
			--full: 100lvh;
		}
	}
	.ln :global(*),
	.ln :global(*::before),
	.ln :global(*::after) {
		box-sizing: border-box;
	}
	:global(body) {
		margin: 0;
		background: #232325;
	}

	.skip {
		position: fixed;
		z-index: 40;
		top: 12px;
		left: 12px;
		padding: 10px 14px;
		background: var(--ink);
		color: #111;
		font-size: 14px;
		text-decoration: none;
		transform: translateY(-200%);
	}
	.skip:focus-visible {
		transform: none;
	}

	header {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 30;
		height: var(--head);
		padding: 0 var(--gut);
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 32px;
	}
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		width: fit-content;
		color: var(--ink);
	}
	header nav {
		display: flex;
		gap: 30px;
	}
	.side {
		justify-self: end;
	}
	header nav a {
		position: relative;
		font-size: 14px;
		line-height: 44px;
		letter-spacing: -0.005em;
		color: var(--ink-2);
		text-decoration: none;
		transition: color 0.2s ease;
	}
	header nav a:hover,
	header nav a.on,
	.side a {
		color: var(--ink);
	}
	.eyes a::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 10px;
		height: 1px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.3s ease;
	}
	.eyes a.on::after {
		transform: scaleX(1);
	}
	.side a:hover {
		text-decoration: underline;
		text-underline-offset: 5px;
	}
	a:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 4px;
	}

	.track {
		position: relative;
		height: calc((var(--len) + 1) * var(--full));
	}
	.stage {
		position: sticky;
		top: 0;
		height: var(--full);
		overflow: hidden;
	}
	.desk,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.desk {
		background: var(--desk) var(--wide) center / cover no-repeat;
	}
	/* the same pressing the moving picture does, for when it is not there */
	.desk::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to bottom, rgb(0 0 0 / 0.5), rgb(0 0 0 / 0) 17%);
	}
	canvas {
		display: block;
		opacity: 0;
		transition: opacity 0.5s ease;
	}
	canvas.on {
		opacity: 1;
	}
	.still canvas {
		transition: none;
	}

	.words {
		position: absolute;
		left: 32%;
		width: 40%;
		bottom: max(40px, 7.5vh);
		top: 0;
		pointer-events: none;
	}
	.block {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		opacity: 0;
		visibility: hidden;
	}
	.block.open {
		opacity: 1;
		visibility: visible;
	}
	.block a {
		pointer-events: auto;
	}
	h1,
	h2 {
		margin: 0;
		font-weight: 500;
		font-size: clamp(38px, 4.5vw, 70px);
		line-height: 1.02;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}
	.block p {
		margin: 22px 0 0;
		max-width: 33em;
		font-size: clamp(16px, 1.32vw, 19px);
		line-height: 1.5;
		letter-spacing: -0.006em;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.end h2 {
		font-size: clamp(32px, 3.5vw, 54px);
		line-height: 1.05;
	}
	.end p {
		margin-top: 16px;
		color: var(--ink);
	}
	.mail {
		display: inline-block;
		margin-top: 26px;
		font-size: clamp(20px, 1.9vw, 28px);
		font-weight: 500;
		letter-spacing: -0.02em;
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
	}
	.mail:hover {
		text-decoration-thickness: 2px;
	}
	dl {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 6px 26px;
		margin: 30px 0 0;
		font-size: 15px;
		line-height: 1.5;
	}
	dt {
		color: var(--ink-2);
	}
	dd {
		margin: 0;
		display: flex;
		gap: 8px;
		align-items: baseline;
	}
	dd a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
	}
	dd a:hover {
		text-decoration-thickness: 2px;
	}
	dd span {
		font-size: 13px;
		color: var(--ink-2);
	}
	small {
		display: block;
		margin-top: 14px;
		font-size: 13px;
		color: var(--ink-2);
	}

	.mark {
		position: absolute;
		top: calc(var(--at) * var(--full));
		width: 1px;
		height: 1px;
		pointer-events: none;
	}

	@media (max-width: 860px) {
		.eyes {
			display: none;
		}
		header {
			grid-template-columns: 1fr auto;
		}
		header nav {
			gap: 22px;
		}
	}

	/* a tall screen: the desk is turned a quarter, the words stand at its foot */
	.ln:global(.tall) .desk {
		background-image: var(--tall);
	}
	.ln:global(.tall) .desk::after {
		background:
			linear-gradient(to bottom, rgb(0 0 0 / 0.6), rgb(0 0 0 / 0) 17%),
			linear-gradient(to bottom, rgb(0 0 0 / 0) 50%, rgb(0 0 0 / 0.86) 74%);
	}
	.ln:global(.tall) .words {
		bottom: calc(var(--full) - 100svh + 30px);
	}
	.ln:global(.tall) h1,
	.ln:global(.tall) h2 {
		font-size: clamp(34px, 9.6vw, 46px);
	}
	.ln:global(.tall) .end h2 {
		font-size: clamp(28px, 7.6vw, 38px);
	}
	.ln:global(.tall) .block p {
		margin-top: 14px;
		font-size: 16px;
	}
	.ln:global(.tall) .mail {
		margin-top: 18px;
	}
	.ln:global(.tall) dl {
		margin-top: 18px;
	}
</style>
