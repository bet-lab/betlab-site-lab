<script lang="ts">
	// The stage: one frame held still while the page scrolls through five scenes. A front line
	// crosses the photograph; behind it the things in the picture take the colour of the quantity
	// that scene's topic reads. Between scenes two fronts cross together: the first brings the next
	// photograph, the second reads it.
	import type { Attachment } from 'svelte/attachments';
	import { addressOf } from '#lib/site/context.js';
	import { lab } from '#lib/site/facts.js';
	import { media } from './media.js';
	import { full, opening, scenes, tint } from './scenes.js';
	import { createStage } from './stage.js';

	let { onfail }: { onfail: () => void } = $props();

	// the script, in screens of scroll
	const HERO = 0.5; // the first front crosses the rest of the frame
	const HOLD = 0.3; // a scene stands read
	const SWEEP = 0.55; // two fronts bring the next scene and read it
	const REST = 0.64; // where the first front waits, in widths of the frame
	const n = scenes.length;
	/** where the crossing into scene i begins */
	const starts = scenes.map((_, i) => (i === 0 ? 0 : HERO + HOLD + (i - 1) * (SWEEP + HOLD)));
	const END = starts[n - 1] + SWEEP + HOLD;

	const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
	const smooth = (a: number, b: number, x: number) => {
		const t = clamp((x - a) / (b - a));
		return t * t * (3 - 2 * t);
	};

	const live: Attachment<HTMLElement> = (root) => {
		const pin = root.querySelector<HTMLElement>('.pin');
		const frame = root.querySelector<HTMLElement>('.frame');
		const canvas = root.querySelector('canvas');
		const words = root.querySelector<HTMLElement>('.words');
		const open = root.querySelector<HTMLElement>('.open');
		const blocks = [...root.querySelectorAll<HTMLElement>('.topic')];
		if (!pin || !frame || !canvas || !words || !open) return;
		const stage = createStage(canvas, scenes, onfail);
		if (!stage) {
			onfail();
			return;
		}
		root.classList.add('live');

		const upright = matchMedia('(orientation: portrait)');
		let left = 0;
		let width = 1;
		const size = () => {
			const dpr = Math.min(devicePixelRatio || 1, 2);
			const r = frame.getBoundingClientRect();
			const w = Math.max(1, Math.round(r.width * dpr));
			const h = Math.max(1, Math.round(r.height * dpr));
			if (canvas.width !== w || canvas.height !== h) {
				canvas.width = w;
				canvas.height = h;
			}
			stage.shape(w < h);
			left = words.getBoundingClientRect().left;
			width = r.width;
		};
		const ro = new ResizeObserver(size);
		ro.observe(frame);
		size();

		// On the opening the front leans toward the pointer. Once a scene stands read, moving the
		// pointer over it pulls a front back to where the pointer is, and the scene is read again
		// when the pointer rests.
		let lean = REST;
		let leanTo = REST;
		let touched = false;
		let moved = 0; // when the pointer last moved over the frame
		let mx = 1;
		let peek = 1.2;
		const onMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			touched = true;
			const r = frame.getBoundingClientRect();
			mx = (e.clientX - r.left) / r.width;
			leanTo = clamp(REST + (mx - REST) * 0.62, 0.26, 0.93);
			moved = e.clientY < r.bottom ? performance.now() : 0;
		};
		const onLeave = () => {
			leanTo = REST;
			moved = 0;
		};
		pin.addEventListener('pointermove', onMove);
		pin.addEventListener('pointerleave', onLeave);

		const put = (el: HTMLElement, on: boolean) => {
			const v = on ? '1' : '0';
			if (el.dataset.on === v) return;
			el.dataset.on = v;
			el.style.visibility = on ? 'visible' : 'hidden';
		};

		let p = -1;
		let time = 0;
		let last = 0;
		let born = 0; // when the first frame was drawn
		let raf = 0;
		let seen = true;

		const tick = (now: number) => {
			raf = requestAnimationFrame(tick);
			const dt = Math.min((now - (last || now)) / 1000, 0.1);
			last = now;
			time += dt;
			const vh = pin.clientHeight || 1;
			const target = clamp(-root.getBoundingClientRect().top / vh, 0, END);
			if (p < 0) p = target;
			else p += (target - p) * (1 - Math.exp(-dt * 16));
			if (Math.abs(target - p) < 0.0004) p = target;
			if (Math.abs(target - p) > 0.004) moved = 0;
			const pulled = now - moved < 1700;
			peek += ((pulled ? clamp(mx, 0.015, 1) : 1.2) - peek) * (1 - Math.exp(-dt * (pulled ? 8 : 2.6)));
			const again = peek > 1.14 ? 2 : peek;

			// which scenes, and where the two fronts stand
			let s0 = 0;
			let s1 = 0;
			let a = 2;
			let b = again;
			let c = 2;
			if (p < HERO) {
				if (!touched) leanTo = REST + 0.025 * Math.sin(time * 0.4);
				lean += (leanTo - lean) * (1 - Math.exp(-dt * 5));
				const arrive = born ? 1 - Math.pow(1 - clamp((now - born) / 2600), 3) : 0;
				const rest = -0.1 + (lean + 0.1) * arrive;
				b = rest + (1.14 - rest) * clamp(p / HERO);
				peek = Math.min(1.2, b);
			} else if (p >= starts[1]) {
				let k = 1;
				while (k < n - 1 && p >= starts[k + 1]) k++;
				const u = (p - starts[k]) / SWEEP;
				s1 = k;
				s0 = u < 1 ? k - 1 : k;
				if (u < 1) {
					a = -0.14 + 1.3 * clamp(u / 0.68);
					b = -0.14 + 1.3 * clamp((u - 0.32) / 0.68);
					c = again;
				}
			}
			stage.need(s1);
			stage.need(s1 + 1);
			const push = (i: number) => {
				const from = i === 0 ? 0 : starts[i];
				const to = i === n - 1 ? END : starts[i + 1] + SWEEP * 0.68;
				return 1 + 0.045 * clamp((p - from) / (to - from));
			};
			// the quantity deepens while its scene stands
			const grown = (i: number) => {
				const from = i === 0 ? HERO : starts[i] + SWEEP;
				return smooth(from - 0.2, from + HOLD + 0.1, p);
			};
			const drawn = stage.draw({
				s0,
				s1,
				a,
				b,
				c,
				z0: push(s0),
				z1: push(s1),
				g0: grown(s0),
				g1: grown(s1),
				// a low frame leaves the words less room to keep clear of the picture
				scrim: upright.matches ? 0 : vh < 480 ? 1.35 : 1,
				time
			});
			if (drawn && !born) {
				born = p > 0.04 ? now - 5000 : now;
				canvas.classList.add('on');
			}

			// the words: the opening line gives way to the first topic; after that each topic's
			// words are wiped away by front A and the next are uncovered by front B
			const edge = (canvas.width < canvas.height ? 0.05 : 0.034) * width;
			const o = 1 - smooth(0.1, 0.24, p);
			put(open, o > 0.01);
			open.style.opacity = String(o);
			blocks.forEach((el, i) => {
				let on = false;
				let va = -9999;
				let vb = 9999;
				let op = 1;
				if (i === s1) {
					on = true;
					if (i === 0) op = smooth(0.3, 0.44, p);
					else if (a < 1.5) vb = b * width - left - edge;
				} else if (i === s0) {
					on = true;
					va = a * width - left + edge;
				}
				put(el, on && op > 0.01);
				el.style.opacity = String(op);
				el.style.setProperty('--a', `${va.toFixed(1)}px`);
				el.style.setProperty('--b', `${vb.toFixed(1)}px`);
			});
		};

		const run = () => {
			cancelAnimationFrame(raf);
			last = 0;
			if (seen && !document.hidden) raf = requestAnimationFrame(tick);
		};
		const io = new IntersectionObserver(([e]) => {
			seen = e.isIntersecting;
			run();
		});
		io.observe(root);
		document.addEventListener('visibilitychange', run);
		run();

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			ro.disconnect();
			document.removeEventListener('visibilitychange', run);
			pin.removeEventListener('pointermove', onMove);
			pin.removeEventListener('pointerleave', onLeave);
			stage.destroy();
			root.classList.remove('live');
		};
	};
</script>

<section class="stage r2-stage" style:--len={END} aria-label="Research in five scenes" {@attach live}>
	<div class="pin">
		<div class="frame">
			<picture>
				<source media="(max-aspect-ratio: 68/100)" srcset={media('facade-p-seen.webp')} />
				<img src={media('facade-seen.webp')} alt={scenes[0].alt} fetchpriority="high" decoding="sync" />
			</picture>
			<canvas aria-hidden="true"></canvas>
		</div>
		<div class="words" data-under>
			<div class="block open">
				<h1>{opening}</h1>
				<p>{lab.fullName}, {lab.university}</p>
			</div>
			{#each scenes as s (s.id)}
				<div class="block topic" style:--tint={tint(s)} style:--full={full(s)}>
					<h2><a href={addressOf('en', `research/${s.topic.slug}/`)}>{s.topic.name}</a></h2>
					<p>{s.line}</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.stage {
		position: relative;
		height: calc((var(--len) + 1) * 100vh);
		height: calc((var(--len) + 1) * 100svh);
		background: var(--r2-ground);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
	}
	.frame {
		position: absolute;
		inset: 0;
		background: #14181e;
	}
	.frame img,
	.frame canvas {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
	}
	.frame img {
		object-fit: cover;
		object-position: 62% 42%;
	}
	.frame canvas {
		opacity: 0;
	}
	.frame :global(canvas.on) {
		opacity: 1;
	}

	.words {
		position: absolute;
		left: var(--r2-gut);
		bottom: clamp(36px, 11vh, 104px);
		display: grid;
		align-items: end;
		width: min(35rem, 41vw);
		color: var(--r2-ink);
	}
	.block {
		--a: -9999px;
		--b: 9999px;
		grid-area: 1 / 1;
		-webkit-mask-image:
			linear-gradient(to right, #000 calc(var(--b) - 90px), transparent var(--b)),
			linear-gradient(to right, transparent var(--a), #000 calc(var(--a) + 90px));
		mask-image:
			linear-gradient(to right, #000 calc(var(--b) - 90px), transparent var(--b)),
			linear-gradient(to right, transparent var(--a), #000 calc(var(--a) + 90px));
		-webkit-mask-composite: source-in;
		mask-composite: intersect;
	}
	.topic {
		visibility: hidden;
	}
	h1,
	h2 {
		margin: 0;
		font-family: var(--r2-display);
		font-weight: 470;
		font-size: clamp(1.875rem, 3.5vw, 3.375rem);
		line-height: 1.08;
		letter-spacing: -0.022em;
		text-wrap: balance;
	}
	h2 {
		color: var(--tint);
	}
	h2 a {
		color: inherit;
		text-decoration: underline;
		text-decoration-color: var(--full);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.16em;
		transition: text-decoration-color 0.2s;
	}
	h2 a:hover {
		text-decoration-color: currentColor;
	}
	h2 a:focus-visible {
		outline: 2px solid var(--r2-ink);
		outline-offset: 6px;
		border-radius: 4px;
	}
	p {
		margin: clamp(12px, 1.4vw, 20px) 0 0;
		max-width: 31em;
		font-size: clamp(1rem, 1.18vw, 1.1875rem);
		line-height: 1.5;
		color: var(--r2-soft);
		text-wrap: pretty;
	}

	/* A screen held upright: the photograph has the upper part of the screen to itself and the
	   words stand under it on the ground colour. */
	@media (orientation: portrait) {
		.frame {
			inset: 0 0 auto 0;
			height: 68vh;
			height: 68svh;
		}
		.frame img {
			object-position: 82% 42%;
		}
		.words {
			top: calc(68vh + 22px);
			top: calc(68svh + 22px);
			right: var(--r2-gut);
			bottom: auto;
			align-items: start;
			width: auto;
		}
		h1,
		h2 {
			font-size: clamp(1.625rem, 7.2vw, 3rem);
		}
		p {
			font-size: clamp(0.9375rem, 4.1vw, 1.25rem);
		}
	}
	@media (max-aspect-ratio: 68/100) {
		.frame img {
			object-position: 50% 50%;
		}
	}
	@media (orientation: landscape) and (max-aspect-ratio: 3/2) {
		.frame img {
			object-position: 82% 42%;
		}
	}
	/* a low, wide screen (a phone on its side) */
	@media (orientation: landscape) and (max-height: 480px) {
		.words {
			bottom: 22px;
			width: min(30rem, 46vw);
		}
		h1,
		h2 {
			font-size: clamp(1.375rem, 3.4vw, 1.875rem);
		}
		p {
			margin-top: 8px;
			font-size: 0.9375rem;
			line-height: 1.4;
		}
	}
</style>
