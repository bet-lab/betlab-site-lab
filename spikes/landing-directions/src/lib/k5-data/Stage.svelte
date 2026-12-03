<script lang="ts">
	// The K5 stage: one pinned screen where the same few thousand points change shape eight times
	// (name → measurements → signals → distribution → fan + lattice → network → exergy → calm
	// curve) while a sentence per step lights up word by word. Small mono notes are pinned to the
	// drawing like an instrument's annotations. Reduced motion or no WebGL turns it into a plain
	// sequence of still dot drawings with their sentences.
	import { onMount } from 'svelte';
	import { lab } from '#lib/content.js';
	import { buildLayouts, project, STEP_COUNT, type Note } from './layouts.js';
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
	let notes: (Note & { sx: number; sy: number; id: number })[] = $state([]);

	const words = steps.map((s) => s.line.split(' '));
	const topicIndex = new Map(steps.filter((s) => s.topic).map((s, i) => [s.key, i + 1]));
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
	/** Notes come in a beat after the dots have landed. */
	function noteShown(i: number, s: number) {
		if (i === 0) return 1 - smooth(0.18, 0.36, s);
		return smooth(i - 0.2, i - 0.02, s) * (i === STEP_COUNT - 1 ? 1 - smooth(7.45, 7.85, s) : 1 - smooth(i + 0.36, i + 0.46, s));
	}
	/** Opacity of word j in step i: words light one after another as the step is read. */
	function lit(i: number, j: number, s: number) {
		if (mode === 'static' || i === 0) return 1;
		const lp = clamp01((s - (i - 0.3)) / 0.62);
		const n = words[i].length;
		return 0.3 + 0.7 * clamp01((lp * (n + 3) - j) / 3);
	}
	/** Stage step (float) of the dots for scroll position s. */
	function stageP(s: number) {
		const v = s + 0.5;
		const i = Math.floor(v);
		return Math.min(STEP_COUNT - 1, Math.max(0, i - 1 + smooth(0, 0.4, v - i)));
	}

	const rail = steps.slice(1);
	let railIndex = $derived(Math.max(0, Math.min(rail.length - 1, Math.round(sf - 1.1))));
	const FONT = '500 100px "Hanken Grotesk Variable"';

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
		let setRef: ReturnType<typeof buildLayouts> | null = null;
		let resizeTimer = 0;
		let disposed = false;

		const measure = () => {
			if (!section || !pin) return;
			const r = section.getBoundingClientRect();
			const stepPx = (section.offsetHeight - pin.offsetHeight) / (STEP_COUNT - 0.4);
			sf = Math.max(0, -r.top / stepPx);
		};

		const placeNotes = () => {
			if (!setRef) return;
			const vw = innerWidth,
				vh = innerHeight;
			notes = setRef.notes.map((n, id) => {
				const p = project(n.x, n.y, n.z, vw, vh);
				return { ...n, sx: p.sx, sy: p.sy, id };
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
				await document.fonts.load(FONT);
			} catch {
				/* fall back to the system face in the canvas sampler */
			}
			if (disposed || !dots) return;
			setRef = buildLayouts(mobile ? 3600 : 7200, vw / vh, mobile);
			dots.setLayouts(setRef);
			placeNotes();
		};

		const frame = (now: number) => {
			raf = 0;
			if (!dots) return;
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			const target = stageP(sf);
			cur += (target - cur) * (1 - Math.exp(-dt * 6));
			const intro = 1 - smooth(0, 1, (now - intro0) / 2600);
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
				drawStep(g, layoutsFor(w < 700 ? 1800 : 3400, w, h), i, w, h, w < 700 ? 1.5 : 1.7);
			});
		};

		const setup = async () => {
			stop();
			dots?.dispose();
			dots = null;
			layoutKey = '';
			if (isStatic()) {
				mode = 'static';
				await document.fonts.load(FONT).catch(() => undefined);
				requestAnimationFrame(drawStills);
				return;
			}
			mode = 'motion';
			if (!glCanvas) return;
			try {
				dots = createDots(glCanvas, innerWidth < 700 ? 2.1 : 1.9);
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

		const onScroll = () => measure();
		const onResize = () => {
			clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(() => {
				measure();
				if (mode === 'static') drawStills();
				else {
					rebuild();
					placeNotes();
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
			<div class="notes" aria-hidden="true">
				{#each notes as n (n.id)}
					<span
						class="note side-{n.side}"
						class:mark={n.mark}
						style:left="{n.sx}px"
						style:top="{n.sy}px"
						style:opacity={noteShown(n.step, sf)}
					>
						{#if n.mark}<i class="ring"></i>{/if}<b>{n.text}</b>
					</span>
				{/each}
			</div>

			<ol class="rail" aria-hidden="true" style:opacity={smooth(0.5, 0.9, sf) * (1 - smooth(7.45, 7.85, sf))}>
				{#each rail as s, i (s.key)}
					<li class:on={i === railIndex}>
						<span class="t">{s.rail}</span><span class="n">{String(i + 1).padStart(2, '0')}</span>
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
						</div>
						<p class="cue" aria-hidden="true"><span class="cue-line"></span>Scroll · data to decision</p>
					</div>
				{:else}
					<div class="copy">
						<p class="mark">
							<span class="n">{String(i).padStart(2, '0')}</span><span class="rule" aria-hidden="true"></span><span>{step.rail}</span>
							{#if step.topic}<span class="res">Research {topicIndex.get(step.key)}/4</span>{/if}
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
		top: calc(var(--at) * 72vh - 8vh);
		left: 0;
		width: 1px;
		height: 1px;
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		overflow: hidden;
		/* A faint vignette keeps the edges quiet, like an instrument's glass. */
		background: radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(0, 0, 0, 0.35));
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
		transform: translateY(calc((1 - var(--a)) * 10px));
		pointer-events: none;
		padding: 0 var(--k5-gutter);
	}
	.copy {
		position: absolute;
		text-shadow:
			0 0 24px var(--k5-ink),
			0 0 4px var(--k5-ink);
	}
	.mark {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 20px;
		font: 400 11px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		font-variant-numeric: tabular-nums;
		color: var(--k5-mute);
	}
	.mark .n {
		color: var(--k5-chalk);
	}
	.mark .rule {
		width: 32px;
		height: 1px;
		background: var(--k5-rule-strong);
	}
	.mark .res {
		margin-left: 8px;
		padding-left: 10px;
		border-left: 1px solid var(--k5-rule-strong);
	}
	.topic-title {
		margin: 0 0 14px;
		font: 500 15px/1.35 var(--k5-sans);
		letter-spacing: 0.005em;
		color: var(--k5-amber);
		max-width: 34ch;
	}
	.line {
		margin: 0;
		font-family: var(--k5-sans);
		font-weight: 400;
		font-size: clamp(30px, 3.9vw, 58px);
		line-height: 1.08;
		letter-spacing: -0.018em;
		color: var(--k5-chalk);
		text-wrap: balance;
	}
	.w {
		opacity: var(--o);
		transition: opacity 0.16s linear;
	}
	.sub {
		margin: 20px 0 0;
		max-width: 42ch;
		font: 400 16px/1.55 var(--k5-sans);
		color: var(--k5-mute);
	}
	.legend {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 20px;
		font: 400 10.5px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.legend i {
		width: 160px;
		height: 2px;
		background: linear-gradient(90deg, var(--k5-heat), var(--k5-amber) 33%, var(--k5-chalk) 66%, var(--k5-slate));
	}

	/* Places: the text sits where the dots leave room. */
	.place-mid-left .copy {
		left: var(--k5-gutter);
		top: 50%;
		transform: translateY(-50%);
		width: min(46vw, 760px);
	}
	.place-mid-left .line,
	.place-top-center .line {
		font-size: clamp(34px, 4.5vw, 68px);
		letter-spacing: -0.022em;
	}
	.place-bottom .copy {
		left: var(--k5-gutter);
		right: var(--k5-gutter);
		bottom: 8vh;
		display: grid;
		grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
		column-gap: 80px;
		align-items: end;
		padding-top: 22px;
		border-top: 1px solid var(--k5-rule);
	}
	.place-bottom .mark {
		grid-column: 1 / -1;
	}
	.place-bottom .sub {
		margin: 0;
	}
	.place-left .copy {
		left: var(--k5-gutter);
		top: 50%;
		transform: translateY(-46%);
		width: min(38vw, 600px);
	}
	.place-top-left .copy {
		left: var(--k5-gutter);
		top: 112px;
		width: min(40vw, 640px);
	}
	.place-top-right .copy {
		right: calc(var(--k5-gutter) + 120px);
		top: 112px;
		width: min(38vw, 600px);
	}
	.place-top-center .copy {
		left: 50%;
		top: 16vh;
		transform: translateX(-50%);
		width: min(80vw, 1000px);
		text-align: center;
	}
	.place-top-center .mark {
		justify-content: center;
	}
	.place-top-center .sub {
		margin-inline: auto;
	}

	/* Hero */
	.place-hero {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		padding-bottom: 40px;
	}
	.hero-row {
		display: grid;
		grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.8fr) auto;
		column-gap: 64px;
		align-items: end;
		border-top: 1px solid var(--k5-rule);
		padding-top: 24px;
	}
	.intro {
		margin: 0;
		max-width: 34ch;
		font: 400 clamp(20px, 1.75vw, 26px) / 1.3 var(--k5-sans);
		letter-spacing: -0.008em;
		text-wrap: pretty;
	}
	.meta p {
		margin: 0;
		font: 400 11px/1.75 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}
	.cue {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0;
		font: 400 11px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--k5-chalk);
	}
	.cue-line {
		position: relative;
		width: 1px;
		height: 36px;
		overflow: hidden;
		background: var(--k5-rule);
	}
	.cue-line::after {
		content: '';
		position: absolute;
		left: 0;
		top: -40%;
		width: 1px;
		height: 40%;
		background: var(--k5-amber);
		animation: k5-drop 2.2s cubic-bezier(0.6, 0, 0.3, 1) infinite;
	}
	@keyframes k5-drop {
		to {
			top: 100%;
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

	/* Notes pinned to the drawing */
	.notes {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.note {
		position: absolute;
		display: flex;
		align-items: center;
		gap: 0;
		font: 400 10.5px/1 var(--k5-mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--k5-chalk);
		white-space: nowrap;
		transition: opacity 0.2s linear;
	}
	.note b {
		font-weight: 400;
		padding: 3px 6px;
		background: rgba(13, 15, 16, 0.72);
	}
	.note .ring {
		position: absolute;
		width: 9px;
		height: 9px;
		border: 1px solid var(--k5-amber);
		border-radius: 50%;
		left: -5px;
		top: -5px;
	}
	.note.side-r {
		transform: translate(0, -50%);
	}
	.note.side-r b {
		margin-left: 10px;
		border-left: 1px solid var(--k5-rule-strong);
	}
	.note.side-r .ring {
		top: calc(50% - 5px);
	}
	.note.side-l {
		transform: translate(-100%, -50%);
	}
	.note.side-l b {
		margin-right: 10px;
		border-right: 1px solid var(--k5-rule-strong);
	}
	.note.side-l .ring {
		left: auto;
		right: -5px;
		top: calc(50% - 5px);
	}
	.note.side-a {
		transform: translate(0, -100%);
		flex-direction: column;
		align-items: flex-start;
	}
	.note.side-a b {
		margin-bottom: 10px;
	}
	.note.side-a .ring {
		top: auto;
		bottom: -5px;
	}
	.note.side-b {
		transform: translate(-100%, 0);
		flex-direction: column;
		align-items: flex-end;
	}
	.note.side-b b {
		margin-top: 10px;
	}
	.note.side-b .ring {
		left: auto;
		right: -5px;
	}

	/* Rail, illustrative marker */
	.rail {
		position: absolute;
		right: var(--k5-gutter);
		top: 50%;
		transform: translateY(-50%);
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 12px;
		font: 400 10.5px/1 var(--k5-mono);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		font-variant-numeric: tabular-nums;
		color: var(--k5-mute);
		pointer-events: none;
	}
	.rail li {
		display: flex;
		gap: 10px;
		justify-content: flex-end;
		align-items: center;
		opacity: 0.4;
		transition: opacity 0.3s;
	}
	.rail li .t {
		display: none;
	}
	.rail li.on {
		opacity: 1;
		color: var(--k5-chalk);
	}
	.rail li.on .t {
		display: inline;
	}
	.rail li .n::after {
		content: '';
		display: inline-block;
		width: 10px;
		height: 1px;
		margin-left: 8px;
		vertical-align: 3px;
		background: currentColor;
	}
	.rail li.on .n::after {
		width: 22px;
		background: var(--k5-amber);
	}
	.illus {
		position: absolute;
		right: var(--k5-gutter);
		bottom: 22px;
		margin: 0;
		font: 400 10px/1 var(--k5-mono);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--k5-mute);
	}

	/* ---------------------------------------------------------- phones */
	@media (max-width: 700px) {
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
			border-top: 0;
			padding-top: 0;
		}
		.place-top-center .mark {
			justify-content: flex-start;
		}
		.place-bottom .sub {
			margin-top: 14px;
		}
		.line,
		.place-mid-left .line,
		.place-top-center .line {
			font-size: clamp(26px, 7.4vw, 32px);
			line-height: 1.12;
		}
		.sub {
			font-size: 14.5px;
		}
		.topic-title {
			font-size: 14px;
			margin-bottom: 10px;
		}
		.mark {
			margin-bottom: 14px;
		}
		.hero-row {
			grid-template-columns: 1fr;
			row-gap: 20px;
		}
		.place-hero {
			padding-bottom: 60px;
		}
		.rail {
			display: none;
		}
		.illus {
			bottom: 30px;
		}
		.legend i {
			width: 110px;
		}
		.note {
			font-size: 9.5px;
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
		background: none;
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
		gap: 48px;
		align-items: center;
		padding: 56px var(--k5-gutter);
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
		aspect-ratio: 16 / 6;
	}
	.static .place-top-center .copy {
		text-align: left;
	}
	.static .place-top-center .mark {
		justify-content: flex-start;
	}
	.static .place-bottom .copy {
		display: block;
		border-top: 0;
		padding-top: 0;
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
			aspect-ratio: 16 / 9;
		}
		.static .copy,
		.static .place-mid-left .copy {
			position: static;
			transform: none;
		}
	}
</style>
