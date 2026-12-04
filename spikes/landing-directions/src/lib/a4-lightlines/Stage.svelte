<script lang="ts">
	// The pinned stage of A4: one district, five states of light. The picture is a full-bleed plate
	// (a plain <img> first, a canvas over it once it can draw), and a second transparent canvas on
	// top carries the code's light: lines being drawn and points running along them. Copy and the one
	// door sit straight on the dark; at the end a line of light leaves the district's network and
	// runs into the door's rule. Scroll drives a smoothed playhead; nothing traps the scroll.
	import type { Attachment } from 'svelte/attachments';
	import { lab } from '#lib/content.js';
	import { scenes, door, media, stageAlt, type Variant } from './scenes.js';
	import { Plate } from './plate.js';
	import { Light } from './light.js';
	import {
		copyOpacity,
		doorProgress,
		easeInOut,
		INTRO_SECONDS,
		LENGTH,
		playhead,
		sweep
	} from './timeline.js';

	let doorOn = $state(false);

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
		const base = track.querySelector<HTMLImageElement>('img.base');
		const plateCanvas = track.querySelector<HTMLCanvasElement>('canvas.plate-canvas');
		const lightCanvas = track.querySelector<HTMLCanvasElement>('canvas.light');
		const copies = [...track.querySelectorAll<HTMLElement>('.copy')];
		const scrim = track.querySelector<HTMLElement>('.scrim');
		const rule = track.querySelector<HTMLElement>('.door .rule');
		if (!pin || !base || !plateCanvas || !lightCanvas) return forget;

		const portrait = matchMedia('(max-aspect-ratio: 21/20)');
		const variant = (): Variant => (portrait.matches ? 'm' : 'd');
		let plate = new Plate(plateCanvas, variant());
		let light = new Light(lightCanvas, variant());

		let top = 0;
		let vh = 1;
		let raf = 0;
		let inView = true;
		let sm = -1;
		let last = 0;
		// The opening transition plays by itself: it waits for the first still and (desktop) the
		// clip's frames, at most a couple of seconds, then the district switches on.
		let intro = 0;
		let introFrom = -1;
		let lastDoors = false;
		let shownScene = -1;
		const born = performance.now();

		const anchorImage = () => {
			// keep the first <img> exactly where the canvas will paint, so nothing jumps
			const r = plate.rect;
			const W = plateCanvas.width;
			const H = plateCanvas.height;
			const ox = Math.abs(W - r.w) > 1 ? r.x / (W - r.w) : 0.5;
			const oy = Math.abs(H - r.h) > 1 ? r.y / (H - r.h) : 0.5;
			base.style.objectPosition = `${(ox * 100).toFixed(2)}% ${(oy * 100).toFixed(2)}%`;
		};
		const measure = () => {
			top = track.getBoundingClientRect().top + scrollY;
			vh = pin.clientHeight || innerHeight;
			plate.resize();
			light.resize(plate.rect);
			anchorImage();
		};

		const frame = (now: number) => {
			raf = 0;
			const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
			last = now;
			// Critically damped follow of the scroll: wheel steps and touch flicks become one sweep.
			const raw = (scrollY - top) / vh;
			// opened (or reloaded) further down the page: the district is already lit
			if (sm < -0.5 && raw > 0.3) intro = 1;
			sm = sm < -0.5 ? raw : sm + (raw - sm) * (1 - Math.exp(-dt / 0.1));
			if (Math.abs(raw - sm) < 0.0004) sm = raw;
			const s = sm;
			const time = (now - born) / 1000;

			if (intro < 1) {
				if (introFrom < 0 && plate.firstStill && time > 1 && (plate.ready(0) > 0.98 || time > 2.2))
					introFrom = time;
				// a reader who scrolls on before it ends gets the rest of it quickly
				if (introFrom >= 0) intro = Math.min(1, intro + (dt / INTRO_SECONDS) * (playhead(s) > 1 ? 4 : 1));
			}
			const sp = playhead(s);
			const p = intro < 1 ? easeInOut(intro) : sp;

			const dp = doorProgress(s);
			if (plate.ok) {
				plate.draw(p);
				if (plate.painted) {
					// where the line from the district lands: the end of the door's rule nearest to it
					// (right on the landscape plate, where the district is right of the copy; left on the
					// portrait plate, where it is below)
					if (rule && dp > 0) {
						const q = rule.getBoundingClientRect();
						const o = pin.getBoundingClientRect();
						light.setDoor(q.left - o.left, q.right - o.left, q.top - o.top + q.height / 2, plate.variant === 'm' ? 'left' : 'right');
					}
					light.frame(p, time, dt, sweep(s), dp);
				}
			} else {
				// no 2D canvas: show the still of the nearest state in the plain image
				const near = Math.round(p);
				if (near !== shownScene) {
					shownScene = near;
					const source = track.querySelector<HTMLSourceElement>('picture source');
					if (source) source.srcset = media.still('m', near);
					base.src = media.still('d', near);
				}
			}

			// where the last line shares the sky with the fading fan (phone plate, squarer windows), it
			// waits for the fan to be gone
			const late = plate.variant === 'm' || innerWidth / innerHeight < 1.5;
			for (let i = 0; i < copies.length; i++) {
				const o = copyOpacity(i, s, late);
				const el = copies[i];
				el.style.opacity = o.toFixed(3);
				el.style.transform = `translate3d(0, ${((1 - o) * 10).toFixed(2)}px, 0)`;
				el.style.visibility = o < 0.002 ? 'hidden' : 'visible';
			}
			if (scrim) scrim.style.opacity = plate.variant === 'm' ? copyOpacity(3, s).toFixed(3) : '0';
			track.style.setProperty('--d', dp.toFixed(4));
			// The door joins the tab order only once it can be seen: its own fade (the same formula as
			// `.door` in the styles) times the fade of the last line's block it sits in.
			const shown = Math.min(1, Math.max(0, dp * 2.4 - 0.2)) * copyOpacity(copies.length - 1, s, late);
			const d = shown >= 0.5;
			if (d !== lastDoors) doorOn = lastDoors = d;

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

		const onVariant = () => {
			plate.destroy();
			light.destroy();
			plate = new Plate(plateCanvas, variant());
			light = new Light(lightCanvas, variant());
			shownScene = -1;
			measure();
		};
		const ro = new ResizeObserver(measure);
		ro.observe(pin);
		addEventListener('resize', measure);
		document.addEventListener('visibilitychange', run);
		portrait.addEventListener('change', onVariant);

		measure();
		run();

		return () => {
			forget();
			cancelAnimationFrame(raf);
			io.disconnect();
			ro.disconnect();
			removeEventListener('resize', measure);
			document.removeEventListener('visibilitychange', run);
			portrait.removeEventListener('change', onVariant);
			plate.destroy();
			light.destroy();
		};
	};
</script>

<section
	class="track"
	style:--len={LENGTH}
	aria-label="A district drawn in light"
	{@attach stage}
>
	<div class="pin">
		<div class="plate">
			<picture>
				<source media="(max-aspect-ratio: 21/20)" srcset={media.still('m', 0)} />
				<img
					class="base"
					src={media.still('d', 0)}
					alt={stageAlt}
					width="2688"
					height="1520"
					fetchpriority="high"
					decoding="async"
				/>
			</picture>
			<canvas class="plate-canvas" aria-hidden="true"></canvas>
			<canvas class="light" aria-hidden="true"></canvas>
		</div>
		<div class="scrim" aria-hidden="true"></div>

		<div class="copy-set">
			{#each scenes as s, i (s.id)}
				<div class="copy s{i}">
					{#if i === 0}
						<h1 class="line lead">{s.line}</h1>
						<p class="who">{lab.fullName}, {lab.university}</p>
					{:else}
						<p class="line">{s.line}</p>
					{/if}
					{#if i === scenes.length - 1}
						<a class="door" href="#top" inert={!doorOn}>
							<span class="door-name">{door.name}</span>
							<span class="door-note">{door.note}</span>
							<span class="rule" aria-hidden="true"><i></i></span>
						</a>
					{/if}
				</div>
			{/each}
		</div>

	</div>
</section>

<style>
	.track {
		position: relative;
		height: calc((var(--len) + 1) * 100vh);
		height: calc((var(--len) + 1) * 100svh);
		--d: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.track {
			display: none;
		}
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
		background: var(--bg);
		isolation: isolate;
	}
	.plate {
		position: absolute;
		inset: 0;
	}
	.plate img,
	.plate canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.plate img {
		object-fit: cover;
		object-position: 80% 50%;
	}
	@media (max-aspect-ratio: 21/20) {
		.plate img {
			object-position: 50% 58%;
		}
	}
	.scrim {
		position: absolute;
		inset: 52% 0 0;
		background: linear-gradient(to bottom, rgba(4, 16, 31, 0), rgba(4, 16, 31, 0.78) 48%, rgba(4, 16, 31, 0.9));
		opacity: 0;
		pointer-events: none;
	}

	/* ---- copy: one line per state, placed at the height of the light that state brings */
	.copy-set {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.copy {
		position: absolute;
		left: var(--gutter);
		top: var(--top);
		width: var(--col);
		opacity: 0;
		will-change: opacity, transform;
	}
	.copy.s0 {
		opacity: 1;
	}
	.copy.s0 {
		--top: 33%;
	}
	.copy.s1 {
		--top: 60%;
	}
	.copy.s2 {
		--top: 45%;
	}
	.copy.s3 {
		--top: 33%;
	}
	.copy.s4 {
		--top: 32%;
	}
	.copy-set {
		--col: min(29vw, 440px);
	}
	.line {
		margin: 0;
		font-family: var(--display);
		font-stretch: 118%;
		font-weight: 280;
		font-size: clamp(22px, 1.9vw, 30px);
		line-height: 1.24;
		letter-spacing: -0.012em;
		color: var(--text);
		text-wrap: balance;
	}
	.line.lead {
		font-size: clamp(30px, 3.05vw, 48px);
		line-height: 1.1;
		letter-spacing: -0.02em;
	}
	.who {
		margin: 22px 0 0;
		font-size: 14px;
		line-height: 1.5;
		color: var(--text-3);
	}
	.lead {
		animation: rise 1.4s cubic-bezier(0.2, 0.7, 0.2, 1) 0.15s both;
	}
	.who {
		animation: rise 1.4s cubic-bezier(0.2, 0.7, 0.2, 1) 0.45s both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}

	/* ---- the one door: a larger row under the last line. Its rule is where the light of the
	   district arrives: the base hairline draws in from the end nearest the district, then the
	   lit part follows it across; hover and focus warm it to amber. */
	.door {
		position: relative;
		display: grid;
		gap: 6px;
		margin-top: 40px;
		padding: 18px 0 22px;
		color: var(--text);
		text-decoration: none;
		pointer-events: auto;
		--from: right;
		opacity: calc(min(1, max(0, var(--d) * 2.4 - 0.2)));
		transform: translateY(calc((1 - min(1, max(0, var(--d) * 2.4 - 0.2))) * 8px));
	}
	.door-name {
		font-family: var(--display);
		font-stretch: 112%;
		font-size: 25px;
		font-weight: 300;
		line-height: 1.15;
		letter-spacing: -0.01em;
	}
	.door-note {
		font-size: 14px;
		line-height: 1.45;
		color: var(--text-3);
		text-wrap: balance;
	}
	.rule {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 1px;
		background: rgba(166, 205, 225, 0.28);
		transform-origin: var(--from);
		transform: scaleX(calc(min(1, max(0, var(--d) * 3 - 1.1))));
	}
	.rule i {
		position: absolute;
		inset: 0;
		background: var(--ice);
		transform-origin: var(--from);
		transform: scaleX(calc(min(1, max(0, var(--d) * 2.2 - 1.2))));
		transition: background-color 0.45s ease;
	}
	.door:hover .rule i,
	.door:focus-visible .rule i {
		background: var(--amber);
	}
	.door:focus-visible {
		outline: 1px solid var(--amber);
		outline-offset: 6px;
	}

	/* squarer desktop windows: the district fills the width, so the copy goes above it */
	@media (max-aspect-ratio: 3/2) and (min-aspect-ratio: 21/20) {
		.copy-set {
			--col: min(42vw, 480px);
		}
		.copy.s0 {
			--top: 15%;
		}
		.copy.s1,
		.copy.s2 {
			--top: 18%;
		}
		.copy.s3 {
			/* between the fan's lowest strands and the roofs, left of the first tall block */
			--top: 29%;
			--col: min(24vw, 280px);
		}
		.copy.s4 {
			--top: 15%;
		}
	}

	/* the phone plate: copy in the dark sky above the district; while the fan fills that sky,
	   its line goes below, over a darkened floor */
	@media (max-aspect-ratio: 21/20) {
		.copy-set {
			--col: calc(100vw - 2 * var(--gutter));
		}
		.copy.s0,
		.copy.s1,
		.copy.s2,
		.copy.s4 {
			--top: 13.5%;
		}
		.copy.s3 {
			--top: auto;
			bottom: 9%;
		}
		.line {
			font-size: clamp(20px, 5.6vw, 28px);
		}
		.line.lead {
			font-size: clamp(27px, 7.6vw, 40px);
		}
		.who {
			margin-top: 14px;
			font-size: 13px;
		}
		.door {
			--from: left;
			margin-top: 22px;
			padding: 14px 0 16px;
			max-width: 560px;
		}
		.door-name {
			font-size: 21px;
		}
		.door-note {
			font-size: 13px;
		}
	}

	/* a phone held sideways: little height, so smaller type and tighter places */
	@media (max-height: 520px) and (min-aspect-ratio: 21/20) {
		.copy-set {
			--col: clamp(210px, 30vw, 300px);
		}
		.copy.s0 {
			--top: 22%;
		}
		.copy.s1 {
			--top: 56%;
		}
		.copy.s2 {
			--top: 40%;
		}
		.copy.s3,
		.copy.s4 {
			--top: 28%;
		}
		.line {
			font-size: 17px;
		}
		.line.lead {
			font-size: 23px;
		}
		.who {
			margin-top: 10px;
			font-size: 12px;
		}
		.door {
			gap: 3px;
			margin-top: 14px;
			padding: 9px 0 11px;
		}
		.door-name {
			font-size: 17px;
		}
		.door-note {
			font-size: 12px;
		}
	}
	/* a very short sideways window (a phone with its toolbars showing): the last line and the door
	   start right under the bar and get smaller, so they stay clear of the footer in the floor */
	@media (max-height: 360px) and (min-aspect-ratio: 21/20) {
		.copy.s4 {
			--top: 66px;
		}
		.copy.s4 .line {
			font-size: 15px;
		}
		.door {
			margin-top: 10px;
			padding: 6px 0 8px;
		}
		.door-name {
			font-size: 15px;
		}
		.door-note {
			font-size: 11.5px;
		}
	}
	/* the shortest sideways windows: the last line and the door right under a lower bar, smaller
	   still; below 210px the door's note steps aside */
	@media (max-height: 260px) and (min-aspect-ratio: 21/20) {
		.copy.s4 {
			--top: 52px;
		}
		.copy.s4 .line {
			font-size: 13px;
		}
		.door {
			gap: 2px;
			margin-top: 6px;
			padding: 4px 0 6px;
		}
		.door-name {
			font-size: 14px;
		}
		.door-note {
			font-size: 11px;
		}
	}
	@media (max-height: 210px) and (min-aspect-ratio: 21/20) {
		.door-note {
			display: none;
		}
	}
</style>
