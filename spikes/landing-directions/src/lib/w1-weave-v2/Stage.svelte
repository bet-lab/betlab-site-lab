<script lang="ts">
	// The whole landing in one stage: photographs on a warm wall, a loom, the threads and the fabric.
	// One number drives it — `s`, the scroll position in stage heights (fixed for reduced-motion stills).
	import type { Attachment } from 'svelte/attachments';
	import { lab } from '#lib/content.js';
	import { photos, bandColors, warpColor, copy, BANDS, FACADE_BANDS } from './content.js';
	import { geometry, state, coverDraw, T, clamp, SLOT_GAP, type Geometry, type Rect } from './layout.js';
	import { makeSeries } from './series.js';
	import { createWeave, type WeaveRenderer } from './weave.js';
	import { drawThreads, type Marker, type Thread } from './threads.js';

	let {
		still,
		ontone,
		eager = false,
		label = 'W1 landing',
		doorsId,
		line
	}: {
		/** Fixed scroll position (reduced motion). Omit to follow the scroll of the parent track. */
		still?: number;
		ontone?: (tone: 'photo' | 'wall' | 'paper') => void;
		eager?: boolean;
		label?: string;
		/** Anchor for the skip link (one stage per page). */
		doorsId?: string;
		/** Still mode: the one scene line to show (index), or none. */
		line?: number;
	} = $props();

	const facade = photos[0];
	const tall = facade.tall!;
	const portraitMedia = '(max-width: 899px) and (min-height: 560px), (max-aspect-ratio: 102/100)';

	const run: Attachment<HTMLElement> = (stage) => {
		const figs: Record<string, HTMLElement> = {};
		const imgs: Record<string, HTMLImageElement> = {};
		for (const el of stage.querySelectorAll<HTMLElement>('[data-photo]')) {
			figs[el.dataset.photo!] = el;
			imgs[el.dataset.photo!] = el.querySelector('img')!;
		}
		const loomEl = stage.querySelector<HTMLElement>('.loom')!;
		const glCanvas = stage.querySelector<HTMLCanvasElement>('canvas.cloth')!;
		const thCanvas = stage.querySelector<HTMLCanvasElement>('canvas.threads')!;
		const heroEl = stage.querySelector<HTMLElement>('.hero')!;
		const lineEls = [...stage.querySelectorAll<HTMLElement>('.line')];
		const tagEl = stage.querySelector<HTMLElement>('.loom-tag')!;
		const doorEls = [...stage.querySelectorAll<HTMLElement>('.door')];
		const doorsEl = stage.querySelector<HTMLElement>('.doors')!;
		const track = stage.parentElement!;
		const ctx = thCanvas.getContext('2d');

		const weave: WeaveRenderer = createWeave(glCanvas);
		let g: Geometry | null = null;
		let dpr = 1;
		let lastKey = '';
		let lastTone = '';
		let raf = 0;
		let visible = true;
		const t0 = performance.now();
		const reduced = still !== undefined;

		const resize = () => {
			const vw = stage.clientWidth;
			const vh = stage.clientHeight;
			if (!vw || !vh) return;
			dpr = Math.min(2, window.devicePixelRatio || 1);
			const ng = geometry(vw, vh);
			const specChanged = !g || g.cols !== ng.cols || g.rows !== ng.rows;
			g = ng;
			stage.style.setProperty('--w-margin', `${ng.portrait ? 16 : ng.margin}px`);
			stage.style.setProperty('--w-margin-b', `${ng.portrait ? 20 : Math.round(ng.margin * 0.72)}px`);
			weave.resize(vw, vh, dpr);
			thCanvas.width = Math.round(vw * dpr);
			thCanvas.height = Math.round(vh * dpr);
			if (specChanged) {
				weave.setSpec({
					cols: ng.cols,
					rows: ng.rows,
					ppb: ng.ppb,
					bands: BANDS,
					data: makeSeries(BANDS, ng.cols),
					colors: bandColors,
					warp: warpColor
				});
			}
			lastKey = '';
		};

		/** Phones: where a thread leaves its print and which slot of the lane it takes (layout.ts). */
		// The lane slides out with the prints as the cloth grows, so every thread stays on its print.
		const laneOf = (id: string, r: Rect, markerX: number, band: number, out: number): Thread['lane'] => {
			const slot = g!.slots[band] + out;
			if (id === 'facade') return { behind: r, slot, reach: g!.slots[FACADE_BANDS - 1] + out };
			const y0 = r.y + r.h;
			const x = id === 'street' ? slot : clamp(markerX, r.x + 10, r.x + r.w - 10);
			const order = Math.max(0, FACADE_BANDS + 3 - band);
			return { behind: r, slot, run: { x, y0, yh: Math.max(y0 + 4, g!.runTop + order * SLOT_GAP) } };
		};

		const place = (el: HTMLElement, r: Rect) => {
			el.style.transform = `translate3d(${r.x.toFixed(2)}px, ${r.y.toFixed(2)}px, 0)`;
			el.style.width = `${r.w.toFixed(2)}px`;
			el.style.height = `${r.h.toFixed(2)}px`;
		};

		const frame = (now: number) => {
			raf = 0;
			if (!g) resize();
			if (!g) return;
			const time = reduced ? 30 : (now - t0) / 1000;
			const vh = g.vh;
			const s = reduced ? still! : clamp(-track.getBoundingClientRect().top / vh, 0, T.pin);
			const st = state(g, s);

			// Photographs.
			const markers: Marker[] = [];
			const threads: Thread[] = [];
			const pitch = st.fabric.h / g.rows;
			// The opening photograph breathes very slowly while it fills the screen (markers ride along).
			const breathe = reduced ? 0 : 1 - clamp(s / T.shrink[1]);
			if (breathe > 0) {
				const f = st.photos[0];
				const k = 1 + 0.035 * breathe;
				const dx = Math.sin(time * 0.13) * 12 * breathe;
				const dy = Math.cos(time * 0.1) * 7 * breathe;
				f.rect = {
					x: f.rect.x - (f.rect.w * (k - 1)) / 2 + dx,
					y: f.rect.y - (f.rect.h * (k - 1)) / 2 + dy,
					w: f.rect.w * k,
					h: f.rect.h * k
				};
			}
			photos.forEach((p, pi) => {
				const ps = st.photos[pi];
				const el = figs[p.id];
				place(el, ps.rect);
				el.style.opacity = ps.opacity.toFixed(3);
				el.style.visibility = ps.opacity < 0.002 ? 'hidden' : 'visible';
				el.style.setProperty('--f', `${ps.frame.toFixed(2)}px`);
				el.style.setProperty('--lift', (ps.frame / g!.frameW).toFixed(3));
				// Keep the stock tag on screen when the photograph overflows the stage.
				el.style.setProperty('--ox', `${Math.max(0, ps.rect.x + ps.rect.w - g!.vw).toFixed(1)}px`);
				el.style.setProperty('--ol', `${Math.max(0, -ps.rect.x).toFixed(1)}px`);
				el.style.setProperty('--oy', `${Math.max(0, ps.rect.y + ps.rect.h - g!.vh).toFixed(1)}px`);
				imgs[p.id].style.objectPosition = `${(ps.pos[0] * 100).toFixed(2)}% ${(ps.pos[1] * 100).toFixed(2)}%`;
				const file = ps.tall && p.tall ? p.tall : p.wide;
				const img = { x: ps.rect.x + ps.frame, y: ps.rect.y + ps.frame, w: ps.rect.w - ps.frame * 2, h: ps.rect.h - ps.frame * 2 };
				const d = coverDraw(img, file.w, file.h, ps.pos);
				p.markers.forEach(([ox, oy], j) => {
					const at = {
						x: d.x + ((ox - file.crop.x) / file.crop.w) * d.w,
						y: d.y + ((oy - file.crop.y) / file.crop.h) * d.h
					};
					const band = p.bands[j];
					const age =
						p.id === 'facade'
							? time - (0.35 + j * 0.11)
							: (s - (T.salon[0] + 0.16 + pi * 0.07 + j * 0.04)) * 5;
					// Phones: the window answers when its thread leaves (a second ring), since the thread
					// itself comes out from behind the print.
					const sent = st.threadAge[band] / 0.12;
					markers.push({
						at,
						clip: img,
						opacity: ps.opacity,
						age,
						size: g!.portrait ? 7 : 9,
						call: g!.portrait && !reduced && sent > 0 && sent < 1 ? sent : -1
					});
					threads.push({
						from: at,
						to: { x: st.fabric.x - 0.5, y: st.fabric.y + (band * g!.ppb + 0.5) * pitch },
						q: st.threadQ[band],
						color: bandColors[band],
						alpha: st.threadAlpha * ps.opacity * (age > 0 ? 1 : 0),
						dangle: band === 0 && age > 0.6 && !reduced,
						seed: band,
						lane: g!.portrait ? laneOf(p.id, ps.rect, at.x, band, st.out) : undefined
					});
				});
			});

			// Loom and fabric.
			place(loomEl, st.loom);
			const k = st.fabric.w / g.fabric.w;
			loomEl.style.setProperty('--f', `${(g.frameW * k).toFixed(2)}px`);
			const ext = Math.max(0, (st.fabric.y - st.loom.y - g.frameW * k) / pitch);
			const key = [st.fabric.x, st.fabric.y, st.fabric.w, st.wovenA, st.wovenB].map((v) => v.toFixed(2)).join();
			if (key !== lastKey) {
				lastKey = key;
				weave.render({
					fabric: st.fabric,
					wovenA: st.wovenA,
					wovenB: st.wovenB,
					split: FACADE_BANDS * g.ppb,
					ext,
					alpha: 1
				});
			}

			// Threads and markers.
			if (ctx) {
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				ctx.clearRect(0, 0, g.vw, g.vh);
				const behind = st.photos[0].rect;
				drawThreads(ctx, threads, markers, {
					time,
					sway: !reduced,
					width: g.portrait ? 1.8 : 2.4,
					lane: { top: behind.y + behind.h, bottom: st.fabric.y + st.fabric.h, under: behind }
				});
				// The shuttle: a small white block riding the head of the pick being thrown.
				const rowsA = FACADE_BANDS * g.ppb;
				const rowsB = g.rows - rowsA;
				let row = -1;
				let prog = 0;
				if (st.wovenB > 0 && st.wovenB < rowsB) {
					row = rowsA + Math.floor(st.wovenB);
					prog = st.wovenB % 1;
				} else if (st.wovenA > 0 && st.wovenA < rowsA) {
					row = Math.floor(st.wovenA);
					prog = st.wovenA % 1;
				}
				if (row >= 0 && st.threadAlpha > 0.01) {
					// Every band's first pick runs left to right, from where its thread comes in.
					const ltr = (row % g.ppb) % 2 === 0;
					const hx = st.fabric.x + (ltr ? prog : 1 - prog) * g.cols * pitch;
					const hy = st.fabric.y + (row + 0.5) * pitch;
					const w = Math.max(9, pitch * 2.2);
					const h = Math.max(4, pitch * 0.9);
					const x = ltr ? hx - w * 0.15 : hx - w * 0.85;
					ctx.fillStyle = 'rgba(30, 22, 14, 0.28)';
					ctx.fillRect(x + 1, hy - h / 2 + 1.5, w, h);
					ctx.fillStyle = '#fffdf8';
					ctx.fillRect(x, hy - h / 2, w, h);
					ctx.fillStyle = 'rgba(35, 38, 47, 0.55)';
					ctx.fillRect(ltr ? x + w - 1.5 : x, hy - h / 2, 1.5, h);
				}
			}

			// Words.
			heroEl.style.opacity = st.hero.toFixed(3);
			heroEl.style.transform = `translate3d(0, ${(-(1 - st.hero) * 28).toFixed(1)}px, 0)`;
			heroEl.style.visibility = st.hero < 0.002 ? 'hidden' : 'visible';
			lineEls.forEach((el, i) => {
				const o = reduced ? (line === i ? 1 : 0) : st.lines[i];
				el.style.opacity = o.toFixed(3);
				el.style.transform = `translate3d(${g!.margin}px, ${(g!.lineY + (1 - o) * 12).toFixed(1)}px, 0)`;
				el.style.visibility = o < 0.002 ? 'hidden' : 'visible';
			});
			tagEl.style.opacity = st.caption.toFixed(3);
			const tagY = g.portrait ? st.loom.y - 17 : st.loom.y + st.loom.h + 10;
			tagEl.style.transform = `translate3d(${(st.loom.x + st.loom.w).toFixed(1)}px, ${tagY.toFixed(1)}px, 0) translateX(-100%)`;
			doorEls.forEach((el, i) => {
				const d = st.doors[i];
				el.style.opacity = d.toFixed(3);
				el.style.transform = `translate3d(0, ${((1 - d) * 70).toFixed(1)}px, 0)`;
			});
			doorsEl.classList.toggle('open', st.doors[1] > 0.5);

			if (st.tone !== lastTone) {
				lastTone = st.tone;
				ontone?.(st.tone);
			}
			if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(frame);
		};

		const kick = () => {
			if (!raf) raf = requestAnimationFrame(frame);
		};
		const ro = new ResizeObserver(() => {
			resize();
			kick();
		});
		ro.observe(stage);
		const io = new IntersectionObserver(([e]) => {
			visible = e.isIntersecting;
			if (visible) kick();
		});
		io.observe(stage);
		const onVis = () => {
			if (!document.hidden) kick();
		};
		document.addEventListener('visibilitychange', onVis);
		// Images change the cover maths only through their known sizes; still redraw once decoded.
		for (const img of Object.values(imgs)) img.addEventListener('load', kick);
		resize();
		kick();

		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
			document.removeEventListener('visibilitychange', onVis);
			for (const img of Object.values(imgs)) img.removeEventListener('load', kick);
			weave.dispose();
		};
	};

	/** Keyboard users who reach a door while it is still below the cloth are scrolled to it. */
	function revealDoors() {
		if (still !== undefined) return;
		const track = document.querySelector<HTMLElement>('.w-track');
		if (!track) return;
		const vh = track.firstElementChild?.clientHeight ?? innerHeight;
		const target = track.offsetTop + (T.doors[1] + 0.06) * vh;
		if (Math.abs(scrollY - target) > 4) scrollTo({ top: target });
	}
</script>

<section class="stage" class:still={still !== undefined} aria-label={label} {@attach run}>
	{#each photos as p, i (p.id)}
		<figure class="print" data-photo={p.id} class:first={i === 0}>
			<picture>
				{#if p.tall}
					<source media={portraitMedia} type="image/avif" srcset={tall.avif} />
					<source media={portraitMedia} type="image/webp" srcset={tall.webp} />
				{/if}
				<source type="image/avif" srcset={p.wide.avif} />
				<img
					src={p.wide.webp}
					alt={p.alt}
					width={p.wide.w}
					height={p.wide.h}
					loading={i === 0 && eager ? 'eager' : 'lazy'}
					fetchpriority={i === 0 && eager ? 'high' : 'auto'}
					decoding="async"
				/>
			</picture>
			<span class="stock">Temporary stock</span>
		</figure>
	{/each}

	<div class="loom" aria-hidden="true"></div>
	<canvas class="cloth" aria-hidden="true"></canvas>
	<canvas class="threads" aria-hidden="true"></canvas>

	<div class="hero">
		<h1>
			{#each copy.headline as l (l)}<span>{l}</span>{/each}
		</h1>
		<p class="who">
			<span class="name">{lab.name}</span>
			{lab.fullName}, {lab.school}, {lab.university}
		</p>
	</div>

	{#each copy.lines as l (l.id)}
		<p class="line"><span class="n">{l.n}</span>{l.text}</p>
	{/each}

	<p class="loom-tag">Illustrative · synthetic series</p>

	<!-- In the reduced layout every still renders this nav, but only the last one shows it: the
	     hidden copies must not take focus or be announced. -->
	<nav class="doors" id={doorsId} aria-label="Next" inert={still !== undefined && !doorsId} onfocusin={revealDoors}>
		{#each copy.doors as d (d.id)}
			<a class="door" href="#top">
				<span class="n">{d.n}</span>
				<span class="name">{d.name}</span>
				<span class="desc">{d.line}</span>
				<span class="arrow" aria-hidden="true">
					<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" /></svg>
				</span>
			</a>
		{/each}
	</nav>
</section>

<style>
	.stage {
		--w-margin: clamp(40px, 5.5vw, 104px);
		--w-margin-b: clamp(29px, 4vw, 75px);
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
		background:
			radial-gradient(120% 90% at 18% -10%, rgba(255, 251, 243, 0.95), rgba(255, 251, 243, 0) 60%),
			linear-gradient(180deg, var(--w-wall) 0%, var(--w-wall-2) 100%);
		contain: layout paint;
	}
	.stage.still {
		position: relative;
	}
	.print,
	.loom,
	canvas,
	.line,
	.loom-tag {
		position: absolute;
		left: 0;
		top: 0;
		margin: 0;
	}
	.print {
		--f: 0px;
		--lift: 0;
		width: 100%;
		height: 100%;
		box-sizing: border-box;
		padding: var(--f);
		background: linear-gradient(135deg, #dcc7a2, #c4a97f 55%, #b99c71);
		box-shadow:
			0 1px 2px rgba(40, 28, 16, calc(0.28 * var(--lift))),
			0 14px 22px -10px rgba(40, 28, 16, calc(0.3 * var(--lift))),
			0 34px 60px -24px rgba(40, 28, 16, calc(0.22 * var(--lift)));
		will-change: transform;
	}
	.print.first {
		z-index: 1;
	}
	.print picture,
	.print img {
		display: block;
		width: 100%;
		height: 100%;
	}
	.print img {
		object-fit: cover;
		background: #c9b48e;
	}
	.stock {
		position: absolute;
		right: calc(var(--f) + 6px + var(--ox, 0px));
		bottom: calc(var(--f) + 6px + var(--oy, 0px));
		padding: 2px 5px;
		background: rgba(26, 22, 18, 0.55);
		color: rgba(255, 255, 255, 0.86);
		font: 400 9.5px/1.3 var(--w-mono);
		letter-spacing: 0.02em;
		white-space: nowrap;
		pointer-events: none;
	}
	.print:not(.first) .stock {
		font-size: 8.5px;
	}
	@media (max-width: 899px) and (min-height: 560px), (max-aspect-ratio: 102/100) {
		/* Phones: the facade's lowest markers sit in its bottom right corner, so its tag moves left
		   (and takes the salon size, clear of the next marker). */
		.print.first .stock {
			right: auto;
			left: calc(var(--f) + 5px + var(--ol, 0px));
			bottom: calc(var(--f) + 5px + var(--oy, 0px));
			padding: 2px 4px;
			font-size: 8px;
		}
	}
	.loom {
		--f: 7px;
		box-sizing: border-box;
		border: var(--f) solid #c9ae84;
		border-image: linear-gradient(135deg, #dcc7a2, #c4a97f 55%, #b39567) 1;
		background: linear-gradient(180deg, rgba(120, 90, 60, 0.05), rgba(120, 90, 60, 0.02));
		box-shadow:
			0 1px 2px rgba(40, 28, 16, 0.25),
			0 14px 22px -10px rgba(40, 28, 16, 0.25),
			0 34px 60px -24px rgba(40, 28, 16, 0.2),
			inset 0 2px 6px rgba(40, 28, 16, 0.12);
		will-change: transform;
	}
	canvas {
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
	canvas.cloth {
		z-index: 2;
	}
	canvas.threads {
		z-index: 3;
	}
	.hero {
		position: absolute;
		left: var(--w-margin);
		bottom: var(--w-margin-b);
		z-index: 4;
		width: min(536px, calc(100% - 40px));
		box-sizing: border-box;
		padding: 28px 32px 26px;
		background: rgba(250, 247, 241, 0.97);
		box-shadow:
			0 1px 2px rgba(30, 22, 14, 0.16),
			0 18px 40px -18px rgba(30, 22, 14, 0.35);
		will-change: transform, opacity;
	}
	h1 {
		margin: 0;
		font: 400 36px/1.12 var(--w-serif);
		font-optical-sizing: auto;
		letter-spacing: -0.012em;
		color: var(--w-ink);
		text-wrap: balance;
	}
	h1 span {
		display: block;
	}
	.who {
		margin: 18px 0 0;
		font: 400 13.5px/1.45 var(--w-sans);
		color: var(--w-muted);
		max-width: 34ch;
	}
	.who .name {
		color: var(--w-ink);
		font-weight: 500;
		margin-right: 0.35em;
	}
	.line {
		z-index: 3;
		display: flex;
		align-items: baseline;
		gap: 14px;
		font: 400 26px/1.2 var(--w-serif);
		font-optical-sizing: auto;
		letter-spacing: -0.008em;
		color: var(--w-ink);
		white-space: nowrap;
		will-change: transform, opacity;
	}
	.line .n,
	.door .n {
		font: 400 11px/1 var(--w-mono);
		letter-spacing: 0.04em;
		color: var(--w-muted);
		transform: translateY(-3px);
	}
	.loom-tag {
		z-index: 3;
		font: 400 10.5px/1.2 var(--w-mono);
		letter-spacing: 0.02em;
		color: var(--w-muted);
		white-space: nowrap;
	}
	.doors {
		position: absolute;
		left: var(--w-margin);
		right: var(--w-margin);
		bottom: 40px;
		z-index: 5;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
		pointer-events: none;
	}
	.doors:global(.open) {
		pointer-events: auto;
	}
	.door {
		position: relative;
		display: grid;
		grid-template-columns: 1fr auto;
		grid-template-rows: auto 1fr auto;
		min-height: 212px;
		box-sizing: border-box;
		padding: 24px 28px 26px;
		background: var(--w-paper);
		color: var(--w-ink);
		text-decoration: none;
		box-shadow:
			0 1px 2px rgba(30, 22, 14, 0.2),
			0 24px 48px -22px rgba(30, 22, 14, 0.5);
		opacity: 0;
		transition:
			background-color 0.2s ease,
			box-shadow 0.25s ease;
		will-change: transform, opacity;
	}
	.door:hover {
		background: #fffdf8;
		box-shadow:
			0 1px 2px rgba(30, 22, 14, 0.2),
			0 30px 56px -22px rgba(30, 22, 14, 0.6);
	}
	.door:focus-visible {
		outline: 2px solid var(--w-ink);
		outline-offset: 3px;
	}
	.door .name {
		grid-column: 1;
		grid-row: 2;
		align-self: end;
		font: 400 54px/1 var(--w-serif);
		font-optical-sizing: auto;
		letter-spacing: -0.02em;
	}
	.door .desc {
		grid-column: 1;
		grid-row: 3;
		margin-top: 14px;
		font: 400 15px/1.4 var(--w-sans);
		color: var(--w-muted);
	}
	.door .arrow {
		grid-column: 2;
		grid-row: 3;
		align-self: end;
		display: inline-flex;
		transition: transform 0.25s cubic-bezier(0.2, 0.7, 0.1, 1);
	}
	.door:hover .arrow {
		transform: translateX(6px);
	}
	.stage.still .door {
		opacity: 1;
	}

	@media (max-width: 899px) and (min-height: 560px), (max-aspect-ratio: 102/100) {
		.stage {
			--w-margin: 16px;
			--w-margin-b: 20px;
		}
		.hero {
			left: 16px;
			right: 16px;
			width: auto;
			bottom: 20px;
			padding: 20px 20px 18px;
		}
		h1 {
			font-size: 27px;
		}
		.who {
			font-size: 12.5px;
			margin-top: 12px;
		}
		.line {
			font-size: 18px;
			gap: 10px;
			white-space: normal;
			max-width: calc(100vw - 40px);
		}
		.doors {
			left: 16px;
			right: 16px;
			bottom: 18px;
			grid-template-columns: 1fr;
			gap: 10px;
		}
		.door {
			min-height: 0;
			padding: 18px 20px 18px;
			grid-template-rows: auto auto auto;
		}
		.door .name {
			font-size: 36px;
			margin-top: 10px;
		}
		.door .desc {
			margin-top: 6px;
			font-size: 14px;
		}
	}
</style>
