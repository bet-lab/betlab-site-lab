<script lang="ts">
	// The pinned stage: one object, one fixed camera. The first scene is the object fully lit; as the
	// page scrolls the light goes out and travels through the object again, slowly, one part of the
	// work at a time.
	import { BEATS, FRAME_COUNT, MEDIA, PLATE, type Orientation } from './media.js';
	import { EMAIL, PHASES } from './content.js';
	import { Sequence } from './sequence.js';
	import { createShimmer, type Shimmer } from './shimmer.js';

	const LEAD = 0.3; // screens of scroll in which the first scene clears and the light goes out
	const TAIL = 0.25; // screens at the end in which the sharp still returns

	let track = $state<HTMLElement>();
	let pin = $state<HTMLElement>();
	let plate = $state<HTMLElement>();
	let hero = $state<HTMLElement>();
	let seqCanvas = $state<HTMLCanvasElement>();
	let glCanvas = $state<HTMLCanvasElement>();
	let phaseEls = $state<HTMLElement[]>([]);
	let glOn = $state(false);

	const smooth = (t: number) => {
		const x = Math.max(0, Math.min(1, t));
		return x * x * (3 - 2 * x);
	};

	$effect(() => {
		const trackEl = track;
		const pinEl = pin;
		const plateEl = plate;
		const heroEl = hero;
		const seqEl = seqCanvas;
		const glEl = glCanvas;
		if (!trackEl || !pinEl || !plateEl || !heroEl || !seqEl || !glEl) return;

		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		if (reduce.matches) return;

		const portrait = window.matchMedia('(orientation: portrait)');
		const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
		const born = performance.now();

		let orientation: Orientation = portrait.matches ? 'portrait' : 'landscape';
		let sequence: Sequence | null = null;
		let shimmer: Shimmer | null = null;
		let shimmerStill: HTMLImageElement | null = null;
		let framesReady = false;
		let visible = true;
		let raf = 0;
		let idle = 0;
		let frameNow = 0;
		let frameTarget = 0;
		let seqShown = -1;
		const drift = { x: 0, y: 0, tx: 0, ty: 0 };

		const buildSequence = () => {
			sequence?.dispose();
			framesReady = false;
			seqShown = -1;
			seqEl.width = PLATE[orientation].w;
			seqEl.height = PLATE[orientation].h;
			const made = new Sequence(seqEl, orientation);
			sequence = made;
			made.load(() => {
				framesReady = true;
				kick();
			});
		};

		const buildShimmer = () => {
			shimmer?.dispose();
			shimmer = null;
			glOn = false;
			if (orientation !== 'landscape') return;
			const cssWidth = plateEl.getBoundingClientRect().width;
			const wide = cssWidth * Math.min(window.devicePixelRatio || 1, 2) > 2100;
			const still = new Image();
			shimmerStill = still;
			still.decoding = 'async';
			still.src = `${MEDIA}/${wide ? 'hero-l-2864' : 'hero-l-1912'}.webp`;
			still.decode().then(
				() => {
					if (shimmerStill !== still || orientation !== 'landscape') return;
					glEl.width = still.naturalWidth;
					glEl.height = still.naturalHeight;
					shimmer = createShimmer(glEl, still, `${MEDIA}/shimmer-l.mp4`, () => {
						// Let the opening sweep of light finish on the still before the live surface takes over.
						const wait = Math.max(0, 2300 - (performance.now() - born));
						window.setTimeout(() => {
							if (shimmerStill === still) glOn = true;
						}, wait);
					});
					kick();
				},
				() => {}
			);
		};

		const measure = () => {
			const view = pinEl.offsetHeight || window.innerHeight;
			const span = Math.max(0.001, (trackEl.offsetHeight - view) / view);
			const s = Math.max(0, Math.min(span, -trackEl.getBoundingClientRect().top / view));
			return { s, span };
		};

		const apply = () => {
			const { s, span } = measure();
			const part = Math.max(0.2, (span - LEAD - TAIL) / 3);
			const beats = BEATS[orientation];

			// First scene clears; the frame sequence (starting dark) takes over; at the very end it lets go.
			const out = smooth(s / LEAD);
			heroEl.style.opacity = String(1 - out);
			heroEl.style.transform = `translate3d(0, ${(-28 * out).toFixed(2)}px, 0)`;
			heroEl.style.visibility = out >= 1 ? 'hidden' : 'visible';

			const release = smooth((s - (span - TAIL + 0.03)) / (TAIL - 0.05));
			const seqAlpha = framesReady ? smooth((s - 0.03) / (LEAD - 0.06)) * (1 - release) : 0;
			if (Math.abs(seqAlpha - seqShown) > 0.002) {
				seqShown = seqAlpha;
				seqEl.style.opacity = seqAlpha.toFixed(3);
			}

			const t = (s - LEAD) / part;
			const i = Math.max(0, Math.min(2, Math.floor(t)));
			const within = Math.max(0, Math.min(1, t - i));
			frameTarget = beats[i] + (beats[i + 1] - beats[i]) * within;

			phaseEls.forEach((el, index) => {
				if (!el) return;
				const start = LEAD + index * part;
				const enter = smooth((s - start) / 0.14);
				const leave = index === 2 ? 0 : smooth((s - (start + part - 0.16)) / 0.14);
				const alpha = enter * (1 - leave);
				el.style.opacity = alpha.toFixed(3);
				el.style.transform = `translate3d(0, ${((1 - enter) * 16 - leave * 12).toFixed(2)}px, 0)`;
				el.style.visibility = alpha <= 0.001 ? 'hidden' : 'visible';
			});

			shimmer?.run(visible && seqAlpha < 0.995);
		};

		const tick = () => {
			raf = 0;
			if (!visible) return;
			apply();
			frameNow += (frameTarget - frameNow) * 0.22;
			if (Math.abs(frameTarget - frameNow) < 0.01) frameNow = frameTarget;
			if (seqShown > 0.001) sequence?.draw(Math.min(FRAME_COUNT - 1, frameNow));

			drift.x += (drift.tx - drift.x) * 0.07;
			drift.y += (drift.ty - drift.y) * 0.07;
			plateEl.style.transform = `translate3d(${drift.x.toFixed(2)}px, ${drift.y.toFixed(2)}px, 0)`;

			const moving =
				Math.abs(frameTarget - frameNow) > 0.005 ||
				Math.abs(drift.tx - drift.x) > 0.05 ||
				Math.abs(drift.ty - drift.y) > 0.05;
			// Keep a slow heartbeat while the stage is on screen so late frames get drawn.
			if (moving) raf = requestAnimationFrame(tick);
			else {
				window.clearTimeout(idle);
				idle = window.setTimeout(kick, 240);
			}
		};
		const kick = () => {
			if (!raf && visible) raf = requestAnimationFrame(tick);
		};

		const onPointer = (event: PointerEvent) => {
			if (!fine.matches || event.pointerType !== 'mouse') return;
			const rect = plateEl.getBoundingClientRect();
			const x = (event.clientX - rect.left) / rect.width;
			const y = (event.clientY - rect.top) / rect.height;
			shimmer?.point(x, y, true);
			const view = pinEl.getBoundingClientRect();
			drift.tx = -((event.clientX - view.left) / view.width - 0.5) * 18;
			drift.ty = -((event.clientY - view.top) / view.height - 0.5) * 10;
			kick();
		};
		const onLeave = () => {
			shimmer?.point(0.5, 0.7, false);
			drift.tx = 0;
			drift.ty = 0;
			kick();
		};
		const onOrientation = () => {
			orientation = portrait.matches ? 'portrait' : 'landscape';
			buildSequence();
			buildShimmer();
			kick();
		};
		const onVisibility = () => {
			visible = !document.hidden && onScreen;
			if (visible) kick();
			else shimmer?.run(false);
		};

		let onScreen = true;
		const watcher = new IntersectionObserver(
			(entries) => {
				onScreen = entries[entries.length - 1].isIntersecting;
				onVisibility();
			},
			{ rootMargin: '10% 0px' }
		);
		watcher.observe(trackEl);

		// The first scene's own pictures come first; frames and the live surface follow.
		const start = window.setTimeout(() => {
			buildSequence();
			buildShimmer();
		}, 350);

		window.addEventListener('scroll', kick, { passive: true });
		window.addEventListener('resize', kick);
		document.addEventListener('visibilitychange', onVisibility);
		portrait.addEventListener('change', onOrientation);
		pinEl.addEventListener('pointermove', onPointer);
		pinEl.addEventListener('pointerleave', onLeave);
		kick();

		return () => {
			window.clearTimeout(start);
			window.clearTimeout(idle);
			if (raf) cancelAnimationFrame(raf);
			watcher.disconnect();
			window.removeEventListener('scroll', kick);
			window.removeEventListener('resize', kick);
			document.removeEventListener('visibilitychange', onVisibility);
			portrait.removeEventListener('change', onOrientation);
			pinEl.removeEventListener('pointermove', onPointer);
			pinEl.removeEventListener('pointerleave', onLeave);
			sequence?.dispose();
			shimmer?.dispose();
			shimmerStill = null;
		};
	});
</script>

<section class="stage" id="top" bind:this={track}>
	<div class="pin" bind:this={pin}>
		<div class="view">
			<div class="plate" bind:this={plate}>
				<picture>
					<source media="(orientation: portrait)" srcset={`${MEDIA}/dark-p-1080.webp`} />
					<img
						class="layer"
						src={`${MEDIA}/dark-l-1912.webp`}
						alt=""
						fetchpriority="high"
						decoding="async"
					/>
				</picture>
				<picture>
					<source
						media="(orientation: portrait)"
						srcset={`${MEDIA}/hero-p-1080.webp 1080w, ${MEDIA}/hero-p-1440.webp 1440w`}
						sizes="max(100vw, 57vh)"
					/>
					<img
						class="layer lit"
						src={`${MEDIA}/hero-l-1912.webp`}
						srcset={`${MEDIA}/hero-l-1912.webp 1912w, ${MEDIA}/hero-l-2864.webp 2864w`}
						sizes="max(100vw, 177vh)"
						alt="A bar of optical glass lying in a dark studio. One end is rough cast glass full of bubbles; along its length it becomes cut and polished; the other end is seated in a machined metal collar. A thin beam of white light enters the rough end and leaves the collar as a spectrum across the floor."
						fetchpriority="high"
						decoding="async"
					/>
				</picture>
				<canvas class="layer gl" class:on={glOn} bind:this={glCanvas} aria-hidden="true"></canvas>
				<canvas class="layer seq" bind:this={seqCanvas} aria-hidden="true"></canvas>
			</div>
			<div class="shade"></div>

			<div class="hero" bind:this={hero}>
				<h1>
					<span class="a" data-fade>From an open <br />question</span>
					<span class="b" data-fade>to a running <br />system.</span>
				</h1>
				<p class="lead" data-fade>Your problem, turned into results that work in the field.</p>
				<p class="rest" data-fade>From research to software, in the form you need.</p>
				<div class="actions" data-fade>
					<a class="primary" href={`mailto:${EMAIL}`}>Tell us the problem</a>
					<a class="quiet" href="#products">See the products</a>
				</div>
			</div>
		</div>

		<ol class="phases">
			{#each PHASES as phase, index (phase.id)}
				<li class={phase.id} bind:this={phaseEls[index]}>
					<h2 data-fade>{phase.title}</h2>
					<p data-fade>{phase.body}</p>
				</li>
			{/each}
		</ol>
	</div>
</section>

<style>
	.stage {
		position: relative;
		height: 390vh;
		height: 390svh;
		background: var(--ink);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
		container-type: size;

		/* The plate: one picture, cover-fitted, slightly oversized so it can drift with the pointer. */
		--ar: 1.76384;
		--ax: 0.5;
		--ay: 0.78;
		--over: 1.03;
		--pw: calc(max(100cqw, 100cqh * var(--ar)) * var(--over));
		--ph: calc(var(--pw) / var(--ar));
		--px: calc((100cqw - var(--pw)) * var(--ax));
		--py: calc((100cqh - var(--ph)) * var(--ay));
		/* Where the object sits on the plate. */
		--obj-left: calc(var(--px) + var(--pw) * 0.2);
		--obj-right: calc(100cqw - var(--px) - var(--pw) * 0.8);
		--obj-top: calc(var(--py) + var(--ph) * 0.62);
		--gutter: max(24px, 4cqw);
	}
	.view {
		position: absolute;
		inset: 0;
	}
	.plate {
		position: absolute;
		left: var(--px);
		top: var(--py);
		width: var(--pw);
		height: var(--ph);
		will-change: transform;
	}
	.layer {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}
	.lit {
		-webkit-mask-image: linear-gradient(90deg, #000 0 45.45%, transparent 54.55%);
		mask-image: linear-gradient(90deg, #000 0 45.45%, transparent 54.55%);
		-webkit-mask-size: 220% 100%;
		mask-size: 220% 100%;
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
		animation: sweep-x 1.7s cubic-bezier(0.5, 0, 0.3, 1) 0.45s both;
	}
	@keyframes sweep-x {
		from {
			-webkit-mask-position: 100% 0;
			mask-position: 100% 0;
		}
		to {
			-webkit-mask-position: 0 0;
			mask-position: 0 0;
		}
	}
	@keyframes sweep-y {
		from {
			-webkit-mask-position: 0 100%;
			mask-position: 0 100%;
		}
		to {
			-webkit-mask-position: 0 0;
			mask-position: 0 0;
		}
	}
	.gl {
		opacity: 0;
		transition: opacity 0.9s ease;
	}
	.gl.on {
		opacity: 1;
	}
	.seq {
		opacity: 0;
	}
	.shade {
		position: absolute;
		inset: auto 0 0 0;
		height: 20cqh;
		background: linear-gradient(rgb(17 18 27 / 0), var(--ink));
		pointer-events: none;
	}

	/* First scene — the sentence stands on the object: its beginning over the rough end, its end over the collar. */
	.hero {
		position: absolute;
		left: var(--obj-left);
		right: var(--obj-right);
		bottom: calc(100cqh - var(--obj-top) + 8.5cqh);
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: 32px;
		will-change: transform, opacity;
	}
	h1 {
		grid-column: 1 / -1;
		display: flex;
		justify-content: space-between;
		margin: 0;
		font-size: clamp(40px, calc(var(--pw) * 0.0385), 68px);
		font-weight: 500;
		line-height: 1.04;
		letter-spacing: -0.028em;
		color: var(--text);
	}
	h1 span {
		display: block;
		animation: rise 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 0.15s both;
	}
	h1 .b {
		text-align: right;
		animation-delay: 1.15s;
	}
	.lead,
	.rest {
		margin: 26px 0 0;
		max-width: 19em;
		font-size: clamp(16px, calc(var(--pw) * 0.0118), 19px);
		line-height: 1.5;
		color: var(--text-2);
		animation: rise 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 0.35s both;
	}
	.rest {
		justify-self: end;
		text-align: right;
		animation-delay: 1.35s;
	}
	.actions {
		grid-column: 2;
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 26px;
		margin-top: 30px;
		animation: rise 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) 1.55s both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translate3d(0, 14px, 0);
		}
		to {
			opacity: 1;
			transform: none;
		}
	}
	.primary {
		display: inline-flex;
		align-items: center;
		height: 46px;
		padding: 0 20px;
		border-radius: 6px;
		background: #f1f2f6;
		color: #11121b;
		font-size: 15.5px;
		font-weight: 600;
		letter-spacing: -0.005em;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.2s ease,
			transform 0.2s ease;
	}
	.primary:hover {
		background: #fff;
		transform: translate3d(0, -1px, 0);
	}
	.quiet {
		padding: 6px 0;
		color: var(--text);
		font-size: 15.5px;
		font-weight: 500;
		text-decoration: underline;
		text-decoration-color: rgb(255 255 255 / 0.32);
		text-decoration-thickness: 1px;
		text-underline-offset: 6px;
		white-space: nowrap;
		transition: text-decoration-color 0.2s ease;
	}
	.quiet:hover {
		text-decoration-color: #fff;
	}
	.primary:focus-visible,
	.quiet:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
	}

	/* The three parts of the work, each over the stretch of the object the light is in. */
	.phases {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0;
		list-style: none;
		pointer-events: none;
	}
	.phases li {
		position: absolute;
		top: calc(var(--obj-top) - max(250px, 31cqh));
		width: min(25em, 30cqw);
		opacity: 0;
		visibility: hidden;
		will-change: transform, opacity;
	}
	.phases .research {
		left: var(--obj-left);
	}
	.phases .systems {
		left: calc(var(--px) + var(--pw) * 0.43);
	}
	.phases .solutions {
		left: calc(var(--px) + var(--pw) * 0.635);
	}
	.phases h2 {
		margin: 0;
		font-size: clamp(30px, calc(var(--pw) * 0.026), 44px);
		font-weight: 500;
		line-height: 1.08;
		letter-spacing: -0.024em;
		color: var(--text);
	}
	.phases p {
		margin: 16px 0 0;
		font-size: clamp(16px, calc(var(--pw) * 0.0118), 19px);
		line-height: 1.5;
		color: var(--text-2);
	}

	/* Narrower landscape windows: the sentence in one column at the left, above the object. */
	@media (orientation: landscape) and (max-width: 1099.98px) {
		.hero {
			left: var(--gutter);
			right: var(--gutter);
			display: block;
			bottom: calc(100cqh - var(--obj-top) + 7cqh);
		}
		h1 {
			display: block;
			font-size: clamp(32px, 4.7cqw, 50px);
		}
		h1 br {
			display: none;
		}
		h1 .b {
			text-align: left;
		}
		.lead {
			margin-top: 20px;
			max-width: 30em;
		}
		.rest {
			justify-self: auto;
			margin-top: 0;
			max-width: 30em;
			text-align: left;
		}
		.actions {
			justify-self: auto;
			justify-content: flex-start;
			margin-top: 24px;
		}
		.phases li,
		.phases .research,
		.phases .systems,
		.phases .solutions {
			left: var(--gutter);
			width: min(26em, 56cqw);
			top: auto;
			bottom: calc(100cqh - var(--obj-top) + 8cqh);
		}
	}
	@media (orientation: landscape) and (max-height: 560px) {
		.lead,
		.rest {
			display: none;
		}
		.phases p {
			font-size: 15px;
		}
	}

	/* Upright windows: the object stands as a column at the right, the words run down its left. */
	@media (orientation: portrait) {
		.pin {
			--ar: 0.56695;
			--ax: 0.58;
			--ay: 0.5;
			--over: 1;
			--col: calc(var(--px) + var(--pw) * 0.63 - var(--gutter) - 14px);
			--gutter: max(20px, 5cqw);
		}
		.lit {
			-webkit-mask-image: linear-gradient(180deg, #000 0 45.45%, transparent 54.55%);
			mask-image: linear-gradient(180deg, #000 0 45.45%, transparent 54.55%);
			-webkit-mask-size: 100% 220%;
			mask-size: 100% 220%;
			animation-name: sweep-y;
		}
		.shade {
			height: 12cqh;
		}
		.hero {
			left: var(--gutter);
			right: auto;
			bottom: auto;
			top: calc(var(--py) + var(--ph) * 0.175);
			width: min(var(--col), 26em);
			display: block;
		}
		h1 {
			display: block;
			font-size: clamp(31px, 8.4cqw, 54px);
			line-height: 1.06;
		}
		h1 .b {
			text-align: left;
		}
		.lead {
			margin-top: 22px;
			font-size: clamp(15.5px, 2.4cqw, 19px);
		}
		.rest {
			justify-self: auto;
			margin-top: 10px;
			text-align: left;
			font-size: clamp(15.5px, 2.4cqw, 19px);
		}
		.actions {
			justify-self: auto;
			flex-direction: column;
			align-items: flex-start;
			gap: 14px;
			margin-top: 26px;
		}
		.phases li,
		.phases .research,
		.phases .systems,
		.phases .solutions {
			left: var(--gutter);
			bottom: auto;
			width: min(var(--col), 26em);
		}
		.phases .research {
			top: calc(var(--py) + var(--ph) * 0.2);
		}
		.phases .systems {
			top: calc(var(--py) + var(--ph) * 0.39);
		}
		.phases .solutions {
			top: calc(var(--py) + var(--ph) * 0.56);
		}
		.phases h2 {
			font-size: clamp(27px, 7cqw, 44px);
		}
		.phases p {
			margin-top: 12px;
			font-size: clamp(15.5px, 2.4cqw, 19px);
		}
	}

	/* Still composition: the lit object, then the three parts in order. Nothing is pinned or driven by scroll. */
	@media (prefers-reduced-motion: reduce) {
		.stage {
			height: auto;
		}
		.pin {
			position: relative;
			height: auto;
			overflow: visible;
			container-type: normal;
		}
		.view {
			position: relative;
			height: 100vh;
			height: 100svh;
			overflow: hidden;
			container-type: size;
		}
		.lit,
		h1 span,
		.lead,
		.rest,
		.actions {
			animation: none;
		}
		.gl,
		.seq {
			display: none;
		}
		.phases {
			position: static;
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 48px;
			max-width: 1200px;
			margin: 0 auto;
			padding: 96px max(24px, 4vw) 0;
			pointer-events: auto;
		}
		.phases li,
		.phases .research,
		.phases .systems,
		.phases .solutions {
			position: static;
			width: auto;
			opacity: 1;
			visibility: visible;
		}
		.phases h2 {
			font-size: 32px;
		}
		.phases p {
			font-size: 17px;
		}
	}
	@media (prefers-reduced-motion: reduce) and (max-width: 820px) {
		.phases {
			grid-template-columns: 1fr;
			gap: 36px;
			padding-top: 64px;
		}
	}
</style>
