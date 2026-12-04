<script lang="ts">
	// P1 v2 — overprint, with a redesigned ink set. Photographs become one-ink halftone sheets that
	// slide onto the paper and overprint; where two inks overlap the press lays a chosen third
	// colour (see media.ts) instead of a multiply, so the overlap stays clear at any dot size.
	// `?ink=b` and `?ink=c` open the two ink sets that were not chosen.
	// The screen coarsens and refines as you scroll; a round window opens
	// exactly over a valve handwheel, shows a rooftop fan in the same circle, grows to the full
	// screen and lets go of the ink. A paper panel then rises with the two doors.
	//
	// Layers, back to front: the page's paper colour; the plain <img> sheets (tinted in CSS, so
	// the first paint is already a print); the opaque WebGL press, which fades in over them once it
	// has drawn a frame; then the text. Without WebGL2 the CSS sheets stay and the window is a
	// clip-path circle on the film.
	import '@fontsource-variable/archivo';
	import '@fontsource-variable/spline-sans-mono';
	import { onMount, tick } from 'svelte';
	import SpikeBadge from '#lib/SpikeBadge.svelte';
	import Nav from '#lib/p1-print-v2/Nav.svelte';
	import { lab, nav } from '#lib/content.js';
	import { DEFAULT_INK, INK_SETS, PAPER, PHOTOS, VIDEO, inkSetFromSearch, type InkKey, type PlateId, type Rgb } from '#lib/p1-print-v2/media.js';
	import { T, frameAt, layout, clamp, easeOut, type Layout, type SheetId } from '#lib/p1-print-v2/score.js';
	import { Press, type PlateCmd } from '#lib/p1-print-v2/press.js';

	// The sheet's id is also its ink's key in the ink set; `slot` is that ink's channel in the press.
	const SHEETS: { id: SheetId; slot: 0 | 1 | 2 | 3; angle: number; screen: string; gamma: number; max: number; pos: string }[] = [
		{ id: 'a', slot: 0, angle: 15, screen: '15°', gamma: 1.05, max: 0.9, pos: '50% 50%' },
		{ id: 'b', slot: 1, angle: 75, screen: '75°', gamma: 1.35, max: 0.86, pos: '75% 50%' },
		{ id: 'c', slot: 2, angle: 45, screen: '45°', gamma: 1.1, max: 0.88, pos: '50% 35%' },
		{ id: 'y', slot: 3, angle: 0, screen: 'solid', gamma: 1, max: 1, pos: '50% 50%' }
	];
	const STRIP: InkKey[] = ['a', 'b', 'c', 'y'];
	const DOORS: { id: string; title: string; line: string; plate: PlateId; slot: 0 | 1; angle: number }[] = [
		{ id: 'research', title: 'Research', line: 'Read the work', plate: 'a', slot: 0, angle: 15 },
		{ id: 'join', title: 'Join', line: 'Study and build with us', plate: 'b', slot: 1, angle: 75 }
	];
	const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

	// The prerendered page carries the chosen set; `?ink=` is read once the page is in the browser.
	let inks = $state.raw(INK_SETS[DEFAULT_INK]);
	const alt = (id: PlateId) => `${PHOTOS[id].subject}, printed in ${inks.name[id].toLowerCase()} ink as a halftone.`;

	let reduced = $state(false);
	let mounted = $state(false);
	let gl = $state(false);
	let tall = $state(false);

	let root: HTMLDivElement;
	let run: HTMLElement;
	let stage: HTMLDivElement;
	let sheetsBox: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let hero: HTMLElement;
	let strip: HTMLDivElement;
	let doorsEl: HTMLElement;
	let film: HTMLDivElement | undefined = $state();
	let video: HTMLVideoElement | undefined = $state();
	const sheetEls: Partial<Record<SheetId, HTMLDivElement>> = $state({});
	const capEls: HTMLElement[] = $state([]);
	const guideEls: HTMLDivElement[] = $state([]);
	const swatchEls: HTMLElement[] = $state([]);
	const hover = [0, 0];
	const hoverTo = [0, 0];

	onMount(() => {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		reduced = mq.matches;
		inks = inkSetFromSearch(location.search);
		const set = inks;
		const inkList = [set.ink.a, set.ink.b, set.ink.c, set.ink.y] as const;
		const pairList = [set.over.ab, set.over.ac, set.over.bc, set.over.by] as const;
		mounted = true;

		let L: Layout = layout(stage.clientWidth || innerWidth, stage.clientHeight || innerHeight);
		tall = L.mobile;
		let press: Press | null = null;
		let raf = 0;
		let disposed = false;
		let hidden = document.hidden;
		let drawn = false;
		let sm = -1;
		let last = performance.now();
		const t0 = last;
		let dirty = true;
		// What a frame's result means for the screen. A printed frame takes over from the CSS print
		// underneath; one that could not be printed (the GPU did not give the coverage target, for
		// instance after a resize) hands the screen back to it. The still layout draws only when asked,
		// so it has to ask for the next one itself.
		// After a miss the WebGL print has to succeed several frames running before it takes the screen
		// again, so a GPU that fails every other frame does not make the two prints flicker.
		// `tries` counts the frames asked for while the WebGL print is not on screen. It is one count
		// for misses and for the successes of an unfinished streak alike, so no pattern of failures
		// (every frame, every other frame) keeps the still layout drawing for ever: after TRIES frames
		// (about four seconds) the CSS print stays, until a new size or a restored context.
		const TRIES = 240;
		let tries = 0;
		let streak = 0;
		let missed = false;
		const again = () => {
			if (tries < TRIES) {
				tries++;
				dirty = true;
			}
		};
		const settle = (printed: boolean) => {
			if (printed) {
				streak++;
				if (!drawn && streak >= (missed ? 8 : 1)) {
					drawn = true;
					gl = true;
					tries = 0;
				}
				if (!drawn) again();
				return;
			}
			streak = 0;
			missed = true;
			if (drawn) {
				drawn = false;
				gl = false;
			}
			again();
		};
		let filmEl: HTMLVideoElement | null = null;
		// Film playback state. A refused play() (autoplay blocked, low power mode) leaves the video
		// paused, so without `filmBlocked` every frame would ask again. The poster stands in until the
		// window is approached anew or the visitor makes a gesture.
		let filmWanted = false;
		let filmPending = false;
		let filmBlocked = false;

		const dpr = () => Math.min(2, window.devicePixelRatio || 1);
		// the canvas's own box (it excludes a classic scrollbar, unlike innerWidth)
		const fit = () => press?.resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, dpr());

		const measure = () => {
			// The collage is laid out inside .sheets: the whole stage while pinned (inset 0), a block of one
			// screen in the reduced layout, where the stage itself is as tall as all its content.
			const box = sheetsBox ?? stage;
			L = layout(box.clientWidth || innerWidth, box.clientHeight || innerHeight);
			if (L.mobile !== tall) tall = L.mobile;
			fit();
			// a new size is a new chance for the GPU: the still layout may ask again
			tries = 0;
			dirty = true;
		};

		// --- the press -------------------------------------------------------------------------
		const startPress = () => {
			press = Press.create(canvas);
			if (!press) return;
			fit();
			const load = (id: string, src: string) =>
				new Promise<void>((res) => {
					const img = new Image();
					img.decoding = 'async';
					img.src = src;
					img
						.decode()
						.then(() => {
							if (!disposed && press) press.addImage(id, img);
							dirty = true;
							res();
						})
						.catch(() => res());
				});
			// A first (it is on the first screen), the rest straight after
			load('a', PHOTOS.a.src).then(() => {
				load('b', PHOTOS.b.src);
				load('c', PHOTOS.c.src);
				load('poster', L.clip.poster);
			});
		};

		const onLost = (e: Event) => {
			e.preventDefault();
			press = null;
			filmEl = null;
			gl = false;
			drawn = false;
		};
		const onRestored = () => {
			tries = 0;
			startPress();
		};
		canvas.addEventListener('webglcontextlost', onLost);
		canvas.addEventListener('webglcontextrestored', onRestored);

		try {
			startPress();
		} catch {
			press = null;
		}

		// --- per-frame ---------------------------------------------------------------------------
		const px = (v: number) => `${Math.round(v * 100) / 100}px`;
		const place = (el: HTMLElement | undefined, r: { x: number; y: number; w: number; h: number }) => {
			if (!el) return;
			el.style.left = px(r.x);
			el.style.top = px(r.y);
			el.style.width = px(r.w);
			el.style.height = px(r.h);
		};

		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			if (hidden || disposed) return;
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			const time = (now - t0) / 1000;
			const H = L.H;

			// reads first
			const runTop = run.getBoundingClientRect().top;
			const doorsTop = doorsEl.getBoundingClientRect().top;
			const swatchRects = swatchEls.map((el) => el.getBoundingClientRect());

			if (reduced) {
				if (!dirty) return;
				dirty = false;
				drawReduced(doorsTop, swatchRects);
				return;
			}

			const target = clamp(-runTop / H, 0, T.end + 1);
			sm = sm < 0 ? target : sm + (target - sm) * (1 - Math.exp(-dt / 0.085));
			if (Math.abs(target - sm) < 0.0004) sm = target;
			const s = Math.min(sm, T.end);
			const F = frameAt(s, L);
			// once the run is over the stage scrolls away with the page
			const shift = Math.min(0, runTop + T.end * H);
			const intro = easeOut(clamp((time - 0.15) / 1.5));
			const introCell = 0.3 + 0.7 * intro;

			// DOM: sheets (marks, fallback images), hero, captions, guides, colour strip
			for (const { id } of SHEETS) {
				const st = F.sheets[id];
				const el = sheetEls[id];
				if (!el) continue;
				place(el, st.rect);
				el.style.setProperty('--marks', st.marks.toFixed(3));
			}
			hero.style.opacity = F.hero.toFixed(3);
			hero.style.transform = `translate3d(0, ${(-40 * (1 - F.hero)).toFixed(2)}px, 0)`;
			F.captions.forEach((v, i) => {
				const el = capEls[i];
				if (!el) return;
				el.style.opacity = v.toFixed(3);
				el.style.transform = `translate3d(0, ${(14 * (1 - v)).toFixed(2)}px, 0)`;
			});
			guideEls.forEach((el, i) => {
				el.style.top = px(L.guides[i] ?? 0);
				el.style.setProperty('--draw', F.guide.draw.toFixed(3));
				el.style.opacity = (F.guide.draw > 0 ? F.guide.alpha : 0).toFixed(3);
			});
			const down = 1 + (s > 0.68 ? 1 : 0) + (s > 1.08 ? 1 : 0) + (s > 1.16 ? 1 : 0);
			strip.style.setProperty('--n', String(down));
			strip.style.opacity = (1 - clamp((s - 1.6) / 0.15)).toFixed(3);
			strip.style.setProperty('--hint', (1 - clamp(s / 0.25)).toFixed(3));
			// the stage's text hides under the rising paper panel (the panel itself is drawn by GL)
			const cut = H - (doorsTop - shift);
			stage.style.clipPath = cut > 0 ? `inset(0 0 ${px(cut)} 0)` : 'none';

			// the film: play only while the window is (about to be) open
			if (video) {
				const want = s > 1.25 && doorsTop > 0;
				if (want !== filmWanted) {
					filmWanted = want;
					filmBlocked = false; // each new approach gets one new attempt
				}
				if (want && video.paused && !filmPending && !filmBlocked) {
					filmPending = true;
					video.play().then(
						() => {
							filmPending = false;
						},
						(err: unknown) => {
							filmPending = false;
							// AbortError only means our own pause() (tab hidden, window closed) interrupted
							// the request; the browser did not refuse, so the next frame may ask again.
							if ((err as DOMException | null)?.name !== 'AbortError') filmBlocked = true;
						}
					);
				}
				if (!want && !video.paused) video.pause();
			}
			if (!press || !drawn) {
				// no GL yet: the film is a clip-path circle
				if (film) {
					film.style.clipPath = F.win.on ? `circle(${px(F.win.r)} at ${px(F.win.cx)} ${px(F.win.cy)})` : 'circle(0px at 50% 50%)';
				}
			}

			// hover on the doors' swatches eases the screen coarser
			for (let i = 0; i < hover.length; i++) hover[i] += (hoverTo[i] - hover[i]) * (1 - Math.exp(-dt / 0.12));

			if (!press || !press.has('a')) return;
			if (video && filmEl !== video) {
				press.setFilm(video);
				filmEl = video;
			}
			const plates: PlateCmd[] = SHEETS.map(({ id, slot, gamma, max }, k) => {
				const st = F.sheets[id];
				const r = { ...st.rect, y: st.rect.y + shift };
				// at rest a soft roller of pressure crosses each sheet every few seconds
				const ph = (time / 6.5 + k * 0.29) % 1;
				const roll: [number, number, number] = [-0.4 + 1.8 * ph, 0.14, 0.07 * Math.sin(Math.PI * ph)];
				const wave = st.wave[2] > 0.001 ? st.wave : roll;
				return id === 'y'
					? { tex: null, rect: r, slot, cell: st.cell, angle: 0, solid: true }
					: {
							tex: id,
							rect: r,
							slot,
							cell: st.cell * introCell,
							angle: st.angle,
							wave,
							focal: L.focal[id as PlateId],
							gamma,
							max
						};
			});
			// once the paper panel covers the screen, only the panel and the doors are drawn
			const covered = doorsTop <= 0;
			const printed = press.draw({
				time,
				paper: PAPER,
				inks: inkList,
				pairs: pairList,
				plates: covered ? [] : plates,
				win: F.win.on && !covered
					? {
							cx: F.win.cx,
							cy: F.win.cy + shift,
							r: F.win.r,
							ring: F.win.ring,
							reveal: F.win.reveal,
							cell: F.win.cell,
							angle: 15,
							ink: set.ink.a,
							ringInk: set.ink.c,
							video: { ...F.win.video, y: F.win.video.y + shift }
						}
					: null,
				panelTop: doorsTop < L.H ? doorsTop : null,
				over: doorPlates(swatchRects)
			});
			settle(printed);
		};

		const doorPlates = (rects: DOMRect[]): PlateCmd[] =>
			DOORS.map((d, i) => {
				const r = rects[i];
				return {
					tex: d.plate,
					rect: { x: r.left, y: r.top, w: r.width, h: r.height },
					slot: d.slot,
					cell: L.rest * (1 + 1.2 * hover[i]),
					angle: d.angle + 10 * hover[i],
					focal: [0.5, 0.5] as [number, number],
					gamma: d.plate === 'b' ? 1.35 : 1.05,
					max: 0.88
				};
			});

		const drawReduced = (doorsTop: number, swatchRects: DOMRect[]) => {
			for (const { id } of SHEETS) {
				const el = sheetEls[id];
				if (!el) continue;
				place(el, L.sheets[id]);
				el.style.setProperty('--marks', '1');
			}
			if (!press || !press.has('a')) return;
			const plates: PlateCmd[] = SHEETS.map(({ id, slot, angle, gamma, max }) => {
				const el = sheetEls[id]!;
				const b = el.getBoundingClientRect();
				const r = { x: b.left, y: b.top, w: b.width, h: b.height };
				return id === 'y'
					? { tex: null, rect: r, slot, cell: L.rest, angle: 0, solid: true }
					: { tex: id, rect: r, slot, cell: L.rest, angle, focal: L.focal[id as PlateId], gamma, max };
			});
			const printed = press.draw({ time: 0, paper: PAPER, inks: inkList, pairs: pairList, plates, win: null, panelTop: doorsTop < L.H ? doorsTop : null, over: doorPlates(swatchRects) });
			settle(printed);
		};

		measure();
		raf = requestAnimationFrame(frame);

		const onResize = () => measure();
		const onScroll = () => (dirty = true);
		const onVis = () => {
			hidden = document.hidden;
			if (hidden) video?.pause();
			// coming back to the tab is a new chance for the film, whatever happened before
			else filmBlocked = false;
			last = performance.now();
			dirty = true;
		};
		const onMq = () => {
			reduced = mq.matches;
			dirty = true;
			// the layout changes with the preference: measure again once the DOM has followed
			tick().then(() => {
				if (!disposed) measure();
			});
		};
		// A gesture lifts the browser's autoplay block, so the next frame may try the film again.
		const onGesture = () => {
			filmBlocked = false;
		};
		window.addEventListener('resize', onResize);
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('pointerdown', onGesture, { passive: true });
		window.addEventListener('keydown', onGesture);
		document.addEventListener('visibilitychange', onVis);
		mq.addEventListener('change', onMq);

		return () => {
			disposed = true;
			cancelAnimationFrame(raf);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('pointerdown', onGesture);
			window.removeEventListener('keydown', onGesture);
			document.removeEventListener('visibilitychange', onVis);
			mq.removeEventListener('change', onMq);
			canvas.removeEventListener('webglcontextlost', onLost);
			canvas.removeEventListener('webglcontextrestored', onRestored);
			press?.dispose();
			press = null;
			document.documentElement.classList.remove('p1-menu-open');
		};
	});

</script>

<svelte:head>
	<title>betlab · P1 v2 · Overprint</title>
	<link rel="icon" href="data:," />
	<link rel="preload" as="image" href={PHOTOS.a.src} fetchpriority="high" />
	<meta
		name="description"
		content="Direction study P1 v2 for the betlab landing page: photographs printed as one-ink halftone sheets that slide in and overprint, then open onto a rooftop film."
	/>
</svelte:head>

<div class="p1 p1-v2" id="top" bind:this={root} class:reduced class:gl class:mounted class:tall>
	<Nav />
	<canvas class="press" bind:this={canvas} aria-hidden="true"></canvas>

	<main>
		<section class="run" bind:this={run} aria-labelledby="p1-title">
			<div class="stage" bind:this={stage}>
				<div class="sheets" bind:this={sheetsBox}>
					{#each SHEETS as sh (sh.id)}
						<div
							class="sheet sheet-{sh.id}"
							bind:this={sheetEls[sh.id]}
							role={sh.id === 'y' ? undefined : 'img'}
							aria-label={sh.id === 'y' ? undefined : alt(sh.id as PlateId)}
							aria-hidden={sh.id === 'y' ? 'true' : undefined}
						>
							<div class="print" style:--ink={css(inks.ink[sh.id])}>
								{#if sh.id !== 'y'}
									<img
										src={PHOTOS[sh.id as PlateId].src}
										alt=""
										width={PHOTOS[sh.id as PlateId].w}
										height={PHOTOS[sh.id as PlateId].h}
										style:object-position={sh.pos}
										fetchpriority={sh.id === 'a' ? 'high' : 'auto'}
										loading={sh.id === 'a' ? 'eager' : 'lazy'}
										decoding="async"
									/>
								{/if}
							</div>
							<span class="crop tl" aria-hidden="true"></span>
							<span class="crop tr" aria-hidden="true"></span>
							<span class="crop bl" aria-hidden="true"></span>
							<span class="crop br" aria-hidden="true"></span>
							<span class="slug" aria-hidden="true">{inks.name[sh.id]} · {sh.screen}</span>
						</div>
					{/each}
				</div>

				{#each [0, 1] as i (i)}
					<div class="guide" bind:this={guideEls[i]} aria-hidden="true">
						<svg class="target l" viewBox="0 0 16 16"><circle cx="8" cy="8" r="4.5" /><path d="M8 0v16M0 8h16" /></svg>
						<svg class="target r" viewBox="0 0 16 16"><circle cx="8" cy="8" r="4.5" /><path d="M8 0v16M0 8h16" /></svg>
					</div>
				{/each}

				<header class="hero" bind:this={hero}>
					<p class="kicker">
						<span>{lab.fullName}</span>
						<span>{lab.university}</span>
					</p>
					<h1 id="p1-title">We read, forecast and improve how buildings and cities use energy.</h1>
				</header>

				<p class="cap cap-many" bind:this={capEls[0]}>
					<span class="n">02 / 04</span>
					Different disciplines, printed on the same sheet.
				</p>
				<p class="cap cap-register" bind:this={capEls[1]}>
					<span class="n">03 / 04</span>
					In register, they become one picture.
				</p>

				{#if mounted && !reduced}
					<div class="film" bind:this={film} role="img" aria-label={VIDEO.alt}>
						{#key tall}
							<video
								aria-hidden="true"
								bind:this={video}
								muted
								loop
								playsinline
								preload="auto"
								poster={tall ? VIDEO.tall.poster : VIDEO.wide.poster}
							>
								<source src={tall ? VIDEO.tall.webm : VIDEO.wide.webm} type="video/webm" />
								<source src={tall ? VIDEO.tall.mp4 : VIDEO.wide.mp4} type="video/mp4" />
							</video>
						{/key}
					</div>
				{/if}

				<figure class="still">
					<img
						src={VIDEO.wide.poster}
						alt={VIDEO.alt}
						width={VIDEO.wide.w}
						height={VIDEO.wide.h}
						loading="lazy"
						decoding="async"
					/>
				</figure>

				<p class="cap cap-real" bind:this={capEls[2]}>
					<span class="n">04 / 04</span>
					And back to the building itself.
				</p>

				<div class="strip" bind:this={strip} aria-hidden="true">
					{#each STRIP as k, i (k)}
						<i style:--c={css(inks.ink[k])} style:--i={i}></i>
					{/each}
					<span class="scroll">Scroll</span>
				</div>

				<p class="credit">Temporary stock · Magnific</p>
			</div>
		</section>

		<section class="doors" id="doors" bind:this={doorsEl} aria-label="Where to go next">
			<div class="doors-in">
				{#each DOORS as d, i (d.id)}
					<a
						class="door"
						href="#top"
						onmouseenter={() => (hoverTo[i] = 1)}
						onmouseleave={() => (hoverTo[i] = 0)}
						onfocus={() => (hoverTo[i] = 1)}
						onblur={() => (hoverTo[i] = 0)}
					>
						<span class="swatch" bind:this={swatchEls[i]}>
							<span class="print" style:--ink={css(inks.ink[d.plate])}>
								<img src={PHOTOS[d.plate].src} alt="" loading="lazy" decoding="async" />
							</span>
						</span>
						<span class="door-row">
							<span class="door-title">{d.title}</span>
							<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6" /></svg>
						</span>
						<span class="door-line">{d.line}</span>
					</a>
				{/each}
			</div>
		</section>
	</main>

	<footer class="foot">
		<div class="foot-in">
			<div class="colophon">
				<p class="foot-mark">{lab.name}</p>
				<p>{lab.fullName}<br />{lab.school}, {lab.university}<br />{lab.city}</p>
			</div>
			<nav class="foot-nav" aria-label="Footer">
				<ul>
					{#each nav as item (item.id)}
						<li><a href={item.id === 'research' ? '#doors' : '#top'}>{item.en}</a></li>
					{/each}
				</ul>
			</nav>
			<div class="foot-bar">
				<p class="bar" aria-hidden="true">
					{#each STRIP as k (k)}<i style:--c={css(inks.ink[k])}></i>{/each}
				</p>
				<p class="note">Photographs and film are temporary stock (Magnific). The halftone is drawn live in WebGL.</p>
			</div>
		</div>
	</footer>

	<SpikeBadge label="P1 v2" note="임시 스톡 사진·영상 · 문구는 제안" />
</div>

<style>
	:global(html.p1-menu-open) {
		overflow: hidden;
	}
	/* paper behind any overscroll, only while this page is mounted */
	:global(html:has(.p1)) {
		background: #f3f1ec;
	}
	/* The press is a fixed canvas at the viewport's corner, the marks are laid out in the page: a
	   default body margin would put the two 8px out of register. */
	:global(html:has(.p1-v2) body) {
		margin: 0;
	}
	.p1 {
		--paper: #f3f1ec;
		--ink: #1b1c1f;
		--muted: #5e5b55;
		--rule: rgba(27, 28, 31, 0.12);
		--mono: 'Spline Sans Mono Variable', ui-monospace, monospace;
		/* design space → screen: 1440×900 fitted inside the viewport (desktop) */
		--k: min(calc(100vw / 1440), calc(100svh / 900));
		--ox: calc((100vw - 1440 * var(--k)) / 2);
		--oy: max(0px, calc((100svh - 900 * var(--k)) / 2));
		position: relative;
		min-height: 100vh;
		background: var(--paper);
		color: var(--ink);
		font-family: 'Archivo Variable', system-ui, sans-serif;
		font-weight: 400;
		-webkit-font-smoothing: antialiased;
		text-rendering: optimizeLegibility;
	}
	.press {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		z-index: 0;
		opacity: 0;
		transition: opacity 0.45s ease;
		pointer-events: none;
	}
	.gl .press {
		opacity: 1;
	}
	main,
	.foot {
		position: relative;
		z-index: 1;
	}

	/* ---- the run: a pinned stage ---- */
	.run {
		position: relative;
		height: calc(100svh * 4.5);
	}
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
	}
	.sheets {
		position: absolute;
		inset: 0;
	}
	.sheet {
		position: absolute;
		left: 0;
		top: 0;
		width: 0;
		height: 0;
		--marks: 0;
		visibility: hidden;
	}
	/* the CSS print: ink colour, with the grayscale photo screened onto it, multiplied onto the
	   paper. It is the first paint and the no-WebGL fallback; ink and photo fade out together. */
	.print {
		position: absolute;
		inset: 0;
		display: block;
		background: var(--ink);
		mix-blend-mode: multiply;
	}
	/* Leaving is eased, and hidden only once it has faded; coming back (the WebGL print could not be
	   drawn) is immediate, so the page is never left without either. */
	.gl .print {
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 0.45s ease,
			visibility 0s linear 0.45s;
	}
	/* first paint, before the script places anything: sheet A at its hero rect */
	.sheet-a {
		visibility: visible;
		left: calc(var(--ox) + 608 * var(--k));
		top: calc(var(--oy) + 136 * var(--k));
		width: calc(736 * var(--k));
		height: calc(552 * var(--k));
	}
	.mounted .sheet {
		visibility: visible;
	}
	.print img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		mix-blend-mode: screen;
	}
	.crop {
		position: absolute;
		width: 12px;
		height: 12px;
		opacity: var(--marks);
		pointer-events: none;
	}
	.crop::before,
	.crop::after {
		content: '';
		position: absolute;
		background: rgba(27, 28, 31, 0.55);
	}
	.crop::before {
		width: 12px;
		height: 1px;
	}
	.crop::after {
		width: 1px;
		height: 12px;
	}
	.tl {
		left: -20px;
		top: -20px;
	}
	.tl::before {
		top: 19px;
		left: 0;
	}
	.tl::after {
		left: 19px;
		top: 0;
		height: 12px;
	}
	.tr {
		right: -20px;
		top: -20px;
	}
	.tr::before {
		top: 19px;
		right: 0;
	}
	.tr::after {
		right: 19px;
		top: 0;
	}
	.bl {
		left: -20px;
		bottom: -20px;
	}
	.bl::before {
		bottom: 19px;
		left: 0;
	}
	.bl::after {
		left: 19px;
		bottom: 0;
	}
	.br {
		right: -20px;
		bottom: -20px;
	}
	.br::before {
		bottom: 19px;
		right: 0;
	}
	.br::after {
		right: 19px;
		bottom: 0;
	}
	.sheet-b .slug,
	.sheet-c .slug {
		left: auto;
		right: 10px;
	}
	.slug {
		position: absolute;
		left: 10px;
		top: calc(100% + 9px);
		font: 400 10px/1 var(--mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
		white-space: nowrap;
		opacity: var(--marks);
	}

	/* register lines */
	.guide {
		position: absolute;
		left: 0;
		right: 0;
		height: 1px;
		opacity: 0;
		--draw: 0;
		pointer-events: none;
	}
	.guide::before {
		content: '';
		position: absolute;
		inset: 0 36px;
		background: rgba(27, 28, 31, 0.35);
		transform: scaleX(var(--draw));
		transform-origin: 0 0;
	}
	.target {
		position: absolute;
		top: -8px;
		width: 16px;
		height: 16px;
		fill: none;
		stroke: rgba(27, 28, 31, 0.7);
		stroke-width: 1;
		opacity: var(--draw);
	}
	.target.l {
		left: 12px;
	}
	.target.r {
		right: 12px;
	}

	/* hero text */
	.hero {
		position: absolute;
		left: calc(var(--ox) + 96 * var(--k));
		top: calc(var(--oy) + 136 * var(--k));
		width: calc(440 * var(--k));
		will-change: opacity, transform;
	}
	.kicker {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0 0 calc(34 * var(--k));
		font: 400 11px/1.2 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--muted);
	}
	h1 {
		margin: 0;
		font-weight: 400;
		font-size: max(30px, calc(46 * var(--k)));
		line-height: 1.08;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	.mounted .hero > * {
		animation: lift 0.9s cubic-bezier(0.2, 0.7, 0.1, 1) both;
	}
	.mounted .hero h1 {
		animation-delay: 0.08s;
	}
	@keyframes lift {
		from {
			opacity: 0.001;
			transform: translateY(12px);
		}
	}

	/* captions */
	.cap {
		position: absolute;
		left: calc(var(--ox) + 1020 * var(--k));
		top: calc(var(--oy) + 640 * var(--k));
		width: calc(300 * var(--k));
		margin: 0;
		font-size: max(18px, calc(22 * var(--k)));
		line-height: 1.22;
		letter-spacing: -0.012em;
		text-wrap: balance;
		opacity: 0;
	}
	.n {
		display: block;
		margin-bottom: 12px;
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.09em;
		color: var(--muted);
	}
	.cap-real {
		left: calc(var(--ox) + 96 * var(--k));
		top: auto;
		bottom: 64px;
		width: auto;
		padding: 16px 20px 18px;
		background: var(--paper);
	}

	/* the film: a fallback window (no WebGL) and the texture source (WebGL) */
	.film {
		position: absolute;
		inset: 0;
		clip-path: circle(0px at 50% 50%);
		pointer-events: none;
	}
	.film video {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 73% 50%;
	}
	.tall .film video {
		object-position: 50% 50%;
	}
	.gl .film {
		opacity: 0;
	}
	.still {
		display: none;
	}

	/* colour control strip: one square per plate, filled as the plate goes down */
	.strip {
		--n: 1;
		position: absolute;
		left: calc(var(--ox) + 96 * var(--k));
		top: calc(var(--oy) + 688 * var(--k) - 10px);
		display: flex;
		align-items: center;
		gap: 4px;
	}
	.strip i {
		width: 10px;
		height: 10px;
		box-shadow: inset 0 0 0 1px rgba(27, 28, 31, 0.35);
		background: linear-gradient(var(--c), var(--c)) 0 100% / 100% 0 no-repeat;
		transition: background-size 0.5s cubic-bezier(0.2, 0.7, 0.1, 1);
	}
	.strip i:nth-child(1) {
		background-size: 100% calc(min(1, max(0, var(--n) - 0)) * 100%);
	}
	.strip i:nth-child(2) {
		background-size: 100% calc(min(1, max(0, var(--n) - 1)) * 100%);
	}
	.strip i:nth-child(3) {
		background-size: 100% calc(min(1, max(0, var(--n) - 2)) * 100%);
	}
	.strip i:nth-child(4) {
		background-size: 100% calc(min(1, max(0, var(--n) - 3)) * 100%);
	}
	.scroll {
		opacity: var(--hint, 1);
		margin-left: 14px;
		font: 400 11px/1 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.credit {
		position: absolute;
		right: 24px;
		bottom: 18px;
		margin: 0;
		padding: 4px 6px;
		background: var(--paper);
		font: 400 10px/1 var(--mono);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}

	/* ---- doors: a paper panel rising over the film ---- */
	.doors {
		position: relative;
		z-index: 2;
		margin-top: -100svh;
		min-height: 76svh;
		display: grid;
		align-items: center;
		padding: 112px calc(var(--ox) + 96 * var(--k)) 72px;
	}
	.doors-in {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: calc(48 * var(--k));
	}
	.door {
		display: grid;
		gap: 0;
		color: var(--ink);
		text-decoration: none;
	}
	.swatch {
		position: relative;
		display: block;
		height: calc(300 * var(--k));
		overflow: hidden;
	}
	.door-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 22px 0 10px;
		border-bottom: 1px solid var(--ink);
	}
	.door-title {
		font-size: max(30px, calc(44 * var(--k)));
		line-height: 1;
		letter-spacing: -0.028em;
	}
	.arrow {
		width: 28px;
		height: 28px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.25;
		transition: transform 0.45s cubic-bezier(0.2, 0.7, 0.1, 1);
	}
	.door:hover .arrow,
	.door:focus-visible .arrow {
		transform: translateX(8px);
	}
	.door-line {
		padding-top: 12px;
		font: 400 11px/1.2 var(--mono);
		letter-spacing: 0.09em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.door:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 8px;
	}

	/* ---- footer ---- */
	.foot {
		padding: 0 calc(var(--ox) + 96 * var(--k)) 56px;
	}
	.foot-in {
		display: grid;
		grid-template-columns: 1.2fr 1fr 1.2fr;
		gap: 40px;
		padding-top: 32px;
		border-top: 1px solid var(--rule);
		font-size: 13px;
		line-height: 1.5;
		color: var(--muted);
	}
	.colophon p {
		margin: 0;
	}
	.foot-mark {
		margin-bottom: 10px !important;
		font-weight: 500;
		font-size: 21px;
		letter-spacing: -0.02em;
		color: var(--ink);
	}
	.foot-nav ul {
		list-style: none;
		margin: 0;
		padding: 0;
		columns: 2;
		column-gap: 24px;
	}
	.foot-nav a {
		display: inline-block;
		padding: 2px 0;
		color: var(--ink);
		text-decoration: none;
	}
	.foot-nav a:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.foot-nav a:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 3px;
	}
	.bar {
		display: flex;
		gap: 4px;
		margin: 6px 0 14px;
	}
	.bar i {
		width: 14px;
		height: 14px;
		background: var(--c);
	}
	.note {
		margin: 0;
		max-width: 34ch;
	}

	/* ---- phone ---- */
	@media (max-width: 759px) {
		.p1 {
			--kx: calc(100vw / 390);
			--ky: calc(100svh / 844);
		}
		.sheet-a {
			left: calc(20 * var(--kx));
			top: calc(344 * var(--ky));
			width: calc(350 * var(--kx));
			height: calc(262 * var(--ky));
		}
		.hero {
			left: calc(20 * var(--kx));
			top: calc(96 * var(--ky));
			width: calc(350 * var(--kx));
		}
		.kicker {
			margin-bottom: 20px;
			font-size: 10px;
		}
		h1 {
			font-size: calc(31 * var(--kx));
			line-height: 1.1;
		}
		.cap {
			left: calc(20 * var(--kx));
			top: calc(652 * var(--ky));
			width: calc(320 * var(--kx));
			font-size: 19px;
		}
		.cap-real {
			left: 20px;
			right: 20px;
			bottom: 52px;
			top: auto;
			width: auto;
		}
		.strip {
			left: calc(20 * var(--kx));
			top: calc(780 * var(--ky));
		}
		.credit {
			right: 12px;
			bottom: 12px;
		}
		.slug {
			display: none;
		}
		.crop {
			transform: scale(0.75);
		}
		.doors {
			min-height: 0;
			padding: 92px 20px 64px;
			align-items: start;
		}
		.doors-in {
			grid-template-columns: 1fr;
			gap: 40px;
		}
		.swatch {
			height: calc(180 * var(--kx));
		}
		.door-title {
			font-size: 34px;
		}
		.foot {
			padding: 0 20px 72px;
		}
		.foot-in {
			grid-template-columns: 1fr;
			gap: 28px;
		}
	}

	/* ---- reduced motion: no pinning, the same content read in order ---- */
	.reduced .run {
		height: auto;
	}
	.reduced .stage {
		position: relative;
		height: auto;
		overflow: visible;
		display: flex;
		flex-direction: column;
		clip-path: none !important;
	}
	.reduced .hero {
		position: relative;
		left: auto;
		top: auto;
		order: 0;
		margin: 160px calc(var(--ox) + 96 * var(--k)) 0;
		width: auto;
		max-width: 640px;
		opacity: 1 !important;
		transform: none !important;
		visibility: visible !important;
	}
	.reduced .sheets {
		position: relative;
		order: 1;
		height: 100svh;
		inset: auto;
	}
	.reduced .cap {
		position: relative;
		left: auto;
		top: auto;
		bottom: auto;
		order: 2;
		width: auto;
		max-width: 520px;
		margin: 0 calc(var(--ox) + 96 * var(--k)) 40px;
		padding: 0;
		background: none;
		opacity: 1 !important;
		transform: none !important;
		visibility: visible !important;
	}
	.reduced .still {
		display: block;
		order: 3;
		margin: 40px 0 24px;
	}
	.reduced .still img {
		display: block;
		width: 100%;
		height: 80svh;
		object-fit: cover;
		object-position: 73% 50%;
	}
	.reduced .cap-real {
		order: 4;
	}
	.reduced .guide,
	.reduced .strip,
	.reduced .film {
		display: none;
	}
	.reduced .credit {
		position: relative;
		right: auto;
		bottom: auto;
		order: 5;
		align-self: flex-end;
		margin: 0 24px 40px;
	}
	.reduced .doors {
		margin-top: 0;
	}
	.reduced .hero > * {
		animation: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.press,
		.print,
		.arrow,
		.strip i {
			transition: none;
		}
	}
</style>
