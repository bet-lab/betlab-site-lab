<script lang="ts">
	// The landing's stage. A photograph of buildings by the water resolves into dots; the camera
	// then visits five places of the same neighbourhood at eye level, one for each research area.
	// In each place the dots do that area's work while its name stands beside them.
	//
	// The stage stays pinned for the whole landing. The scroll says where in the sequence we are, and
	// each place's own clock runs the work. After the fifth place the rest of the page (the children)
	// passes over the stage like a sheet; when it has gone by, the last place is still there, and it
	// draws back into a row of five doors, each still running: the end of the page. On a phone
	// window the stage lets go after the fifth place and the doors stand as a list. With reduced
	// motion, or where the dots cannot be drawn, the same content stands as a page of still pictures.
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { MediaQuery } from 'svelte/reactivity';
	import { t } from '#lib/site/copy.js';
	import { topics } from '#lib/site/topics.js';
	import { carry, getSite, media, still } from './context.js';
	import { say } from './copy.js';
	import Doors from './Doors.svelte';
	import Footer from './Footer.svelte';
	import { frameOf, Points, watchRatio, type View } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import { placeOf, type Kind, type Pose } from './engine/places.js';

	let { children }: { children?: Snippet } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	// Read in the browser; the page as it is first built is the wide window in motion.
	const less = new MediaQuery('(prefers-reduced-motion: reduce)', false);
	const small = new MediaQuery('(max-width: 700px)', false);
	const calm = $derived(less.current);
	const phone = $derived(small.current);
	let failed = $state(false);
	const plain = $derived(calm || failed);

	// The sequence, in screens of scroll.
	const N = topics.length;
	const OPEN = 0.5, HOLD = 1, MOVE = 0.32, SHRINK = 0.62, REST = 0.42;
	/** the sheet has this much of the stage still to clear when the last place starts to draw back */
	const EARLY = 0.2;
	/** how far the camera travels sideways between two places */
	const PAN = 2.6;
	const start = (i: number) => OPEN + i * (HOLD + MOVE);
	/** the place the sequence is at after `p` screens; -1 while it is still the opening */
	const placeAt = (p: number) => (p < OPEN - MOVE ? -1 : Math.min(N - 1, Math.max(0, Math.floor((p - OPEN + MOVE / 2) / (HOLD + MOVE)))));
	const END = start(N - 1) + HOLD;
	const LEN = END + 0.12;
	const TAIL = 1 - EARLY + SHRINK + REST;
	/** where each place's words sit on a wide window: clear of where its dots work */
	const seat: Record<string, 'high' | 'mid' | 'low'> = { probabilistic: 'mid', ai: 'low', exergy: 'high', renewable: 'high', environment: 'low' };

	const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
	const smooth = (a: number, b: number, x: number) => {
		const k = clamp01((x - a) / (b - a));
		return k * k * (3 - 2 * k);
	};
	const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
	const mixPose = (a: Pose, b: Pose, k: number, za = a.zoom ?? 1, zb = b.zoom ?? 1): Pose => ({
		cam: [lerp(a.cam[0], b.cam[0], k), lerp(a.cam[1], b.cam[1], k), lerp(a.cam[2], b.cam[2], k)],
		shift: [lerp(a.shift[0], b.shift[0], k), lerp(a.shift[1], b.shift[1], k)],
		focus: lerp(a.focus, b.focus, k),
		aperture: lerp(a.aperture, b.aperture, k),
		zoom: lerp(za, zb, k)
	});

	// A change of the motion preference (or a drawing surface lost on the way) swaps the whole
	// landing. The reader stays where they were in what they read, not at the same pixel: at an
	// area (-1 is the opening), so far into what follows the places, or at the doors that end it.
	type Shape = 'wide' | 'phone' | 'plain';
	type Spot = { area: number } | { after: number } | { end: boolean };
	const one = (selector: string) => document.querySelector<HTMLElement>(selector);
	const locate = (shape: Shape): Spot | null => {
		const middle = innerHeight / 2;
		const after = one('[data-e1-after]')?.getBoundingClientRect();
		// the doors: in the pinned stage once the sheet has left half of it, elsewhere their own list
		const doors = shape === 'wide' ? one('.track .body')?.getBoundingClientRect().bottom : one('[data-e1-end]')?.getBoundingClientRect().top;
		const bottom = scrollY > 0 && scrollY >= document.documentElement.scrollHeight - innerHeight - 4;
		if (bottom || (doors !== undefined && doors < middle)) return { end: bottom };
		if (after && after.top < middle) return { after: after.top };
		if (shape === 'plain') {
			const places = [...document.querySelectorAll('.p-place')];
			return { area: places.findLastIndex((el) => el.getBoundingClientRect().top <= middle) };
		}
		const track = one('.track'), pin = one('.track .pin');
		return track && pin ? { area: placeAt(-track.getBoundingClientRect().top / pin.clientHeight) } : null;
	};
	const returnTo = (shape: Shape, spot: Spot) => {
		const to = (top: number) => scrollTo({ top, behavior: 'instant' });
		const topOf = (el: Element) => el.getBoundingClientRect().top + scrollY;
		if ('end' in spot) {
			const list = one('[data-e1-end]');
			if (spot.end || !list) to(document.documentElement.scrollHeight);
			else to(topOf(list));
		} else if ('after' in spot) {
			const after = one('[data-e1-after]');
			if (after) to(topOf(after) - spot.after);
		} else if (spot.area < 0) to(0);
		else if (shape === 'plain') {
			const place = document.querySelectorAll('.p-place')[spot.area];
			if (place) to(topOf(place) - Math.max(0, (innerHeight - place.getBoundingClientRect().height) / 2));
		} else {
			// well into the place: its words are up and its dots are at work
			const track = one('.track'), pin = one('.track .pin');
			if (track && pin) to(topOf(track) + (start(spot.area) + 0.62 * HOLD) * pin.clientHeight);
		}
	};
	const shape = $derived<Shape>(plain ? 'plain' : phone ? 'phone' : 'wide');
	let mounted = false, was: Shape = 'wide';
	onMount(() => {
		mounted = true;
		was = shape;
	});
	// read before the page changes, put back once it has
	$effect.pre(() => {
		const now = shape;
		untrack(() => {
			if (!mounted || now === was) return;
			const spot = (now === 'plain') !== (was === 'plain') ? locate(was) : null;
			was = now;
			if (spot) void tick().then(() => returnTo(now, spot));
		});
	});

	const run: Attachment<HTMLElement> = (track) => {
		const pin = track.querySelector<HTMLElement>('.pin')!;
		const canvas = pin.querySelector('canvas')!;
		const photo = pin.querySelector<HTMLElement>('.photo')!;
		const open = pin.querySelector<HTMLElement>('.open')!;
		const words = [...pin.querySelectorAll<HTMLElement>('.words')];
		const marks = [...pin.querySelectorAll<HTMLElement>('.rail li')];
		const rail = pin.querySelector<HTMLElement>('.rail')!;
		const doors = pin.querySelector<HTMLElement>('.doors')!;
		const foot = pin.querySelector<HTMLElement>('.foot');
		const pics = [...doors.querySelectorAll<HTMLElement>('.pic')];
		const names = [...doors.querySelectorAll<HTMLElement>('.txt')];
		const body = track.querySelector<HTMLElement>('.body');
		const stands = [...pin.querySelectorAll<HTMLImageElement>('.stand')];
		const small = track.classList.contains('phone');
		// The page is first built for a wide window in motion; where that is not the case the right
		// stage is on its way, and this one has nothing to start.
		if (small !== matchMedia('(max-width: 700px)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const kind: Kind = small ? 'phone' : 'wide';
		const ids = topics.map((x) => x.id);

		let eng: Points;
		try {
			eng = new Points(canvas, media, small);
		} catch {
			failed = true;
			return;
		}
		const ctl = new AbortController();
		// a place that has only now come in takes its time from where the page stands, once
		const fresh: Record<string, boolean> = {};
		// Until a place's media has come (or when it cannot be had) its still stands where its dots
		// would be drawn. Places are asked for one at a time, in order; a second request goes out for
		// the place the reader is at, or once the one that is out has become slow. Never more than two.
		const got = new Set<string>();
		const missing = new Set<string>();
		const asked = new Map<string, number>();
		let wanted: string[] = [ids[0]], rest = 0;
		const pump = () => {
			if (ctl.signal.aborted || asked.size >= 2) return;
			const idle = (id: string) => !got.has(id) && !missing.has(id) && !asked.has(id);
			const near = ids.find((id) => wanted.includes(id) && idle(id));
			const id = near ?? ids.find(idle);
			if (!id) return;
			// in order: let the page breathe between places, and wait for the one that is out
			const now = performance.now();
			if (!near && (now < rest || (asked.size && now - Math.min(...asked.values()) < 4000))) return;
			asked.set(id, now);
			const settle = () => {
				asked.delete(id);
				rest = performance.now() + 40;
				setTimeout(pump, 50);
			};
			eng.load(id, ctl.signal).then(
				() => {
					got.add(id);
					fresh[id] = true;
					settle();
				},
				() => {
					if (ctl.signal.aborted) return;
					// without the first place the stage cannot open: the page of stills stands instead
					if (id === ids[0]) failed = true;
					else missing.add(id);
					settle();
				}
			);
		};
		pump();
		const onLost = () => (failed = true);
		canvas.addEventListener('webglcontextlost', onLost);

		let full: Rect = { x: 0, y: 0, w: 1, h: 1 };
		let wordRects: Rect[] = [], doorRects: Rect[] = [], openRect: Rect = full;
		let headH = 64;
		const within = (el: HTMLElement, o: DOMRect): Rect => {
			const r = el.getBoundingClientRect();
			return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
		};
		const size = () => {
			const w = pin.clientWidth, h = pin.clientHeight;
			if (!w || !h) return;
			eng.resize(w, h);
			full = { x: 0, y: 0, w, h };
			const o = pin.getBoundingClientRect();
			wordRects = words.map((el) => within(el, o));
			doorRects = pics.map((el) => within(el, o));
			openRect = within(open, o);
			headH = parseFloat(getComputedStyle(track).getPropertyValue('--head')) || 64;
			const def = placeOf(ids[0]);
			const f = frameOf(def, eng.plateOf(ids[0]), kind, full, def.arrive).photo;
			photo.style.left = `${f.x}px`;
			photo.style.top = `${f.y}px`;
			photo.style.width = `${f.w}px`;
			photo.style.height = `${f.h}px`;
		};
		const ro = new ResizeObserver(size);
		ro.observe(pin);
		size();
		const unwatch = watchRatio(size);
		void document.fonts?.ready.then(() => {
			if (!ctl.signal.aborted) size();
		});

		let seen = true;
		const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { rootMargin: '12% 0px' });
		io.observe(track);

		let raf = 0, last = performance.now(), at = -1, qa = 0, doorT = 0;
		const show = (el: HTMLElement, a: number, rise = 0) => {
			el.style.opacity = a.toFixed(3);
			el.style.visibility = a > 0.02 ? 'visible' : 'hidden';
			if (rise) el.style.transform = `translate3d(0, ${((1 - a) * rise).toFixed(1)}px, 0)`;
		};
		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			pump();
			if (!seen) return;
			const target = Math.min(LEN, Math.max(0, -track.getBoundingClientRect().top / full.h));
			wanted = [ids[Math.max(0, placeAt(target))]];
			// the sheet: how far it has come over the stage, and how far it has left it again
			let cover = 0, back = -1;
			if (body) {
				const r = body.getBoundingClientRect();
				cover = clamp01((full.h - r.top) / full.h);
				back = (full.h - r.bottom) / full.h;
				if (r.top <= 0 && r.bottom >= full.h) {
					// nothing of the stage shows
					at = target;
					qa = 0;
					return;
				}
			}
			const ease = 1 - Math.exp(-dt * 13);
			// a page that opens part of the way down has moved there too
			const moving = at < 0 || Math.abs(target - at) > 0.0015;
			at = at < 0 ? target : at + (target - at) * ease;
			const p = at;
			qa += (clamp01((back - (1 - EARLY)) / SHRINK) - qa) * ease;
			const q = qa < 0.0005 ? 0 : qa > 0.9995 ? 1 : qa;
			const eq = q * q * (3 - 2 * q);
			// the doors open on the moment their stills show, and run on from there
			doorT = q > 0 ? doorT + dt : 0;
			const opening = doorT < 0.3;

			const openA = 1 - smooth(0.1, 0.32, p);
			show(open, openA);
			open.style.transform = `translate3d(0, ${(-p * 70).toFixed(1)}px, 0)`;
			// the photograph is the first place's picture: it gives way to the dots, or, while they have
			// not come, to the stills as the page moves on
			const photoA = got.has(ids[0]) ? 1 - smooth(0.012, 0.11, p) : 1 - smooth(0.1, OPEN, p);
			show(photo, photoA);

			const views: View[] = [];
			for (let i = 0; i < N; i++) {
				const def = placeOf(ids[i]);
				const s0 = start(i), u = (p - s0) / HOLD;
				const into = i === 0 ? 1 : clamp01((p - (s0 - MOVE)) / MOVE);
				const out = i === N - 1 ? 0 : clamp01((p - (s0 + HOLD)) / MOVE);
				const wa = smooth(0.24, 0.38, u) * (i === N - 1 ? 1 - smooth(0, 0.35, cover) : 1 - smooth(0.9, 1.02, u));
				show(words[i], wa, 12);
				if (into <= 0 || out >= 1) continue;
				const k = clamp01(u / 0.42);
				const pose = mixPose(def.arrive, def.work[kind], k * k * (3 - 2 * k));
				pose.cam[0] += PAN * (smooth(0, 1, out) - (1 - smooth(0, 1, into)));
				const view: View = {
					id: ids[i],
					rect: full,
					kind,
					pose,
					morph: i === 0 ? smooth(0.05, 0.42, p) : 1,
					alpha: (i === 0 ? 1 : smooth(0.22, 0.8, into)) * (1 - smooth(0.2, 0.78, out)),
					work: smooth(0.08, 0.3, u),
					floor: moving || fresh[ids[i]] ? clamp01(u) * def.fill : 0,
					text: i === 0 && openA > 0.01 ? openRect : wa > 0.01 ? wordRects[i] : null,
					textA: i === 0 && openA > 0.01 ? openA * 0.8 : wa,
					nav: headH
				};
				if (i === N - 1 && q > 0 && doorRects[i]) {
					// the last place draws back into its door
					const r = doorRects[i];
					view.rect = { x: lerp(0, r.x, eq), y: lerp(0, r.y, eq), w: lerp(full.w, r.w, eq), h: lerp(full.h, r.h, eq) };
					view.kind = 'door';
					view.pose = mixPose(def.work.wide, def.work.door, eq, 1.06 * (def.work.wide.zoom ?? 1), def.work.door.zoom ?? 1);
					view.text = null;
					view.nav = -200;
					view.share = lerp(1, 0.55, eq);
				}
				views.push(view);
			}
			if (q > 0 && doorRects[N - 1]) {
				// the other four stand up where the last place has made room, from the far side on
				const edge = lerp(0, doorRects[N - 1].x, eq);
				for (let i = 0; i < N - 1; i++) {
					const r = doorRects[i];
					const a = i === N - 2 ? smooth(0.8, 1, eq) : smooth(r.x + r.w, r.x + r.w + full.w * 0.09, edge);
					names[i].style.opacity = a.toFixed(3);
					const def = placeOf(ids[i]);
					views.push({ id: ids[i], rect: r, kind: 'door', pose: def.work.door, morph: 1, alpha: a, work: 1, share: 0.55, floor: opening || fresh[ids[i]] ? def.moment : 0 });
				}
				names[N - 1].style.opacity = smooth(0.8, 1, eq).toFixed(3);
			}
			// at the end all five are looked at
			if (q > 0) wanted = ids;
			doors.style.visibility = q > 0.02 ? 'visible' : 'hidden';
			if (foot) show(foot, smooth(0.8, 1, eq));

			const here = placeAt(p);
			marks.forEach((m, i) => m.classList.toggle('on', i === here));
			rail.style.opacity = (smooth(0.2, 0.45, p) * (1 - smooth(0, 0.3, cover))).toFixed(3);

			// the still of a place that has not come goes wherever its view is: on the stage, or in its
			// door at the end (the first one waits while the opening photograph is whole)
			stands.forEach((el, i) => {
				const waits = !got.has(ids[i]) && (i > 0 || photoA < 1);
				const v = waits ? views.find((x) => x.id === ids[i]) : undefined;
				// a still is not dimmed under the words, as the dots are: they get their own ground
				words[i].classList.toggle('stood', waits);
				show(el, v?.alpha ?? 0);
				if (!v) return;
				// the last place keeps the larger still until it has drawn most of the way into its door
				const door = v.kind === 'door' && (i < N - 1 || eq > 0.5);
				const src = still(ids[i], door ? 'door' : small ? 'tall' : 'wide');
				if (el.getAttribute('src') !== src) el.src = src;
				Object.assign(el.style, { left: `${v.rect.x}px`, top: `${v.rect.y}px`, width: `${v.rect.w}px`, height: `${v.rect.h}px` });
			});

			for (const v of views) if (v.work > 0.001 && v.alpha > 0.001) fresh[v.id] = false;
			eng.render(views, dt);
			if (got.size) track.classList.add('live');
		};
		raf = requestAnimationFrame(frame);

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			ro.disconnect();
			unwatch();
			ctl.abort();
			canvas.removeEventListener('webglcontextlost', onLost);
			eng.dispose();
		};
	};
</script>

{#snippet after()}
	<div data-e1-after>{@render children?.()}</div>
{/snippet}

{#snippet list()}
	<section class="wrap end" data-e1-end>
		<div class="sec-head">
			<h2 class="h-sec">{t.areas[lang]}</h2>
			<a class="link" href={site.to('research/')}>{t.allAreas[lang]}</a>
		</div>
		<Doors items={topics} />
	</section>
	<div class="last"><Footer slim /></div>
{/snippet}

{#if plain}
	<div class="plain e1-ends">
		<section class="p-open" data-e1-under>
			<picture>
				<source media="(max-width: 700px)" srcset={media('open-phone.webp')} />
				<img class="bg" src={media('open-desk.webp')} alt={say.opening[lang]} />
			</picture>
			<div class="wrap">
				<h1>{t.heroTitle[lang]}</h1>
				<p class="lead">{t.heroLead[lang]}</p>
			</div>
		</section>
		{#each topics as topic (topic.id)}
			<section class="p-place">
				<img
					src={still(topic.id, phone ? 'tall' : 'wide')}
					alt={say.scenes[topic.id][lang]}
					width={phone ? 780 : 1920}
					height={phone ? 1486 : 1056}
					loading="lazy"
					decoding="async"
				/>
				<div class="wrap">
					<h2 lang="en"><a href={site.to(`research/${topic.slug}/`)}>{topic.name}</a></h2>
					<p>{topic.about[lang]}</p>
				</div>
			</section>
		{/each}
	</div>
	{@render after()}
	{@render list()}
{:else}
	{#key phone}
		<div class="track e1-ends" class:phone style:--len={LEN} style:--tail={TAIL} {@attach run}>
			<div class="pin">
				<picture>
					<source media="(max-width: 700px)" srcset={media('open-phone.webp')} />
					<img class="photo" src={media('open-desk.webp')} alt={say.opening[lang]} fetchpriority="high" decoding="async" />
				</picture>
				<canvas aria-hidden="true"></canvas>
				{#each topics as topic (topic.id)}
					<img class="stand" alt="" decoding="async" />
				{/each}
				<div class="open">
					<h1>{t.heroTitle[lang]}</h1>
					<p class="lead">{t.heroLead[lang]}</p>
				</div>
				{#each topics as topic (topic.id)}
					<div class="words {seat[topic.id] ?? 'low'}">
						<h2 lang="en"><a href={site.to(`research/${topic.slug}/`)}>{topic.name}</a></h2>
						<p>{topic.about[lang]}</p>
					</div>
				{/each}
				<ol class="rail" aria-hidden="true">
					{#each topics as topic (topic.id)}<li></li>{/each}
				</ol>
				<ul class="doors">
					{#each topics as topic (topic.id)}
						<li>
							<a href={site.to(`research/${topic.slug}/`)} onclick={carry}>
								<span class="pic" data-e1-pic>
									<img src={still(topic.id, 'door')} alt={say.scenes[topic.id][lang]} width="600" height="750" loading="lazy" decoding="async" />
								</span>
								<span class="txt">
									<strong lang="en">{topic.name}</strong>
									<em>{topic.about[lang]}</em>
								</span>
							</a>
						</li>
					{/each}
				</ul>
				{#if !phone}<div class="foot"><Footer slim /></div>{/if}
			</div>
			<div class="flow">
				<div class="run" data-e1-under></div>
				{#if !phone}
					<div class="body">{@render after()}</div>
					<div class="tail" data-e1-under></div>
				{/if}
			</div>
		</div>
		{#if phone}
			{@render after()}
			{@render list()}
		{/if}
	{/key}
{/if}

<style>
	.track {
		position: relative;
		background: var(--bg);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
	}
	/* What the page scrolls through while the stage stays: the length of the sequence, the sheet
	   with the rest of the page, and the stretch in which the last place draws back into the doors. */
	.flow {
		position: relative;
		margin-top: -100vh;
		margin-top: -100svh;
		pointer-events: none;
	}
	.run {
		height: calc((var(--len) + 1) * 100vh);
		height: calc((var(--len) + 1) * 100svh);
	}
	.tail {
		height: calc(var(--tail) * 100vh);
		height: calc(var(--tail) * 100svh);
	}
	.body {
		position: relative;
		padding-bottom: clamp(88px, 11vw, 168px);
		background: var(--bg);
		pointer-events: auto;
	}
	.body::before,
	.body::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		height: 22vh;
		pointer-events: none;
	}
	.body::before {
		bottom: 100%;
		background: linear-gradient(to top, var(--bg), rgb(6 13 22 / 0));
	}
	.body::after {
		top: 100%;
		background: linear-gradient(to bottom, var(--bg), rgb(6 13 22 / 0));
	}
	.end {
		padding-top: clamp(80px, 11vw, 160px);
	}
	.last {
		margin-top: clamp(40px, 6vw, 80px);
	}
	/* The stills of the doors lie under the canvas (it is opaque and draws the same views live);
	   everything that must be read lies over it. None of the door's ancestors may make a stacking
	   context, or its picture would rise above the canvas. */
	canvas {
		position: absolute;
		inset: 0;
		z-index: 1;
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.5s;
	}
	:global(.track.live) canvas {
		opacity: 1;
	}
	/* the still of a place whose media has not come, over the canvas where its dots would be */
	.stand {
		position: absolute;
		z-index: 1;
		max-width: none;
		object-fit: cover;
		pointer-events: none;
		visibility: hidden;
	}
	.photo {
		position: absolute;
		z-index: 2;
		left: 0;
		top: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		object-fit: cover;
		pointer-events: none;
	}
	.open {
		position: absolute;
		z-index: 3;
		left: var(--pad);
		bottom: clamp(36px, 7.5vh, 76px);
		width: min(900px, calc(100% - 2 * var(--pad)));
	}
	/* the ground the opening words stand on: the water in front of the building sinks into the night */
	.open::before {
		content: '';
		position: absolute;
		z-index: -1;
		left: calc(-1 * var(--pad));
		width: 100vw;
		top: -20vh;
		bottom: -20vh;
		background: linear-gradient(to top, rgb(6 13 22 / 0.95) 0%, rgb(6 13 22 / 0.88) 50%, rgb(6 13 22 / 0) 100%);
		mask-image: linear-gradient(to right, #000 0%, #000 50%, rgb(0 0 0 / 0) 92%);
		pointer-events: none;
	}
	.open h1 {
		font-family: var(--display);
		font-size: clamp(40px, 5.1vw, 78px);
		line-height: 1;
		font-weight: 330;
		letter-spacing: -0.032em;
		text-wrap: balance;
	}
	:global(.e1:lang(ko)) .open h1 {
		font-weight: 400;
		letter-spacing: -0.026em;
		line-height: 1.14;
	}
	.open .lead {
		margin-top: 18px;
		max-width: 60ch;
		color: var(--ink);
	}
	.words {
		position: absolute;
		z-index: 3;
		left: var(--pad);
		width: min(430px, calc(100% - 2 * var(--pad)));
		opacity: 0;
		visibility: hidden;
	}
	.words:global(.stood)::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -64px -96px -64px calc(-1 * var(--pad));
		background: radial-gradient(ellipse closest-side, rgb(6 13 22 / 0.86) 0%, rgb(6 13 22 / 0.7) 58%, rgb(6 13 22 / 0) 100%);
		pointer-events: none;
	}
	.words.high {
		top: calc(var(--head) + 7vh);
	}
	.words.mid {
		top: 36%;
	}
	.words.low {
		bottom: 9vh;
	}
	.words h2 {
		font-family: var(--display);
		font-size: clamp(30px, 3.5vw, 52px);
		line-height: 1.04;
		font-weight: 350;
		letter-spacing: -0.027em;
		text-wrap: balance;
	}
	.words a {
		text-decoration: underline;
		text-decoration-color: var(--amber);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.17em;
		transition: color 0.2s;
	}
	.words a:hover {
		color: var(--amber);
	}
	.words p {
		margin-top: 14px;
		font-size: 18px;
		line-height: 1.45;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.rail {
		position: absolute;
		z-index: 3;
		right: calc(var(--pad) - 2px);
		top: 50%;
		display: grid;
		gap: 13px;
		transform: translateY(-50%);
		opacity: 0;
	}
	.rail li {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--ink-2);
		opacity: 0.45;
		transition:
			opacity 0.3s,
			background 0.3s,
			transform 0.3s;
	}
	.rail :global(li.on) {
		background: var(--amber);
		opacity: 1;
		transform: scale(1.5);
	}
	.doors {
		position: absolute;
		left: var(--pad);
		right: var(--pad);
		--gap: clamp(12px, 1.6vw, 24px);
		--names: 112px;
		top: calc(var(--head) + 4.5vh);
		bottom: calc(60px + 5vh);
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		grid-template-rows: auto auto;
		align-content: center;
		column-gap: var(--gap);
		visibility: hidden;
	}
	/* every door's picture is the same size: the names share one row, as tall as the longest */
	.doors li {
		display: contents;
	}
	.doors a {
		display: grid;
		grid-row: 1 / span 2;
		grid-template-rows: subgrid;
	}
	/* as tall as the window allows, but never more than 2.4 times its width: a door, not a slit */
	.pic {
		position: relative;
		z-index: 0;
		height: min(
			calc(100vh - var(--head) - 9.5vh - 60px - var(--names)),
			calc((100vw - 2 * var(--pad) - 4 * var(--gap)) / 5 * 2.4)
		);
		height: min(
			calc(100svh - var(--head) - 9.5vh - 60px - var(--names)),
			calc((100vw - 2 * var(--pad) - 4 * var(--gap)) / 5 * 2.4)
		);
		min-height: 90px;
		overflow: hidden;
		background: var(--bg-2);
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.txt {
		position: relative;
		z-index: 3;
		display: block;
		padding-top: 14px;
		opacity: 0;
	}
	.txt strong {
		display: block;
		font-family: var(--display);
		font-size: clamp(17px, 1.45vw, 21px);
		line-height: 1.18;
		font-weight: 430;
		letter-spacing: -0.012em;
		text-wrap: balance;
		transition: color 0.2s;
	}
	.doors a:hover strong {
		color: var(--amber);
	}
	.txt em {
		display: block;
		margin-top: 6px;
		font-style: normal;
		font-size: 14.5px;
		line-height: 1.4;
		color: var(--ink-2);
		text-wrap: pretty;
	}
	.foot {
		position: absolute;
		z-index: 3;
		left: 0;
		right: 0;
		bottom: 0;
		opacity: 0;
		visibility: hidden;
	}
	@media (max-width: 1000px), (max-height: 560px) {
		.doors {
			--names: 84px;
		}
		.txt em {
			display: none;
		}
		.txt {
			padding-top: 10px;
		}
	}

	/* ---- the phone window: the picture above, the words below it ---- */
	.phone .open {
		top: calc(var(--head) + 3.5vh);
		bottom: auto;
	}
	.phone .open h1 {
		font-size: clamp(36px, 10.4vw, 48px);
	}
	.phone .open .lead {
		margin-top: 14px;
		font-size: 16.5px;
	}
	.phone .words {
		top: 66%;
		bottom: auto;
	}
	.phone .words.mid {
		top: 73%;
	}
	.phone .open::before {
		top: calc(-1 * (var(--head) + 3.5vh));
		bottom: -22vh;
		background: linear-gradient(to bottom, rgb(6 13 22 / 0.95) 0%, rgb(6 13 22 / 0.9) 56%, rgb(6 13 22 / 0) 100%);
		mask-image: none;
	}
	.phone .words h2 {
		font-size: clamp(28px, 8vw, 36px);
	}
	.phone .words p {
		margin-top: 10px;
		font-size: 16.5px;
	}
	.phone .rail {
		top: auto;
		bottom: 22px;
		right: 50%;
		grid-auto-flow: column;
		transform: translateX(50%);
	}
	.phone .doors {
		display: none;
	}

	/* ---- the same content as a page of stills ---- */
	.p-open {
		position: relative;
		display: flex;
		align-items: flex-end;
		min-height: 100vh;
		min-height: 100svh;
		padding-bottom: clamp(36px, 7.5vh, 76px);
		overflow: hidden;
	}
	.p-open .bg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.p-open::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 64%;
		background: linear-gradient(to top, rgb(6 13 22 / 0.95) 0%, rgb(6 13 22 / 0.88) 46%, rgb(6 13 22 / 0) 100%);
		mask-image: linear-gradient(to right, #000 0%, #000 50%, rgb(0 0 0 / 0) 92%);
		pointer-events: none;
	}
	.p-open .wrap {
		position: relative;
		z-index: 1;
	}
	.p-open h1 {
		max-width: 900px;
		font-family: var(--display);
		font-size: clamp(40px, 5.1vw, 78px);
		line-height: 1;
		font-weight: 330;
		letter-spacing: -0.032em;
		text-wrap: balance;
	}
	.p-open .lead {
		margin-top: 18px;
		max-width: 60ch;
		color: var(--ink);
	}
	.p-place {
		padding-top: clamp(40px, 6vw, 88px);
	}
	.p-place img {
		width: 100%;
		height: auto;
		max-height: 82vh;
		object-fit: cover;
	}
	.p-place .wrap {
		padding-top: 22px;
	}
	.p-place h2 {
		font-family: var(--display);
		font-size: clamp(28px, 3.3vw, 48px);
		line-height: 1.06;
		font-weight: 350;
		letter-spacing: -0.026em;
	}
	.p-place a {
		text-decoration: underline;
		text-decoration-color: var(--amber);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.17em;
	}
	.p-place p {
		margin-top: 10px;
		font-size: 18px;
		color: var(--ink-2);
	}
</style>
