<script lang="ts">
	// The pinned stage. A white model, one lens. The plate is an ordinary <img> placed by CSS; the
	// canvas reads that image's box every resize and draws the same plate over it, with the lens and
	// its reading. If WebGL is not there (or the context is lost) the lens is drawn with SVG instead:
	// the same registered images, clipped to a circle.
	import type { Attachment } from 'svelte/attachments';
	import { lab } from '#lib/content.js';
	import { createRenderer, type Renderer } from './gl.js';
	import { PHONE_QUERY, PLATES, READINGS, css, files, toCanvas, type PlateId, type Reading } from './plate.js';
	import { PINNED, beat, ease, type Copy } from './script.js';

	let copy = $state<Copy>('intro');
	let active = $state<Reading>('heat');
	/** readings whose picture could not be loaded: the dial cannot choose them */
	let unavailable = $state<Reading[]>([]);
	let flat = $state(false);
	let plateId = $state<PlateId>('land');
	/** the text column currently sits on the opened (dark) reading */
	let lit = $state(false);

	const plate = $derived(PLATES[plateId]);
	const flatFiles = $derived(files(plateId, false));

	const READ: Record<Reading, { name: string; line: string }> = {
		heat: { name: 'Heat', line: 'Read as heat, the model shows where warmth is made, held and lost.' },
		// the wireframe of floors and rooms is named in the lab's own terms: the thermal zones an energy
		// model is made of (not the structural frame an engineer would see in it)
		frame: { name: 'Zones', line: 'Read as zones, it becomes the rooms an energy model can run.' },
		points: { name: 'Signals', line: 'Read as signals, every room and machine reports what it is doing.' }
	};

	/** set by the dial; the script takes over again at the next scripted change */
	let manual: Reading | null = null;
	function pick(r: Reading) {
		if (!unavailable.includes(r)) manual = r;
	}
	/** a reading's picture could not be loaded (here: by the flat figure) */
	function missing(r: Reading) {
		if (!unavailable.includes(r)) unavailable = [...unavailable, r];
	}

	const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
	const smooth = (a: number, b: number, x: number) => {
		const t = clamp((x - a) / (b - a), 0, 1);
		return t * t * (3 - 2 * t);
	};
	type Box = { x: number; y: number; w: number; h: number };

	const run: Attachment<HTMLElement> = (section) => {
		const pin = section.querySelector<HTMLElement>('.pin')!;
		const img = section.querySelector<HTMLImageElement>('img.plate')!;
		const canvas = section.querySelector<HTMLCanvasElement>('canvas')!;
		const copyEl = section.querySelector<HTMLElement>('.copy')!;
		const doorEl = section.querySelector<HTMLElement>('.door')!;
		const root = section.closest<HTMLElement>('.k6') ?? document.documentElement;
		const mqPhone = matchMedia(PHONE_QUERY);
		const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
		const forceFlat = new URLSearchParams(location.search).has('flat');

		let gl: Renderer | null = null;
		let glReady = false; // the three first textures of the current set are in
		let set = ''; // which files are loaded: plate id + size
		let epoch = 0;

		let vw = 1;
		let vh = 1;
		let box: Box = { x: 0, y: 0, w: 1, h: 1 }; // the plate image inside the pin
		let copyBox: Box = { x: 0, y: 0, w: 0, h: 0 };
		let side = true; // text beside the model (wide screens) or above it

		let raf = 0;
		let seen = true;
		let last = 0;
		let time = 0;
		let first = true;
		let ps = 0; // smoothed scroll position, screens
		let show = 0;
		const pos = { x: 0, y: 0 };
		const par = { x: 0, y: 0 };
		let ptr: { x: number; y: number; t: number } | null = null;
		let follow = 0;
		let drag: { id: number; x: number; y: number } | null = null;
		let dragAt = { x: 0, y: 0, t: -1e9 };
		let dragW = 0;

		// reading shown, reading coming in, and the iris between them
		let cur: Reading = 'heat';
		let inc: Reading = 'heat';
		let wipe = 0;
		let wiping = false;
		let scripted: Reading = 'heat';
		let navLit = false;
		// the door is pointed at, or holds the keyboard focus: two separate facts, so that the pointer
		// leaving does not cancel a focus that is still there (and the other way round)
		let doorOver = false;
		let doorFocus = false;
		let lean = 0;
		let band = false;
		// The end of the page: the footer pushes the pinned screen up, and the door — the one way on —
		// would slide under the navigation. It docks under it instead (see frame).
		let navBottom = 64;
		let docked = 0;

		const rel = (el: Element): Box => {
			const a = el.getBoundingClientRect();
			const b = pin.getBoundingClientRect();
			return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
		};

		function loadSet() {
			if (!gl) return;
			const id: PlateId = mqPhone.matches ? 'phone' : 'land';
			const dpr = Math.min(devicePixelRatio || 1, vw <= 520 ? 3 : 2);
			// half-size files when the plate is drawn at no more than their own width
			const half = id === 'land' && box.w * dpr <= 1554 * 1.1;
			const key = `${id}${half ? '-h' : ''}`;
			if (key === set) return;
			set = key;
			glReady = false;
			canvas.classList.remove('on');
			const mine = ++epoch;
			// pictures of a set that is no longer the current one are not put into the slots
			const current = () => mine === epoch;
			const f = files(id, half);
			const g = gl;
			// Nothing of the set before counts as loaded any more, though its pictures still sit in the
			// slots. The model is drawn again once its own three pictures are in — with the heat
			// reading, which is one of them. A reading that was on screen (frame or points) comes back
			// by the usual wipe when its picture of this set has arrived; if that picture cannot be
			// loaded, the reading on screen stays and the dial no longer offers the missing one. So
			// the other layout's picture of a reading is never drawn, and a reading that fails to load
			// costs only that reading.
			g.forget();
			unavailable = [];
			cur = 'heat';
			inc = 'heat';
			wiping = false;
			wipe = 0;
			Promise.all([g.load('base', f.base, current), g.load('depth', f.depth, current), g.load('heat', f.heat, current)])
				.then(() => {
					// not for a set that was replaced, nor for a renderer that is gone (the context was
					// lost while the pictures were on their way: the flat figure is showing instead)
					if (mine !== epoch || gl !== g) return;
					glReady = true;
					canvas.classList.add('on');
					// the other two readings follow; a wipe waits for its picture
					for (const r of ['frame', 'points'] as const)
						g.load(r, f[r], current).catch(() => {
							if (current() && !unavailable.includes(r)) unavailable = [...unavailable, r];
						});
				})
				.catch(() => {
					if (mine === epoch) goFlat();
				});
		}

		function goFlat() {
			epoch++; // pictures still on their way belong to nothing now
			// the flat figure reads its own pictures: what the model could not load says nothing about it
			unavailable = [];
			gl?.dispose();
			gl = null;
			glReady = false;
			canvas.classList.remove('on');
			flat = true;
		}

		let plateWas: PlateId | null = null;
		function measure() {
			const r = pin.getBoundingClientRect();
			vw = r.width;
			vh = r.height;
			const id: PlateId = mqPhone.matches ? 'phone' : 'land';
			// (compared with a plain variable: reading the state here would tie this whole set-up to it)
			if (id !== plateWas) {
				plateWas = id;
				plateId = id;
				// the flat figure now reads the other plate's pictures (with WebGL, loadSet sees to it)
				if (!gl) unavailable = [];
			}
			box = rel(img);
			copyBox = rel(copyEl);
			copyBox.y -= docked;
			navBottom = root.querySelector('.nav')?.getBoundingClientRect().bottom ?? 64;
			side = getComputedStyle(copyEl).getPropertyValue('--side').trim() === '1';
			gl?.resize(vw, vh, Math.min(devicePixelRatio || 1, vw <= 520 ? 3 : 2));
			loadSet();
		}

		/** Where the lens may sit: over the model, clear of the text and the navigation. */
		function field(x: number, y: number, R: number): [number, number] {
			// 46 px clear of the text: the text only starts to fade when the rim comes within 36 px
			const minX = side ? copyBox.x + copyBox.w + R + 46 : R * 0.72;
			const minY = side ? 64 + R + 46 : copyBox.y + docked + copyBox.h + R + 46;
			return [clamp(x, Math.min(minX, vw - R * 0.72), vw - R * 0.72), clamp(y, Math.min(minY, vh - R * 0.6), vh - R * 0.6)];
		}

		/** How an overlay box stands to the glass: fully outside, fully under it, or crossed by the rim. */
		function veil(b: Box, R: number, rim: number): { o: number; under: boolean } {
			const nx = clamp(pos.x, b.x, b.x + b.w);
			const ny = clamp(pos.y, b.y, b.y + b.h);
			const near = Math.hypot(pos.x - nx, pos.y - ny);
			const fx = Math.max(Math.abs(pos.x - b.x), Math.abs(pos.x - b.x - b.w));
			const fy = Math.max(Math.abs(pos.y - b.y), Math.abs(pos.y - b.y - b.h));
			const far = Math.hypot(fx, fy);
			if (R > far) return { o: smooth(0, 44, R - far), under: true };
			return { o: smooth(0, 36, near - R - rim), under: false };
		}

		function frame(now: number) {
			raf = requestAnimationFrame(frame);
			const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
			last = now;
			time += dt;
			const k = (tau: number) => 1 - Math.exp(-dt / tau);

			const P = PLATES[plateId];
			const raw = -section.getBoundingClientRect().top / vh;
			const p = clamp(raw, 0, PINNED);
			// Once the stage is let go and scrolls away, the navigation gets a band of paper behind
			// it so the text passing under it stays readable.
			if (raw > PINNED + 0.004 !== band) {
				band = !band;
				root.toggleAttribute('data-nav-band', band);
			}
			// While the pin is being pushed up, the text gives back as much of that as keeps the door's
			// top rule 12 px clear of the navigation. The picture carries on; the door and the dial under
			// it stop together. Nothing moves before the stage is let go (and the door is read only then:
			// it is where it is drawn, less what it has already been given).
			const dock = raw > PINNED ? Math.max(0, navBottom + 12 - (doorEl.getBoundingClientRect().top - docked)) : 0;
			if (Math.abs(dock - docked) > 0.05) {
				docked = dock;
				copyEl.style.translate = dock ? `0 ${dock.toFixed(1)}px` : '';
			}
			ps = first ? p : ps + (p - ps) * k(0.09);
			const b = beat(P, ps);

			if (b.copy !== copy) copy = b.copy;
			if (b.reading !== scripted) {
				scripted = b.reading;
				manual = null;
			}
			if (b.open > 0.02) manual = null;
			const want = manual ?? b.reading;

			// The reading turns over in time, not by scroll: a short iris from the centre.
			const heading = wiping ? inc : cur;
			// A reading can be shown when its picture is in. What the lens goes to: the wanted reading
			// when it can be shown; otherwise the one on screen stays — unless that one has lost its
			// picture as well (the flat figure's picture failed after the reading was already up),
			// then it gives way to the heat reading. The dial and the sentence name that same reading,
			// so they never say one thing while the lens shows another.
			const shows = (r: Reading) => !unavailable.includes(r) && (flat || !gl || gl.has(r));
			const target: Reading = shows(want) ? want : shows(heading) || !shows('heat') ? heading : 'heat';
			if (target !== active) active = target;
			if (target !== heading) {
				if (wiping && wipe > 0.5) cur = inc;
				inc = target;
				wipe = 0;
				wiping = true;
			}
			if (wiping) {
				wipe += dt / 0.62;
				if (wipe >= 1) {
					cur = inc;
					wiping = false;
					wipe = 0;
				}
			}

			// Where the script wants the lens, in pin px.
			const s = box.w / P.w;
			const [cx, cy] = toCanvas(P, [b.u, b.v]);
			const R0 = P.lens * P.inner[2] * s;
			const rim = clamp(R0 * 0.027, 3, 5.5);
			let [tx, ty] = field(box.x + cx * s, box.y + cy * s, R0);

			// A fine pointer carries the lens; left alone it goes back to the script.
			const free = 1 - smooth(0, 0.2, b.open);
			// (not while the pointer is over the text column or the navigation: there it is reading or
			// pressing something, and the lens stays where the script put it)
			const over = ptr !== null && ptr.y > 64 && (side ? ptr.x > copyBox.x + copyBox.w + 12 : ptr.y > copyBox.y + copyBox.h + 12);
			const live = canHover && over && now - ptr!.t < 1800;
			follow += ((live ? 1 : 0) - follow) * k(live ? 0.18 : 0.45);
			if (ptr && follow > 0.001) {
				const [fx, fy] = field(ptr.x, ptr.y, R0);
				tx += (fx - tx) * follow * free;
				ty += (fy - ty) * follow * free;
			}
			// A finger can drag it (the drag has to start sideways; an up-down swipe scrolls).
			const held = drag !== null || now - dragAt.t < 1400;
			dragW += ((held ? 1 : 0) - dragW) * k(held ? 0.1 : 0.5);
			if (dragW > 0.001) {
				const [fx, fy] = field(dragAt.x, dragAt.y, R0);
				tx += (fx - tx) * dragW * free;
				ty += (fy - ty) * dragW * free;
			}
			if (first) {
				pos.x = tx;
				pos.y = ty;
			} else {
				pos.x += (tx - pos.x) * k(0.13);
				pos.y += (ty - pos.y) * k(0.13);
			}

			// Opening: the radius grows until the glass covers the screen.
			const cover = Math.hypot(Math.max(pos.x, vw - pos.x), Math.max(pos.y, vh - pos.y)) + rim + 80;
			if (flat || glReady) show = Math.min(1, show + dt / 1.15);
			const arrive = ease(show);
			// While the door is pointed at or focused, the lens swells a little: the one way on from
			// this page is answered by the one thing on it.
			lean += (((doorOver || doorFocus) && copy === 'door' ? 1 : 0) - lean) * k(0.22);
			const Rl = R0 * (1 + 0.14 * lean);
			const R = (Rl + (cover - Rl) * Math.pow(b.open, 1.3)) * (1 + (1 - arrive) * 0.09);
			const lift = 1 + (1 - arrive) * 2.4;

			// Overlays show only when they are wholly outside the glass (ink) or wholly under it (light).
			const vc = veil(copyBox, R, rim);
			const vn = veil({ x: 0, y: 0, w: vw, h: 64 }, R, rim);
			pin.style.setProperty('--veil', vc.o.toFixed(3));
			root.style.setProperty('--k6-nav-o', vn.o.toFixed(3));
			if (vc.under !== lit) lit = vc.under;
			if (vn.under !== navLit) {
				navLit = vn.under;
				root.toggleAttribute('data-nav-lit', navLit);
			}

			// The model shifts a little in depth: with the pointer, with the scroll, and on its own.
			const gx = (ptr && canHover ? (ptr.x / vw - 0.5) * -0.008 : 0) + Math.sin(time * 0.27) * 0.0011;
			const gy = (ptr && canHover ? (ptr.y / vh - 0.5) * -0.006 : 0) + (ps / PINNED - 0.5) * 0.005 + Math.cos(time * 0.21) * 0.0008;
			par.x += (gx - par.x) * k(0.4);
			par.y += (gy - par.y) * k(0.4);

			if (gl && glReady) {
				gl.draw({
					plate: [box.x, box.y, box.w, box.h],
					platePx: [P.w, P.h],
					lens: [pos.x, pos.y, R, rim],
					a: cur,
					b: inc,
					wipe: wiping ? ease(wipe) : 0,
					show: arrive,
					lift,
					time,
					par: [par.x, par.y]
				});
			} else if (flat) {
				const svg = pin.querySelector<SVGSVGElement>('svg.plate');
				if (svg) {
					const x = ((pos.x - box.x) / s).toFixed(1);
					const y = ((pos.y - box.y) / s).toFixed(1);
					for (const c of svg.querySelectorAll('circle')) {
						c.setAttribute('cx', x);
						c.setAttribute('cy', y);
						c.setAttribute('r', ((c.classList.contains('rim') ? R + rim / 2 : R) / s).toFixed(1));
					}
					svg.querySelector<SVGElement>('.rim')?.setAttribute('stroke-width', (rim / s).toFixed(1));
					svg.style.opacity = arrive.toFixed(3);
					for (const g of svg.querySelectorAll<SVGElement>('.rd')) {
						const r = g.dataset.r;
						g.style.opacity = r === cur ? '1' : r === inc && wiping ? ease(wipe).toFixed(3) : '0';
					}
				}
			}
			first = false;
		}

		const start = () => {
			if (!raf && seen && !document.hidden) {
				last = performance.now();
				raf = requestAnimationFrame(frame);
			}
		};
		const stop = () => {
			cancelAnimationFrame(raf);
			raf = 0;
		};
		const visible = () => (document.hidden ? stop() : start());

		const onMove = (e: PointerEvent) => {
			const r = pin.getBoundingClientRect();
			const x = e.clientX - r.left;
			const y = e.clientY - r.top;
			if (e.pointerType === 'touch') {
				if (drag && drag.id === e.pointerId) dragAt = { x: x - drag.x, y: y - drag.y, t: performance.now() };
			} else ptr = { x, y, t: performance.now() };
		};
		const onDown = (e: PointerEvent) => {
			if (e.pointerType !== 'touch') return;
			const r = pin.getBoundingClientRect();
			const x = e.clientX - r.left;
			const y = e.clientY - r.top;
			const R0 = PLATES[plateId].lens * PLATES[plateId].inner[2] * (box.w / PLATES[plateId].w);
			if (Math.hypot(x - pos.x, y - pos.y) > R0 * 1.15) return;
			drag = { id: e.pointerId, x: x - pos.x, y: y - pos.y };
			dragAt = { x: pos.x, y: pos.y, t: performance.now() };
		};
		const onUp = (e: PointerEvent) => {
			if (drag && drag.id === e.pointerId) {
				drag = null;
				dragAt.t = performance.now();
			}
		};
		const onLeave = () => (ptr = null);
		const doorEnter = () => (doorOver = true);
		const doorExit = () => (doorOver = false);
		const doorIn = () => (doorFocus = true);
		const doorOut = () => (doorFocus = false);

		if (!forceFlat) gl = createRenderer(canvas, goFlat);
		if (!gl) flat = true;
		measure();

		const ro = new ResizeObserver(measure);
		ro.observe(pin);
		const io = new IntersectionObserver(([entry]) => {
			seen = entry.isIntersecting;
			if (seen) start();
			else stop();
		});
		io.observe(section);
		mqPhone.addEventListener('change', measure);
		pin.addEventListener('pointermove', onMove);
		pin.addEventListener('pointerdown', onDown);
		pin.addEventListener('pointerleave', onLeave);
		doorEl.addEventListener('pointerenter', doorEnter);
		doorEl.addEventListener('pointerleave', doorExit);
		doorEl.addEventListener('focus', doorIn);
		doorEl.addEventListener('blur', doorOut);
		addEventListener('pointerup', onUp);
		addEventListener('pointercancel', onUp);
		document.addEventListener('visibilitychange', visible);
		// the text column settles after fonts arrive
		document.fonts?.ready.then(measure).catch(() => {});
		start();

		return () => {
			stop();
			ro.disconnect();
			io.disconnect();
			mqPhone.removeEventListener('change', measure);
			pin.removeEventListener('pointermove', onMove);
			pin.removeEventListener('pointerdown', onDown);
			pin.removeEventListener('pointerleave', onLeave);
			doorEl.removeEventListener('pointerenter', doorEnter);
			doorEl.removeEventListener('pointerleave', doorExit);
			doorEl.removeEventListener('focus', doorIn);
			doorEl.removeEventListener('blur', doorOut);
			removeEventListener('pointerup', onUp);
			removeEventListener('pointercancel', onUp);
			document.removeEventListener('visibilitychange', visible);
			root.style.removeProperty('--k6-nav-o');
			root.removeAttribute('data-nav-lit');
			root.removeAttribute('data-nav-band');
			epoch++;
			gl?.dispose();
			gl = null;
		};
	};
</script>

<section class="stage" style:--pinned={PINNED} {@attach run}>
	<div class="pin">
		<picture>
			<source media={PHONE_QUERY} srcset="media/phone-base.webp" width="1520" height="3288" />
			<img
				class="plate"
				src="media/land-base.webp"
				srcset="media/land-base-h.webp 1554w, media/land-base.webp 3108w"
				sizes="100vw"
				width="3108"
				height="1804"
				alt="A white architectural scale model on a pale plinth: an office building, a school with a courtyard, two apartment blocks and an energy plant with rooftop machines and two chimneys."
				fetchpriority="high"
				decoding="async"
			/>
		</picture>
		<canvas aria-hidden="true"></canvas>
		{#if flat}
			<svg class="plate lens" viewBox="0 0 {plate.w} {plate.h}" aria-hidden="true">
				<defs>
					<clipPath id="k6-glass"><circle cx="0" cy="0" r="0" /></clipPath>
				</defs>
				<g clip-path="url(#k6-glass)">
					{#each READINGS as r (r)}
						<g class="rd" data-r={r}>
							<rect x={-plate.w * 2} y={-plate.h * 2} width={plate.w * 5} height={plate.h * 5} fill={css(plate.flat[r])} />
							<image href={flatFiles[r]} width={plate.w} height={plate.h} onerror={() => missing(r)} />
						</g>
					{/each}
				</g>
				<circle class="rim" cx="0" cy="0" r="0" />
			</svg>
		{/if}

		<div class="copy" class:lit>
			<div class="blocks">
				<div class="block" class:on={copy === 'intro'}>
					<h1>Every building is doing more than it shows.</h1>
					<p class="lede">
						<span class="lab">{lab.name}</span> is the {lab.fullName} at {lab.university}. We read the energy moving through
						buildings, plants and districts, then model it, forecast it and make it work better.
					</p>
				</div>
				{#each READINGS as r (r)}
					<div class="block" class:on={copy === 'reading' && active === r}>
						<h2>{READ[r].line}</h2>
					</div>
				{/each}
				<div class="block" class:on={copy === 'wide'}>
					<h2>Open the lens all the way and a district reads as one system you can forecast and improve.</h2>
				</div>
				<div class="block last" class:on={copy === 'door'} inert={copy !== 'door'}>
					<a class="door" href="#top">
						<span class="go">Read the research</span>
						<span class="about">Thermal comfort, building energy systems, renewables, grid interaction and predictive control.</span>
					</a>
				</div>
			</div>
			<div class="dial" class:off={copy === 'wide'} role="group" aria-label="What the lens reads" inert={copy === 'wide'}>
				{#each READINGS as r (r)}
					<button type="button" aria-pressed={active === r} disabled={unavailable.includes(r)} onclick={() => pick(r)}
						>{READ[r].name}</button
					>
				{/each}
			</div>
		</div>

	</div>
	<span class="anchor" id="research"></span>
</section>

<style>
	.stage {
		position: relative;
		height: calc((var(--pinned) + 1) * 100svh);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		background: var(--k6-paper);
		touch-action: pan-y;
		--veil: 1;
	}
	.anchor {
		position: absolute;
		left: 0;
		top: calc(var(--pinned) * 100svh);
		width: 1px;
		height: 1px;
	}

	/* The plate: the whole render fits the screen with room for the text at its left, and it is
	   held at the bottom-right corner, where the plinth runs off the picture. */
	.plate {
		position: absolute;
		right: 0;
		bottom: 0;
		width: auto;
		max-width: none;
		height: min(calc(100vw * 1804 / 3108), calc(100svh * 1804 / 1674));
		aspect-ratio: 3108 / 1804;
		user-select: none;
		pointer-events: none;
	}
	@media (max-aspect-ratio: 5/4) {
		/* text above the model: no room is kept at the left */
		.plate {
			height: min(calc(100vw * 1804 / 2768), calc(100svh * 1804 / 1674));
		}
	}
	@media (max-aspect-ratio: 17/25) {
		/* the portrait plate fills the width and stands on the bottom edge; on short phones it sinks
		   by the strip of empty floor under the plinth so the text keeps its room */
		.plate {
			width: 100vw;
			height: auto;
			aspect-ratio: 1520 / 3288;
			bottom: calc(-1 * clamp(0px, 300px - (100svh - 100.8vw), 16.3vw));
		}
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.45s ease;
		pointer-events: none;
	}
	canvas:global(.on) {
		opacity: 1;
	}
	svg.lens {
		overflow: visible;
	}
	svg.lens .rd {
		opacity: 0;
	}
	svg.lens .rim {
		fill: none;
		stroke: #b9b6b0;
		filter: drop-shadow(0 6px 10px rgb(0 0 0 / 0.28));
	}

	.copy {
		--side: 1;
		--model-left: max(34.3vw, calc(100vw - 122svh));
		position: absolute;
		left: var(--k6-gut);
		top: 50%;
		width: min(440px, calc(var(--model-left) - var(--k6-gut) - 36px));
		transform: translateY(-48%);
		color: var(--k6-ink);
		opacity: var(--veil);
	}
	.blocks {
		display: grid;
	}
	.block {
		grid-area: 1 / 1;
		align-self: end;
		opacity: 0;
		visibility: hidden;
		transform: translateY(10px);
		transition:
			opacity 0.3s ease,
			transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1),
			visibility 0s 0.3s;
	}
	.block.on {
		opacity: 1;
		visibility: visible;
		transform: none;
		transition:
			opacity 0.45s ease 0.12s,
			transform 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) 0.12s;
	}
	h1,
	h2 {
		margin: 0;
		font-weight: 400;
		letter-spacing: -0.022em;
		line-height: 1.1;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(22px, min(3.05vw, 5.4svh), 46px);
	}
	h2 {
		font-size: clamp(21px, min(2.7vw, 4.9svh), 41px);
	}
	.lede {
		margin: clamp(12px, 2.4svh, 24px) 0 0;
		max-width: 34em;
		font-size: clamp(13.5px, min(1.14vw, 2.1svh), 17px);
		line-height: 1.5;
		color: var(--k6-ink-2);
	}
	.lab {
		text-transform: none;
	}
	.copy.lit {
		color: var(--k6-light);
	}

	.dial {
		display: flex;
		gap: 22px;
		margin-top: clamp(16px, 3.6svh, 40px);
		transition: opacity 0.3s ease;
	}
	.dial.off {
		opacity: 0;
	}
	.dial button {
		position: relative;
		padding: 10px 0 9px;
		border: 0;
		background: none;
		color: var(--k6-ink-2);
		font-family: var(--k6-engraved);
		font-stretch: 82%;
		font-size: 14px;
		font-weight: 500;
		letter-spacing: 0.012em;
		cursor: pointer;
		transition: color 0.25s;
	}
	.dial button::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: 2px;
		height: 2px;
		background: var(--k6-amber);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.dial button[aria-pressed='true'] {
		color: var(--k6-ink);
	}
	.dial button[aria-pressed='true']::after {
		transform: scaleX(1);
	}
	.dial button:hover {
		color: var(--k6-ink);
	}
	.dial button:disabled {
		color: var(--k6-ink-2);
		opacity: 0.45;
	}

	/* The one door: the page ends on a single way on, set as large as the opening sentence. */
	.door {
		display: grid;
		gap: clamp(6px, 1.2svh, 12px);
		padding: clamp(12px, 2.6svh, 26px) 0;
		border-top: 1px solid var(--k6-line);
		border-bottom: 1px solid var(--k6-line);
		color: inherit;
		text-decoration: none;
	}
	.go {
		font-size: clamp(22px, min(3.05vw, 5.4svh), 46px);
		letter-spacing: -0.022em;
		line-height: 1.08;
		transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.about {
		max-width: 30em;
		font-size: clamp(13.5px, min(1.1vw, 2svh), 16px);
		line-height: 1.45;
		color: var(--k6-ink-2);
	}
	.door:hover .go,
	.door:focus-visible .go {
		transform: translateX(10px);
	}

	:is(a, button):focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 4px;
	}

	@media (max-aspect-ratio: 5/4) {
		.copy {
			--side: 0;
			top: 92px;
			right: var(--k6-gut);
			width: auto;
			max-width: 560px;
			transform: none;
		}
		.block {
			align-self: start;
		}
		/* the door stands on the dial, so the two read as one closing group */
		.block.last {
			align-self: end;
		}
		h1 {
			font-size: clamp(26px, 7.2vw, 44px);
		}
		h2 {
			font-size: clamp(24px, 6.6vw, 40px);
		}
		.lede {
			margin-top: 14px;
			font-size: clamp(14.5px, 3.9vw, 17px);
		}
		.dial {
			margin-top: 18px;
		}
		.go {
			font-size: clamp(26px, 7.2vw, 44px);
		}
		.about {
			font-size: clamp(14px, 3.7vw, 16px);
		}
		.door {
			gap: 6px;
			padding: 14px 0;
		}
	}
</style>
