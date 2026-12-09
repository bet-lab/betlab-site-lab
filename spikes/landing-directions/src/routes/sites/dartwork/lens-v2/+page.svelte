<script lang="ts">
	// dartwork landing — five photographs on the same dark slab, one for each field, and a glass lens
	// that reads the object under it the way that field would. Between fields the lens opens over
	// the whole screen and closes on the next object. See notes/dartwork/lens-v2.md.
	import '@fontsource-variable/hanken-grotesk/wght.css';
	import type { Attachment } from 'svelte/attachments';
	import Wordmark from '#lib/dartwork/Wordmark.svelte';
	import { mount } from '#lib/dartwork/lens-v2/engine.js';
	import { media } from '#lib/dartwork/lens-v2/media.js';
	import { page as route } from '$app/state';

	// A url() inside a custom property is resolved against the stylesheet that reads it, not the
	// page, so the still pictures are addressed from the root of the site.
	const rooted = (name: string): string => new URL(media(name), route.url.href).pathname;
	import { LENGTH, SCENES, sceneAt, view, wordsAt, wordsBox } from '#lib/dartwork/lens-v2/score.js';

	const fields = [
		{
			id: 'heat',
			name: 'Heat',
			text: 'Heat pumps, heat exchangers, buildings. We model where the heat goes and how fast, and find where a system is losing it.'
		},
		{
			id: 'molecules',
			name: 'Molecules',
			text: 'A material is an arrangement of atoms. We simulate that arrangement to work out what the material will do before anyone has to make it.'
		},
		{
			id: 'inference',
			name: 'Inference',
			text: 'Sensors are noisy, and rarely measure the thing you want to know. We turn their readings into an estimate, and say how sure it is.'
		},
		{
			id: 'learning',
			name: 'Learning',
			text: 'Some data is too large or too tangled to sort by hand. We train models that find the structure in it, then check what they found.'
		},
		{
			id: 'control',
			name: 'Control',
			text: 'Knowing how a system behaves is half the work. We design the controllers that hold it where it should be while conditions change.'
		}
	];
	/** the photographs, in the order the page shows them, and the scene each first appears in */
	const photos = ['heat', 'molecules', 'inference', 'learning', 'control', 'end'] as const;

	/** the moving picture is ready; it cannot be drawn at all; the visitor asked for no motion */
	let ready = $state(false);
	let undrawable = $state(false);
	let still = $state(false);
	/** the scene the scroll is in (0 the opening, 1–5 the fields, 6 the end) */
	let active = $state(0);

	const year = new Date().getFullYear();
	const last = SCENES.length - 1;

	const go = (e: MouseEvent, n: number) => {
		e.preventDefault();
		const h = document.querySelector<HTMLElement>('.ln .stage')?.clientHeight ?? innerHeight;
		const at = n >= last ? LENGTH : n === 0 ? 0 : SCENES[n].from + 0.55;
		scrollTo({ top: at * h, behavior: still ? 'auto' : 'smooth' });
	};

	const page: Attachment<HTMLElement> = (root) => {
		const stage = root.querySelector<HTMLElement>('.stage')!;
		const canvas = root.querySelector<HTMLCanvasElement>('canvas')!;
		const blocks = [...root.querySelectorAll<HTMLElement>('.block')];
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		let unmount = () => {};
		let raf = 0;
		let hard = false;
		let shown = 0;

		const place = () => {
			const v = view(stage.clientWidth, stage.clientHeight);
			root.classList.toggle('tall', v.tall);
			blocks.forEach((el, n) => {
				const b = wordsBox(v, n);
				el.style.left = `${b.left}px`;
				el.style.width = `${b.width}px`;
				el.style.setProperty('--bw', `${b.width}px`);
			});
		};
		const tick = () => {
			raf = 0;
			const p = Math.max(0, -stage.parentElement!.getBoundingClientRect().top / stage.clientHeight);
			active = sceneAt(p);
			let best = 0;
			blocks.forEach((el, n) => {
				const o = wordsAt(n, p, hard);
				el.style.opacity = o.toFixed(3);
				el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
				if (o > best) {
					best = o;
					shown = n;
				}
			});
			if (best < 0.05) shown = -1;
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(tick);
		};
		const onResize = () => {
			place();
			onScroll();
		};
		const avoid = () => {
			const el = blocks[shown];
			if (!el) return null;
			const a = el.getBoundingClientRect();
			const s = stage.getBoundingClientRect();
			return { x: a.left - s.left, y: a.top - s.top, w: a.width, h: a.height };
		};
		const start = () => {
			unmount();
			// a local copy: reading the state here would make the whole attachment run again
			const quiet = mq.matches;
			hard = quiet;
			still = quiet;
			ready = false;
			unmount = mount(canvas, stage, {
				media,
				still: quiet,
				avoid,
				onready: () => (ready = true),
				onfail: () => (undrawable = true)
			});
			onScroll();
		};

		place();
		tick();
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
	<title>dartwork: engineering problems, solved across five fields</title>
	<meta
		name="description"
		content="dartwork is a group of specialists who solve engineering problems on contract, across heat, molecules, inference, learning and control."
	/>
	<link rel="icon" href="data:," />
</svelte:head>

<div class="ln" id="top" class:still {@attach page}>
	<a class="skip" href="#contact" onclick={(e) => go(e, last)}>Skip to contact</a>

	<header>
		<a class="home" href="#top" aria-label="dartwork, home" onclick={(e) => go(e, 0)}>
			<Wordmark height={18} />
		</a>
		<nav class="fields" aria-label="Fields">
			{#each fields as field, i (field.id)}
				<a href="#{field.id}" class:on={active === i + 1} onclick={(e) => go(e, i + 1)}>{field.name}</a>
			{/each}
		</nav>
		<nav class="side" aria-label="Company">
			<a class="oss" href="#contact" onclick={(e) => go(e, last)}>Open source</a>
			<a href="mailto:contact@dartwork.io">Contact</a>
		</nav>
	</header>

	<main lang="en">
		<div class="track" style:--len={LENGTH}>
			<div class="stage">
				{#each photos as photo, i (photo)}
					<div
						class="slab"
						class:on={SCENES[active].photo === photo}
						style:--a={i === 0 || undrawable ? `url("${rooted(`still-${photo}.webp`)}")` : undefined}
						style:--b={i === 0 || undrawable ? `url("${rooted(`still-${photo}-b.webp`)}")` : undefined}
						style:--c={i === 0 || undrawable ? `url("${rooted(`still-${photo}-c.webp`)}")` : undefined}
						style:--d={i === 0 || undrawable ? `url("${rooted(`still-${photo}-d.webp`)}")` : undefined}
					></div>
				{/each}
				<canvas class:on={ready && !undrawable} aria-hidden="true"></canvas>

				<div class="words">
					<section class="block open">
						<h1>Engineering problems, solved across five fields.</h1>
						<p>
							dartwork is a group of specialists who take on engineering work on contract: heat,
							molecules, inference, learning and control.
						</p>
					</section>

					{#each fields as field (field.id)}
						<section class="block field" aria-labelledby="h-{field.id}">
							<h2 id="h-{field.id}">{field.name}</h2>
							<p>{field.text}</p>
						</section>
					{/each}

					<section class="block end" aria-labelledby="h-contact">
						<h2 id="h-contact">Put your problem on the table.</h2>
						<p>Specialists set the question and check the answer. AI agents do the legwork in between.</p>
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

			{#each fields as field, i (field.id)}
				<span class="mark" id={field.id} style:--at={SCENES[i + 1].from + 0.55}></span>
			{/each}
			<span class="mark" id="contact" style:--at={LENGTH}></span>
		</div>
	</main>
</div>

<style>
	.ln {
		--ink: #f4f5f7;
		--ink-2: #c6c9d0;
		--slab: #0b0b0c;
		--gut: max(24px, 4vw);
		--head: 68px;
		--full: 100vh;
		position: relative;
		background: var(--slab);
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
		background: #0b0b0c;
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
	.fields a::after {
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
	.fields a.on::after {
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
	.slab,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	/* one frame of each scene, lens and all: what shows before the moving picture is ready, and
	   instead of it where it cannot be drawn */
	.slab {
		background: var(--slab) var(--a) center / cover no-repeat;
		opacity: 0;
		transition: opacity 0.5s ease;
	}
	.slab.on {
		opacity: 1;
	}
	.still .slab {
		transition: none;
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
		inset: 0 0 max(44px, 7.5vh) 0;
		pointer-events: none;
	}
	.block {
		position: absolute;
		left: var(--gut);
		width: 30%;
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
		font-size: clamp(38px, 4.3vw, 68px);
		line-height: 1.03;
		letter-spacing: -0.035em;
		text-wrap: balance;
	}
	.field h2 {
		font-size: min(clamp(60px, 7.4vw, 124px), var(--bw, 100vw) * 0.24);
		line-height: 0.95;
		letter-spacing: -0.045em;
		margin-left: -0.04em;
	}
	.block p {
		margin: 22px 0 0;
		max-width: 31em;
		font-size: clamp(16px, 1.3vw, 19px);
		line-height: 1.5;
		letter-spacing: -0.006em;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.end h2 {
		font-size: clamp(34px, 3.9vw, 60px);
		line-height: 1.04;
	}
	.end p {
		margin-top: 18px;
	}
	.mail {
		display: inline-block;
		margin-top: 28px;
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
		margin: 34px 0 0;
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
		.fields {
			display: none;
		}
		header {
			grid-template-columns: 1fr auto;
		}
		header nav {
			gap: 22px;
		}
	}

	/* the still pictures come in four shapes of screen */
	@media (max-aspect-ratio: 142 / 100) {
		.slab {
			background-image: var(--b);
		}
	}
	@media (max-aspect-ratio: 999 / 1000) {
		.slab {
			background-image: var(--c);
		}
	}
	@media (max-aspect-ratio: 62 / 100) {
		.slab {
			background-image: var(--d);
		}
	}
	/* a tall screen: the objects stand above the words */
	.ln:global(.tall) .words {
		bottom: 36px;
	}
	.ln:global(.tall) h1,
	.ln:global(.tall) h2 {
		font-size: clamp(30px, 8.4vw, 46px);
	}
	.ln:global(.tall) .field h2 {
		font-size: min(clamp(46px, 13vw, 76px), var(--bw, 100vw) * 0.24);
	}
	.ln:global(.tall) .end h2 {
		font-size: clamp(28px, 7.6vw, 40px);
	}
	.ln:global(.tall) .block p {
		margin-top: 14px;
		font-size: 16px;
	}
	.ln:global(.tall) .mail {
		margin-top: 18px;
	}
	.ln:global(.tall) dl {
		margin-top: 20px;
	}
</style>
