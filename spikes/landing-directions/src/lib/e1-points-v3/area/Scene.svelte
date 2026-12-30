<script module lang="ts">
	/** The window whose picture is set out as on a phone: a narrow one, however it is held. (The heads of the pages take
	 *  their wide form on a small phone that is turned, context.ts; the words of a picture have no room in one) */
	const PHONE = '(max-width: 700px)';

	/** How high each last stood at a width of the window, none where it could not be had. The page of a reader who comes
	 *  back is as long as they left it even before the pictures are there, and so they are where they were (whatever the
	 *  bars of the browser have made of its height since). A page that is loaded anew has it from the session */
	const stood = new Map<string, number>();
	const KEPT = 'e1v3-area';
	/** where the page was when it was left */
	let left: number | undefined;
	/** where a page that is loaded anew stands, before any of its pictures has taken its room */
	let put: number | undefined;
	/** The part of the page that a reader is at, which edge of it they are held by and where that stood before the pictures
	 *  changed the page, for all that do so at once: what stands between the change of one and its making good is no place
	 *  of theirs */
	let spot: readonly [at: Element, by: 'top' | 'bottom', was: number] | undefined;
	let changing = 0;
	if (typeof window !== 'undefined') {
		const kept = () => JSON.parse(sessionStorage.getItem(KEPT) ?? '["", 0, []]') as [page: string, y: number, all: [string, number][]];
		const [how] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
		// one that comes to a place in the page by its address goes there, not where they once were
		if (how?.type === 'reload' || how?.type === 'back_forward')
			try {
				const [page, y, all] = kept();
				if (page === location.pathname) left = y;
				for (const [k, v] of all) stood.set(k, v);
			} catch {
				// a browser that keeps nothing: the room written down in scenes.ts has to do
			}
		addEventListener('pagehide', () => {
			try {
				// with what another page of the site has left there: a reader may go back to that one as well
				const all = [...new Map([...kept()[2], ...stood])].filter(([k]) => k.endsWith(` ${innerWidth}`));
				sessionStorage.setItem(KEPT, JSON.stringify([location.pathname, scrollY, all]));
			} catch {
				// the same
			}
		});
	}
</script>

<script lang="ts">
	// The scene of an area page: one picture in dots over the whole width of the window that shows what the
	// area is good for, and one thing the reader sets. It plays its control through once as it comes into view,
	// then it is the reader's; a hand on the picture moves the control as well as one on the control itself. It
	// stands at night like the place at the head of the page. Where motion is not wanted it stands at its place
	// of rest, and only follows the control.
	import { onMount, tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { watchRatio } from '../engine/engine.js';
	import Choices from '../Choices.svelte';
	import { getSite, heldPlace } from '../context.js';
	import { clamp } from './math.js';
	import type { Label, Numbers, Range, Scene } from './scene.js';
	import { hold, play, tie } from './say.js';
	import { roomOf, roundOf, sceneOf, sceneWords, type SceneId } from './scenes.js';
	import { painter } from './stipple.js';

	let { id: name }: { id: SceneId } = $props();

	const site = getSite();
	const lang = $derived(site.lang);
	const say = $derived(sceneWords[name]);
	const id = $props.id();
	/** the head line of the site, which stays over the page, and what is left over and under a picture with the words in it, px */
	const TOP = 64, OVER = 36, UNDER = 32;
	/** how many windows away a picture still has its canvas */
	const FAR = 1;

	let value = $state(0);
	let playing = $state(false);
	let moving = $state(true);
	let calm = $state(false);
	let labels = $state.raw<Label[]>([]);
	let along = $state.raw<Label[]>([]);
	/** all the words in the picture. One name stands once: while a new size is taken, both could have it */
	const words = $derived([...new Map([...labels, ...along].map((l) => [l.key, l])).values()]);
	let numbers = $state.raw<Numbers | null>(null);
	let range = $state.raw<Range | null>(null);
	/** how far the control goes as the picture is now */
	let limit = $state(Infinity);
	let rail = $state.raw({ x: 0, w: 0 });
	/** where the picture has room for the words and for the control */
	let heading = $state.raw<Scene['heading']>(null);
	let knob = $state.raw<Scene['knob']>(null);
	/** the few states of the picture that can be chosen, where their row stands, and which it is in */
	let picks = $state.raw<readonly string[]>([]);
	let row = $state.raw<Scene['row']>(null);
	let picked = $state(0);
	let beyond = $state(0);
	let height = $state(0);
	/** how far the canvas reaches over the picture, under the words that stand there */
	let above = $state(0);
	let room = $state(0);
	let ready = $state(false);
	let told = $state('');
	let set: ((v: number) => void) | undefined;
	let choose: ((i: number) => void) | undefined;
	let toggle: (() => void) | undefined;
	let fit: (() => void) | undefined;
	const here = () => `${name} ${lang} ${innerWidth}`;
	const before = typeof window === 'undefined' ? undefined : untrack(() => stood.get(here()));
	/** its code cannot be had: the page goes on without it, and so it does for a reader who comes back, until it can */
	let missing = $state(before === 0);
	// A page that is loaded anew has been put where it was before this runs, while the rooms were still those the server
	// wrote down: once more, as soon as they are as high as they were. (Its title is there already: it is the server's.)
	// Where the page was too short for it then, it stands at its end: only there is the place it was left at asked for,
	// which may be that of another entry of the history
	const back =
		before !== undefined && scrollY && document.getElementById(`${id}-head`)
			? (put ??= Math.max(scrollY, scrollY + 1.5 * innerHeight > document.documentElement.scrollHeight ? (left ?? 0) : 0))
			: undefined;
	onMount(() => {
		if (back !== undefined) scrollTo({ top: back, behavior: 'instant' });
	});
	// the sentences of another language take another height
	$effect(() => {
		void lang;
		untrack(() => fit?.());
	});

	const lines = (t: string) => hold(t).split(/(?<=\.) /);
	const says = $derived(numbers ? lines(say.say(numbers)[lang]) : []);
	const titled = (column?: boolean) => ((column && say.column) || say.head)[lang];
	const title = $derived(titled(heading?.column));
	const text = (key: string): string => {
		const t = say.in[key];
		return tie(typeof t === 'function' ? (numbers ? t(numbers)[lang] : '') : (t?.[lang] ?? ''));
	};

	const scene: Attachment<HTMLElement> = (box) => {
		const which = name;
		const less = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia(PHONE);
		// Safari tells that the window has taken another size before a query it has given knows of it. One made then does
		const onPhone = () => matchMedia(PHONE).matches;
		/** it is set out as on a phone */
		let phoned = false;
		let fig: Scene | undefined, r!: Range, gone = false, seen = false, raf = 0, last = 0, ratio = 1, dirty = true;
		let way = 0, own = false, moved = false, width = 0, high = 0, telling = 0, took = 0;
		const paint = () => fig && near && brush.draw(fig.dots, width, height + above, ratio, fig.ink, above, fig.plate, fig.models);
		/** it shows a place in the round */
		const solid = roundOf.has(which);
		const again = () => {
			paint();
			ask();
		};
		const brush = painter(box.querySelector('canvas')!, again, solid), { canvas } = brush;
		// A canvas takes as much memory as a few windows full, so a picture that is far from the window lets go of its own
		let near = false;
		const size = (to: boolean) => {
			near = to;
			if (near) brush.size(Math.round(width * ratio), Math.round((height + above) * ratio));
			else brush.size(1, 1);
			paint();
		};
		const section = box.closest('section')!, stage = box.closest('.stage')!, head = stage.querySelector('header')!, small = section.querySelector<HTMLElement>('.how')!;
		// The page grows or shrinks over the head of a reader who is past the picture. The part of the page that they are at,
		// the one that stands two fifths of the way down the window, stays where it was through the change that is made right
		// after this is called: its beginning or, where that is over the window already and its end is nearer to them, its end.
		// A browser sees to some of this by itself, but not every one, not always, and by another part of the page: what it
		// has done is in the places measured after the change already, and only the rest is made good. Where the part they
		// were at is a picture that does not come, what follows takes its place. A page that is held at a place, since a link
		// has led there, is taken to it again
		const steady = async () => {
			const parts = () => [...section.parentElement!.children].filter((e) => e.getClientRects().length).map((e) => [e, e.getBoundingClientRect()] as const);
			if (!spot) {
				// (in a frame that is not shown no part has a place)
				const all = parts(), line = 0.4 * innerHeight, [at, { top, bottom }] = all[Math.max(0, all.findLastIndex(([, r]) => r.top < line))] ?? [section, section.getBoundingClientRect()];
				spot = top < 0 && bottom - line < line - top ? [at, 'bottom', bottom] : [at, 'top', top];
			}
			const [at, by, was] = spot, place = heldPlace();
			changing++;
			try {
				await tick();
				if (gone) return;
				if (place) return place();
				const now = parts(), it = now.find(([e]) => e === at), next = now.find(([e]) => at.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
				const off = it ? it[1][by] - was : Math.min(0, (next?.[1].top ?? TOP) - TOP);
				if (Math.abs(off) >= 1) scrollBy({ top: off, behavior: 'instant' });
			} finally {
				if (!--changing) spot = undefined;
			}
		};
		/** the page takes the picture in, or goes on without it */
		const there = (to: boolean) => {
			const stay = steady();
			missing = !to;
			return stay;
		};
		// A place in the round is nothing without the graphics card. Mostly that is back at once when it has been taken away;
		// where it is not for three seconds on end of a page that is looked at, the page goes on without the picture until it is
		let asking = 0;
		const ask = () => {
			clearTimeout(asking);
			if (!solid || gone) return;
			if (brush.round) {
				if (missing && fig) void there(true).then(() => gone || lay());
			} else if (!missing && !document.hidden) asking = window.setTimeout(() => void there(false).then(() => gone || stood.set(here(), 0)), 3000);
		};
		document.addEventListener('visibilitychange', ask);
		// how high the title and the longest of the sentences are in a place of the picture, or over it: `room` the
		// sentences alone, `all` from the title on
		const measure = (at: Scene['heading']) => {
			const now = fig!.v, then = fig!.pick, one = head.cloneNode(false) as HTMLElement, h = head.querySelector('h2')!.cloneNode(false) as HTMLElement, p = head.querySelector('.says')!.cloneNode(false) as HTMLElement;
			const own = [...p.classList].filter((c) => c !== 'says').join(' '), span = (t: string) => Object.assign(document.createElement('span'), { textContent: t, className: own });
			one.classList.toggle('over', !!at);
			one.removeAttribute('style');
			Object.assign(one.style, { position: 'absolute', visibility: 'hidden', left: '0', top: '0', width: at ? `${at.w}px` : '100%' });
			if (at) one.style.setProperty('--title', `${at.size}px`);
			h.append(...titled(at?.column).flatMap((l, i) => [...(i ? [' '] : []), span(tie(l))]));
			p.style.minHeight = '0';
			one.append(h, p);
			stage.append(one);
			const w = p.clientWidth, top = at ? p.getBoundingClientRect().top - one.getBoundingClientRect().top : 0;
			const all = new Set<string>();
			for (let p = 0; p < Math.max(1, fig!.picks.length); p++) {
				if (fig!.picks.length) fig!.pick = p;
				for (let i = 0; i < 49; i++) {
					fig!.v = even(r.min + ((r.max - r.min) * i) / 48);
					all.add(say.say(fig!.numbers())[lang]);
				}
			}
			fig!.v = now;
			fig!.pick = then;
			const ps = [...all].map((t) => {
				const q = p.cloneNode(false) as HTMLElement;
				Object.assign(q.style, { position: 'absolute', width: `${w}px` });
				q.append(...lines(t).flatMap((l, i) => [...(i ? [' '] : []), span(l)]));
				return q;
			});
			one.append(...ps);
			const most = Math.max(...ps.map((q) => q.getBoundingClientRect().height));
			one.remove();
			return { room: Math.ceil(most), all: Math.ceil(top + most) };
		};
		const even = (v: number) => +(Math.round(v / r.step) * r.step).toFixed(4);
		// how it plays by itself: from its start to its stops in turn, with a stay at each, and where it is `t` s on
		let legs: [from: number, to: number, time: number, stay: number, pick?: number][] = [], whole = 1;
		const plan = () => {
			const to: NonNullable<Range['stops']> = r.stops ?? [[r.rest, 0]], long = to.reduce((a, [v], i) => a + Math.abs(v - (i ? to[i - 1][0] : r.start)), 0) || 1;
			legs = to.map(([v, stay, pick], i) => {
				const from = i ? to[i - 1][0] : r.start;
				return [from, v, (r.time * Math.abs(v - from)) / long, stay, pick];
			});
			whole = legs.reduce((a, l) => a + l[2] + l[3], 0);
		};
		const track = (t: number) => {
			for (const [from, to, time, stay] of legs) {
				if (t < time) return from + (to - from) * (r.even ? t / time : (t / time) ** 2 * (3 - (2 * t) / time));
				if ((t -= time + stay) < 0) return to;
			}
			return r.rest;
		};
		// which of its states it is in by then: that of the last stop it has got to and that says so
		const state = (t: number) => {
			let now = legs.find((l) => l[4] !== undefined)?.[4] ?? 0;
			for (const [, , time, stay, pick] of legs) {
				if (t < time) break;
				now = pick ?? now;
				if ((t -= time + stay) < 0) break;
			}
			return now;
		};
		// takes on another of its states, and goes to a value in it
		const pick = (i: number, v = value) => {
			picked = fig!.pick = i;
			at(Math.min(v, fig!.limit));
		};
		const at = (v: number) => {
			value = v;
			// (one that has not been laid out yet, in a window too narrow for it, takes it on once it is)
			if (!width) return;
			fig!.aim(v);
			tell();
			dirty = true;
			wake();
		};
		const tell = () => {
			labels = fig!.labels();
			numbers = fig!.numbers();
			limit = fig!.limit;
		};
		const keep = () => {
			const now = fig!.along();
			if (now.length || along.length) along = now;
		};
		const lay = () => {
			const w = box.clientWidth;
			// (a window that is being closed or put away is a few px wide for a moment)
			if (!fig || w < 200) return;
			const stay = steady();
			ratio = Math.min(2, devicePixelRatio || 1);
			high = innerHeight;
			phoned = onPhone();
			fig.measure = (at) => measure({ x: 0, y: 0, ...at }).all;
			fig.lay(w, parseFloat(getComputedStyle(small).paddingLeft), phoned, phoned ? 0 : high - TOP - OVER - UNDER - small.offsetHeight - 20);
			heading = fig.heading;
			knob = fig.knob;
			row = fig.row;
			// the picture does not move when the sentence changes: its longest is given room
			const words = measure(fig.heading);
			room = words.room;
			took = words.all + small.offsetHeight;
			fig.aim(value);
			fig.live(0, true);
			fig.arrive();
			width = w;
			height = Math.ceil(fig.height);
			above = fig.above;
			rail = { ...fig.rail };
			beyond = knob ? 0 : w - Math.max(rail.x + rail.w, fig.end);
			tell();
			keep();
			const { top, bottom } = box.getBoundingClientRect();
			size(top < (1 + FAR) * innerHeight && bottom > -FAR * innerHeight);
			// (asked anew, so that what it knows of is what has just been found)
			by.unobserve(box);
			by.observe(box);
			ready = true;
			wake();
			void stay.then(() => gone || stood.set(here(), section.offsetHeight));
		};
		const frame = (now: number) => {
			raf = 0;
			if (!fig || !seen || !width) return;
			// (never back: a time before its start is no time of a picture)
			const dt = last ? Math.min(0.05, Math.max(0, now - last) / 1000) : 0.016;
			last = now;
			if (playing) {
				way = Math.min(1, way + dt / whole);
				const s = even(track(way * whole)), p = state(way * whole);
				if (p !== picked) pick(p, s);
				else if (s !== value) at(s);
				if (way >= 1) playing = false;
			}
			if (calm) {
				// twice: part of a picture is told by where the rest of it stands, and that has only now changed
				for (let i = 0; i < 2; i++) {
					fig.live(0, true);
					fig.arrive();
				}
				keep();
				paint();
				last = 0;
				return;
			}
			// stopped, nothing moves by itself any more, but what is on its way to where the reader has set it gets there, and soon
			const soon = moving ? dt : 3 * dt;
			if (moving || dirty) fig.live(moving ? dt : 0, false, soon);
			dirty = fig.go(soon);
			keep();
			paint();
			if (moving || dirty || playing) wake();
			else last = 0;
		};
		const wake = () => {
			if (!raf && seen && !gone) raf = requestAnimationFrame(frame);
		};
		const take = (v: number, i = picked) => {
			own = moved = true;
			playing = false;
			fig!.fresh = false;
			pick(i, v);
			clearTimeout(telling);
			const now = fig!.numbers();
			telling = window.setTimeout(() => (told = tie(say.say(now)[lang])), 900);
		};
		const turn = () => {
			if (fig) fig.fresh = false;
			if (playing || moving) {
				playing = moving = false;
				own = true;
			} else {
				moving = playing = own = true;
				clearTimeout(telling);
				told = '';
				if (way >= 1 || moved) {
					way = 0;
					moved = false;
					pick(state(0), r.start);
				}
			}
			wake();
		};
		const ro = new ResizeObserver(() => {
			if (box.clientWidth !== width) lay();
		});
		// on a first visit the site's own letters come after the picture, and in them the words take another room
		const lettered = () => {
			if (!fig || gone || !width) return;
			const words = measure(fig.heading);
			if (words.room !== room || words.all + small.offsetHeight !== took) lay();
		};
		document.fonts?.addEventListener('loadingdone', lettered);
		void document.fonts?.ready.then(lettered);
		ro.observe(box);
		const unwatch = watchRatio(lay);
		const by = new IntersectionObserver((all) => {
			const to = all[all.length - 1].isIntersecting;
			if (width && !gone && to !== near) size(to);
		}, { rootMargin: `${100 * FAR}% 0px` });
		const io = new IntersectionObserver(
			(all) => {
				// (where the browser is busy its news come several at a time: the last of them is how it is now)
				const e = all[all.length - 1];
				if (gone) return;
				seen = e.isIntersecting;
				if (!seen) {
					last = 0;
					return;
				}
				if (width && !near) size(true);
				// it moves by itself once more than half of it has been in view, also where that was told together with what came after
				const half = (e: IntersectionObserverEntry) => e.intersectionRect.height > 0.55 * Math.min(e.boundingClientRect.height, e.rootBounds?.height ?? Infinity);
				if (fig && !own && !calm && all.some(half)) {
					own = true;
					playing = true;
					fig.fresh = false;
					way = 0;
				}
				wake();
			},
			{ threshold: [0, 0.2, 0.3, 0.4, 0.5, 0.56, 0.7, 0.8] }
		);
		// asked for nowhere else: Chromium does not tell of a change that a script has already seen
		const settle = () => {
			calm = less.matches;
			if (!fig) return;
			if (!calm) {
				fig.still = false;
				return at(value);
			}
			// It stands at its place of rest at once, unless the reader has set it. One that was moving is in the middle of
			// something: another takes its place, as one who comes to the page now has it
			playing = false;
			void sceneOf[which]().then((f) => gone || !calm || begin(f, moved));
		};
		less.addEventListener('change', settle);
		const turned = () => {
			if (phoned !== onPhone()) lay();
		};
		phone.addEventListener('change', turned);
		// a picture that is set out for the window's height as well; on a phone that height comes and goes with its bars
		const taller = () => {
			if (!onPhone() && Math.abs(innerHeight - high) > 40) lay();
		};
		addEventListener('resize', taller);
		// asked for again when the net has let it fall; it stays away for good where a new edition of the site has other files
		const fetched = (more: number): Promise<Scene | null> =>
			sceneOf[which]().catch((e) => {
				if (more && !gone) return new Promise((ok) => setTimeout(ok, more > 1 ? 1200 : 5000)).then(() => (gone ? null : fetched(more - 1)));
				console.error(e);
				return null;
			});
		/** puts a picture there, at its start or, where motion is not wanted, at its place of rest; `kept`: where the one before it stands */
		const begin = (f: Scene, kept = false) => {
			fig = f;
			// (nothing is asked of it before it has been laid out, which waits where the page goes on without it)
			width = 0;
			r = f.range;
			plan();
			untrack(() => {
				range = r;
				picks = f.picks;
				calm = f.still = less.matches;
				if (!kept) {
					value = calm ? r.rest : r.start;
					picked = state(calm ? whole : 0);
				}
				f.pick = picked;
				f.fresh = !calm;
			});
			lay();
		};
		// (where nothing can tell what is in front of what, the page goes on without a picture in the round)
		void (solid && !brush.round ? Promise.resolve(null) : fetched(2)).then(async (f) => {
			if (gone) return;
			// the room for it and the picture in that room are one change of the page
			changing++;
			try {
				// (one that the page goes on without is taken in only when it can be shown)
				const come = !!f && (!missing || !solid || brush.round);
				if (missing === come) {
					await there(come);
					if (gone) return;
				}
				if (!f) {
					stood.set(here(), 0);
					return;
				}
				begin(f);
			} finally {
				if (!--changing) spot = undefined;
			}
			set = take;
			choose = (i) => take(value, i);
			toggle = turn;
			fit = lay;
			io.observe(box);
		});

		// a hand on the picture: across it moves the control; up or down is the page's
		let held = -1, across = false, from = 0, was = 0;
		const down = (e: PointerEvent) => {
			if (!fig || e.button !== 0) return;
			held = e.pointerId;
			across = false;
			canvas.setPointerCapture(held);
			from = e.clientX;
			was = value;
		};
		const point = (to: readonly [number, number] | null) => {
			if (!fig?.point(to)) return;
			dirty = true;
			wake();
		};
		const move = (e: PointerEvent) => {
			if (held < 0 && fig) {
				canvas.style.cursor = fig.hit(e.offsetX, e.offsetY - above) === undefined ? '' : 'pointer';
				point([e.offsetX, e.offsetY - above]);
			}
			if (e.pointerId !== held || !fig) return;
			const d = e.clientX - from;
			if (!across && Math.abs(d) < 4) return;
			if (!across) point(null);
			across = true;
			const s = even(clamp(was + (d / Math.max(200, fig.rail.w)) * (r.max - r.min), r.min, Math.min(r.max, fig.limit)));
			if (s !== value) take(s);
		};
		const up = (e: PointerEvent) => {
			// (another finger than the one that was put there last)
			if (e.pointerId !== held) return;
			// one that has not moved asks for what is under it
			const asked = !across && e.type === 'pointerup', v = asked ? fig?.hit(e.offsetX, e.offsetY - above) : undefined;
			held = -1;
			if (asked) point(v === undefined ? [e.offsetX, e.offsetY - above] : null);
			if (v !== undefined) take(v);
		};
		// (a finger that is lifted leaves the picture as well: what it has asked for stays)
		const out = (e: PointerEvent) => {
			if (e.pointerType !== 'touch') point(null);
		};
		canvas.addEventListener('pointerdown', down);
		canvas.addEventListener('pointermove', move);
		canvas.addEventListener('pointerup', up);
		canvas.addEventListener('pointercancel', up);
		canvas.addEventListener('lostpointercapture', up);
		canvas.addEventListener('pointerleave', out);
		return () => {
			gone = true;
			cancelAnimationFrame(raf);
			clearTimeout(telling);
			clearTimeout(asking);
			document.removeEventListener('visibilitychange', ask);
			io.disconnect();
			by.disconnect();
			ro.disconnect();
			unwatch();
			less.removeEventListener('change', settle);
			phone.removeEventListener('change', turned);
			removeEventListener('resize', taller);
			document.fonts?.removeEventListener('loadingdone', lettered);
			canvas.removeEventListener('pointerdown', down);
			canvas.removeEventListener('pointermove', move);
			canvas.removeEventListener('pointerup', up);
			canvas.removeEventListener('pointercancel', up);
			canvas.removeEventListener('lostpointercapture', up);
			canvas.removeEventListener('pointerleave', out);
			brush.dispose();
			set = choose = toggle = fit = undefined;
			ready = false;
		};
	};
	const share = (v: number) => (range ? (v - range.min) / (range.max - range.min) : 0);
	const last = $derived(range ? Math.min(range.max, limit) : 1);
	/** how far along its way the control goes: all of it until the picture is there and says something else */
	const reach = $derived(range ? share(last) || 1 : 1);
	/** where its way has an end of its own, the mark of the place it is set at stands out */
	const ends = $derived(limit < Infinity);

	const keys: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
	function press(e: KeyboardEvent) {
		if (!range?.press || !(e.key in keys) || e.altKey || e.ctrlKey || e.metaKey) return;
		e.preventDefault();
		// the next of its steps, from wherever a hand has left it
		const at = value / range.press, v = (keys[e.key] > 0 ? Math.floor(at + 1e-6) + 1 : Math.ceil(at - 1e-6) - 1) * range.press;
		set?.(clamp(v, range.min, last));
	}
</script>

<section
	class={['scene', { there: ready || before }]}
	data-sky="night"
	aria-labelledby="{id}-head"
	hidden={missing}
	style:padding-block={heading ? `${OVER}px ${UNDER}px` : undefined}
	style:height={before && !ready ? `${before}px` : undefined}
	style:--phone="{roomOf[name][0]}px"
	style:--narrow="{roomOf[name][1]}px"
	style:--wide={roomOf[name][2]}
>
	<div class="stage">
		<header
			class={['wrap', { over: heading }]}
			style:left={heading ? `${heading.x}px` : undefined}
			style:top={heading ? `${heading.y}px` : undefined}
			style:width={heading ? `${heading.w}px` : undefined}
			style:--title={heading ? `${heading.size}px` : undefined}
		>
			<h2 id="{id}-head">{#each title as line, i (line)}{i ? ' ' : ''}<span>{tie(line)}</span>{/each}</h2>
			<p class="says" id="{id}-says" style:min-height={room ? `${room}px` : undefined}>{#each says as one, i (i)}{i ? ' ' : ''}<span>{one}</span>{/each}</p>
		</header>
		<div class="frame">
			<div class="picture" style:--h={height ? `${height}px` : undefined} style:--up={above ? `${above}px` : undefined} {@attach scene}>
				<canvas aria-hidden="true"></canvas>
				{#each words as l (l.key)}
					<span
						class={['word', l.kind ?? 'name', l.at ?? 'start', l.tone, { clear: l.clear }]}
						style:--x="{l.x.toFixed(1)}px"
						style:top="{l.y.toFixed(1)}px"
						style:opacity={l.on?.toFixed(2)}
						style:max-width={l.w ? `${l.w.toFixed(0)}px` : undefined}>{l.says ?? text(l.text)}{#if l.term}<i>{text(l.term)}</i>{/if}</span
					>
				{/each}
			</div>
			{#if row && picks.length}
				<div class={['picks', { stack: row.step }]} style:left="{row.x}px" style:top="{row.y}px" style:max-width="{row.w}px" style:--step={row.step ? `${row.step}px` : undefined}>
					<Choices plain label={say.picks?.[lang] ?? ''} items={picks.map((key) => ({ id: key, name: text(key) }))} value={picks[picked]} choose={(key) => choose?.(picks.indexOf(key))} />
				</div>
			{/if}
			<div
				class={['control', { over: knob, open: knob?.h && !knob.side, beside: knob?.side }]}
				style:left={knob ? `${knob.x}px` : undefined}
				style:top={knob ? `${knob.y}px` : undefined}
				style:height={knob?.h ? `${knob.h}px` : undefined}
				style:--side={knob?.side ? `${knob.side}px` : undefined}
				style:--type={knob?.type ? `${knob.type}px` : undefined}
				style:--inset={knob?.inset ? `${knob.inset}px` : undefined}
				style:margin-left={knob ? undefined : `${rail.x}px`}
				style:width={knob ? `${knob.w}px` : rail.w ? `${rail.w}px` : undefined}
			>
				<div class="line">
					<label for="{id}-set">{say.set[lang]}</label>
					<span class="now" aria-hidden="true">{tie(say.value(value, picked)[lang])}</span>
					{#if !calm}
						<button type="button" disabled={!ready} onclick={() => toggle?.()} aria-label={play[lang][playing || moving ? 1 : 0]}>
							<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
								{#if playing || moving}<path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" />{:else}<path d="M4.5 2.6 13 8l-8.5 5.4z" />{/if}
							</svg>
						</button>
					{/if}
				</div>
				<div class={['way', { short: reach < 1 }]} style:--last={reach < 1 ? reach : undefined}>
					<input
						id="{id}-set"
						type="range"
						min={range?.min ?? 0}
						max={last}
						step={range?.step ?? 1}
						disabled={!ready}
						{value}
						style:--at={share(value) / reach}
						aria-valuetext={say.value(value, picked)[lang]}
						aria-describedby="{id}-says"
						oninput={(e) => set?.(e.currentTarget.valueAsNumber)}
						onkeydown={press}
					/>
					<div class="marks" aria-hidden="true">
						{#each range?.marks ?? [] as m (m)}
							<span class={{ first: share(m) < 0.02, last: share(m) > 0.98, amid: range?.middle, set: ends && m === value, past: m > last }} style:--at={share(m)}>{say.mark(m, picked)[lang]}</span>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
	<p class="how wrap" style:padding-right={beyond ? `${beyond}px` : undefined}>{tie(say.how[lang])}</p>
	<p class="told" role="status">{told}</p>
</section>

<style>
	.scene {
		position: relative;
		overflow: hidden;
		padding-block: clamp(36px, 4.4vw, 64px) clamp(32px, 3.6vw, 52px);
		background: var(--bg);
		/* the sentences change while the page stands still: without this a browser that holds on to the words at the upper
		   edge of the window would scroll the page whenever one of them takes a line more or less */
		overflow-anchor: none;
	}
	/* until the picture is there its place is kept, about as high as it will be: a wide window is filled by it (what is
	   not wide is what leaves the scenes less than 1080 px between the margins), a phone is PHONE above */
	.scene:not(.there) {
		min-height: max(734px, min(100svh - 64px, var(--wide, 100svh)));
	}
	@media (max-width: 1184px) {
		.scene:not(.there) {
			min-height: var(--narrow);
		}
	}
	@media (max-width: 700px) {
		.scene:not(.there) {
			min-height: var(--phone);
		}
	}
	/* one picture after another: as far apart as the page's other parts */
	.scene + :global(.scene) {
		margin-top: clamp(16px, 3.8vw, 56px);
	}
	header {
		display: grid;
		grid-template-columns: max-content minmax(0, 62ch);
		justify-content: space-between;
		gap: 14px clamp(32px, 6vw, 104px);
		align-items: start;
	}
	/* the words in a place of the picture's own: one block, the title over its sentences */
	header.over {
		position: absolute;
		z-index: 1;
		display: block;
		padding: 0;
	}
	.over .says {
		margin-top: 12px;
		font-size: 17px;
	}
	h2 {
		font-family: var(--display);
		font-size: var(--title, clamp(27px, 3.1vw, 46px));
		line-height: 1.1;
		font-weight: 340;
		letter-spacing: -0.024em;
	}
	h2 span {
		display: block;
	}
	:global(.e1v3:lang(ko)) h2 {
		font-weight: 400;
		line-height: 1.24;
		letter-spacing: -0.02em;
	}
	.says {
		min-height: 3lh;
		padding-top: 6px;
		font-size: 18px;
		line-height: 1.55;
		color: var(--soft);
		font-variant-numeric: tabular-nums;
	}
	.says span {
		display: block;
		text-wrap: balance;
	}
	.stage,
	.frame {
		position: relative;
	}
	header:not(.over) + .frame {
		margin-top: 18px;
	}
	/* the light of a picture can reach under them */
	header {
		position: relative;
		z-index: 1;
	}
	.picture {
		position: relative;
		container-type: inline-size;
		height: var(--h, 360px);
	}
	canvas {
		position: absolute;
		inset: calc(-1 * var(--up, 0px)) 0 0;
		width: 100%;
		height: calc(100% + var(--up, 0px));
		cursor: ew-resize;
		touch-action: pan-y;
	}
	/* a label stands at its place, and never past the edge of the picture */
	.word {
		--room: calc(100cqw - 4px - var(--x) - 100%);
		position: absolute;
		left: var(--x);
		transform: translateX(min(0px, var(--room)));
		pointer-events: none;
		font-size: 16px;
		line-height: 1.3;
		color: var(--ink);
		width: max-content;
		text-wrap: balance;
	}
	.word.middle {
		transform: translateX(clamp(4px - var(--x), -50%, var(--room)));
		text-align: center;
	}
	.word.end {
		transform: translateX(max(4px - var(--x), -100%));
		text-align: right;
	}
	.word.mark {
		font-size: 14px;
		color: var(--ink-2);
	}
	.word:is(.big, .mid) {
		font-family: var(--display);
		font-size: clamp(22px, 2.6vw, 38px);
		line-height: 1.1;
		font-weight: 360;
		letter-spacing: -0.02em;
		/* set large, a unit stands closer to its number */
		word-spacing: -0.06em;
		white-space: nowrap;
	}
	.word.mid {
		font-size: clamp(20px, 1.75vw, 26px);
	}
	.word.warm {
		color: #f0b877;
	}
	.word.cold {
		color: #8cc4f5;
	}
	.word.pale {
		color: #bed0e8;
	}
	.word.red {
		color: #ff8d72;
	}
	.word.quiet,
	.word i {
		color: var(--ink-3);
	}
	/* what runs behind it is dimmed around its letters */
	.word.clear {
		text-shadow:
			0 0 2px var(--bg),
			0 0 5px var(--bg),
			0 0 10px var(--bg),
			0 0 16px var(--bg);
	}
	.word i {
		margin-left: 1em;
		font-style: normal;
	}

	/* the few states of the picture, a row of words in a place of its own */
	.picks {
		position: absolute;
		z-index: 1;
	}
	@media (max-width: 780px) {
		/* its few short words have the whole width: no far end to fade */
		.picks :global(.row) {
			gap: clamp(12px, 40vw - 120px, 20px);
			padding-right: var(--pad);
			mask-image: none;
		}
	}
	/* or one under the other, each beside what the picture has of it */
	.stack :global(.row) {
		flex-flow: column;
		align-items: start;
		gap: 0;
		margin: 0;
		padding: 0;
		overflow: visible;
		mask-image: none;
	}
	.stack :global(button) {
		margin-bottom: calc(var(--step) - 44px);
	}
	@media (max-width: 780px) {
		.stack :global(.row button) {
			font-size: 16px;
		}
	}
	/* a line of the picture's that comes down through them goes behind their words */
	.stack :global(.name),
	.stack + .control :is(label, .now) {
		background: var(--bg);
		box-shadow: 0 0 0 3px var(--bg);
	}

	/* ---- the control: a dot on a line of the figure's own width ---- */
	.control {
		margin-top: 10px;
		max-width: 100%;
	}
	.control.over {
		position: absolute;
		margin-top: 0;
		/* what the picture has around the control is the picture's */
		pointer-events: none;
	}
	.control.over > * {
		pointer-events: auto;
	}
	/* its name over it and the line at its foot, with room between them */
	.control.open {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}
	.open .way {
		margin-inline: var(--inset, 0);
	}
	/* its name beside it, over what is chosen, and the button where the line begins */
	.control.beside {
		display: grid;
		grid-template-columns: var(--side) minmax(0, 1fr);
		align-items: end;
	}
	/* no wider than its words: what the picture has beside them is there to be touched */
	.beside .line {
		align-self: start;
		justify-self: start;
		display: block;
		min-height: 0;
	}
	.beside :is(.line label, .now) {
		display: block;
	}
	.beside .now {
		font-family: var(--display);
		font-size: var(--type, 26px);
		line-height: 1.2;
		font-weight: 360;
		letter-spacing: -0.015em;
		/* set large, a one keeps no more room than it needs */
		font-variant-numeric: normal;
		white-space: nowrap;
	}
	.line {
		display: flex;
		align-items: center;
		min-height: 44px;
		gap: 10px;
		font-size: 16px;
		color: var(--ink-2);
	}
	.line label {
		flex: none;
	}
	.now {
		color: var(--ink);
		font-variant-numeric: tabular-nums;
	}
	.line button {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		margin-left: auto;
		margin-right: -14px;
		color: var(--ink-2);
		transition: color 0.2s;
	}
	.line button:active {
		color: var(--amber);
	}
	@media (hover: hover) {
		.line button:hover {
			color: var(--amber);
		}
	}
	.beside .line button {
		position: absolute;
		bottom: 14px;
		left: calc(var(--side) - 60px);
		margin: 0;
	}
	.line svg {
		fill: currentColor;
	}
	input {
		--dot: 24px;
		appearance: none;
		-webkit-appearance: none;
		display: block;
		width: calc(100% + var(--dot));
		height: 44px;
		margin: -6px calc(var(--dot) / -2);
		background: none;
		cursor: pointer;
		touch-action: pan-y;
	}
	input::-webkit-slider-runnable-track {
		height: 2px;
		background: linear-gradient(90deg, var(--amber) calc(var(--at) * 100%), var(--rule) 0) center / calc(100% - var(--dot)) 100% no-repeat;
	}
	input::-moz-range-track {
		height: 2px;
		background: linear-gradient(90deg, var(--amber) calc(var(--at) * 100%), var(--rule) 0) center / calc(100% - var(--dot)) 100% no-repeat;
	}
	input::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: var(--dot);
		height: var(--dot);
		margin-top: calc(1px - var(--dot) / 2);
		border-radius: 50%;
		background: var(--amber);
		box-shadow: 0 0 0 5px var(--bg);
	}
	input::-moz-range-thumb {
		width: var(--dot);
		height: var(--dot);
		border: 0;
		border-radius: 50%;
		background: var(--amber);
		box-shadow: 0 0 0 5px var(--bg);
	}
	input:focus-visible {
		outline: none;
	}
	input:focus-visible::-webkit-slider-thumb {
		outline: 2px solid var(--amber);
		outline-offset: 3px;
	}
	input:focus-visible::-moz-range-thumb {
		outline: 2px solid var(--amber);
		outline-offset: 3px;
	}
	/* where the control ends before its range does, the rest of its way is only dotted: there is nothing left to set */
	.way {
		position: relative;
	}
	.short input {
		width: calc(var(--last) * 100% + var(--dot));
	}
	.short::before {
		content: '';
		position: absolute;
		inset: 15px 0 auto calc(var(--last) * 100% + 22px);
		height: 2px;
		background: radial-gradient(circle, var(--ink-3) 0.8px, transparent 1.2px) 0 50% / 7px 2px repeat-x;
		opacity: 0.6;
	}
	.marks {
		position: relative;
		height: 20px;
		font-size: 14px;
		line-height: 20px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.marks .set {
		color: var(--ink);
	}
	.marks .past {
		visibility: hidden;
	}
	/* a mark stands around its place, and at either end it stays within the line */
	.marks span {
		position: absolute;
		left: calc(var(--at) * 100%);
		transform: translateX(-50%);
		white-space: nowrap;
	}
	.marks .first {
		transform: none;
	}
	.marks .last {
		transform: translateX(-100%);
	}
	/* where the picture has something over each of them they stand under it at the ends, too, as far as the page's margin lets them */
	.marks .first.amid {
		transform: translateX(max(-50%, -1 * var(--inset, 99px)));
	}
	.marks .last.amid {
		transform: translateX(min(-50%, var(--inset, 99px) - 100%));
	}
	.told {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	.how {
		margin-top: 20px;
		font-size: 14.5px;
		line-height: 1.55;
		color: var(--ink-3);
		text-wrap: balance;
	}
	@media (max-width: 900px) {
		header {
			grid-template-columns: 1fr;
		}
		.says {
			font-size: 17px;
			min-height: 4lh;
		}
		h2 {
			font-size: clamp(23px, 6.8vw, 27px);
		}
		.word {
			font-size: 14px;
		}
		.word.mark {
			font-size: 13px;
		}
		.word.big {
			font-size: 24px;
		}
		.word.mid {
			font-size: 19px;
		}
	}
	/* where a line of the title does not fit, the whole of it is broken evenly */
	@media (max-width: 560px) {
		.how {
			text-wrap: pretty;
		}
		:global(.e1v3:not(:lang(ko))) h2 {
			text-wrap: balance;
		}
		:global(.e1v3:not(:lang(ko))) h2 span {
			display: inline;
		}
	}
</style>
