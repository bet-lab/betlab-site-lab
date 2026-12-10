<script lang="ts">
	// 고정 무대. 판(빈 상자)들이 점의 자리를 정하고, 엔진은 그 상자에 점을 그린다.
	// 스크롤이 장면을 고르고(timeline.ts), 장면 안의 움직임은 시간이 돌린다.
	// WebGL을 만들지 못하거나 구름을 읽지 못하면 onfail을 불러 정지 구성으로 넘긴다.
	import { onMount } from 'svelte';
	import Lines from './Lines.svelte';
	import { opening, reveal, scenes, site } from './copy.js';
	import { SCENE_FILES, gatherCloud, load, type Cloud, type Device } from './clouds.js';
	import { media } from './media.js';
	import { COUNT, END, HOLD, heatFor, revealBeats, starts, stateAt, textOpacity } from './timeline.js';
	import type { Engine, Rect } from './engine.js';

	let { onfail }: { onfail: () => void } = $props();

	// an upright narrow screen; a phone on its side keeps the wide layout (picture beside the words)
	const PHONE = '(max-width: 759px) and (max-aspect-ratio: 1/1)';
	const COLORS = { paper: '#e8ebee', ink: '#1c1a17', hot: '#c5481f' };

	let track: HTMLElement | undefined = $state();
	let stage: HTMLElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let wide: HTMLElement | undefined = $state();
	let frame: HTMLElement | undefined = $state();
	let isles: HTMLElement[] = $state([]);
	let drawn = $state(false);

	const allScenes = [opening, ...scenes];

	function rectOf(el: HTMLElement, base: DOMRect, aspect: number): Rect {
		const r = el.getBoundingClientRect();
		// 판 안에 구름의 비율대로(contain)
		let w = r.width;
		let h = w / aspect;
		if (h > r.height) {
			h = r.height;
			w = h * aspect;
		}
		return { x: r.left - base.left + (r.width - w) / 2, y: r.top - base.top + (r.height - h) / 2, w, h };
	}

	function toRect(el: HTMLElement, base: DOMRect): Rect {
		const r = el.getBoundingClientRect();
		return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
	}

	/** 드러냄의 글 상자로 고리의 빈칸을 정한다 */
	function holeFor(base: DOMRect) {
		const el = isles[COUNT - 1];
		const r = el.getBoundingClientRect();
		// 글이 투명해도 상자의 자리는 같다
		const cx = (r.left - base.left + r.width / 2) / base.width;
		const cy = (r.top - base.top + r.height / 2) / base.height;
		return { x: cx, y: cy, rx: (r.width / 2 + 70) / base.width, ry: (r.height / 2 + 64) / base.height };
	}

	/** 키보드로 드러냄의 문에 닿으면 그 문이 보이는 자리로 간다 */
	function toReveal() {
		if (!track) return;
		const top = track.getBoundingClientRect().top + window.scrollY;
		const p = starts[COUNT - 1] + HOLD[COUNT - 1] * 0.7;
		// in the stage's own unit (100svh), not innerHeight: on a phone the two differ while the address bar shows
		window.scrollTo({ top: top + p * (stage?.clientHeight || window.innerHeight), behavior: 'instant' as ScrollBehavior });
	}

	onMount(() => {
		if (!canvas || !stage || !track || !wide || !frame) return;
		let engine: Engine | null = null;
		let raf = 0;
		let disposed = false;
		let visible = true;
		let device: Device = window.matchMedia(PHONE).matches ? 'm' : 'd';
		let clouds: (Cloud | null)[] = new Array(COUNT).fill(null);
		let controller = new AbortController();
		let mouse = [0.5, 0.5];
		let t0 = performance.now();
		const phoneQuery = window.matchMedia(PHONE);

		const fail = () => {
			if (disposed) return;
			onfail();
		};

		// 첫 화면에는 동네의 점만 받는다 — 나머지 장면은 보는 사람이 움직이기 시작하면 받는다
		let woken = false;
		let wake = () => {};
		const intent = new Promise<void>((res) => {
			wake = () => {
				if (woken) return;
				woken = true;
				res();
				for (const t of WAKE) window.removeEventListener(t, wake);
			};
		});
		const WAKE = ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown', 'pointermove'] as const;
		for (const t of WAKE) window.addEventListener(t, wake, { passive: true });
		if (window.scrollY > 0) wake();

		async function loadAll(dev: Device) {
			controller.abort();
			controller = new AbortController();
			const signal = controller.signal;
			clouds = new Array(COUNT).fill(null);
			engine?.setClouds(clouds);
			try {
				for (let k = 0; k < SCENE_FILES.length; k++) {
					const c = await load(SCENE_FILES[k], dev, signal);
					if (signal.aborted || disposed) return;
					clouds[k] = c;
					if (k === 0) {
						clouds[COUNT - 1] = makeGather();
						engine?.setClouds(clouds);
						await intent;
						if (signal.aborted || disposed) return;
					}
				}
				engine?.setClouds(clouds);
			} catch (err) {
				if ((err as Error).name === 'AbortError' || signal.aborted) return;
				fail();
			}
		}

		function makeGather() {
			const base = canvas!.getBoundingClientRect();
			const n = clouds[0]?.n ?? 0;
			return gatherCloud(n, base.width / Math.max(1, base.height), holeFor(base));
		}

		import('./engine.js')
			.then(({ Engine }) => {
				if (disposed) return;
				try {
					engine = new Engine(canvas!, COLORS);
				} catch {
					fail();
					return;
				}
				canvas!.addEventListener('webglcontextlost', (e) => {
					e.preventDefault();
					fail();
				});
				resize();
				engine.setClouds(clouds);
				loadAll(device);
				loop();
			})
			.catch(fail);

		function resize() {
			if (!engine || !canvas) return;
			const r = canvas.getBoundingClientRect();
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			engine.resize(Math.max(1, r.width), Math.max(1, r.height), dpr);
			if (clouds[0]) {
				clouds[COUNT - 1] = makeGather();
				engine.setClouds(clouds);
			}
		}

		function progress() {
			const top = track!.getBoundingClientRect().top;
			return Math.max(0, -top / (stage!.clientHeight || window.innerHeight));
		}

		function loop() {
			raf = requestAnimationFrame(loop);
			if (!engine || !visible) return;
			const p = progress();
			const s = stateAt(p);
			const base = canvas!.getBoundingClientRect();
			const time = (performance.now() - t0) / 1000;
			const rect = (k: number): Rect => {
				const c = clouds[k];
				if (k === COUNT - 1) return { x: 0, y: 0, w: base.width, h: base.height };
				return rectOf(k === 0 ? wide! : frame!, base, c?.aspect ?? 1.333);
			};
			const phone = device === 'm';
			const drift = [Math.sin(time * 0.31) * 5, Math.cos(time * 0.23) * 3];
			const par: [number, number] = phone
				? [drift[0] * 0.7, drift[1] * 0.7]
				: [(mouse[0] - 0.5) * 22 + drift[0], (mouse[1] - 0.5) * 14 + drift[1]];
			// 글 상자와 글 짙기
			let quiet: Rect | null = null;
			for (let k = 0; k < COUNT; k++) {
				const el = isles[k];
				if (!el) continue;
				const o = textOpacity(k, p);
				el.style.opacity = String(o);
				el.style.visibility = o > 0.01 || k === COUNT - 1 ? 'visible' : 'hidden';
				if (o > 0.01 && k < COUNT - 1) quiet = toRect(el, base);
			}
			const beats = revealBeats(p);
			const rv = isles[COUNT - 1];
			if (rv) {
				rv.style.setProperty('--title', String(beats.title));
				rv.style.setProperty('--about', String(beats.about));
			}
			const act = s.a === s.b ? Math.min(1, s.hold * 4) : 1;
			const ok = engine.frame({
				a: s.a,
				b: s.b,
				mix: s.mix,
				rectA: rect(s.a),
				rectB: rect(s.b),
				heatA: heatFor(s.a, s.hold),
				heatB: heatFor(s.b, 0),
				act: s.a === 0 || s.a === COUNT - 1 ? 0 : act,
				recede: beats.recede,
				par,
				size: phone ? 1.9 : 2.5,
				time,
				quiet
			});
			if (ok && !drawn) drawn = true;
		}

		const onResize = () => resize();
		const onMouse = (e: PointerEvent) => {
			mouse = [e.clientX / window.innerWidth, e.clientY / window.innerHeight];
		};
		const onDevice = () => {
			const next: Device = phoneQuery.matches ? 'm' : 'd';
			if (next === device) return;
			device = next;
			drawn = false;
			loadAll(device);
		};
		const onVis = () => {
			visible = !document.hidden && inView;
		};
		let inView = true;
		const io = new IntersectionObserver(([entry]) => {
			inView = entry.isIntersecting;
			visible = !document.hidden && inView;
		});
		io.observe(track);
		const ro = new ResizeObserver(onResize);
		ro.observe(stage);
		window.addEventListener('pointermove', onMouse, { passive: true });
		phoneQuery.addEventListener('change', onDevice);
		document.addEventListener('visibilitychange', onVis);

		return () => {
			disposed = true;
			for (const t of WAKE) window.removeEventListener(t, wake);
			controller.abort();
			cancelAnimationFrame(raf);
			io.disconnect();
			ro.disconnect();
			window.removeEventListener('pointermove', onMouse);
			phoneQuery.removeEventListener('change', onDevice);
			document.removeEventListener('visibilitychange', onVis);
			engine?.dispose();
			engine = null;
		};
	});
</script>

<section class="track" bind:this={track} style:--len={END + 1} aria-label="낡은 도시의 다섯 가지 문제">
	<div class="stage" bind:this={stage}>
		<canvas bind:this={canvas} class:on={drawn} aria-hidden="true"></canvas>
		<div class="wide" bind:this={wide} aria-hidden="true">
			<picture class="poster" class:off={drawn}>
				<source media={PHONE} srcset={media('poster/town-m.webp')} />
				<img src={media('poster/town-d.webp')} alt="" fetchpriority="high" />
			</picture>
		</div>
		<div class="frame" bind:this={frame} aria-hidden="true"></div>

		{#each allScenes as scene, k (scene.id)}
			<div class="isle" class:first={k === 0} bind:this={isles[k]} style:opacity={k === 0 ? 1 : 0}>
				{#if k === 0}
					<h1 class="hero"><Lines lines={scene.title} /></h1>
				{:else}
					<h2 class="scene"><Lines lines={scene.title} /></h2>
				{/if}
				<p class="text">{scene.text}</p>
			</div>
		{/each}

		<div class="isle reveal" bind:this={isles[COUNT - 1]} style:opacity="0" onfocusin={toReveal}>
			<h2 class="say"><Lines lines={reveal.title} /></h2>
			<p class="name">
				<span class="n">{site.name}</span>
				<span class="b">{site.belongs}</span>
			</p>
			<div class="about">
				{#each reveal.about as para, i (i)}<p>{para}</p>{/each}
				<a class="door" href={reveal.door.href}>{reveal.door.label}</a>
			</div>
		</div>
	</div>
</section>

<style>
	.track {
		position: relative;
		height: calc(var(--len) * 100svh);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		background: var(--paper);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.35s ease;
	}
	canvas.on {
		opacity: 1;
	}

	/* 판: 데스크톱 — 동네는 화면 폭 그대로(아래가 조금 잘림), 장면은 오른쪽 4:3 */
	.wide {
		position: absolute;
		left: 0;
		width: 100%;
		aspect-ratio: 16 / 9;
		bottom: -4vw;
	}
	.frame {
		--frame-w: min(58vw, calc((100svh - var(--head) - 64px) * 4 / 3));
		position: absolute;
		right: 4vw;
		width: var(--frame-w);
		height: calc(var(--frame-w) * 3 / 4);
		top: calc(var(--head) + (100svh - var(--head) - var(--frame-w) * 3 / 4) / 2);
	}
	.poster {
		position: absolute;
		inset: 0;
		transition: opacity 0.35s ease;
	}
	.poster.off {
		opacity: 0;
	}
	.poster img {
		display: block;
		width: 100%;
		height: 100%;
	}

	.isle {
		position: absolute;
		left: 6vw;
		width: min(30vw, 440px);
		top: 50%;
		transform: translateY(-50%);
		color: var(--ink);
		will-change: opacity;
	}
	.isle.first {
		top: calc(var(--head) + 6.5svh);
		transform: none;
		width: min(44vw, 640px);
	}
	.hero {
		margin: 0;
		font-size: var(--fs-hero);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.3;
	}
	.scene {
		margin: 0;
		font-size: var(--fs-scene);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.34;
	}
	.text {
		margin: 20px 0 0;
		font-size: var(--fs-body);
		line-height: 1.7;
		color: var(--ink-2);
		max-width: 30em;
		text-wrap: pretty;
	}
	.first .text {
		max-width: 27em;
	}

	/* 드러냄: 화면 가운데, 점의 고리 안 */
	.reveal {
		left: 50%;
		top: 50%;
		width: min(620px, 84vw);
		transform: translate(-50%, -50%);
		text-align: center;
	}
	.say {
		margin: 0;
		font-size: var(--fs-reveal);
		font-weight: var(--fw-head);
		letter-spacing: var(--ls-head);
		line-height: 1.32;
		opacity: var(--title, 0);
		transform: translateY(calc((1 - var(--title, 0)) * 10px));
	}
	.name {
		margin: 26px 0 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		opacity: var(--title, 0);
	}
	.name .n {
		font-size: 17px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.name .b {
		font-size: var(--fs-small);
		color: var(--ink-2);
	}
	.about {
		margin-top: 34px;
		opacity: var(--about, 0);
		transform: translateY(calc((1 - var(--about, 0)) * 10px));
	}
	.about p {
		margin: 0 auto 10px;
		max-width: 34em;
		font-size: var(--fs-body);
		line-height: 1.7;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.door {
		display: inline-flex;
		align-items: center;
		min-height: 46px;
		margin-top: 18px;
		padding: 0 24px;
		border: 1px solid var(--ink);
		color: var(--ink);
		font-size: var(--fs-menu);
		font-weight: var(--fw-item);
		text-decoration: none;
		background: var(--paper);
		transition:
			background-color 0.2s ease,
			color 0.2s ease;
	}
	.door:hover {
		background: var(--ink);
		color: var(--paper);
	}

	/* a small phone on its side (with the browser's bars): the scene's line under the title folds out of
	   sight — the title alone must fit the screen — but is still read aloud */
	@media (max-height: 340px) and (min-aspect-ratio: 1/1) {
		.isle:not(.reveal) .text {
			position: absolute;
			width: 1px;
			height: 1px;
			margin: 0;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
	@media (max-width: 759px) and (max-aspect-ratio: 1/1) {
		.wide,
		.frame {
			--frame-w: min(calc(100vw - 32px), max(140px, calc((100svh - var(--head) - 250px) * 0.8)));
			left: 50%;
			right: auto;
			bottom: auto;
			transform: translateX(-50%);
			width: var(--frame-w);
			height: calc(var(--frame-w) * 1.25);
			aspect-ratio: auto;
			top: calc(var(--head) + 10px);
		}
		.isle,
		.isle.first {
			left: 20px;
			right: 20px;
			width: auto;
			top: calc(var(--head) + 10px + min(calc(100vw - 32px), max(140px, calc((100svh - var(--head) - 250px) * 0.8))) * 1.25 + 22px);
			transform: none;
		}
		.text {
			margin-top: 12px;
		}
		.reveal {
			left: 20px;
			right: 20px;
			width: auto;
			top: 50%;
			transform: translateY(-50%);
		}
		.name {
			margin-top: 20px;
		}
		.about {
			margin-top: 24px;
		}
	}
</style>
