<script lang="ts">
	// One pinned stage for the whole page. Scrolling moves the camera along a single beam of light;
	// the pieces of glass it passes are the page's scenes. Without script, or with reduced motion,
	// the same plates stand one under another as a still page.
	import { EMAIL, PICTURE_ALT, STEPS, TOOLS, fieldOf } from './content.js';
	import { pictureOf, plateSrc } from './media.js';
	import { createLight, type Light } from './light.js';
	import Trace from './Trace.svelte';
	import { CLOSING } from './site/copy.js';
	import Phrase from './site/Phrase.svelte';
	import {
		LENGTH,
		PLATES,
		frame,
		holdsWords,
		plate,
		script,
		type Frame,
		type PlateId,
		type Script
	} from './world.js';

	const AT = script(0.45).stops.map((s) => (s.arrive + s.leave) / 2);
	const ANCHOR: Partial<Record<PlateId, string>> = { mol: 'fields', path: 'path', end: 'contact' };
	const SIZES = '(max-aspect-ratio: 9077/10000) 195vw, (min-aspect-ratio: 17701/10000) 100vw, 177vh';
	/** Pieces on which the light also draws the field's work on the floor. */
	const TRACED: PlateId[] = ['mol', 'heat', 'forecast', 'ml', 'mpc'];

	const field = fieldOf;
	/** A field's name breaks only at its separator, never inside a part ("Heat transfer"). */
	const parts = (name: string) => name.split(' · ');
	/** Pictures that stand taller than the glass push their caption up, clear of the glass. */
	const TALL = new Set<PlateId>(['forecast']);
	const alt = (id: PlateId) => PICTURE_ALT[pictureOf(id)] ?? '';
	const span = (id: PlateId) => PLATES.find((p) => p.id === id)!;
	/** World position at which a caption lights up: a little way into its piece of glass. */
	const lightAt = (id: PlateId, x?: number) => {
		const p = span(id);
		return (x === undefined ? p.entry + (p.exit - p.entry) * 0.3 : p.c - 0.5 + x - 0.05).toFixed(4);
	};

	let stage = $state<HTMLElement>();
	let pin = $state<HTMLElement>();
	let canvas = $state<HTMLCanvasElement>();
	let live = $state(false);
	let lit = $state(false);
	let gone = $state(false);
	/** The still plates came back after the light had taken over; they return without an entrance. */
	let fell = $state(false);
	/** Whether a light has ever drawn on the canvas, so it holds a WebGL context to let go of. */
	let drawn = false;

	const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
	const ease = (a: number, b: number, v: number) => {
		const t = clamp((v - a) / (b - a), 0, 1);
		return t * t * (3 - 2 * t);
	};
	const mix = (a: number, b: number, t: number) => a + (b - a) * t;

	function headerHeight(el: HTMLElement) {
		return parseFloat(getComputedStyle(el).getPropertyValue('--header')) || 72;
	}

	/** Things nearing the fixed header thin out and are gone before they reach it. */
	function cut(el: HTMLElement, amount: number | null) {
		if (amount === null) {
			if (el.classList.contains('cut')) {
				el.classList.remove('cut');
				el.style.removeProperty('--cut');
			}
			return;
		}
		el.classList.add('cut');
		el.style.setProperty('--cut', `${amount.toFixed(1)}px`);
	}

	function runStill(root: HTMLElement) {
		const items = Array.from(root.querySelectorAll<HTMLElement>('.st'));
		let raf = 0;
		const update = () => {
			raf = 0;
			const header = headerHeight(root);
			for (const el of items) {
				const rect = el.getBoundingClientRect();
				const over = header - rect.top;
				cut(el, over > -70 && rect.bottom > 0 ? Math.max(0, over) : null);
			}
		};
		const queue = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		window.addEventListener('scroll', queue, { passive: true });
		window.addEventListener('resize', queue);
		queue();
		return () => {
			if (raf) cancelAnimationFrame(raf);
			window.removeEventListener('scroll', queue);
			window.removeEventListener('resize', queue);
			for (const el of items) cut(el, null);
		};
	}

	function runLive(root: HTMLElement, box: HTMLElement, surface: HTMLCanvasElement) {
		live = true;
		let f: Frame = frame(box.clientWidth, box.clientHeight);
		let sc: Script = script(f.hv);
		let header = headerHeight(root);

		// Captions stand on the wall at `data-left` (world).
		// - On a narrow screen the camera can carry a field's caption off the left edge while it rests
		//   on the piece; the caption then holds at the margin, by no more than the camera moves during
		//   the rest, and leaves with its glass when the camera moves on.
		// - On a wide screen a caption that would reach past the right edge holds inside the margin: a
		//   field's caption, alone in its scene, by up to its own width; a working step, lit while the
		//   camera crosses the path, by no more than two margins, so it never drifts onto the step
		//   before it.
		// - On any screen a caption fades out across the margin as it nears either edge, rather than
		//   being cut by it.
		// - On a short wide screen a caption set high on the wall comes down to stand clear of the words
		//   above it, as far as the room over its glass allows; the working steps come down as one row.
		//   Where a field's caption still meets them (the turbines reach nearly to the words), the words
		//   give way while it runs into them and are gone before it shows; they come back once it has
		//   gone. A working step that still meets them gives way instead, since the words carry the
		//   links to the open-source tools.
		type Line = { top: number; bottom: number; right: number };
		type Say = {
			el: HTMLElement;
			first: number;
			last: number;
			side: number;
			shown: number;
			moved: number;
			/** Its own fading in and out, before any caption runs into it. */
			natural: number;
			/** Left edge on the screen, where it holds while the wall moves. */
			want: number;
			/** Its lines: tops and bottoms in the stage, right ends from its own left edge. */
			lines: Line[];
		};
		const says: Say[] = Array.from(box.querySelectorAll<HTMLElement>('[data-say]')).map((el) => {
			const [first, last] = el.dataset.say!.split(',').map(Number);
			return { el, first, last, side: Number(el.dataset.side ?? 0), shown: -1, moved: NaN, natural: 0, want: 0, lines: [] };
		});
		const sayOf = (el: HTMLElement | null) => says.find((s) => s.el === el) ?? null;
		const caps = Array.from(box.querySelectorAll<HTMLElement>('[data-on]')).map((el) => ({
			el,
			x: Number(el.dataset.on),
			left: Number(el.dataset.left),
			index: el.dataset.plate === undefined ? -1 : Number(el.dataset.plate),
			width: 0,
			shown: -1,
			moved: 0,
			/** The words above it, and how far right their lines reach where they share its height. */
			say: null as Say | null,
			reach: NaN,
			/** Its opacity before it waits for the words, and how far it has run into them (0..1). */
			raw: 0,
			near: 0
		}));

		// The light draws the past and the plan as it crosses the glass (up to 1/tail). Once it has
		// left the glass, the next reading arrives on its own clock (the rest, up to 1), so it is seen
		// however fast the page is scrolled; going back before the glass starts it over.
		const LATE_MS = 1200;
		const traces = Array.from(box.querySelectorAll<SVGElement>('[data-trace]')).map((el) => ({
			el,
			a: Number(el.dataset.a),
			b: Number(el.dataset.b),
			late: 1 / Number(el.dataset.tail),
			left: NaN,
			shown: -1
		}));

		const intro = box.querySelector<HTMLElement>('.intro');
		const close = box.querySelector<HTMLElement>('.say.close');
		const fieldSay = box.querySelector<HTMLElement>('.st-mol .say');
		const pathSay = box.querySelector<HTMLElement>('.st-path .say');
		for (const c of caps) c.say = sayOf(c.index >= 0 ? fieldSay : pathSay);
		let introShown = -1;
		// The narrow layout is the CSS's (max-aspect-ratio: 9077/10000); the same query decides here,
		// so the script never places a caption for one layout while the CSS draws the other.
		const narrow = window.matchMedia('(max-aspect-ratio: 9077/10000)');
		let thin = narrow.matches;

		let dead = false;
		let timers: ReturnType<typeof setTimeout>[] = [];
		let light: Light | null = createLight(surface, plateSrc, () => {
			// A second loss (a picture after the context, or the other way round) changes nothing.
			if (dead) return;
			dead = true;
			fell = gone;
			lit = false;
			gone = false;
			for (const t of timers) clearTimeout(t);
			timers = [];
		});
		if (light) drawn = true;
		let ready = false;
		let introDone = false;
		let litAt = 0;

		const hero = box.querySelector<HTMLElement>('.st-hero');
		const playing = [
			...(hero?.querySelector<HTMLElement>('.lit')?.getAnimations?.() ?? []),
			...(hero?.querySelector<HTMLElement>('.plate')?.getAnimations?.() ?? [])
		].filter((a) => a.playState !== 'finished');
		if (playing.length === 0) introDone = true;
		else void Promise.allSettled(playing.map((a) => a.finished)).then(() => (introDone = true));

		const resize = () => {
			f = frame(box.clientWidth, box.clientHeight);
			thin = narrow.matches;
			sc = script(f.hv);
			header = headerHeight(root);
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			light?.resize(Math.round(f.w * dpr), Math.round(f.h * dpr));
			lastCam = NaN;
			for (const c of caps) c.width = c.el.offsetWidth;
			// On a narrow screen, captions stand on the floor under the glass only where they fit there. Where
			// the glass is nearly as tall as the screen, they go up onto the wall instead, under the words
			// that are showing, which leaves them clear of the glass.
			const floor = f.h - (f.pt + f.hp * 0.985) - 12;
			const tight = thin && caps.some((c) => c.el.offsetHeight > floor);
			const boxTop = box.getBoundingClientRect().top;
			const under = (say: HTMLElement | null) => (say ? say.getBoundingClientRect().bottom - boxTop + 24 : 0);
			const fieldTop = under(fieldSay);
			const stepTop = under(pathSay);
			for (const c of caps) {
				const top = tight ? `${Math.round(c.index >= 0 ? fieldTop : stepTop)}px` : '';
				if (c.el.style.top !== top) c.el.style.top = top;
				if (c.el.style.bottom !== '') c.el.style.bottom = '';
			}
			if (!thin) {
				// Down to 24px under the words, as far as the room over its glass allows (16px stays between
				// it and its glass). Where that room leaves less than 12px under the words, it stays put and
				// gives way instead.
				const lower = (group: typeof caps, want: number, glass: number | undefined) => {
					if (group.length === 0 || glass === undefined) return;
					const rects = group.map((c) => c.el.getBoundingClientRect());
					const top = Math.min(...rects.map((r) => r.top)) - boxTop;
					const bottom = Math.max(...rects.map((r) => r.bottom)) - boxTop;
					const down = Math.min(want - top, f.pt + f.hp * glass - 16 - bottom);
					if (down <= 0 || want - top - down > 12) return;
					group.forEach((c, k) => {
						c.el.style.top = `${Math.round(rects[k].top - boxTop + down)}px`;
						c.el.style.bottom = 'auto';
					});
				};
				for (const c of caps) if (c.index >= 0) lower([c], fieldTop, PLATES[c.index].top);
				lower(
					caps.filter((c) => c.index < 0),
					stepTop,
					plate('path').top
				);
			}
			for (const s of says) {
				const left = s.el.getBoundingClientRect().left;
				const range = document.createRange();
				range.selectNodeContents(s.el);
				s.lines = Array.from(range.getClientRects())
					.filter((q) => q.width > 0)
					.map((q) => ({ top: q.top - boxTop, bottom: q.bottom - boxTop, right: q.right - left }));
			}
			for (const c of caps) {
				const r = c.el.getBoundingClientRect();
				const top = r.top - boxTop;
				const bottom = r.bottom - boxTop;
				const meet = (c.say?.lines ?? []).filter((q) => q.bottom > top && q.top < bottom);
				c.reach = meet.length ? Math.max(...meet.map((q) => q.right)) : NaN;
			}
			// On a narrow screen, the closing words go below the glass only where they fit there.
			if (close) {
				const room = f.h - (f.pt + f.hp * 0.985) - 16;
				if (thin && close.offsetHeight > room) close.dataset.high = '';
				else delete close.dataset.high;
			}
		};

		let px = 0;
		let py = 0;
		let pointerGoal = 0;
		let pointer = 0;
		const move = (event: PointerEvent) => {
			if (event.pointerType !== 'mouse') return;
			const rect = box.getBoundingClientRect();
			px = event.clientX - rect.left;
			py = event.clientY - rect.top;
			pointerGoal = 1;
		};
		const leave = () => (pointerGoal = 0);

		let raf = 0;
		let inView = true;
		let lastCam = NaN;
		let lastHead = NaN;
		const tick = (now: number) => {
			raf = requestAnimationFrame(tick);
			if (box.clientWidth !== f.w || box.clientHeight !== f.h) resize();
			const rect = root.getBoundingClientRect();
			const p = clamp(-rect.top / f.h, 0, LENGTH);
			const cam = sc.cam(p);
			const head = sc.head(p);
			if (p > 0.02) introDone = true;

			if (cam !== lastCam || head !== lastHead) {
				lastCam = cam;
				lastHead = head;
				box.style.setProperty('--tx', `${(-cam * f.wp).toFixed(2)}px`);
				const gutter = Math.max(24, f.w * 0.04);
				const wide = !thin && f.w >= 860;
				for (const s of says) {
					const before = sc.stops[s.first - 1];
					const here = sc.stops[s.first];
					// The closing words wait until the last piece has come to rest beside them.
					const [t0, t1] = s.side ? [0.87, 1] : [0.5, 0.82];
					let o = ease(mix(before.to, here.from, t0), mix(before.to, here.from, t1), cam);
					const after = sc.stops[s.last + 1];
					if (after) {
						const end = sc.stops[s.last];
						o *= 1 - ease(mix(end.to, after.from, 0.1), mix(end.to, after.from, 0.38), cam);
					}
					s.natural = o;
					// Statements hold their place on the stage while the wall moves behind them.
					s.want = wide && s.side ? f.w * s.side : gutter;
					const home = f.w / 2 + (PLATES[s.first].c - 0.5 - cam) * f.wp;
					const shift = Math.round((s.want - home) * 10) / 10;
					if (shift !== s.moved) {
						s.moved = shift;
						s.el.style.transform = `translate3d(${shift}px,0,0)`;
					}
				}
				for (const c of caps) {
					let o = ease(c.x - 0.02, c.x + 0.06, head);
					let shift = 0;
					const home = f.w / 2 + (c.left - cam) * f.wp;
					if (thin && c.index >= 0) {
						const s = sc.stops[c.index];
						shift = Math.round(clamp(gutter - home, 0, (s.to - s.from) * f.wp) * 10) / 10;
					} else if (!thin) {
						const most = c.index < 0 ? 2 * gutter : c.width;
						shift = Math.round(clamp(f.w - gutter - (home + c.width), -most, 0) * 10) / 10;
					}
					const l = home + shift;
					// Gone by the time its box reaches the edge of the screen.
					const over = Math.max(gutter - l, l + c.width - (f.w - gutter), 0);
					o *= 1 - ease(0, gutter, over);
					c.raw = o;
					c.near = 0;
					if (c.say && !Number.isNaN(c.reach)) {
						// How far it has come into the end of the words' lines at its height, across half a margin.
						const near = ease(0, gutter / 2, c.say.want + c.reach + gutter / 2 - l);
						const there = near * Math.min(1, c.say.natural * 10);
						if (c.index >= 0) {
							c.near = near;
							o = mix(o, clamp(2 * o - 1, 0, 1), there);
						} else o *= 1 - there;
					}
					o = Math.round(o * 100) / 100;
					if (o !== c.shown) {
						c.shown = o;
						c.el.style.opacity = String(o);
					}
					if (shift !== c.moved) {
						c.moved = shift;
						c.el.style.translate = shift ? `${shift}px 0` : '';
					}
				}
				if (intro) {
					const a = sc.stops[0].to;
					const b = sc.stops[1].from;
					const o = Math.round((1 - ease(mix(a, b, 0.1), mix(a, b, 0.42), cam)) * 100) / 100;
					if (o !== introShown) {
						introShown = o;
						intro.style.opacity = String(o);
						intro.style.pointerEvents = o < 0.5 ? 'none' : '';
					}
				}
				for (const s of says) {
					// The words are gone by the time a field's caption running into them is half shown.
					let o = s.natural;
					for (const c of caps) if (c.say === s && c.near) o *= 1 - c.near * clamp(2 * c.raw, 0, 1);
					o = Math.round(o * 100) / 100;
					if (o !== s.shown) {
						s.shown = o;
						s.el.style.opacity = String(o);
						s.el.style.pointerEvents = o < 0.5 ? 'none' : '';
					}
				}
			}

			for (const t of traces) {
				const cross = clamp((head - t.a) / (t.b - t.a), 0, 1);
				if (cross < 1) t.left = NaN;
				else if (Number.isNaN(t.left)) t.left = now;
				const after = Number.isNaN(t.left) ? 0 : ease(0, 1, (now - t.left) / LATE_MS);
				const v = Math.round((cross < 1 ? cross * t.late : t.late + (1 - t.late) * after) * 1000) / 1000;
				if (v !== t.shown) {
					t.shown = v;
					t.el.style.setProperty('--t', String(v));
				}
			}

			const lift = f.h - rect.bottom;
			cut(box, lift > 0 ? lift + header - 6 : null);

			if (light && !dead) {
				pointer += (pointerGoal - pointer) * 0.08;
				const liveAmount = lit ? clamp((now - litAt) / 1600, 0, 1) : 0;
				const done = head > PLATES[PLATES.length - 1].exit;
				const complete = light.draw(
					{ frame: f, cam, head, live: liveAmount, flare: done ? 0 : 0.9, px, py, pointer },
					now / 1000
				);
				if (complete) ready = true;
				if (ready && introDone && !lit) {
					lit = true;
					litAt = now;
					timers.push(setTimeout(() => (gone = !dead), 450));
					timers.push(setTimeout(() => light?.warm(), 1400));
				}
			}
		};
		const start = () => {
			if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick);
		};
		const stop = () => {
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
		};
		const watcher = new IntersectionObserver(([entry]) => {
			inView = entry.isIntersecting;
			if (inView) start();
			else stop();
		});
		const visibility = () => (document.hidden ? stop() : start());
		const sizer = new ResizeObserver(resize);

		// A link or a control reached by keyboard brings the camera to its place on the wall, where its
		// words are fully shown. A click lands on what is already in view, and a part of the wall that
		// an in-page link focuses is already on its way there.
		const focus = (event: FocusEvent) => {
			const el = event.target as HTMLElement;
			if (el.tabIndex < 0 || !el.matches(':focus-visible')) return;
			const target = el.closest<HTMLElement>('[data-p]');
			if (!target) return;
			const p = Number(target.dataset.p);
			const top = root.getBoundingClientRect().top + window.scrollY + p * f.h;
			if (Math.abs(window.scrollY - top) > 2) window.scrollTo({ top, behavior: 'instant' });
		};

		resize();
		sizer.observe(box);
		// The words and captions are measured in their own type, which can arrive after the first layout.
		for (const el of [close, fieldSay, pathSay, ...caps.map((c) => c.el)]) if (el) sizer.observe(el);
		watcher.observe(root);
		document.addEventListener('visibilitychange', visibility);
		box.addEventListener('pointermove', move);
		box.addEventListener('pointerleave', leave);
		box.addEventListener('focusin', focus);
		start();

		return (final: boolean) => {
			stop();
			for (const t of timers) clearTimeout(t);
			timers = [];
			sizer.disconnect();
			watcher.disconnect();
			document.removeEventListener('visibilitychange', visibility);
			box.removeEventListener('pointermove', move);
			box.removeEventListener('pointerleave', leave);
			box.removeEventListener('focusin', focus);
			// The canvas is drawn on again if the stage comes back from the still page; its context is let go
			// only when the stage itself goes.
			light?.destroy(final);
			light = null;
			box.style.removeProperty('--tx');
			cut(box, null);
			if (close) delete close.dataset.high;
			for (const c of caps) {
				c.el.style.opacity = '';
				c.el.style.translate = '';
				c.el.style.top = '';
				c.el.style.bottom = '';
			}
			for (const t of traces) t.el.style.removeProperty('--t');
			if (intro) {
				intro.style.opacity = '';
				intro.style.pointerEvents = '';
			}
			for (const s of says) {
				s.el.style.opacity = '';
				s.el.style.pointerEvents = '';
				s.el.style.transform = '';
			}
			live = false;
			lit = false;
			gone = false;
			fell = false;
		};
	}

	$effect(() => {
		const root = stage;
		const box = pin;
		const surface = canvas;
		if (!root || !box || !surface) return;
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
		// A stage too short to hold the words above the glass is laid out as the still page: one under
		// 560px, or one so wide for its height that the glass's tops are cropped.
		const short = window.matchMedia('(max-height: 559px)');
		const still = () =>
			reduce.matches || short.matches || !holdsWords(document.documentElement.clientWidth, window.innerHeight);
		let mode: boolean | null = null;
		let teardown: (final: boolean) => void = () => {};
		// One window change can be heard twice (a resize, then the height query it crossed); the layout is
		// set up again only when the answer changes.
		const check = () => {
			if (still() === mode) return;
			mode = still();
			teardown(false);
			teardown = mode ? runStill(root) : runLive(root, box, surface);
		};
		check();
		reduce.addEventListener('change', check);
		short.addEventListener('change', check);
		window.addEventListener('resize', check);
		return () => {
			reduce.removeEventListener('change', check);
			short.removeEventListener('change', check);
			window.removeEventListener('resize', check);
			teardown(true);
			// A stage that drew and has since gone still holds the canvas's context still; let it go too.
			if (mode && drawn) surface.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
		};
	});

	/** In-page links travel along the wall instead of jumping to a pinned element. */
	export function travel(id: string) {
		const root = stage;
		if (!root || !live) return false;
		const target = id === 'top' ? null : root.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
		if (id !== 'top' && !target) return false;
		const p = target ? Number(target.dataset.p) : 0;
		const top = root.getBoundingClientRect().top + window.scrollY + p * window.innerHeight;
		window.scrollTo({ top, behavior: 'smooth' });
		// Focus goes where the link leads, so it does not stay on a link that fades away.
		(target ?? root).focus({ preventScroll: true });
		return true;
	}
</script>

<section class="stage" class:live class:lit class:gone class:fell bind:this={stage} style:--len={LENGTH} tabindex="-1">
	<div class="pin" bind:this={pin}>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
		<div class="track">
			{#each PLATES as p (p.id)}
				{@const f = field(p.id)}
				<section
					class="st st-{p.id}"
					class:first={p.index === 0}
					id={ANCHOR[p.id]}
					tabindex="-1"
					data-p={AT[p.index].toFixed(3)}
					style:--c={p.c}
					style:--fl="{(p.feather * 100).toFixed(1)}%"
				>
					<div class="words">
						{#if p.id === 'hero'}
							<div class="intro">
								<h1><Phrase text="From an open|question|to a running system." /></h1>
								<p class="lede">
									Bring the problem as it is, from any field of engineering. We turn it into results
									that work in the field.
								</p>
								<p class="acts">
									<a class="btn primary" href={`mailto:${EMAIL}`}>Tell us the problem</a>
									<a class="btn" href="#fields">See the fields</a>
								</p>
							</div>
						{:else if f}
							{#if p.id === 'mol'}
								<h2 class="say" data-say="1,5">One method, carried through many fields.</h2>
							{/if}
							<div
								class="cap field"
								class:tall={TALL.has(p.id)}
								data-on={lightAt(p.id)}
								data-plate={p.index}
								data-left={span(p.id).entry}
								style:--x="{(span(p.id).entry - p.c + 0.5) * 100}%"
							>
								<h3>
									{#each parts(f.name) as part, k (part)}{#if k > 0}{' · '}{/if}<span class="part"
											>{part}</span
										>{/each}
								</h3>
								<p>{f.line}</p>
							</div>
						{:else if p.id === 'path'}
							<div class="say" data-say="6,6">
								<h2>Research made faster by AI, delivered as verified results.</h2>
								<p class="src">
									Open source:
									<span class="nw"
										><a href={TOOLS[0].href} rel="noopener">{TOOLS[0].name}</a> ({TOOLS[0].license})</span
									>
									and
									<span class="nw"
										><a href={TOOLS[1].href} rel="noopener">{TOOLS[1].name}</a> ({TOOLS[1].license}).</span
									>
								</p>
							</div>
							<ol class="steps">
								{#each STEPS as step (step.title)}
									<li
										class="cap"
										data-on={lightAt('path', step.x)}
										data-left={p.c - 0.5 + step.x - 0.085}
										style:--x="{(step.x - 0.085) * 100}%"
									>
										<h3>{step.title}</h3>
										<p>{step.line}</p>
									</li>
								{/each}
							</ol>
						{:else if p.id === 'end'}
							<div class="say close" data-say="7,7" data-side="0.49">
								<h2><Phrase text={CLOSING} /></h2>
								<p class="mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
								<p class="note">We typically respond within 2 business days.</p>
							</div>
						{/if}
					</div>
					<span class="vh" role="img" aria-label={alt(p.id)}></span>
					<div class="plate">
						{#if p.index === 0}
							<img
								class="unlit"
								src={plateSrc(p.id, 'dark', 1912)}
								srcset="{plateSrc(p.id, 'dark', 1280)} 1280w, {plateSrc(p.id, 'dark', 1912)} 1912w"
								sizes={SIZES}
								width="1912"
								height="1080"
								alt=""
								decoding="async"
							/>
						{/if}
						<img
							class="lit"
							src={plateSrc(p.id, 'lit', 1912)}
							srcset="{plateSrc(p.id, 'lit', 1912)} 1912w, {plateSrc(p.id, 'lit', 2864)} 2864w"
							sizes={SIZES}
							width="2864"
							height="1618"
							alt=""
							loading={p.index === 0 ? 'eager' : 'lazy'}
							fetchpriority={p.index === 0 ? 'high' : 'auto'}
							decoding="async"
						/>
					</div>
					{#if TRACED.includes(p.id)}
						<Trace id={p.id} c={p.c} />
					{/if}
				</section>
			{/each}
		</div>
	</div>
</section>

<style>
	.stage {
		--gutter: max(24px, 4vw);
		position: relative;
		background: var(--ink);
		color: var(--text);
	}
	.pin {
		--ar: 1.7701;
		--drop: 0.5;
		--hp: min(max(100cqh, calc(100cqw / var(--ar))), calc(100cqw * 1.95 / var(--ar)));
		--wp: calc(var(--hp) * var(--ar));
		--pt: calc((100cqh - var(--hp)) * var(--drop));
		/* Where the wall stands before any scrolling: centred, or on the bright end of the rod. */
		--tx0: min(0px, calc(43cqw - 0.3 * var(--wp)));
		--tx: var(--tx0);
		position: relative;
		container-type: inline-size;
		overflow: clip;
	}
	@media (min-aspect-ratio: 17701/10000) {
		.pin {
			--drop: 0.8;
		}
	}
	canvas {
		display: none;
	}

	h1,
	h2,
	h3,
	p,
	ol {
		margin: 0;
	}
	ol {
		padding: 0;
		list-style: none;
	}
	h1 {
		max-width: 11.6em;
		font-size: clamp(36px, min(5.2cqw, 8.4cqh), 64px);
		font-weight: 500;
		line-height: 1.06;
		letter-spacing: -0.028em;
		text-wrap: balance;
	}
	.lede {
		max-width: 31em;
		margin-top: clamp(16px, 2.4cqh, 24px);
		color: var(--text-2);
		font-size: clamp(17px, 1.45cqw, 20px);
		line-height: 1.5;
	}
	.acts {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: clamp(24px, 3.6cqh, 36px);
	}
	.btn {
		display: inline-flex;
		align-items: center;
		min-height: 48px;
		padding: 0 20px;
		border: 1px solid rgb(255 244 230 / 0.3);
		border-radius: 6px;
		color: var(--text);
		font-size: 16px;
		font-weight: 500;
		text-decoration: none;
		transition:
			background-color 0.2s ease,
			border-color 0.2s ease;
	}
	.btn:hover {
		border-color: rgb(255 244 230 / 0.7);
		background: rgb(255 244 230 / 0.07);
	}
	.btn.primary {
		border-color: #fbf9f5;
		background: #fbf9f5;
		color: #1a1716;
		font-weight: 600;
	}
	.btn.primary:hover {
		border-color: #fff;
		background: #fff;
	}
	.say,
	.say h2 {
		font-size: clamp(24px, min(3cqw, 5cqh), 40px);
		font-weight: 500;
		line-height: 1.14;
		letter-spacing: -0.022em;
		text-wrap: balance;
	}
	h2.say,
	.say h2 {
		max-width: 13.5em;
	}
	.say .src,
	.say .note {
		max-width: 34em;
		margin-top: 14px;
		color: var(--text-2);
		font-size: clamp(14px, 1.1cqw, 15.5px);
		font-weight: 400;
		line-height: 1.5;
		letter-spacing: 0;
		text-wrap: balance;
	}
	.say .mail {
		margin-top: clamp(18px, 3cqh, 28px);
		font-size: clamp(20px, min(2.1cqw, 3.6cqh), 28px);
		font-weight: 500;
		letter-spacing: -0.012em;
	}
	.say .note {
		color: var(--text-3);
	}
	.say a {
		color: var(--text);
		text-decoration: underline;
		text-decoration-color: rgb(255 244 230 / 0.42);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		transition: text-decoration-color 0.2s ease;
	}
	.say a:hover {
		text-decoration-color: #fff;
	}
	.cap h3 {
		font-size: clamp(22px, min(2.2cqw, 3.9cqh), 30px);
		font-weight: 500;
		line-height: 1.15;
		letter-spacing: -0.018em;
	}
	.cap .part,
	.say .nw {
		white-space: nowrap;
	}
	@media (max-width: 359.98px) {
		.say .nw {
			white-space: normal;
		}
	}
	.cap p {
		max-width: 25em;
		margin-top: 8px;
		color: var(--text-2);
		font-size: clamp(15px, 1.2cqw, 17px);
		line-height: 1.5;
		text-wrap: balance;
	}
	.steps .cap h3 {
		font-size: clamp(17px, 1.5cqw, 21px);
		letter-spacing: -0.012em;
	}
	.steps .cap p {
		font-size: clamp(14px, 1.08cqw, 15.5px);
	}
	a:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 4px;
		border-radius: 2px;
	}
	.btn:focus-visible {
		border-radius: 6px;
	}

	.plate img {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Things nearing the fixed header are gone before they reach it. */
	:global(.cut) {
		-webkit-mask-image: linear-gradient(to bottom, transparent var(--cut), #000 calc(var(--cut) + 64px));
		mask-image: linear-gradient(to bottom, transparent var(--cut), #000 calc(var(--cut) + 64px));
	}

	/* ---- The first screen: the same in the still page and on the pinned stage. ---- */
	.st.first {
		position: relative;
		left: calc(50% - var(--wp) / 2 + var(--tx0));
		width: var(--wp);
		height: 100svh;
	}
	.st.first .plate {
		position: absolute;
		z-index: 0;
		inset: var(--pt) 0 auto 0;
		height: var(--hp);
	}
	.st.first .plate img {
		position: absolute;
		inset: 0;
	}
	.st.first .lit {
		-webkit-mask: linear-gradient(to right, #000 45%, transparent 55%) 17.5% 0 / 300% 100% no-repeat;
		mask: linear-gradient(to right, #000 45%, transparent 55%) 17.5% 0 / 300% 100% no-repeat;
	}
	.intro {
		position: absolute;
		z-index: 2;
		top: calc(var(--header) + clamp(22px, 7cqh, 72px));
		left: max(20%, calc(80% - 93cqw + var(--gutter)));
		width: min(660px, calc(100cqw - 2 * var(--gutter)));
	}
	@media (prefers-reduced-motion: no-preference) {
		.st.first .lit {
			animation: sweep 1.9s cubic-bezier(0.5, 0, 0.2, 1) 0.2s both;
		}
		.st.first .plate {
			animation: follow 2.1s cubic-bezier(0.5, 0, 0.2, 1) both;
		}
		/* The wall beyond the rod stays dark until the light has come through it. */
		.live .st:not(.first) .plate {
			animation: arrive 0.5s ease 1.75s both;
		}
	}
	@keyframes arrive {
		from {
			opacity: 0;
		}
	}
	@keyframes sweep {
		from {
			-webkit-mask-position: 82.5% 0;
			mask-position: 82.5% 0;
		}
		to {
			-webkit-mask-position: 17.5% 0;
			mask-position: 17.5% 0;
		}
	}
	/* Where the rod is wider than the screen, the picture follows the light along it. */
	@keyframes follow {
		from {
			translate: max(0px, calc(60% - 86cqw)) 0;
		}
		to {
			translate: 0 0;
		}
	}
	/* A band of plates shorter than the screen fades into the wall above and the floor below. */
	@media (max-aspect-ratio: 9077/10000) {
		/* "to a running system." keeps one line at 360px by reaching half a margin to the right. */
		.intro h1 {
			margin-right: calc(-0.5 * var(--gutter));
		}
		.plate {
			-webkit-mask-image: linear-gradient(to bottom, transparent, #000 16%, #000 80%, transparent);
			mask-image: linear-gradient(to bottom, transparent, #000 16%, #000 80%, transparent);
		}
	}

	/* ---- The still page: plates one under another. ---- */
	.stage:not(.live) .st :global(.trace) {
		display: none;
	}
	.stage:not(.live) .st:not(.first) {
		padding: clamp(64px, 9vw, 128px) var(--gutter) 0;
	}
	.stage:not(.live) .st:not(.first) .words {
		position: relative;
		z-index: 1;
	}
	.stage:not(.live) .st:not(.first) .plate {
		margin: calc(-1 * clamp(24px, 7vw, 110px)) calc(-1 * var(--gutter)) 0;
		aspect-ratio: 2.3;
		overflow: hidden;
		-webkit-mask-image: linear-gradient(to bottom, transparent, #000 30%, #000 86%, transparent);
		mask-image: linear-gradient(to bottom, transparent, #000 30%, #000 86%, transparent);
	}
	.stage:not(.live) .st:not(.first) .plate img {
		object-fit: cover;
		object-position: 50% 84%;
	}
	.stage:not(.live) .cap.field {
		margin-top: clamp(24px, 4vw, 44px);
	}
	.stage:not(.live) .st-bayes .cap.field {
		margin-top: clamp(32px, 5vw, 64px);
	}
	.stage:not(.live) .steps {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
		gap: 28px clamp(20px, 3vw, 48px);
		margin-top: clamp(28px, 4vw, 48px);
	}
	.stage:not(.live) .st-end {
		padding-bottom: 0;
	}
	@media (max-aspect-ratio: 9077/10000) {
		.stage:not(.live) .st:not(.first) .plate {
			margin-top: 0;
			aspect-ratio: 1.3;
		}
		.stage:not(.live) .st:not(.first) .plate img {
			object-position: var(--ox, 50%) 80%;
		}
		.stage:not(.live) .st-end {
			--ox: 22%;
		}
	}

	/* On a very short screen the first plate joins the still page too. */
	@media (max-height: 559px) {
		.st.first {
			left: 0;
			width: auto;
			height: auto;
			padding: calc(var(--header) + 20px) var(--gutter) 0;
		}
		.st.first .intro {
			position: relative;
			top: auto;
			left: auto;
		}
		.st.first .plate {
			position: relative;
			inset: auto;
			height: auto;
			margin: calc(-1 * clamp(24px, 7vw, 110px)) calc(-1 * var(--gutter)) 0;
			aspect-ratio: 2.3;
			overflow: hidden;
			animation: none;
			-webkit-mask-image: linear-gradient(to bottom, transparent, #000 30%, #000 86%, transparent);
			mask-image: linear-gradient(to bottom, transparent, #000 30%, #000 86%, transparent);
		}
		.st.first .plate img {
			object-fit: cover;
			object-position: 50% 84%;
		}
		.st.first .lit {
			animation: none;
		}
	}

	/* ---- The pinned stage. ---- */
	.stage.live {
		height: calc((var(--len) + 1) * 100svh);
	}
	.live .pin {
		position: sticky;
		top: 0;
		height: 100svh;
		container-type: size;
	}
	.live canvas {
		position: absolute;
		z-index: 0;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0;
	}
	.live.lit canvas {
		opacity: 1;
	}
	.live .track {
		position: absolute;
		z-index: 1;
		inset: 0;
		transform: translate3d(var(--tx), 0, 0);
		will-change: transform;
	}
	.live .st {
		position: absolute;
		top: 0;
		left: calc(50% + (var(--c) - 0.5) * var(--wp));
		width: var(--wp);
		height: 100%;
	}
	.live .plate {
		position: absolute;
		z-index: 0;
		inset: var(--pt) 0 auto 0;
		height: var(--hp);
		transition:
			opacity 0.4s ease,
			visibility 0s linear 0.4s;
	}
	/* Each plate blends over the one before it across the stretch of wall they share. */
	.live .st:not(.first) .plate {
		-webkit-mask-image: linear-gradient(to right, transparent, #000 var(--fl));
		mask-image: linear-gradient(to right, transparent, #000 var(--fl));
	}
	@media (max-aspect-ratio: 9077/10000) {
		.live .st:not(.first) .plate {
			-webkit-mask-image:
				linear-gradient(to right, transparent, #000 var(--fl)),
				linear-gradient(to bottom, transparent, #000 16%, #000 80%, transparent);
			mask-image:
				linear-gradient(to right, transparent, #000 var(--fl)),
				linear-gradient(to bottom, transparent, #000 16%, #000 80%, transparent);
			-webkit-mask-composite: source-in;
			mask-composite: intersect;
		}
	}
	.live.lit .plate {
		opacity: 0;
		visibility: hidden;
	}
	/* The picture's description, kept for screen readers whether the plate or the light draws it. */
	.vh {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.stage:focus,
	.st:focus {
		outline: none;
	}
	.live.gone .plate {
		display: none;
	}
	/* As specific as the entrance rules above, and after them. */
	.live.fell .st .plate,
	.live.fell .st .lit {
		animation: none;
	}
	.live .say,
	.live .cap {
		position: absolute;
		z-index: 2;
	}
	.live .say {
		top: calc(var(--header) + clamp(18px, 5.5cqh, 60px));
		left: 0;
		width: min(34em, calc(100cqw - 2 * var(--gutter)));
		will-change: transform, opacity;
	}
	.live .say.close {
		width: min(15em, calc(100cqw - 2 * var(--gutter)));
	}
	.live .cap {
		bottom: calc(100% - var(--pt) - var(--hp) * var(--cy, 0.5));
		left: var(--x);
		width: min(26em, calc(100cqw - 2 * var(--gutter) - 16px));
	}
	/* On a narrow stage the captions sit under the glass, like labels on the floor. */
	@media (max-aspect-ratio: 9077/10000) {
		.live .cap,
		.live .say.close {
			top: calc(var(--pt) + var(--hp) * 0.985);
			bottom: auto;
		}
		/* A field's caption starts up to a fifth of the way in; it keeps the right margin too. */
		.live .cap.field {
			width: min(26em, calc(100cqw - 2 * var(--gutter) - 56px));
		}
	}
	@media (max-aspect-ratio: 9077/10000) {
		.live .say.close:global([data-high]) {
			top: calc(var(--header) + clamp(18px, 3cqh, 36px));
		}
	}
	.live .st-mol {
		--cy: 0.47;
	}
	.live .cap.tall {
		--cy: 0.37;
	}
	.live .st-path {
		--cy: 0.55;
	}
	.live .steps .cap {
		width: min(23%, 17.5em);
	}
	/* Rows of captions line up along their first lines. */
	@media (min-aspect-ratio: 9077/10000) {
		.live .steps .cap {
			top: calc(var(--pt) + var(--hp) * 0.455);
			bottom: auto;
		}
	}
	@media (min-width: 860px) and (min-aspect-ratio: 9077/10000) {
		.live .say.close {
			top: 34cqh;
		}
	}
</style>
