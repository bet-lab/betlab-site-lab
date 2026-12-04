<script lang="ts">
	// The pinned stage of M1: one object, five materials. The picture is a full-bleed plate (a plain
	// <img> first, a canvas over it once frames can be drawn); copy, the index rail and the two doors
	// sit directly on it. Scroll drives a smoothed playhead; nothing here traps the scroll.
	import type { Attachment } from 'svelte/attachments';
	import { scenes, doors, media, stageAlt, words } from './scenes.js';
	import { Player, type Variant } from './player.js';
	import { COUNT, DOORS_AT, LENGTH, playhead, scrollFor, tailProgress } from './timeline.js';

	/** Scene whose copy is on screen, or -1 while a transition is in full swing. */
	let active = $state(0);
	/** Scene the rail marks as current (nearest material). */
	let current = $state(0);
	let doorsOn = $state(false);
	let moved = $state(false);

	/** A real space between the word boxes, so the line still reads, wraps and copies as text. */
	const gap = ' ';

	let jump: (i: number) => void = () => {};

	const stage: Attachment<HTMLElement> = (track) => {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		// The moving stage is set up once, here. The styles follow the preference by themselves, so a
		// change while the page is open would show a stage that was never started (or keep one
		// running unseen): load the page again and let it start in the right mode.
		const reload = () => location.reload();
		reduce.addEventListener('change', reload);
		const forget = () => reduce.removeEventListener('change', reload);
		// Reduced motion gets the still list instead (StillList.svelte); this stage stays hidden.
		if (reduce.matches) return forget;
		const pin = track.querySelector<HTMLElement>('.pin');
		const plate = track.querySelector<HTMLElement>('.plate');
		const canvas = track.querySelector<HTMLCanvasElement>('canvas');
		if (!pin || !plate || !canvas) return forget;

		const portrait = matchMedia('(max-aspect-ratio: 62/100)');
		const variant = (): Variant => (portrait.matches ? 'm' : 'd');
		let player = new Player(canvas, variant());

		let top = 0;
		let vh = 1;
		let raf = 0;
		let inView = true;
		let p = -1;
		let last = 0;
		let lastActive = 0;
		let lastCurrent = 0;
		let lastDoors = false;
		let lastMoved = false;
		// Pointer parallax: target and smoothed value, in units of the plate's spare margin.
		let tx = 0;
		let ty = 0;
		let px = 0;
		let py = 0;
		const born = performance.now();

		const measure = () => {
			top = track.getBoundingClientRect().top + scrollY;
			vh = pin.clientHeight || innerHeight;
			player.resize();
		};

		const frame = (now: number) => {
			raf = 0;
			const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
			last = now;
			const s = (scrollY - top) / vh;
			const target = playhead(s);
			// Critically damped follow: wheel steps and touch flicks become one continuous sweep.
			p = p < 0 ? target : p + (target - p) * (1 - Math.exp(-dt / 0.1));
			if (Math.abs(target - p) < 0.0005) p = target;
			const time = (now - born) / 1000;
			player.draw(p, time);

			track.style.setProperty('--p', p.toFixed(4));
			track.style.setProperty('--d', tailProgress(s).toFixed(4));

			const near = Math.round(p);
			const on = Math.abs(p - near) < 0.24 ? near : -1;
			if (on !== lastActive) active = lastActive = on;
			if (near !== lastCurrent) current = lastCurrent = near;
			const d = s > DOORS_AT;
			if (d !== lastDoors) doorsOn = lastDoors = d;
			const m = s > 0.04;
			if (m !== lastMoved) moved = lastMoved = m;

			// The object never stops: a slow drift, the pointer's weight, and a settle on entry.
			px += (tx - px) * (1 - Math.exp(-dt / 0.35));
			py += (ty - py) * (1 - Math.exp(-dt / 0.35));
			const unit = Math.min(pin.clientWidth, pin.clientHeight) * 0.01;
			const x = (Math.sin(time * 0.45) * 0.22 - px * 0.9) * unit;
			const y = (Math.sin(time * 0.62 + 1.3) * 0.5 - py * 0.6) * unit;
			const settle = 1 + 0.03 * Math.pow(1 - Math.min(1, time / 1.8), 3);
			plate.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${settle.toFixed(4)})`;

			if (inView && !document.hidden) raf = requestAnimationFrame(frame);
		};
		const run = () => {
			if (!raf && inView && !document.hidden) {
				last = performance.now();
				raf = requestAnimationFrame(frame);
			}
		};

		const io = new IntersectionObserver(
			([e]) => {
				inView = e.isIntersecting;
				run();
			},
			{ rootMargin: '10% 0px' }
		);
		io.observe(track);

		const onPointer = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			tx = (e.clientX / innerWidth) * 2 - 1;
			ty = (e.clientY / innerHeight) * 2 - 1;
		};
		const onVariant = () => {
			player.destroy();
			player = new Player(canvas, variant());
			measure();
		};
		const ro = new ResizeObserver(measure);
		ro.observe(pin);
		addEventListener('resize', measure);
		addEventListener('pointermove', onPointer, { passive: true });
		document.addEventListener('visibilitychange', run);
		portrait.addEventListener('change', onVariant);

		jump = (i) => {
			measure();
			scrollTo({ top: top + scrollFor(i) * vh, behavior: 'smooth' });
		};

		measure();
		run();

		return () => {
			forget();
			cancelAnimationFrame(raf);
			io.disconnect();
			ro.disconnect();
			removeEventListener('resize', measure);
			removeEventListener('pointermove', onPointer);
			document.removeEventListener('visibilitychange', run);
			portrait.removeEventListener('change', onVariant);
			player.destroy();
			jump = () => {};
		};
	};
</script>

<section class="track" style:--len={LENGTH} aria-label="One form, five materials" {@attach stage}>
	<div class="pin">
		<div class="plate">
			<picture>
				<source media="(max-aspect-ratio: 62/100)" srcset={media.still('m', 0)} />
				<img
					class="base"
					src={media.still('d', 0)}
					alt={stageAlt}
					width="2560"
					height="1448"
					fetchpriority="high"
					decoding="async"
				/>
			</picture>
			<canvas aria-hidden="true"></canvas>
		</div>
		<div class="grain" aria-hidden="true"></div>

		<div class="copy-set">
			{#each scenes as s, i (s.id)}
				<div class="copy" class:on={active === i} class:last={i === COUNT - 1}>
					<p class="label">
						<span class="dot" aria-hidden="true"></span>
						<span class="n">{s.n}</span>
						<span class="name">{s.label}</span>
					</p>
					{#if i === 0}
						<h1 class="line lead">
							{#each words(s.line) as w, k (k)}
								<span class="w" style:--i={k}><span>{w}</span></span>{gap}
							{/each}
						</h1>
					{:else}
						<p class="line">
							{#each words(s.line) as w, k (k)}
								<span class="w" style:--i={k}><span>{w}</span></span>{gap}
							{/each}
						</p>
					{/if}
					{#if i === COUNT - 1}
						<nav class="doors" class:on={doorsOn} aria-label="Where to go next" inert={!doorsOn}>
							{#each doors as d, k (d.id)}
								<a class="door" href="#top" style:--k={k}>
									<span class="rule" aria-hidden="true"></span>
									<span class="door-name">{d.name}</span>
									<span class="door-note">{d.note}</span>
									<span class="arrow" aria-hidden="true">
										<svg viewBox="0 0 28 12" width="28" height="12" fill="none">
											<path d="M0 6h26M21 1l5 5-5 5" stroke="currentColor" stroke-width="1" />
										</svg>
									</span>
								</a>
							{/each}
							<span class="rule end" aria-hidden="true"></span>
						</nav>
					{/if}
				</div>
			{/each}
		</div>

		<nav class="rail" aria-label="Materials">
			<ol>
				{#each scenes as s, i (s.id)}
					<li>
						<button
							type="button"
							class:cur={current === i}
							aria-current={current === i ? 'step' : undefined}
							aria-label="{s.n} {s.label}"
							onclick={() => jump(i)}
						>
							<span class="rail-name">{s.label}</span>
							<span class="rail-n">{s.n}</span>
							<span class="tick" aria-hidden="true"></span>
						</button>
					</li>
				{/each}
			</ol>
			<span class="bead" aria-hidden="true"></span>
		</nav>

		<p class="hint" class:off={moved} aria-hidden="true"><span>Scroll</span><i></i></p>
		<p class="credit">Generated image</p>
	</div>
</section>

<style>
	.track {
		position: relative;
		height: calc((var(--len) + 1) * 100vh);
		height: calc((var(--len) + 1) * 100svh);
		--p: 0;
		--d: 0;
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
		background: var(--paper);
		isolation: isolate;
		/* Everything on the stage is placed from the pin's own size (--u, --v: 1% of its width and
		   height), so the plain <img>, the canvas over it (layout.ts) and the copy agree. */
		container-type: size;
		--u: 1vw;
		--v: 1vh;
		/* Landscape picture (16:9) in the plate box --pw × --ph: cover, centred. In a very wide
		   window it slides up until the floor shadow's lower edge meets the box (--hang) and then
		   stops growing (--ih), so the shadow is never cut. */
		--pw: calc(var(--u) * 118);
		--ph: calc(var(--v) * 105);
		--ih: min(max(calc(var(--pw) / 1.7704), var(--ph)), calc(var(--ph) / 0.71));
		--hang: min(calc((var(--ih) - var(--ph)) / 2), calc(var(--ih) * 0.105));
	}
	@supports (width: 1cqw) {
		.pin {
			--u: 1cqw;
			--v: 1cqh;
		}
	}

	/* The plate is wider than the screen and pushed right, so the object sits right of centre and
	   the copy column gets the left; the spare margin also hides the drift and pointer parallax. */
	.plate {
		position: absolute;
		top: -2.5%;
		left: -2.5%;
		width: 118%;
		height: 105%;
		will-change: transform;
		transform-origin: 56% 50%;
	}
	.plate picture {
		display: contents;
	}
	.plate canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.base {
		position: absolute;
		left: calc((var(--pw) - var(--ih) * 1.7704) / 2);
		top: calc(var(--ph) + var(--hang) - var(--ih));
		width: calc(var(--ih) * 1.7704);
		height: var(--ih);
		max-width: none;
		display: block;
		object-fit: fill;
	}
	.grain {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0.5;
		/* Fine static grain: hides banding in the soft gradients and the seam of the portrait cut. */
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .11 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
	}

	/* ── Copy: one column on the left, centred on the object's height ── */
	.copy-set {
		position: absolute;
		left: var(--pad);
		/* The object's middle: 50.5% of the stage until a very wide window slides the picture up. */
		top: calc(var(--v) * 102.5 + var(--hang) - var(--ih) * 0.4954);
		width: min(360px, 27vw);
	}
	.copy {
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		transform: translateY(-50%);
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.26s ease,
			visibility 0s 0.26s;
	}
	.copy.on {
		opacity: 1;
		visibility: visible;
		transition: opacity 0.2s ease;
	}
	.copy.last {
		transform: translateY(-34%);
	}
	.label {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 18px;
		font: 500 11px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--ink-3);
		transform: translateY(8px);
		opacity: 0;
		transition:
			transform 0s 0.3s,
			opacity 0s 0.3s;
	}
	.copy.on .label {
		transform: none;
		opacity: 1;
		transition:
			transform 0.7s cubic-bezier(0.16, 0.84, 0.24, 1),
			opacity 0.5s ease;
	}
	.label .n {
		color: var(--ink);
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--amber);
	}
	.line {
		margin: 0;
		font: 400 clamp(24px, 2.15vw, 34px) / 1.16 var(--sans);
		letter-spacing: -0.018em;
		color: var(--ink-2);
		text-wrap: balance;
	}
	.line.lead {
		font-weight: 300;
		font-size: clamp(38px, 4vw, 62px);
		line-height: 1.02;
		letter-spacing: -0.03em;
		color: var(--ink);
	}
	.w {
		display: inline-block;
		overflow: hidden;
		vertical-align: top;
		padding-bottom: 0.16em;
		margin-bottom: -0.16em;
	}
	.w > span {
		display: inline-block;
		transform: translateY(108%);
		transition: transform 0s 0.3s;
	}
	.copy.on .w > span {
		transform: none;
		transition: transform 0.85s cubic-bezier(0.16, 0.84, 0.24, 1) calc(var(--i) * 45ms + 80ms);
	}

	/* ── Doors: two rows under the last line; their rules are drawn by the scroll ── */
	.doors {
		position: relative;
		margin-top: 30px;
		display: grid;
	}
	.door {
		position: relative;
		display: grid;
		grid-template-columns: 1fr auto;
		grid-template-rows: auto auto;
		align-items: baseline;
		column-gap: 16px;
		padding: 15px 0 16px;
		color: var(--ink);
		text-decoration: none;
		opacity: 0;
		transform: translateY(10px);
		transition:
			opacity 0.3s ease,
			transform 0.3s ease;
	}
	.doors.on .door {
		opacity: 1;
		transform: none;
		transition:
			opacity 0.6s ease calc(var(--k) * 110ms + 120ms),
			transform 0.8s cubic-bezier(0.16, 0.84, 0.24, 1) calc(var(--k) * 110ms + 120ms);
	}
	.rule {
		position: absolute;
		left: 0;
		top: 0;
		width: 100%;
		height: 1px;
		background: var(--line);
		transform-origin: 0 50%;
		transform: scaleX(var(--d));
	}
	.rule.end {
		top: auto;
		bottom: 0;
	}
	.door-name {
		font: 300 clamp(26px, 2.5vw, 38px) / 1.05 var(--sans);
		letter-spacing: -0.025em;
	}
	.door-note {
		grid-column: 1;
		grid-row: 2;
		margin-top: 6px;
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.arrow {
		grid-column: 2;
		grid-row: 1 / span 2;
		align-self: center;
		display: block;
		transition: transform 0.45s cubic-bezier(0.16, 0.84, 0.24, 1);
	}
	.door::after {
		/* The one accent: a hairline of amber that runs under the row on hover or focus. */
		content: '';
		position: absolute;
		left: 0;
		bottom: -1px;
		width: 100%;
		height: 1px;
		background: var(--amber);
		transform: scaleX(0);
		transform-origin: 0 50%;
		transition: transform 0.5s cubic-bezier(0.16, 0.84, 0.24, 1);
		z-index: 1;
	}
	.door:hover::after,
	.door:focus-visible::after {
		transform: scaleX(1);
	}
	.door:hover .arrow,
	.door:focus-visible .arrow {
		transform: translateX(6px);
	}
	.door:focus-visible {
		outline: 1px solid var(--ink);
		outline-offset: 4px;
	}

	/* ── Index rail: counts the real materials; the bead rides the playhead ── */
	.rail {
		position: absolute;
		right: var(--pad);
		top: 50%;
		transform: translateY(-50%);
	}
	.rail ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 14px;
		justify-items: end;
	}
	.rail button {
		display: flex;
		align-items: center;
		gap: 10px;
		height: 24px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		font: 500 11px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--ink-3);
		transition: color 0.3s ease;
	}
	.rail button:hover,
	.rail button.cur {
		color: var(--ink);
	}
	.rail button:focus-visible {
		outline: 1px solid var(--ink);
		outline-offset: 4px;
	}
	.rail-name {
		opacity: 0;
		transform: translateX(8px);
		transition:
			opacity 0.35s ease,
			transform 0.5s cubic-bezier(0.16, 0.84, 0.24, 1);
	}
	.rail button.cur .rail-name,
	.rail button:hover .rail-name,
	.rail button:focus-visible .rail-name {
		opacity: 1;
		transform: none;
	}
	.tick {
		width: 12px;
		height: 1px;
		background: currentColor;
		transition: width 0.5s cubic-bezier(0.16, 0.84, 0.24, 1);
	}
	.rail button.cur .tick {
		width: 28px;
	}
	.bead {
		position: absolute;
		right: -14px;
		top: calc(var(--p) * 38px + 9px);
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--amber);
	}

	.hint {
		position: absolute;
		left: 50%;
		bottom: 26px;
		margin: 0;
		transform: translateX(-50%);
		display: grid;
		justify-items: center;
		gap: 10px;
		font: 500 10px/1 var(--mono);
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-3);
		transition: opacity 0.4s ease;
	}
	.hint.off {
		opacity: 0;
	}
	.hint i {
		width: 1px;
		height: 28px;
		background: linear-gradient(var(--ink), var(--ink)) no-repeat 0 0 / 100% 40%;
		opacity: 0.6;
		animation: m1-drop 2.2s cubic-bezier(0.6, 0, 0.3, 1) infinite;
	}
	@keyframes m1-drop {
		0% {
			background-position: 0 -14px;
		}
		100% {
			background-position: 0 30px;
		}
	}
	.credit {
		position: absolute;
		right: var(--pad);
		bottom: 22px;
		margin: 0;
		font: 400 10px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		/* A shade darker than the other labels: it sits on the floor's darkest corner. */
		color: rgba(20, 23, 28, 0.76);
	}

	/* ── Narrow or tall screens: the object takes the middle, copy goes under it ── */
	@media (max-aspect-ratio: 5/4), (max-width: 860px) {
		.pin {
			--pw: calc(var(--u) * 105);
		}
		.plate {
			left: -2.5%;
			width: 105%;
			transform-origin: 50% 46%;
		}
		.copy-set {
			top: 70.5%;
			left: var(--pad);
			right: var(--pad);
			width: auto;
			max-width: 420px;
		}
		.copy,
		.copy.last {
			transform: none;
		}
		.label {
			margin-bottom: 14px;
		}
		.line {
			font-size: clamp(22px, 6.2vw, 28px);
		}
		.line.lead {
			font-size: clamp(34px, 9.4vw, 44px);
		}
		.doors {
			margin-top: 18px;
		}
		.door {
			padding: 11px 0 12px;
		}
		.door-name {
			font-size: 24px;
		}
		.door-note {
			margin-top: 5px;
		}
		.rail {
			top: 74px;
			right: auto;
			left: var(--pad);
			transform: none;
		}
		.rail ol {
			display: flex;
			gap: 6px;
		}
		.rail button {
			height: 28px;
			gap: 0;
		}
		.rail-name,
		.rail-n {
			display: none;
		}
		.tick,
		.rail button.cur .tick {
			width: 26px;
			height: 2px;
			opacity: 0.35;
		}
		.rail button.cur .tick {
			opacity: 1;
		}
		.bead {
			display: none;
		}
		.hint {
			display: none;
		}
		.credit {
			bottom: 12px;
		}
	}
	/* ── Phone, held upright: a plate composed for the tall screen ──
	   The object is 440 px wide on a 390-px screen and runs off the right edge; its top sits a
	   fixed 96 px down, right under the header. One datum line (--datum, 260 px above the bottom)
	   carries the index; label, line and the two doors hang from it. A shorter screen shrinks the
	   object (--oh), never the copy block. Numbers: layout.ts. */
	@media (max-aspect-ratio: 62/100) {
		.pin {
			--oh: clamp(200px, calc(var(--v) * 100 - 416px), 378px);
			--ox: max(14px, calc((var(--u) * 100 - var(--oh) * 440 / 378) / 2));
			--datum: calc(var(--v) * 100 - 260px);
		}
		.plate {
			transform-origin: calc(var(--u) * 2.5 + var(--ox) + var(--oh) * 220 / 378)
				calc(var(--v) * 2.5 + 96px + var(--oh) / 2);
		}
		.base {
			left: calc(var(--u) * 2.5 + var(--ox) - var(--oh) * 104 / 378);
			top: calc(var(--v) * 2.5 + 96px - var(--oh) * 176 / 378);
			width: calc(var(--oh) * 645 / 378);
			height: calc(var(--oh) * 1080 / 378);
		}
		.rail {
			top: calc(var(--datum) - 13px);
			left: var(--pad);
			right: var(--pad);
		}
		.rail ol {
			gap: 5px;
		}
		.rail li {
			flex: 1;
		}
		.rail button {
			width: 100%;
		}
		.tick,
		.rail button.cur .tick {
			width: 100%;
			height: 1px;
			opacity: 0.3;
		}
		.rail button.cur .tick {
			height: 2px;
			opacity: 1;
		}
		.copy-set {
			top: calc(var(--datum) + 20px);
			max-width: none;
		}
		.label {
			margin-bottom: 13px;
			/* The floor under the copy is a shade darker on this plate. */
			color: rgba(20, 23, 28, 0.74);
		}
		.line.lead {
			font-size: clamp(34px, 10.3vw, 44px);
		}
		.doors {
			margin-top: 15px;
		}
		.door {
			padding: 10px 0 11px;
		}
		/* The first screen keeps its scroll cue, in the band under the opening line. */
		.hint {
			display: grid;
			bottom: 18px;
		}
	}

	/* ── Phone held sideways: too short for copy under the object, so the copy goes back to a
	   column on the left, as on a desktop, and the doors stay on screen ── */
	@media (max-width: 860px) and (min-aspect-ratio: 5/4) and (max-height: 520px) {
		.copy-set {
			top: 54%;
			right: auto;
			width: min(214px, 25.5vw);
		}
		.copy,
		.copy.last {
			transform: translateY(-50%);
		}
		.label {
			margin-bottom: 10px;
		}
		.line {
			font-size: 20px;
		}
		.line.lead {
			font-size: clamp(28px, 4.4vw, 36px);
		}
		.doors {
			margin-top: 12px;
		}
		.door {
			padding: 8px 0 9px;
		}
		.door-name {
			font-size: 21px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.track {
			display: none;
		}
	}
</style>
