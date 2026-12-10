<script lang="ts">
	// The stage: the paper pinned to the screen for the length of the five scenes and the closing
	// picture. The words stand in a column on the paper, the photograph in a plate beside them (above them
	// on a tall screen); at the close the plate opens to the whole screen. The scroll drives the script in
	// timeline.ts; the plate is drawn by stage.ts. Until the first photograph is on the GPU the same
	// photograph stands in the plate as an ordinary picture, so the first screen is never empty. If WebGL
	// cannot start or is lost, `onfail` hands the page to the still layout.
	import Lines from './Lines.svelte';
	import { INDEX, OPENING, REVEAL, SCENES, SITE } from './copy.js';
	import { media } from './media.js';
	import { PICS, type Cut } from './scenes.js';
	import { createStage, type Stage } from './stage.js';
	import { END, at, type Words } from './timeline.js';

	let { onfail }: { onfail: () => void } = $props();

	let root = $state<HTMLElement>();
	let pin = $state<HTMLElement>();
	let plate = $state<HTMLElement>();
	let rev = $state<HTMLElement>();
	// the closing words fade as the stage leaves the screen, gone before they reach the header
	let out = $state(1);
	let canvas = $state<HTMLCanvasElement>();
	let drawn = $state(false);
	let words = $state<Words>({ opening: 1, scene: [0, 0, 0, 0, 0], reveal: 0, now: 0, open: 0 });

	const ALTS = [...SCENES.map((s) => s.alt), REVEAL.alt];
	const PAPER: [number, number, number] = [0xee / 255, 0xeb / 255, 0xe5 / 255];
	const ease = (x: number) => x * x * (3 - 2 * x);

	$effect(() => {
		if (!canvas || !pin || !root || !plate) return;
		const el = canvas;
		const box = pin;
		const sec = root;
		const pl = plate;
		let failed = false;
		// set when this run of the effect is torn down: a late observer or image callback does nothing
		let gone = false;
		const fail = () => {
			if (failed || gone) return;
			failed = true;
			onfail();
		};
		const narrow = matchMedia('(max-width: 720px)');
		let cut: Cut = 'd';
		let stage: Stage | null = null;
		try {
			stage = createStage(el, { maxDpr: narrow.matches ? 1.75 : 2, cut: () => cut, paper: PAPER, onFail: fail });
		} catch {
			stage = null;
		}
		if (!stage) {
			fail();
			return;
		}
		const st = stage;

		// the plate as laid out by the page, and the whole stage under the header it opens to
		let rest: [number, number, number, number] = [0, 0, 1, 1];
		let full: [number, number, number, number] = [0, 0, 1, 1];
		const measure = () => {
			st.resize();
			const b = box.getBoundingClientRect();
			const r = pl.getBoundingClientRect();
			rest = [r.left - b.left, r.top - b.top, r.right - b.left, r.bottom - b.top];
			const head = parseFloat(getComputedStyle(box).getPropertyValue('--head-h')) || 0;
			headH = head;
			full = [0, head, b.width, b.height];
			const next: Cut = r.width * Math.min(devicePixelRatio || 1, 2) > 1150 ? 'd' : 'p';
			if (next !== cut) {
				cut = next;
				// the files of the other size are no longer wanted: ask again on the next frame
				wantedKey = '';
			}
		};
		let wantedKey = '';
		let headH = 0;
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(box);
		ro.observe(pl);

		let visible = true;
		const io = new IntersectionObserver(([e]) => {
			if (gone) return;
			visible = e.isIntersecting;
			if (visible) loop();
		});
		io.observe(sec);
		const onVis = () => {
			if (!gone && !document.hidden) loop();
		};
		document.addEventListener('visibilitychange', onVis);

		let raf = 0;
		let shown = -1;
		let shownAt = 0;
		const t0 = performance.now();
		const near = (a: number, b: number) => Math.abs(a - b) <= 0.003 && !(b === 0 && a !== 0) && !(b === 1 && a !== 1);
		const frame = () => {
			raf = 0;
			if (gone || failed || !visible || document.hidden) return;
			const now = (performance.now() - t0) / 1000;
			const h = box.clientHeight || 1;
			const top = sec.getBoundingClientRect().top;
			const u = Math.min(END, Math.max(0, -top / h));
			// how far the stage has moved up since it let go, against the room the closing words had above them
			const past = Math.max(0, -top - END * h);
			let o2 = 1;
			if (past > 0 && rev) {
				const room = rev.getBoundingClientRect().top + past - headH;
				o2 = 1 - Math.min(1, past / Math.max(1, room));
			}
			if (!near(out, o2)) out = o2;
			// the frost begins to give on its own a moment after the first picture is drawn, and stops early
			const auto = drawn ? ease(Math.min(1, Math.max(0, (now - shownAt - 0.6) / 5))) : 0;
			const { f, w } = at(u, now, auto);
			// this scene and the next, the one after once the passage has begun, and the closing picture
			// from the fourth scene on — the first screen asks for the frost, the bare wall and the map only
			const ids = [f.a, f.b, f.k > 0 ? f.a + 2 : -1, f.a >= 3 ? 5 : -1].filter((n) => n >= 0 && n <= 5);
			if (u > 0.5 || f.k > 0) ids.push(f.a + 1);
			const key = [...new Set(ids)].sort().join(',') + cut;
			if (key !== wantedKey) {
				wantedKey = key;
				st.want([...new Set(ids)]);
			}
			const o = w.open;
			const rect = rest.map((v, i) => v + (full[i] - v) * o) as [number, number, number, number];
			st.draw(f, PICS, rect);
			if (!drawn && st.ready(0) && f.a === 0) {
				drawn = true;
				shownAt = now;
			}
			if (!drawn && st.ready(f.a)) drawn = true;
			if (!near(words.opening, w.opening)) words.opening = w.opening;
			if (!near(words.reveal, w.reveal)) words.reveal = w.reveal;
			if (!near(words.open, w.open)) words.open = w.open;
			if (w.now !== shown) {
				shown = w.now;
				words.now = w.now;
			}
			for (let i = 0; i < w.scene.length; i++) if (!near(words.scene[i], w.scene[i])) words.scene[i] = w.scene[i];
			loop();
		};
		function loop() {
			if (!raf && !gone) raf = requestAnimationFrame(frame);
		}
		loop();

		return () => {
			gone = true;
			cancelAnimationFrame(raf);
			raf = 0;
			ro.disconnect();
			io.disconnect();
			document.removeEventListener('visibilitychange', onVis);
			st.dispose();
		};
	});

	const vis = (v: number) => (v < 0.01 ? 'hidden' : 'visible');
</script>

<section class="stage" bind:this={root} style:--len={END + 1} aria-label="다섯 가지 증상">
	<div class="pin" bind:this={pin}>
		<div class="plate" class:gone={drawn} bind:this={plate}>
			<img
				class="poster"
				src={media('d/s1-frost.webp')}
				srcset="{media('p/s1-frost.webp')} 1440w, {media('d/s1-frost.webp')} 2048w"
				sizes="(max-aspect-ratio: 17/20) 100vw, 60vw"
				alt=""
				width="2048"
				height="1536"
				fetchpriority="high"
			/>
		</div>
		<div class="art" class:on={drawn} role="img" aria-label={ALTS[words.now]}>
			<canvas bind:this={canvas} aria-hidden="true"></canvas>
		</div>

		<div class="col">
			<ol class="names" aria-hidden="true" style:opacity={1 - Math.max(words.opening, words.open)}>
				{#each INDEX as s, i (s.name)}
					<li class:now={words.now === i}>{s.name}</li>
				{/each}
			</ol>
			<div class="block opening" style:opacity={words.opening} style:visibility={vis(words.opening)}>
				<h1 class="hero"><Lines lines={OPENING.title} /></h1>
				<p class="lead">{OPENING.lead}</p>
			</div>
			{#each SCENES as s, i (i)}
				<div
					class="block"
					style:opacity={words.scene[i]}
					style:transform="translateY({(1 - words.scene[i]) * 10}px)"
					style:visibility={vis(words.scene[i])}
				>
					<h2 class="scene"><Lines lines={s.title} /></h2>
					<p class="line">{s.line}</p>
				</div>
			{/each}
		</div>

		<div class="shade" style:opacity={words.reveal} aria-hidden="true"></div>
		<div
			class="reveal"
			bind:this={rev}
			style:opacity={words.reveal * out}
			style:transform="translateY({(1 - words.reveal) * 10}px)"
			style:visibility={vis(words.reveal * out)}
		>
			<h2 class="say"><Lines lines={REVEAL.title} /></h2>
			<p class="mark">{SITE.name}</p>
			<p class="house">{SITE.house}</p>
		</div>
	</div>
</section>

<style>
	.stage {
		position: relative;
		height: calc(var(--len) * 100svh);
		background: var(--paper);
		--col: clamp(300px, 31vw, 470px);
		--gap: clamp(32px, 4vw, 64px);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.plate {
		position: absolute;
		top: calc(var(--head-h) + clamp(16px, 2.6svh, 28px));
		bottom: clamp(20px, 4svh, 40px);
		right: var(--pad);
		left: calc(var(--pad) + var(--col) + var(--gap));
		overflow: hidden;
		background: var(--paper-2);
	}
	.plate.gone .poster {
		visibility: hidden;
	}
	.poster {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 52%;
		display: block;
	}
	.art,
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.art {
		opacity: 0;
		transition: opacity 300ms ease;
		pointer-events: none;
	}
	.art.on {
		opacity: 1;
	}
	.col {
		position: absolute;
		left: var(--pad);
		width: var(--col);
		top: calc(var(--head-h) + clamp(16px, 2.6svh, 28px));
		bottom: clamp(20px, 4svh, 40px);
		pointer-events: none;
	}
	.names {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		font-size: var(--fs-small);
		color: var(--ink-3);
		transition: opacity 200ms linear;
	}
	.names li {
		transition: color 240ms ease;
	}
	.names li.now {
		color: var(--accent);
		font-weight: var(--fw-ui);
	}
	.block {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		will-change: opacity, transform;
	}
	.hero {
		font-size: var(--fs-hero);
		line-height: 1.28;
	}
	.lead,
	.line {
		margin-top: 20px;
		color: var(--ink-2);
		max-width: 26rem;
	}
	.scene {
		font-size: var(--fs-scene);
	}
	.shade {
		position: absolute;
		inset: var(--head-h) 0 0 0;
		/* the closing words stand in the pale morning sky: a thin veil of the paper keeps them clear */
		background: linear-gradient(180deg, rgb(238 235 229 / 0.6), rgb(238 235 229 / 0.3) 30%, rgb(238 235 229 / 0) 48%);
		pointer-events: none;
	}
	.reveal {
		position: absolute;
		left: var(--pad);
		top: calc(var(--head-h) + clamp(28px, 5svh, 56px));
		width: min(40rem, 80vw);
		color: var(--ink);
		pointer-events: none;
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
		color: var(--ink-2);
		font-size: var(--fs-small);
	}

	@media (min-aspect-ratio: 17/20) {
		.reveal {
			left: auto;
			right: var(--pad);
			width: auto;
		}
		.shade {
			background: linear-gradient(200deg, rgb(238 235 229 / 0.6), rgb(238 235 229 / 0.3) 28%, rgb(238 235 229 / 0) 46%);
		}
	}
	/* a tall screen: the plate across the top, the words on the paper below it */
	@media (max-aspect-ratio: 17/20) {
		.plate {
			top: var(--head-h);
			left: 0;
			right: 0;
			bottom: auto;
			height: 57svh;
		}
		.poster {
			object-position: 56% 50%;
		}
		.col {
			top: calc(var(--head-h) + 57svh + 22px);
			bottom: auto;
			left: var(--pad);
			right: var(--pad);
			width: auto;
		}
		.names {
			display: none;
		}
		.block {
			top: 0;
			bottom: auto;
		}
		.lead,
		.line {
			margin-top: 14px;
		}
		.reveal {
			right: var(--pad);
			width: auto;
			top: calc(var(--head-h) + 28px);
		}
	}
	/* a small tall screen: a shorter plate, so two lines of title and two of words still fit below it */
	@media (max-aspect-ratio: 17/20) and (max-height: 600px) {
		.plate {
			height: 44svh;
		}
		.col {
			top: calc(var(--head-h) + 44svh + 14px);
		}
		.lead,
		.line {
			margin-top: 10px;
		}
	}
	/* a short wide screen: the same two columns, smaller */
	@media (max-height: 520px) and (orientation: landscape) {
		.stage {
			--col: clamp(240px, 36vw, 360px);
			--gap: 24px;
		}
		.plate,
		.col {
			top: calc(var(--head-h) + 10px);
			bottom: 12px;
		}
		.names {
			display: none;
		}
		.lead,
		.line {
			margin-top: 10px;
			line-height: 1.55;
		}
		.reveal {
			top: calc(var(--head-h) + 14px);
		}
		/* the closing line in two lines here, the name and its house on one: more would run down into
		   the roofs */
		.reveal .mark,
		.reveal .house {
			display: inline-block;
			vertical-align: baseline;
		}
		.reveal .mark {
			margin-right: 12px;
			font-size: 15px;
		}
		.reveal :global(.for-d) {
			display: inline;
		}
		.reveal :global(.for-p) {
			display: none;
		}
		.shade {
			background: linear-gradient(200deg, rgb(238 235 229 / 0.82), rgb(238 235 229 / 0.5) 34%, rgb(238 235 229 / 0) 60%);
		}
		.mark {
			margin-top: 12px;
		}
	}
</style>
