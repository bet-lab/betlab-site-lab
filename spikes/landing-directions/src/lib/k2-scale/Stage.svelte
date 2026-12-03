<script lang="ts">
	// The pinned stage: five photographs nested inside each other, one continuous zoom-out driven
	// by scroll. WebGL draws the zoom; captions, the scale rule and the line drawings are DOM/SVG.
	// Reduced motion (or no WebGL2): the same five scenes stacked as still figures.
	import { untrack } from 'svelte';
	import { lab } from '#lib/content.js';
	import {
		scenes,
		stageScreens,
		stagePosition,
		sceneTimes,
		fieldMetres,
		formatMetres,
		topicName,
		imageUrl
	} from './scenes.js';
	import { frameAt, innerToOuter, type Frame } from './camera.js';
	import { marks, viewBoxFor } from './marks.js';

	let { onFold }: { onFold?: (fold: number) => void } = $props();

	let section: HTMLElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let screens = $state(0);
	let vw = $state(1440);
	let vh = $state(900);
	let gl = $state(false);
	let frame: Frame | null = $state(null);

	const pos = $derived(stagePosition(screens));
	const s = $derived(pos.s);
	const fold = $derived(pos.fold);
	const metres = $derived(fieldMetres(s));
	const phone = $derived(vw < 760);

	$effect(() => {
		onFold?.(fold);
	});

	const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

	/** Caption opacity for scene j from the scroll position. */
	function captionA(j: number, sc: number) {
		const { arrive, leave } = sceneTimes(j);
		const fin = j === 0 ? 1 : clamp01((sc - (arrive - 0.32)) / 0.28);
		const fout = j === scenes.length - 1 ? 1 - clamp01((sc - leave - 0.05) / 0.35) : 1 - clamp01((sc - leave - 0.02) / 0.22);
		return Math.min(fin, fout);
	}

	/** Draw progress and opacity of the line drawing on scene j. */
	function markState(j: number, sc: number) {
		const { arrive, leave } = sceneTimes(j);
		const draw = clamp01((sc - (arrive - 0.18)) / (leave - arrive + 0.1));
		const a = j === scenes.length - 1 ? 1 - clamp01((sc - leave) / 0.5) : 1 - clamp01((sc - leave - 0.02) / 0.18);
		return { draw, a };
	}

	/** Screen rectangle (px) of scene j's full image under the current frame, or null. */
	function sceneBox(j: number, fr: Frame | null) {
		if (!fr) return null;
		let r = { x: 0, y: 0, w: 1, h: 1 };
		if (j === fr.outer) r = { x: 0, y: 0, w: 1, h: 1 };
		else if (j === fr.inner) r = innerToOuter(fr.outer, r);
		else return null;
		const v = fr.view;
		return {
			left: ((r.x - v.x) / v.w) * vw,
			top: ((r.y - v.y) / v.h) * vh,
			width: (r.w / v.w) * vw,
			height: (r.h / v.h) * vh
		};
	}

	// ruler ticks: decades 1 m … 10 km with log minor ticks
	const decades = scenes.map((sc, i) => ({ i, label: ['1 m', '10 m', '100 m', '1 km', '10 km'][i], name: sc.label }));
	const minors: number[] = [];
	for (let d = 0; d < 4; d++) for (let m = 2; m <= 9; m++) minors.push(d + Math.log10(m));

	$effect(() => {
		if (!section || !canvas) return;
		const sec = section;
		const cv = canvas;
		const rq = matchMedia('(prefers-reduced-motion: reduce)');
		let renderer: import('./renderer.js').ZoomRenderer | null = null;
		let raf = 0;
		let visible = true;
		let disposed = false;
		let assemble = 0;
		let introStart = 0;
		const imgs: (HTMLImageElement | null)[] = scenes.map(() => null);

		const measure = () => {
			vw = innerWidth;
			vh = sec.querySelector<HTMLElement>('.stage')?.clientHeight || innerHeight;
		};
		const readScroll = () => {
			const top = sec.getBoundingClientRect().top;
			screens = Math.max(0, -top / vh);
		};

		const draw = () => {
			raf = 0;
			if (disposed) return;
			readScroll();
			const fr = frameAt(stagePosition(screens).s, vw / vh);
			frame = fr;
			if (renderer && visible && !document.hidden) {
				if (assemble < 1) {
					if (!introStart && renderer.has(0)) introStart = performance.now();
					if (introStart) assemble = Math.min(1, (performance.now() - introStart) / 1900);
				}
				// eased intro
				const e = 1 - Math.pow(1 - assemble, 3);
				renderer.render(fr, e);
				if (assemble < 1) raf = requestAnimationFrame(draw);
			}
		};
		const request = () => {
			if (!raf) raf = requestAnimationFrame(draw);
		};

		const load = (i: number) =>
			new Promise<void>((resolve) => {
				const im = new Image();
				im.decoding = 'async';
				im.src = imageUrl(scenes[i].id, innerWidth < 760);
				im.onload = () => {
					imgs[i] = im;
					if (renderer && !disposed) renderer.setImage(i, im);
					request();
					resolve();
				};
				im.onerror = () => resolve();
			});

		untrack(() => {
			measure();
			readScroll();
			frame = frameAt(stagePosition(screens).s, vw / vh);
		});

		const start = async () => {
			if (rq.matches) return;
			try {
				const { ZoomRenderer } = await import('./renderer.js');
				if (disposed) return;
				renderer = new ZoomRenderer(cv, scenes.length);
				renderer.resize(innerWidth, sec.querySelector<HTMLElement>('.stage')?.clientHeight || innerHeight, Math.min(2, devicePixelRatio || 1));
				gl = true;
			} catch {
				gl = false;
				return;
			}
			await load(0);
			// the rest after the opening scene, in order of appearance
			for (let i = 1; i < scenes.length; i++) await load(i);
		};
		start();

		const onScroll = () => request();
		const onResize = () => {
			measure();
			renderer?.resize(vw, vh, Math.min(2, devicePixelRatio || 1));
			request();
		};
		const onVis = () => request();
		const onRq = () => request();
		const io = new IntersectionObserver((ents) => {
			visible = ents.some((e) => e.isIntersecting);
			if (visible) request();
		});
		io.observe(sec);
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onResize);
		document.addEventListener('visibilitychange', onVis);
		rq.addEventListener('change', onRq);
		return () => {
			disposed = true;
			cancelAnimationFrame(raf);
			io.disconnect();
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onResize);
			document.removeEventListener('visibilitychange', onVis);
			rq.removeEventListener('change', onRq);
			renderer?.dispose();
			renderer = null;
		};
	});

	const foldStyle = $derived.by(() => {
		const e = fold * fold * (3 - 2 * fold);
		const top = phone ? 13 : 11;
		const side = phone ? 4 : 7;
		const bottom = phone ? 38 : 40;
		return `inset(${(e * top).toFixed(2)}svh ${(e * side).toFixed(2)}vw ${(e * bottom).toFixed(2)}svh round ${(e * 22).toFixed(1)}px)`;
	});
</script>

<section
	class="stage-sec"
	class:gl
	bind:this={section}
	style:--screens={stageScreens + 1}
	aria-labelledby="k2-title"
	id="research"
>
	<div class="stage">
		<div class="card" style:clip-path={foldStyle} style:-webkit-clip-path={foldStyle}>
			<canvas bind:this={canvas} aria-hidden="true"></canvas>

			<!-- still fallback (no WebGL): crossfade the five photos -->
			{#if !gl}
				<div class="stills" aria-hidden="true">
					{#each scenes as sc, j (sc.id)}
						<img
							src={imageUrl(sc.id, false)}
							srcset="{imageUrl(sc.id, true)} 1400w, {imageUrl(sc.id, false)} 2400w"
							sizes="100vw"
							alt=""
							style:opacity={clamp01(1 - Math.abs(s - j) * 1.6)}
							loading={j === 0 ? 'eager' : 'lazy'}
						/>
					{/each}
				</div>
			{/if}

			<!-- line drawings glued to the photographs -->
			<div class="marks" aria-hidden="true">
				{#each scenes as sc, j (sc.id)}
					{@const box = gl ? sceneBox(j, frame) : null}
					{@const ms = markState(j, screens)}
					{#if box && marks[sc.id].length && ms.a > 0 && ms.draw > 0}
						<svg
							viewBox={viewBoxFor(sc.id)}
							preserveAspectRatio="none"
							style:left="{box.left}px"
							style:top="{box.top}px"
							style:width="{box.width}px"
							style:height="{box.height}px"
							style:opacity={ms.a}
						>
							{#each marks[sc.id] as m, i (i)}
								<path
									d={m.d}
									class={m.kind}
									pathLength="1"
									vector-effect="non-scaling-stroke"
									style:stroke-dashoffset={m.kind === 'stroke' ? 1 - ms.draw : undefined}
									style:opacity={m.kind === 'stroke' || m.kind === 'plate' ? 1 : clamp01(ms.draw * 1.6 - 0.3)}
								/>
							{/each}
						</svg>
					{/if}
				{/each}
			</div>

			<div class="veil" aria-hidden="true" style:opacity={1 - fold}></div>
			<div class="guides" aria-hidden="true" style:opacity={1 - fold}>
				<i class="v v1"></i><i class="v v2"></i><i class="h h1"></i>
			</div>
		</div>

		<!-- scale rule: where the camera is, as a field width (illustrative) -->
		<div class="rule" aria-hidden="true" style:opacity={1 - fold * 1.4}>
			<div class="track">
				{#each minors as m (m)}
					<i class="minor" style:--t={m / 4}></i>
				{/each}
				{#each decades as d (d.i)}
					<span
						class="major"
						class:on={Math.abs(s - d.i) < 0.5}
						class:first={d.i === 0}
						class:last={d.i === decades.length - 1}
						style:--t={d.i / 4}
					>
						<b>{d.label}</b><em>{d.name}</em>
					</span>
				{/each}
				<span class="now" class:flip={s > 3.2} style:--t={s / 4}>
					<b>{formatMetres(metres)}</b>
				</span>
			</div>
			<p class="rule-note">field width · illustrative</p>
		</div>

		<!-- captions -->
		<div class="captions" style:opacity={1 - fold * 1.6}>
			<div class="cap open" style:opacity={captionA(0, screens)} inert={captionA(0, screens) < 0.5}>
				<p class="kicker">{lab.fullName} · {lab.university}</p>
				<h1 id="k2-title">From one room<br />to the whole city.</h1>
				<p class="lede">
					betlab makes buildings, cities and their energy systems work better with data science,
					Bayesian statistics and AI. The method that reads one room's temperature also reads a
					city's energy.
				</p>
				<p class="cue"><span aria-hidden="true">↓</span> Scroll to zoom out</p>
			</div>
			{#each scenes.slice(1) as sc, idx (sc.id)}
				{@const j = idx + 1}
				{@const a = captionA(j, screens)}
				<div class="cap topic" style:opacity={a} inert={a < 0.5}>
					<p class="kicker"><span class="scale">{formatMetres(sc.metres)}</span> {sc.label}</p>
					<h2>{topicName(sc.topic)}</h2>
					<p class="line">{sc.line}</p>
					{#if sc.id === 'city'}
						<p class="src">Gwangju, seen from the International Space Station · NASA</p>
					{/if}
				</div>
			{/each}
		</div>

		<p class="credit" style:opacity={1 - fold}>
			Temporary stock · Pexels License &amp; NASA (public domain), recoloured ·
			<a href="MEDIA.md">sources</a>
		</p>
	</div>

	<!-- reduced motion: the same story as still figures, read in order -->
	<ol class="still-list">
		{#each scenes as sc, j (sc.id)}
			<li>
				<figure>
					<img
						src={imageUrl(sc.id, true)}
						srcset="{imageUrl(sc.id, true)} 1400w, {imageUrl(sc.id, false)} 2400w"
						sizes="(max-width: 760px) 100vw, 60vw"
						alt={sc.alt}
						loading="lazy"
					/>
					<figcaption>
						<span class="scale">{formatMetres(sc.metres)}</span>
						{sc.label}{#if sc.topic}
							— <strong>{topicName(sc.topic)}</strong>. {sc.line}{/if}
					</figcaption>
				</figure>
			</li>
		{/each}
	</ol>
</section>

<style>
	.stage-sec {
		position: relative;
		height: calc(var(--screens) * 100svh);
		background: var(--ink);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.card {
		position: absolute;
		inset: 0;
		background: var(--ink);
		will-change: clip-path;
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.stills img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.marks {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}
	.marks svg {
		position: absolute;
		overflow: visible;
		filter: drop-shadow(0 0 3px rgba(8, 13, 16, 0.7)) drop-shadow(0 1px 1px rgba(8, 13, 16, 0.5));
	}
	.marks path {
		fill: none;
		stroke: var(--bone);
		stroke-width: 1.5px;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.marks path.stroke {
		stroke-dasharray: 1 1;
	}
	.marks path.dash {
		stroke-dasharray: 4 5;
		stroke-width: 1.2px;
		stroke-opacity: 0.85;
	}
	.marks path.fill {
		fill: rgba(240, 232, 216, 0.16);
		stroke: rgba(240, 232, 216, 0.55);
		stroke-width: 1px;
	}
	.marks path.node {
		fill: var(--bone);
		stroke: none;
	}
	.marks path.plate {
		fill: rgba(10, 16, 19, 0.5);
		stroke: rgba(240, 232, 216, 0.22);
		stroke-width: 1px;
	}
	.veil {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(to top, rgba(8, 13, 16, 0.82) 0%, rgba(8, 13, 16, 0.35) 34%, rgba(8, 13, 16, 0) 58%),
			linear-gradient(to bottom, rgba(8, 13, 16, 0.55) 0%, rgba(8, 13, 16, 0) 18%);
	}
	.guides i {
		position: absolute;
		pointer-events: none;
	}
	.guides .v {
		top: 0;
		bottom: 0;
		width: 9px;
		border-left: 1px solid var(--line);
		border-right: 1px solid var(--line);
	}
	.guides .v1 {
		left: calc(var(--gutter) + 38vw);
	}
	.guides .v2 {
		right: calc(var(--gutter) + 120px);
	}
	.guides .h1 {
		left: 0;
		right: 0;
		bottom: 30svh;
		height: 9px;
		border-top: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
	}

	/* ---- scale rule ---- */
	.rule {
		position: absolute;
		right: var(--gutter);
		top: 50%;
		transform: translateY(-50%);
		height: 58svh;
		width: 108px;
		font-family: var(--mono);
		color: var(--bone);
		pointer-events: none;
	}
	.track {
		position: absolute;
		inset: 0;
		border-right: 1px solid rgba(240, 232, 216, 0.5);
	}
	.minor {
		position: absolute;
		right: 0;
		width: 6px;
		height: 1px;
		top: calc((1 - var(--t)) * 100%);
		background: rgba(240, 232, 216, 0.45);
	}
	.major {
		position: absolute;
		right: 0;
		top: calc((1 - var(--t)) * 100%);
		transform: translateY(-50%);
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		padding-right: 18px;
		font-size: 11px;
		line-height: 1.25;
		color: rgba(240, 232, 216, 0.62);
		transition: color 0.3s;
	}
	.major::after {
		content: '';
		position: absolute;
		right: 0;
		top: 50%;
		width: 12px;
		height: 1px;
		background: currentColor;
	}
	.major b {
		font-weight: 500;
	}
	.major em {
		font-style: normal;
		font-size: 10px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		opacity: 0.8;
	}
	.major.on {
		color: var(--bone);
	}
	.now {
		position: absolute;
		right: -5px;
		top: calc((1 - var(--t)) * 100%);
		width: 34px;
		height: 0;
		border-top: 2px solid var(--heat);
	}
	.now b {
		position: absolute;
		right: 112px;
		top: -10px;
		font-size: 12px;
		font-weight: 600;
		color: var(--ink);
		background: var(--heat);
		padding: 2px 5px;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.rule-note {
		position: absolute;
		top: calc(100% + 18px);
		right: 0;
		margin: 0;
		font-size: 10px;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: rgba(240, 232, 216, 0.6);
		white-space: nowrap;
	}

	/* ---- captions ---- */
	.captions {
		position: absolute;
		left: var(--gutter);
		right: calc(var(--gutter) + 150px);
		bottom: 9svh;
		color: var(--bone);
	}
	.cap {
		position: absolute;
		left: 0;
		bottom: 0;
		max-width: 720px;
	}
	.cap.open {
		max-width: 1060px;
	}
	.kicker {
		margin: 0 0 18px;
		font-family: var(--mono);
		font-size: 12px;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: rgba(240, 232, 216, 0.78);
	}
	.kicker .scale {
		display: inline-block;
		margin-right: 10px;
		padding: 2px 6px;
		border: 1px solid rgba(240, 232, 216, 0.5);
		color: var(--bone);
	}
	h1 {
		margin: 0;
		font-family: var(--display);
		font-variation-settings: 'wdth' 118;
		font-weight: 560;
		font-size: clamp(42px, 6.4vw, 100px);
		line-height: 0.94;
		letter-spacing: -0.035em;
	}
	.lede {
		margin: 26px 0 0;
		max-width: 460px;
		font-size: 17px;
		line-height: 1.5;
		color: rgba(240, 232, 216, 0.88);
	}
	.cue {
		margin: 28px 0 0;
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgba(240, 232, 216, 0.7);
	}
	h2 {
		margin: 0;
		font-family: var(--display);
		font-variation-settings: 'wdth' 112;
		font-weight: 540;
		font-size: clamp(34px, 4.4vw, 68px);
		line-height: 0.98;
		letter-spacing: -0.03em;
		max-width: 13ch;
	}
	.line {
		margin: 20px 0 0;
		max-width: 400px;
		font-size: 17px;
		line-height: 1.5;
		color: rgba(240, 232, 216, 0.88);
	}
	.src {
		margin: 14px 0 0;
		font-family: var(--mono);
		font-size: 11px;
		color: rgba(240, 232, 216, 0.66);
	}
	.credit {
		position: absolute;
		right: var(--gutter);
		bottom: 14px;
		margin: 0;
		font-family: var(--mono);
		font-size: 10px;
		color: rgba(240, 232, 216, 0.62);
	}
	.credit a {
		color: inherit;
	}

	.still-list {
		display: none;
	}

	@media (max-width: 759px) {
		.rule {
			top: 76px;
			left: var(--gutter);
			right: var(--gutter);
			transform: none;
			width: auto;
			height: 44px;
		}
		.track {
			border-right: 0;
			border-top: 1px solid rgba(240, 232, 216, 0.5);
		}
		.minor {
			top: 0;
			right: auto;
			left: calc(var(--t) * 100%);
			width: 1px;
			height: 6px;
		}
		.major {
			top: 0;
			right: auto;
			left: calc(var(--t) * 100%);
			transform: translateX(-50%);
			padding: 14px 0 0;
			align-items: center;
		}
		.major.first {
			transform: none;
			align-items: flex-start;
		}
		.major.last {
			transform: translateX(-100%);
			align-items: flex-end;
		}
		.major.first::after {
			left: 0;
		}
		.major.last::after {
			left: auto;
			right: 0;
		}
		.major::after {
			top: 0;
			right: auto;
			left: 50%;
			width: 1px;
			height: 10px;
		}
		.major em {
			display: none;
		}
		.now {
			top: -6px;
			right: auto;
			left: calc(var(--t) * 100%);
			width: 0;
			height: 26px;
			border-top: 0;
			border-left: 2px solid var(--heat);
		}
		.now b {
			right: auto;
			left: 6px;
			top: 28px;
		}
		.rule-note {
			display: none;
		}
		.captions {
			right: var(--gutter);
			bottom: calc(76px + 3svh);
		}
		.now.flip b {
			left: auto;
			right: 6px;
		}
		.guides .v1 {
			left: var(--gutter);
		}
		.guides .v2 {
			right: var(--gutter);
		}
		.guides .h1 {
			bottom: 36svh;
		}
		.lede,
		.line {
			font-size: 15.5px;
		}
		.credit {
			left: var(--gutter);
			right: var(--gutter);
			bottom: 38px;
			line-height: 1.4;
		}
	}

	/* ---- reduced motion: no pin, no camera; the scenes in order ---- */
	@media (prefers-reduced-motion: reduce) {
		.stage-sec {
			height: auto;
		}
		.stage {
			position: relative;
			height: 100svh;
		}
		canvas,
		.marks,
		.rule,
		.captions .topic,
		.guides {
			display: none;
		}
		.stills img:not(:first-child) {
			display: none;
		}
		.stills img:first-child {
			opacity: 1 !important;
		}
		.cap.open {
			opacity: 1 !important;
		}
		.still-list {
			display: grid;
			gap: 56px;
			list-style: none;
			margin: 0;
			padding: 72px var(--gutter) 96px;
			color: var(--bone);
		}
		.still-list figure {
			margin: 0;
			display: grid;
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			gap: 28px;
			align-items: end;
		}
		.still-list li:first-child {
			display: none;
		}
		.still-list img {
			width: 100%;
			aspect-ratio: 3 / 2;
			object-fit: cover;
			display: block;
		}
		.still-list figcaption {
			font-size: 17px;
			line-height: 1.5;
			max-width: 420px;
		}
		.still-list .scale {
			display: block;
			font-family: var(--mono);
			font-size: 12px;
			color: var(--heat);
			margin-bottom: 8px;
		}
		.still-list strong {
			font-family: var(--display);
			font-weight: 600;
		}
	}
	@media (prefers-reduced-motion: reduce) and (max-width: 759px) {
		.still-list figure {
			grid-template-columns: 1fr;
		}
	}
</style>
