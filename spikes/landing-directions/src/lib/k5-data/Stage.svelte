<script lang="ts">
	// The K5 stage: one pinned screen where the same few thousand points change shape eight times
	// (name → measurements → signals → distribution → fan + lattice → network → exergy → calm
	// curve) while a sentence per step lights up word by word. Reduced motion or no WebGL turns it
	// into a plain sequence of still dot drawings with their sentences.
	import { onMount } from 'svelte';
	import { lab } from '#lib/content.js';
	import { buildLayouts, project, STEP_COUNT, type Readout } from './layouts.js';
	import { createDots, webglAvailable, type Dots } from './dots-gl.js';
	import { drawStep, layoutsFor } from './draw2d.js';
	import { steps, topicTitle } from './steps.js';

	let { mode = $bindable('motion') }: { mode?: 'motion' | 'static' } = $props();

	let section: HTMLElement | undefined = $state();
	let pin: HTMLElement | undefined = $state();
	let glCanvas: HTMLCanvasElement | undefined = $state();
	let stills: HTMLCanvasElement[] = $state([]);

	/** Scroll position in steps (0 = top of the stage, 8 = the pin releases). */
	let sf = $state(0);
	let readouts: { label: string; x: number; y: number; flip: boolean }[] = $state([]);

	const words = steps.map((s) => s.line.split(' '));
	const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
	const smooth = (a: number, b: number, v: number) => {
		const t = clamp01((v - a) / (b - a));
		return t * t * (3 - 2 * t);
	};

	/** How visible step i's text is at scroll position sf. */
	function shown(i: number, s: number) {
		if (mode === 'static') return 1;
		if (i === 0) return 1 - smooth(0.32, 0.5, s);
		const inA = smooth(i - 0.38, i - 0.12, s);
		const out = i === STEP_COUNT - 1 ? 0 : smooth(i + 0.4, i + 0.52, s);
		return inA * (1 - out);
	}
	/** Opacity of word j in step i: words light one after another as the step is read. */
	function lit(i: number, j: number, s: number) {
		if (mode === 'static' || i === 0) return 1;
		const lp = clamp01((s - (i - 0.3)) / 0.62);
		const n = words[i].length;
		return 0.16 + 0.84 * clamp01((lp * (n + 3) - j) / 3);
	}
	/** Stage step (float) of the dots for scroll position s. */
	function stageP(s: number) {
		const v = s + 0.5;
		const i = Math.floor(v);
		return Math.min(STEP_COUNT - 1, Math.max(0, i - 1 + smooth(0, 0.4, v - i)));
	}

	const rail = steps.slice(1);
	let railIndex = $derived(Math.max(0, Math.min(rail.length - 1, Math.round(sf - 1.1))));

	onMount(() => {
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		const isStatic = () => rq.matches || !webglAvailable();
		let dots: Dots | null = null;
		let raf = 0;
		let running = false;
		let visible = true;
		let cur = 1;
		let last = performance.now();
		let intro0 = performance.now();
		let layoutKey = '';
		let rdx: Readout[] = [];
		let setRef: ReturnType<typeof buildLayouts> | null = null;
		let resizeTimer = 0;
		let disposed = false;

		const measure = () => {
			if (!section || !pin) return;
			const r = section.getBoundingClientRect();
			const stepPx = (section.offsetHeight - pin.offsetHeight) / (STEP_COUNT - 0.4);
			sf = Math.max(0, -r.top / stepPx);
		};

		const placeReadouts = () => {
			if (!setRef) return;
			const vw = innerWidth,
				vh = innerHeight;
			const a = setRef.layouts[1];
			readouts = rdx.map((r) => {
				const o = r.index * 4;
				const p = project(a[o], a[o + 1], a[o + 2], vw, vh);
				return { label: r.label, x: p.sx, y: p.sy, flip: p.sx > vw * 0.62 };
			});
		};

		const rebuild = async () => {
			if (!glCanvas || !dots) return;
			const vw = innerWidth,
				vh = innerHeight;
			const mobile = vw / vh < 0.9 || vw < 700;
			const key = `${mobile}:${(vw / vh).toFixed(2)}`;
			dots.resize(vw, vh);
			if (key === layoutKey) return;
			layoutKey = key;
			try {
				await document.fonts.load('800 100px "Bricolage Grotesque Variable"');
			} catch {
				/* fall back to the system face in the canvas sampler */
			}
			if (disposed || !dots) return;
			setRef = buildLayouts(mobile ? 3600 : 7200, vw / vh, mobile);
			rdx = setRef.readouts;
			dots.setLayouts(setRef);
			placeReadouts();
		};

		const frame = (now: number) => {
			raf = 0;
			if (!dots) return;
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			const target = stageP(sf);
			cur += (target - cur) * (1 - Math.exp(-dt * 7));
			const intro = 1 - smooth(0, 1, (now - intro0) / 2400);
			const p = Math.max(cur, target < 0.5 ? intro : 0);
			const sink = smooth(8.3, 9.1, sf);
			dots.render(p, sink, now / 1000);
			if (running) raf = requestAnimationFrame(frame);
		};
		const start = () => {
			if (running || !dots || !visible || document.hidden) return;
			running = true;
			last = performance.now();
			raf = requestAnimationFrame(frame);
		};
		const stop = () => {
			running = false;
			cancelAnimationFrame(raf);
			raf = 0;
		};

		const drawStills = () => {
			stills.forEach((c, i) => {
				if (!c) return;
				const w = c.clientWidth,
					h = c.clientHeight;
				if (!w || !h) return;
				const dpr = Math.min(devicePixelRatio || 1, 2);
				c.width = Math.round(w * dpr);
				c.height = Math.round(h * dpr);
				const g = c.getContext('2d');
				if (!g) return;
				g.setTransform(dpr, 0, 0, dpr, 0, 0);
				drawStep(g, layoutsFor(w < 700 ? 1800 : 3400, w, h), i, w, h, w < 700 ? 1.8 : 2);
			});
		};

		const setup = async () => {
			stop();
			dots?.dispose();
			dots = null;
			layoutKey = '';
			if (isStatic()) {
				mode = 'static';
				await document.fonts.load('800 100px "Bricolage Grotesque Variable"').catch(() => undefined);
				requestAnimationFrame(drawStills);
				return;
			}
			mode = 'motion';
			if (!glCanvas) return;
			try {
				dots = createDots(glCanvas, innerWidth < 700 ? 2.6 : 2.3);
			} catch {
				mode = 'static';
				requestAnimationFrame(drawStills);
				return;
			}
			intro0 = scrollY < 40 ? performance.now() : -1e9;
			cur = scrollY < 40 ? 1 : stageP(sf);
			await rebuild();
			measure();
			start();
		};

		const onScroll = () => {
			measure();
		};
		const onResize = () => {
			clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(() => {
				measure();
				if (mode === 'static') drawStills();
				else {
					rebuild();
					placeReadouts();
				}
			}, 120);
		};
		const onVis = () => (document.hidden ? stop() : start());
		const io = new IntersectionObserver(
			([e]) => {
				visible = e.isIntersecting;
				if (visible) start();
				else stop();
			},
			{ rootMargin: '80px' }
		);
		if (section) io.observe(section);
		measure();
		setup();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVis);
		rq.addEventListener('change', setup);
		return () => {
			disposed = true;
			stop();
			io.disconnect();
			clearTimeout(resizeTimer);
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVis);
			rq.removeEventListener('change', setup);
			dots?.dispose();
			dots = null;
		};
	});
</script>

<section
	class="stage"
	class:static={mode === 'static'}
	bind:this={section}
	aria-label="From data to decisions"
	style:--steps={STEP_COUNT}
>
	<span class="anchor" id="research" style:--at={3}></span>
	<div class="pin" bind:this={pin}>
		<canvas class="gl" bind:this={glCanvas} aria-hidden="true"></canvas>

		{#if mode === 'motion'}
			<div class="readouts" aria-hidden="true" style:opacity={shown(1, sf)}>
				{#each readouts as r (r.label)}
					<span class="readout" class:flip={r.flip} style:left="{r.x}px" style:top="{r.y}px">{r.label}</span>
				{/each}
			</div>

			<ol class="rail" aria-hidden="true" style:opacity={smooth(0.5, 0.9, sf) * (1 - smooth(7.45, 7.85, sf))}>
				{#each rail as s, i (s.key)}
					<li class:on={i === railIndex}>
						<span class="n">{String(i + 1).padStart(2, '0')}</span><span class="t">{s.rail}</span>
					</li>
				{/each}
			</ol>
			<p class="illus" aria-hidden="true" style:opacity={smooth(0.5, 0.9, sf) * (1 - smooth(7.45, 7.85, sf))}>
				Illustrative data
			</p>
		{/if}

		{#each steps as step, i (step.key)}
			<article
				class="step place-{step.place}"
				class:topic={!!step.topic}
				style:--a={shown(i, sf)}
				aria-labelledby="k5-step-{step.key}"
			>
				<canvas class="still" bind:this={stills[i]} aria-hidden="true"></canvas>
				{#if i === 0}
					<h1 id="k5-step-{step.key}" class="vh">{lab.name} — {lab.fullName}</h1>
					<div class="hero-row">
						<p class="intro">{step.line}</p>
						<div class="meta">
							<p>{lab.fullName}</p>
							<p>{lab.school}, {lab.university}</p>
							<p>{lab.city}</p>
							<p class="cue" aria-hidden="true"><span class="cue-dot"></span>Scroll — from data to decisions</p>
						</div>
					</div>
				{:else}
					<div class="copy">
						<p class="mark">
							<span class="dot" aria-hidden="true"></span>{String(i).padStart(2, '0')} · {step.rail}{#if step.topic}
								<span class="sep">/</span> Research{/if}
						</p>
						{#if step.topic}
							<h2 class="topic-title" id="k5-step-{step.key}">{topicTitle(step.topic)}</h2>
							<p class="line">
								{#each words[i] as w, j (j)}<span class="w" style:--o={lit(i, j, sf)}>{w}{j < words[i].length - 1 ? ' ' : ''}</span>{/each}
							</p>
						{:else}
							<h2 class="line" id="k5-step-{step.key}">
								{#each words[i] as w, j (j)}<span class="w" style:--o={lit(i, j, sf)}>{w}{j < words[i].length - 1 ? ' ' : ''}</span>{/each}
							</h2>
						{/if}
						<p class="sub">{step.sub}</p>
						{#if step.key === 'qualify'}
							<div class="legend" aria-label="Colour key: exergy from high to low quality (illustrative)">
								<span>High</span><i aria-hidden="true"></i><span>Low quality</span>
							</div>
						{/if}
					</div>
				{/if}
			</article>
		{/each}
	</div>
</section>

<style>
	.stage {
		position: relative;
		height: calc(100vh + (var(--steps) - 0.4) * 72vh);
		background: var(--k5-ink);
		color: var(--k5-chalk);
	}
	.anchor {
		position: absolute;
		top: calc(100vh * 0 + var(--at) * 72vh - 8vh);
		left: 0;
		width: 1px;
		height: 1px;
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		overflow: hidden;
	}
	.gl {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.still {
		display: none;
	}

	/* ---------------------------------------------------------- step text */
	.step {
		position: absolute;
		inset: 0;
		opacity: var(--a);
		transform: translateY(calc((1 - var(--a)) * 18px));
		pointer-events: none;
		padding: 0 var(--k5-gutter);
	}
	.copy {
		position: absolute;
		text-shadow: 0 0 28px var(--k5-ink), 0 0 6px var(--k5-ink);
	}
	.mark {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0 0 22px;
		font: 500 12px/1.2 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.mark .dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--k5-chalk);
	}
	.mark .sep {
		opacity: 0.5;
	}
	.topic-title {
		margin: 0 0 18px;
		font: 500 clamp(17px, 1.35vw, 21px) / 1.25 var(--k5-sans);
		color: var(--k5-amber);
		max-width: 30ch;
	}
	.line {
		margin: 0;
		font-family: var(--k5-sans);
		font-weight: 700;
		font-stretch: 80%;
		font-size: clamp(38px, 5.2vw, 92px);
		line-height: 0.95;
		letter-spacing: -0.025em;
		color: var(--k5-chalk);
	}
	.w {
		opacity: var(--o);
		transition: opacity 0.12s linear;
	}
	.sub {
		margin: 22px 0 0;
		max-width: 44ch;
		font: 400 clamp(16px, 1.25vw, 19px) / 1.45 var(--k5-sans);
		color: var(--k5-mute);
	}
	.legend {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 22px;
		font: 500 11px/1 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.legend i {
		width: 180px;
		height: 6px;
		background: linear-gradient(90deg, var(--k5-heat), var(--k5-amber) 33%, var(--k5-chalk) 66%, var(--k5-slate));
	}

	/* Places: the text sits where the dots leave room. */
	.place-mid-left .copy {
		left: var(--k5-gutter);
		top: 50%;
		transform: translateY(-50%);
		width: min(72vw, 1180px);
	}
	.place-mid-left .line {
		font-size: clamp(44px, 7.4vw, 132px);
		font-weight: 800;
		font-stretch: 75%;
	}
	.place-bottom .copy {
		left: var(--k5-gutter);
		right: var(--k5-gutter);
		bottom: 7vh;
		display: grid;
		grid-template-columns: 1.6fr 1fr;
		column-gap: 64px;
		align-items: end;
	}
	.place-bottom .mark {
		grid-column: 1 / -1;
	}
	.place-bottom .line {
		font-size: clamp(40px, 5.6vw, 100px);
	}
	.place-bottom .sub {
		margin: 0;
	}
	.place-left .copy {
		left: var(--k5-gutter);
		top: 50%;
		transform: translateY(-46%);
		width: min(44vw, 680px);
	}
	.place-top-left .copy {
		left: var(--k5-gutter);
		top: 108px;
		width: min(46vw, 720px);
	}
	.place-top-right .copy {
		right: calc(var(--k5-gutter) + 64px);
		top: 108px;
		width: min(44vw, 700px);
	}
	.place-top-center .copy {
		left: 50%;
		top: 15vh;
		transform: translateX(-50%);
		width: min(90vw, 1400px);
		text-align: center;
	}
	.place-top-center .mark {
		justify-content: center;
	}
	.place-top-center .line {
		font-size: clamp(48px, 8.4vw, 150px);
		font-weight: 800;
		font-stretch: 75%;
	}
	.place-top-center .sub {
		margin-inline: auto;
	}
	.topic .line {
		font-size: clamp(34px, 4vw, 70px);
	}

	/* Hero */
	.place-hero {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding-bottom: 36px;
	}
	.hero-row {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
		column-gap: 80px;
		align-items: end;
		border-top: 1px solid var(--k5-rule);
		padding-top: 22px;
	}
	.intro {
		margin: 0;
		max-width: 30ch;
		font: 400 clamp(22px, 2.3vw, 36px) / 1.12 var(--k5-sans);
		letter-spacing: -0.012em;
	}
	.meta p {
		margin: 0;
		font: 500 12px/1.7 var(--k5-mono);
		letter-spacing: 0.07em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.meta .cue {
		margin-top: 14px;
		color: var(--k5-chalk);
	}
	.cue-dot {
		display: inline-block;
		width: 8px;
		height: 8px;
		margin-right: 10px;
		border-radius: 50%;
		background: var(--k5-amber);
		animation: k5-bob 1.8s ease-in-out infinite;
	}
	@keyframes k5-bob {
		50% {
			transform: translateY(6px);
		}
	}
	.vh {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Rail, readouts, illustrative marker */
	.rail {
		position: absolute;
		right: var(--k5-gutter);
		top: 50%;
		transform: translateY(-50%);
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 10px;
		font: 500 11px/1 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--k5-mute);
		pointer-events: none;
	}
	.rail li {
		display: flex;
		gap: 10px;
		justify-content: flex-end;
		opacity: 0.45;
		transition:
			opacity 0.3s,
			color 0.3s;
	}
	.rail li.on {
		opacity: 1;
		color: var(--k5-chalk);
	}
	.rail li .t {
		display: none;
	}
	.rail li.on .t {
		display: inline;
	}
	.rail li.on .n::before {
		content: '';
		display: inline-block;
		width: 6px;
		height: 6px;
		margin-right: 8px;
		border-radius: 50%;
		background: var(--k5-amber);
		vertical-align: 1px;
	}
	.readouts {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.readout {
		position: absolute;
		transform: translate(14px, -50%);
		padding: 4px 8px;
		border: 1px solid rgba(255, 90, 42, 0.6);
		border-radius: 999px;
		background: rgba(13, 15, 16, 0.8);
		font: 500 11px/1 var(--k5-mono);
		letter-spacing: 0.04em;
		color: var(--k5-chalk);
		white-space: nowrap;
	}
	.readout.flip {
		transform: translate(calc(-100% - 14px), -50%);
	}
	.illus {
		position: absolute;
		right: var(--k5-gutter);
		bottom: 22px;
		margin: 0;
		font: 500 10px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}

	/* ---------------------------------------------------------- phones */
	@media (max-width: 700px) {
		.step {
			padding: 0 var(--k5-gutter);
		}
		.copy,
		.place-mid-left .copy,
		.place-bottom .copy,
		.place-left .copy,
		.place-top-left .copy,
		.place-top-right .copy,
		.place-top-center .copy {
			left: var(--k5-gutter);
			right: var(--k5-gutter);
			top: auto;
			bottom: 64px;
			width: auto;
			transform: none;
			text-align: left;
			display: block;
		}
		.place-mid-left .copy {
			bottom: auto;
			top: 50%;
			transform: translateY(-50%);
		}
		.place-top-center .mark {
			justify-content: flex-start;
		}
		.place-bottom .sub {
			margin-top: 16px;
		}
		.line,
		.topic .line {
			font-size: clamp(30px, 9vw, 40px);
		}
		.place-mid-left .line,
		.place-top-center .line {
			font-size: clamp(40px, 12.5vw, 56px);
		}
		.sub {
			font-size: 15px;
		}
		.topic-title {
			font-size: 15px;
			margin-bottom: 10px;
		}
		.mark {
			margin-bottom: 14px;
		}
		.hero-row {
			grid-template-columns: 1fr;
			row-gap: 18px;
		}
		.place-hero {
			padding-bottom: 60px;
		}
		.rail {
			top: 78px;
			right: var(--k5-gutter);
			transform: none;
			gap: 0;
		}
		.rail li {
			display: none;
		}
		.rail li.on {
			display: flex;
		}
		.illus {
			left: auto;
			right: var(--k5-gutter);
			bottom: 30px;
		}
		.legend i {
			width: 120px;
		}
	}

	/* ---------------------------------------------------------- still sequence */
	.stage.static {
		height: auto;
		padding: 120px 0 40px;
	}
	.static .pin {
		position: static;
		height: auto;
		overflow: visible;
	}
	.static .gl {
		display: none;
	}
	.static .step {
		position: relative;
		inset: auto;
		opacity: 1;
		transform: none;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
		gap: 40px;
		align-items: center;
		padding: 48px var(--k5-gutter);
		border-top: 1px solid var(--k5-rule);
	}
	.static .still {
		display: block;
		order: 2;
		width: 100%;
		aspect-ratio: 16 / 10;
	}
	.static .copy,
	.static .place-hero .hero-row {
		position: static;
		transform: none;
		width: auto;
		text-shadow: none;
	}
	.static .place-hero {
		grid-template-columns: 1fr;
		border-top: 0;
	}
	.static .place-hero .still {
		order: 0;
		aspect-ratio: 16 / 7;
	}
	.static .place-top-center .copy {
		text-align: left;
	}
	.static .place-top-center .mark {
		justify-content: flex-start;
	}
	.static .place-bottom .copy {
		display: block;
	}
	.static .line {
		font-size: clamp(34px, 4.4vw, 72px);
	}
	@media (max-width: 700px) {
		.static .step {
			grid-template-columns: 1fr;
		}
		.static .still {
			order: 0;
			aspect-ratio: 4 / 5;
		}
		.static .place-hero .still {
			aspect-ratio: 1 / 1;
		}
		.static .copy,
		.static .place-mid-left .copy {
			position: static;
			transform: none;
		}
	}
</style>
