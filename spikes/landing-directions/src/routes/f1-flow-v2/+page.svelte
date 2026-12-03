<script lang="ts">
	// F1 v2 — flow lines, content stripped out. Four scenes on one fixed layer of streaming lines:
	// a sharp harbour photograph read as flow (lines along its edges, more of them as you scroll),
	// a second photograph (service pipes) where the lines run the pipes, then the lines leave the
	// pictures, gather into one river and open into a fan, and finally close in on the two doors
	// (Research, Join) and become their underlines.
	import '@fontsource-variable/public-sans/wght.css';
	import '@fontsource-variable/jetbrains-mono/wght.css';
	import { onMount } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Nav from '#lib/f1-flow-v2/Nav.svelte';
	import StaticFigure from '#lib/f1-flow-v2/StaticFigure.svelte';
	import { FlowEngine } from '#lib/f1-flow-v2/flow.js';
	import { fieldFromImage, photoScene, type Field } from '#lib/f1-flow-v2/field.js';
	import { doorScene, flowScene, type Door } from '#lib/f1-flow-v2/scenes.js';
	import { rng, smooth } from '#lib/f1-flow-v2/geom.js';
	import type { BuildCtx, Pt, Scene } from '#lib/f1-flow-v2/types.js';
	import { lab } from '#lib/content.js';

	const HARBOUR = '/d2-nature/media/copenhagen-dusk-2400.webp';
	const HARBOUR_S = '/d2-nature/media/copenhagen-dusk-1400.webp';
	const PIPES = '/s1-reality/media/pipes-2000.webp';
	const PIPES_S = '/s1-reality/media/pipes-1200.webp';

	let staticMode = $state(false);
	let mobile = $state(false);
	let ready = $state(false);
	let canvas = $state<HTMLCanvasElement>();
	let harbourEl = $state<HTMLImageElement>();
	let pipesEl = $state<HTMLImageElement>();
	let credA = $state<HTMLElement>();
	let credB = $state<HTMLElement>();
	let root = $state<HTMLElement>();

	onMount(() => {
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		mobile = window.innerWidth < 760;
		if (reduced || !canvas || !root) {
			staticMode = true;
			return;
		}
		const engine = new FlowEngine(canvas, mobile ? 1000 : 1900, mobile ? 320 : 560);
		if (engine.why) console.warn('f1 v2: webgl', engine.why);
		if (engine.mode === 'none') {
			staticMode = true;
			return;
		}
		const M = 44;
		const host = root;
		const sections = Array.from(host.querySelectorAll<HTMLElement>('[data-scene]'));
		// each scene's words belong to that scene: they fade with it instead of overlapping the next
		const words = sections.map((el) => el.querySelector<HTMLElement>('.open-copy, .line'));
		let W = 0;
		let H = 0;
		let starts: number[] = [];
		let maxScroll = 1;
		const fields: (Field | null)[] = [null, null];
		const imgs = () => [harbourEl, pipesEl];
		const posX = (k: number) => (k === 0 ? (mobile ? 0.3 : 0.5) : 0.5);
		const ctx = (seed: number): BuildCtx => ({
			L: engine.L,
			M,
			W,
			H,
			F: { x: 0, y: 0, w: W, h: H },
			mobile,
			rng: rng(seed)
		});

		const measure = () => {
			starts = sections.map((el) => el.getBoundingClientRect().top + window.scrollY);
			maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
		};

		/** Door geometry in viewport coordinates as it stands when the page is scrolled to the end. */
		const door = (): Door => {
			// the door block is sticky at 30svh, so at the end of the page it stands at 0.3 H
			const inner = host.querySelector<HTMLElement>('.door-in');
			const links = Array.from(host.querySelectorAll<HTMLElement>('.doors a'));
			const ir = inner?.getBoundingClientRect();
			const rr = links.map((a) => {
				const r = a.getBoundingClientRect();
				return { x: r.left, y: r.top - (ir?.top ?? 0) + 0.3 * H, w: r.width, h: r.height };
			});
			if (rr.length < 2) return { p: [W * 0.5, H * 0.5], a: [[W * 0.55, H * 0.45], [W * 0.8, H * 0.45]], b: [[W * 0.55, H * 0.55], [W * 0.8, H * 0.55]] };
			const [a, b] = rr;
			const left = Math.min(a.x, b.x);
			const ua: [Pt, Pt] = [[a.x, a.y + a.h + 5], [a.x + a.w, a.y + a.h + 5]];
			const ub: [Pt, Pt] = [[b.x, b.y + b.h + 5], [b.x + b.w, b.y + b.h + 5]];
			return { p: [left - (mobile ? 26 : 44), (ua[0][1] + ub[0][1]) / 2], a: ua, b: ub };
		};

		const build = () => {
			W = window.innerWidth;
			H = window.innerHeight;
			mobile = W < 760;
			engine.resize(W, H, Math.min(2, window.devicePixelRatio || 1));
			measure();
			imgs().forEach((el, k) => {
				if (el?.complete && el.naturalWidth) fields[k] = fieldFromImage(el, W, H, posX(k));
			});
			const scenes: Scene[] = [
				photoScene(ctx(11), fields[0]),
				photoScene(ctx(12), fields[1], { fade: true, base: 0.9, warmth: 0.08, gain: 1.15, tail: mobile ? 130 : 180 }),
				flowScene(ctx(13)),
				doorScene(ctx(14), door())
			];
			engine.scenes = scenes;
		};
		const rebuildPhoto = (k: number) => {
			const el = imgs()[k];
			if (!el || !engine.scenes.length) return;
			fields[k] = fieldFromImage(el, W, H, posX(k));
			engine.scenes[k] =
				k === 0
					? photoScene(ctx(11), fields[0])
					: photoScene(ctx(12), fields[1], { fade: true, base: 0.9, warmth: 0.08, gain: 1.15, tail: mobile ? 130 : 180 });
		};

		const T0 = () => 0.62 * H;
		const T1 = () => 0.22 * H;
		const prog = (i: number, s: number) => {
			const s0 = i === 0 ? 0 : starts[i] - T1();
			const s1 = i < starts.length - 1 ? starts[i + 1] - T0() : maxScroll;
			return Math.min(1, Math.max(0, (s - s0) / Math.max(1, s1 - s0)));
		};

		let sm = window.scrollY;
		let last = performance.now();
		const t0 = last;
		let raf = 0;

		const tick = (now: number) => {
			raf = requestAnimationFrame(tick);
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const target = window.scrollY;
			sm += (target - sm) * (1 - Math.exp(-dt / 0.1));
			if (Math.abs(target - sm) < 0.5) sm = target;
			const s = sm;
			let k = 0;
			for (let i = 1; i < starts.length; i++) if (s >= starts[i] - T0()) k = i;
			let a = k;
			const b = k;
			let t = 0;
			if (k > 0 && s < starts[k] - T1()) {
				a = k - 1;
				t = (s - (starts[k] - T0())) / (T0() - T1());
			}
			const te = smooth(t);
			const shown = smooth((now - t0) / 1100);
			const pa = prog(a, s);
			const pb = prog(b, s);
			// photographs: the harbour stays sharp and full until the pipes cross-fade over it
			const wHarbour = a === 0 ? 1 : 0;
			const wPipes = a === 1 ? (b === 1 ? 1 : 1 - te) : b === 1 ? te : 0;
			if (harbourEl) {
				harbourEl.style.opacity = (wHarbour * shown).toFixed(3);
				harbourEl.style.transform = `scale(${(1 + 0.05 * (a === 0 ? pa : 1)).toFixed(4)})`;
			}
			if (pipesEl) {
				pipesEl.style.opacity = wPipes.toFixed(3);
				pipesEl.style.transform = `scale(${(1.02 + 0.05 * (a === 1 ? pa : b === 1 ? 0 : 1)).toFixed(4)})`;
			}
			if (credA) credA.style.opacity = (wHarbour * (a === 0 && b === 1 ? 1 - te : 1) * shown).toFixed(3);
			if (credB) credB.style.opacity = wPipes.toFixed(3);
			engine.frame(dt, { a, b, t, pa, pb, offA: [0, 0], offB: [0, 0], gain: smooth((now - t0) / 1400) });
			for (let i = 0; i < words.length - 1; i++) {
				const el = words[i];
				if (!el) continue;
				const w = (i === a ? (a === b ? 1 : 1 - smooth(t * 1.6)) : 0) + (i === b && a !== b ? smooth(t * 1.6 - 0.6) : 0);
				el.style.opacity = w.toFixed(3);
			}
		};

		let rt = 0;
		let lastW = window.innerWidth;
		let lastH = window.innerHeight;
		const onResize = () => {
			clearTimeout(rt);
			rt = window.setTimeout(() => {
				if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 120) return;
				lastW = window.innerWidth;
				lastH = window.innerHeight;
				build();
			}, 180);
		};
		const onVis = () => {
			cancelAnimationFrame(raf);
			if (!document.hidden) {
				last = performance.now();
				raf = requestAnimationFrame(tick);
			}
		};
		const onA = () => rebuildPhoto(0);
		const onB = () => rebuildPhoto(1);

		build();
		ready = true;
		document.fonts?.ready.then(build);
		const ro = new ResizeObserver(measure);
		ro.observe(host);
		harbourEl?.addEventListener('load', onA);
		pipesEl?.addEventListener('load', onB);
		if (harbourEl?.complete) onA();
		if (pipesEl?.complete) onB();
		window.addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVis);
		raf = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(rt);
			ro.disconnect();
			harbourEl?.removeEventListener('load', onA);
			pipesEl?.removeEventListener('load', onB);
			window.removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVis);
			engine.dispose();
		};
	});
</script>

<svelte:head>
	<title>betlab · F1 v2 · Flow lines</title>
	<link rel="icon" href="data:," />
	<meta
		name="description"
		content="Direction study F1 v2 for the betlab landing page: thin streaming lines read two photographs, gather, open into a fan and close on the doors."
	/>
</svelte:head>

<div class="f1" class:static={staticMode} class:ready bind:this={root}>
	<Nav />

	{#if !staticMode}
		<div class="layer" aria-hidden="true">
			<img
				class="photo"
				bind:this={harbourEl}
				src={HARBOUR}
				srcset="{HARBOUR_S} 1400w, {HARBOUR} 2400w"
				sizes="100vw"
				alt=""
				decoding="async"
			/>
			<img
				class="photo pipes"
				bind:this={pipesEl}
				src={PIPES}
				srcset="{PIPES_S} 1200w, {PIPES} 2000w"
				sizes="100vw"
				alt=""
				decoding="async"
			/>
			<div class="shade"></div>
			<canvas bind:this={canvas}></canvas>
			<p class="credit" bind:this={credA}>Temporary stock · K. Trolle, CC BY 4.0, modified</p>
			<p class="credit" bind:this={credB} style="opacity:0">Temporary stock · J. Buchanan, Pexels</p>
		</div>
	{/if}

	<main id="top">
		<section class="scene open" data-scene aria-labelledby="f1v2-h1">
			{#if staticMode}
				<img class="still" src={HARBOUR_S} alt="A harbour city at dusk: lit buildings, a footbridge, water." />
			{/if}
			<div class="open-copy">
				<h1 id="f1v2-h1">Energy moves through every building and every city. We follow where it goes.</h1>
				<p class="who">{lab.name} · {lab.fullName} · {lab.university}</p>
			</div>
		</section>

		<section class="scene" data-scene>
			{#if staticMode}
				<img class="still" src={PIPES_S} alt="Service pipes running along a brick wall." />
			{/if}
			<p class="line">We trace it through pipes, walls and rooms.</p>
		</section>

		<section class="scene" data-scene>
			{#if staticMode}
				<StaticFigure build={flowScene} {mobile} label="Lines gather into one river and open into a fan of paths." />
			{/if}
			<p class="line">We forecast where it goes next.</p>
		</section>

		<section class="scene door" id="join" data-scene aria-labelledby="f1v2-door">
			<div class="door-in">
				<p class="line" id="f1v2-door">And make it go further.</p>
				<nav class="doors" aria-label="Next">
					<a id="research" href="#research">Research <span aria-hidden="true">→</span></a>
					<a href="#join">Join betlab <span aria-hidden="true">→</span></a>
				</nav>
			</div>
		</section>
	</main>

	<footer>
		<p><span class="fname">{lab.name}</span> {lab.fullName} · {lab.school}, {lab.university} · {lab.city}</p>
		<p class="small">
			Photographs: K. Trolle (CC BY 4.0, modified), J. Buchanan (Pexels). Temporary stock, unrelated to betlab.
		</p>
	</footer>
</div>

<SpikeBadge label="F1 v2" />

<style>
	.f1 {
		--ink: #07090b;
		--silver: #c9cdd1;
		--text2: #a9afb5;
		--muted: #8a9096;
		--rule: #22272c;
		--ember: #ff9f66;
		--sans: 'Public Sans Variable', system-ui, sans-serif;
		--mono: 'JetBrains Mono Variable', ui-monospace, monospace;
		--ease: cubic-bezier(0.25, 0.1, 0.2, 1);
		background: var(--ink);
		color: var(--silver);
		font: 400 16px/24px var(--sans);
	}
	:global(html),
	:global(body) {
		margin: 0;
		background: #07090b;
	}
	:global(::selection) {
		background: rgba(255, 159, 102, 0.3);
	}
	a:focus-visible {
		outline: 1px solid var(--ember);
		outline-offset: 6px;
	}

	/* ---------- fixed layer ---------- */
	.layer {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
		overflow: hidden;
	}
	.photo {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 50%;
		opacity: 0;
		transform-origin: 50% 58%;
		will-change: opacity, transform;
	}
	.shade {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(to top, rgba(7, 9, 11, 0.8) 0%, rgba(7, 9, 11, 0.32) 26%, rgba(7, 9, 11, 0) 46%),
			linear-gradient(to bottom, rgba(7, 9, 11, 0.5), rgba(7, 9, 11, 0) 16%);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.credit {
		position: absolute;
		right: 16px;
		bottom: 12px;
		margin: 0;
		font: 400 10.5px/1.2 var(--mono);
		color: var(--muted);
		opacity: 0;
	}
	main,
	footer {
		position: relative;
		z-index: 1;
	}

	/* ---------- scenes ---------- */
	.scene {
		position: relative;
		padding: 0 56px;
		box-sizing: border-box;
	}
	.open {
		height: 150svh;
	}
	.scene:nth-child(2),
	.scene:nth-child(3) {
		height: 125svh;
		padding-top: 74svh;
	}
	.open-copy {
		position: absolute;
		left: 56px;
		top: calc(100svh - 72px);
		transform: translateY(-100%);
		max-width: 760px;
	}
	h1 {
		margin: 0;
		font-size: 44px;
		line-height: 1.1;
		font-weight: 400;
		letter-spacing: -0.02em;
		color: #e6e8ea;
		text-wrap: balance;
	}
	.ready h1 {
		animation: rise 1.1s var(--ease) 0.25s both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
	}
	.who {
		margin: 22px 0 0;
		font: 400 12px/1.4 var(--mono);
		color: var(--text2);
	}
	.line {
		position: sticky;
		top: 74svh;
		margin: 0;
		max-width: 620px;
		font-size: 30px;
		line-height: 1.18;
		letter-spacing: -0.014em;
		color: #e0e3e6;
	}

	/* ---------- door ---------- */
	.door {
		height: 160svh;
		padding-top: 30svh;
	}
	.door-in {
		position: sticky;
		top: 30svh;
		margin-left: 56%;
	}
	.door .line {
		position: static;
		color: var(--text2);
		font-size: 22px;
	}
	.doors {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 30px;
		margin-top: 44px;
	}
	.doors a {
		font-size: 42px;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: #eceef0;
		text-decoration: none;
		transition: color 0.25s ease;
	}
	.doors a:hover {
		color: var(--ember);
	}

	footer {
		display: flex;
		justify-content: space-between;
		gap: 32px;
		padding: 28px 56px 40px;
		border-top: 1px solid var(--rule);
		background: var(--ink);
		font-size: 12.5px;
		line-height: 19px;
		color: var(--text2);
	}
	footer p {
		margin: 0;
	}
	.fname {
		margin-right: 8px;
		font-weight: 500;
		color: var(--silver);
	}
	.small {
		color: var(--muted);
		max-width: 46ch;
		text-align: right;
	}

	/* ---------- phone ---------- */
	@media (max-width: 760px) {
		.scene {
			padding-left: 16px;
			padding-right: 16px;
		}
		.open {
			height: 140svh;
		}
		.scene:nth-child(2),
		.scene:nth-child(3) {
			height: 115svh;
			padding-top: 70svh;
		}
		.open-copy {
			left: 16px;
			right: 16px;
			top: calc(100svh - 64px);
		}
		h1 {
			font-size: 29px;
			line-height: 1.13;
		}
		.who {
			font-size: 10.5px;
		}
		.line {
			top: 70svh;
			font-size: 23px;
		}
		.door-in {
			margin-left: 0;
			text-align: right;
		}
		.door .line {
			font-size: 17px;
		}
		.doors {
			align-items: flex-end;
			gap: 26px;
			margin-top: 34px;
		}
		.doors a {
			font-size: 30px;
		}
		.credit {
			right: 12px;
			font-size: 9.5px;
		}
		footer {
			flex-direction: column;
			gap: 10px;
			padding: 22px 16px 56px;
		}
		.small {
			text-align: left;
		}
	}

	/* ---------- static path: reduced motion or no canvas ---------- */
	.static .scene {
		height: auto;
		padding-top: 72px;
		padding-bottom: 72px;
	}
	.static .open {
		padding-top: 96px;
	}
	.static .open-copy,
	.static .line,
	.static .door-in {
		position: static;
		transform: none;
		margin-top: 28px;
	}
	.still {
		display: block;
		width: 100%;
		max-height: 70vh;
		object-fit: cover;
	}
	@media (prefers-reduced-motion: reduce) {
		.ready h1 {
			animation: none;
		}
	}
</style>
