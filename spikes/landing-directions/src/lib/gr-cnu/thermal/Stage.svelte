<script lang="ts">
	// The stage: a frame pinned to the screen for the length of the five scenes and the closing picture.
	// The scroll drives the script in timeline.ts; the pictures are drawn by stage.ts. Until the first
	// photograph is on the GPU the same photograph stands as an ordinary picture, so the first screen
	// is never empty. If WebGL cannot start or is lost, `onfail` hands the page to the still layout.
	import Lines from './Lines.svelte';
	import { OPENING, REVEAL, SCALE, SCENES, SITE } from './copy.js';
	import { media } from './media.js';
	import { PICS, type Cut } from './scenes.js';
	import { createStage, type Stage } from './stage.js';
	import { END, OPEN, at, onScreen, type Words } from './timeline.js';

	let { onfail }: { onfail: () => void } = $props();

	let root = $state<HTMLElement>();
	let pin = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let drawn = $state(false);
	let words = $state<Words>({ opening: 1, scene: [0, 0, 0, 0, 0], reveal: 0, heat: 0, now: 0 });

	const ALTS = [...SCENES.map((s) => s.alt), REVEAL.alt];

	$effect(() => {
		if (!canvas || !pin || !root) return;
		const el = canvas;
		const box = pin;
		const sec = root;
		let failed = false;
		const fail = () => {
			if (failed) return;
			failed = true;
			onfail();
		};
		const narrow = matchMedia('(max-width: 720px)');
		let stage: Stage | null = null;
		try {
			stage = createStage(el, { maxDpr: narrow.matches ? 1.75 : 2, onFail: fail });
		} catch {
			stage = null;
		}
		if (!stage) {
			fail();
			return;
		}
		const st = stage;

		let cut: Cut = 'd';
		let ca = 1.6;
		const measure = () => {
			st.resize();
			ca = box.clientWidth / Math.max(1, box.clientHeight);
			cut = ca < 0.85 ? 'p' : 'd';
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(box);

		// the opening lens: it wanders over the facade, or follows a mouse over the stage
		const fine = matchMedia('(pointer: fine)');
		let px = -1;
		let py = -1;
		let tx = -1;
		let ty = -1;
		const move = (e: PointerEvent) => {
			if (!fine.matches || e.pointerType !== 'mouse') return;
			const r = box.getBoundingClientRect();
			px = (e.clientX - r.left) / r.width;
			py = (e.clientY - r.top) / r.height;
		};
		const leave = () => {
			px = py = -1;
		};
		box.addEventListener('pointermove', move);
		box.addEventListener('pointerleave', leave);

		let visible = true;
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible) loop();
		});
		io.observe(sec);
		const onVis = () => {
			if (!document.hidden) loop();
		};
		document.addEventListener('visibilitychange', onVis);

		let raf = 0;
		let shown = -1;
		const t0 = performance.now();
		const set = (k: keyof Words, v: number) => {
			if (Math.abs((words[k] as number) - v) > 0.003 || (v === 0 && words[k] !== 0) || (v === 1 && words[k] !== 1)) (words[k] as number) = v;
		};
		const frame = () => {
			raf = 0;
			if (failed || !visible || document.hidden) return;
			const now = (performance.now() - t0) / 1000;
			const h = box.clientHeight || 1;
			const u = Math.min(END, Math.max(0, -sec.getBoundingClientRect().top / h));
			const pics = PICS[cut];
			const p0 = pics[0];
			const c = onScreen(p0, p0.lens!, ca);
			const ready = st.ready(p0);
			const grow = ready && drawn ? Math.min(1, Math.max(0, (now - shownAt) / 1.1)) : 0;
			let wx = c[0] + 0.035 * Math.sin(now * 0.45) * (cut === 'p' ? 0.6 : 1);
			let wy = c[1] + 0.022 * Math.sin(now * 0.31 + 1.3);
			if (px >= 0 && u < OPEN) {
				wx = px;
				wy = py;
			}
			if (tx < 0) {
				tx = wx;
				ty = wy;
			}
			tx += (wx - tx) * 0.12;
			ty += (wy - ty) * 0.12;
			const r0 = (cut === 'p' ? 0.13 : 0.12) * (grow * grow * (3 - 2 * grow));
			const { f, w } = at(u, pics, ca, now, { x: tx, y: ty, r: r0 });
			// this scene and the next; the one after only once this scene is fully open, and the closing
			// picture from the fourth scene on — so the first screen asks for two photographs, not three
			const far = f.k > 0 || f.za > 1 ? f.a + 2 : -1;
			st.want([f.a, f.a + 1, f.b, far, f.a >= 3 ? 5 : -1].filter((n) => n >= 0 && n <= 5), pics);
			st.draw(f, pics);
			if (!drawn && ready) {
				drawn = true;
				shownAt = now;
			}
			set('opening', w.opening);
			set('reveal', w.reveal);
			set('heat', w.heat);
			if (w.now !== shown) {
				shown = w.now;
				words.now = w.now;
			}
			for (let i = 0; i < w.scene.length; i++) {
				const v = w.scene[i];
				if (Math.abs(words.scene[i] - v) > 0.003 || (v === 0 && words.scene[i] !== 0) || (v === 1 && words.scene[i] !== 1)) words.scene[i] = v;
			}
			loop();
		};
		let shownAt = 0;
		function loop() {
			if (!raf) raf = requestAnimationFrame(frame);
		}
		loop();

		return () => {
			cancelAnimationFrame(raf);
			raf = 0;
			ro.disconnect();
			io.disconnect();
			document.removeEventListener('visibilitychange', onVis);
			box.removeEventListener('pointermove', move);
			box.removeEventListener('pointerleave', leave);
			st.dispose();
		};
	});
</script>

<section class="stage" bind:this={root} style:--len={END + 1} aria-label="열로 본 동네">
	<div class="pin" bind:this={pin}>
		<picture class="poster" class:gone={drawn}>
			<source media="(max-aspect-ratio: 17/20)" srcset={media('p/s1.webp')} />
			<img src={media('d/s1.webp')} alt="" width="2720" height="1530" fetchpriority="high" />
		</picture>
		<div class="art" role="img" aria-label={ALTS[words.now]}>
			<canvas bind:this={canvas} aria-hidden="true"></canvas>
		</div>

		<div class="words">
			<div class="block opening" style:opacity={words.opening} style:visibility={words.opening < 0.01 ? 'hidden' : 'visible'}>
				<h1 class="hero"><Lines lines={OPENING.title} /></h1>
				<p class="lead"><Lines lines={OPENING.lead} /></p>
			</div>
			{#each SCENES as s, i (i)}
				<div
					class="block"
					style:opacity={words.scene[i]}
					style:transform="translateY({(1 - words.scene[i]) * 10}px)"
					style:visibility={words.scene[i] < 0.01 ? 'hidden' : 'visible'}
				>
					<h2 class="scene"><Lines lines={s.title} /></h2>
					<p class="line">{s.line}</p>
				</div>
			{/each}
			<div
				class="block reveal"
				style:opacity={words.reveal}
				style:transform="translateY({(1 - words.reveal) * 10}px)"
				style:visibility={words.reveal < 0.01 ? 'hidden' : 'visible'}
			>
				<h2 class="say"><Lines lines={REVEAL.title} /></h2>
				<p class="mark">{SITE.name}</p>
				<p class="house">{SITE.house}</p>
			</div>
		</div>

		<div class="scale" style:opacity={words.heat * 0.95} aria-hidden="true">
			<span>{SCALE.warm}</span>
			<i></i>
			<span>{SCALE.cold}</span>
		</div>
	</div>
</section>

<style>
	.stage {
		position: relative;
		height: calc(var(--len) * 100svh);
		background: var(--ground);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.poster,
	.art,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 62% 50%;
		display: block;
	}
	.poster {
		transition: opacity 400ms ease;
	}
	.poster.gone {
		opacity: 0;
	}
	@media (max-aspect-ratio: 17/20) {
		.poster img {
			object-position: 50% 42%;
		}
	}
	.words {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.block {
		position: absolute;
		left: var(--pad);
		bottom: max(13svh, 96px);
		width: min(31rem, 40vw);
		will-change: opacity, transform;
		text-shadow: 0 1px 18px rgb(0 0 0 / 0.55);
	}
	.hero {
		font-size: var(--fs-hero);
		line-height: 1.28;
	}
	.lead,
	.line {
		margin-top: 18px;
		color: var(--ink-2);
		max-width: 27rem;
	}
	.scene {
		font-size: var(--fs-scene);
	}
	.say {
		font-size: var(--fs-reveal);
	}
	.mark {
		margin-top: 28px;
		font-size: 17px;
		font-weight: var(--fw-mark);
		letter-spacing: -0.01em;
	}
	.house {
		color: var(--ink-3);
		font-size: var(--fs-small);
	}
	.scale {
		position: absolute;
		right: var(--pad);
		top: 50%;
		transform: translateY(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 10px;
		font-size: var(--fs-tiny);
		color: var(--ink-3);
		letter-spacing: 0;
		transition: opacity 200ms linear;
	}
	.scale i {
		display: block;
		width: 3px;
		height: 22svh;
		min-height: 120px;
		background: linear-gradient(0deg, var(--ground), var(--h1) 12%, var(--h2) 45%, var(--h3) 65%, var(--h4) 82%, var(--h5));
	}
	@media (max-width: 720px) {
		.block {
			left: var(--pad);
			right: var(--pad);
			width: auto;
			bottom: max(8svh, 48px);
		}
		.lead,
		.line {
			margin-top: 12px;
		}
		.scale {
			top: 88px;
			transform: none;
			right: var(--pad);
		}
		.scale i {
			height: 72px;
			min-height: 0;
		}
	}
</style>
