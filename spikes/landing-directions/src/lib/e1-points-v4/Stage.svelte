<script lang="ts">
	// The landing's stage. A photograph of buildings by the water resolves into dots; the camera
	// then visits five places of the same neighbourhood at eye level, one for each research area.
	// In each place the dots do that area's work while its name stands beside them.
	//
	// The stage stays pinned for the whole landing. The scroll says where in the sequence we are and
	// tells each place's story as it goes, to and fro; the air, the water and the lights in a place
	// move all the while. After the fifth place the rest of the page (the children) passes over the
	// stage like a sheet; when it has gone by, the last place is still there, and it draws back into a
	// row of five doors, each still running. The foot of the site follows them. On a phone window the
	// stage lets go after the fifth place and the doors stand as a list. With reduced motion, or where
	// the dots cannot be drawn, the same content stands as a page of still pictures.
	import { untrack, type Component, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { MediaQuery } from 'svelte/reactivity';
	import { t } from '#lib/site/copy.js';
	import { topics, type TopicId } from '#lib/site/topics.js';
	import { getSite, media, onCarry, PHONE, still } from './context.js';
	import Opening from './far/Opening.svelte';
	import Air from './Air.svelte';
	import { say } from './copy.js';
	import City from './City.svelte';
	import Taught from './Taught.svelte';
	import Doors from './Doors.svelte';
	import Falls from './Falls.svelte';
	import Ground from './Ground.svelte';
	import Mornings from './Mornings.svelte';
	import { lineOf, resultOf, sceneOf } from './results.js';
	import Short from './Short.svelte';
	import Skyline from './Skyline.svelte';
	import Suns from './Suns.svelte';
	import { DRAWN, frameOf, IDLE, Points, type View } from './engine/engine.js';
	import type { Rect } from './engine/gl.js';
	import { GRAIN } from './engine/grain.js';
	import { around, linesOf } from './engine/lines.js';
	import { placeOf, type Kind, type Pose } from './engine/places.js';
	import { watchRatio } from './engine/ratio.js';
	import { cues } from './written.js';

	let { children }: { children?: Snippet } = $props();

	const site = getSite();
	const lang = $derived(site.lang);

	// Read in the browser; the page as it is first built is the wide window in motion.
	const less = new MediaQuery('(prefers-reduced-motion: reduce)', false);
	const small = new MediaQuery(PHONE, false);
	const calm = $derived(less.current);
	const phone = $derived(small.current);
	let failed = $state(false);
	/** what is written into the pictures of the places, and shown with them */
	/** (`name`: where the lines of the place's name and its words stand) */
	type Teller = { show(eng: Points | undefined, a: number, w: number, h: number, kind: Kind, name?: Rect): View['tell'] };
	const tellings: Partial<Record<TopicId, Component<Record<string, never>, Teller>>> = { probabilistic: Mornings, ai: placeOf('ai').suns ? Suns : placeOf('ai').city ? City : placeOf('ai').taught ? Taught : Skyline, exergy: Falls, renewable: Ground, environment: Air };
	const tellers = $state<Partial<Record<TopicId, Teller>>>({});
	const plain = $derived(calm || failed);

	// The sequence, in screens of scroll.
	const N = topics.length;
	const OPEN = 0.5, MOVE = 0.56, SHRINK = 0.62, REST = 0.42;
	/** the reader has left the opening */
	const GONE = 0.18;
	/** how long each place stays: each has something to tell, and the first the most */
	const HOLD = topics.map((_, i) => (i === 0 ? 1.8 : i === N - 1 ? 1.4 : 1.6));
	/** where in its stretch a place's story begins, and where all of it has been told */
	const TALE: [number, number] = [0.02, 0.8];
	/** the story comes so long (s) after the reader, so that the steps of a wheel run into one another, and goes no faster
	 *  than so much of it a second */
	const BEHIND = 0.14, FASTEST = 1.2;
	/** the sheet has this much of the stage still to clear when the last place starts to draw back */
	const EARLY = 0.2;
	/** the next place's dots come on the wind this much later in the move than the last one's go with it (on a phone
	 *  the wind is soon over the view, and the next ones follow at once) */
	const AFTER = { wide: 0.14, phone: 0.02 };
	/** where in a place's stretch its words come in (as its dots have all but come together), and where they go again with all
	 *  that is written into its picture: over a third of a second, however fast the reader scrolls */
	const WORDS: [number, number] = [-0.04, 0.97];
	/** by when a place's view has come from the photograph's into its own */
	const ARRIVE = 0.34;
	/** px the words rise through as they come in */
	const RISE = 12;
	const starts = HOLD.map((_, i) => OPEN + HOLD.slice(0, i).reduce((a, b) => a + b + MOVE, 0));
	const start = (i: number) => starts[i];
	/** the place the sequence is at, halfway through the move from the last one on */
	const placeAt = (p: number) => Math.max(0, starts.findLastIndex((s) => p >= s - MOVE / 2));
	const END = start(N - 1) + HOLD[N - 1];
	const LEN = END + 0.12;
	const TAIL = 1 - EARLY + SHRINK + REST;
	/** where each place's words sit on a wide window: clear of where its dots work */
	const seat: Record<string, 'high' | 'mid' | 'low'> = { probabilistic: 'low', ai: 'low', exergy: 'low', renewable: 'low', environment: 'low' };
	/** on a phone the words stand below the picture, except where the picture's work is in its lower half */
	const above = new Set<string>();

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

	// Where the reader stands: the opening, one of the places, so far into the rest of the page, or
	// at the doors. It is kept for the moment the stage changes its shape under them (the preference
	// for motion, the window's width or the way it is held, a stage that falls back to stills) and they
	// are put back on the same thing in the new shape, not on the same pixel.
	// (`u`: how far into a place's stretch; the page of stills has none)
	type Place = { open: true } | { place: number; u?: number } | { rest: number } | { end: true };
	let root = $state<HTMLElement>();
	let where: Place = { open: true };
	/** and where the stage stands exactly, for a window that changes its size under it but not its shape: so far on
	 *  from its start, or from where the sheet has gone by (in the sheet itself it is a share of its height, above) */
	let stood: { from: 'start' | 'sheet'; at: number } | null = null;
	const top = (el: Element) => el.getBoundingClientRect().top + scrollY;
	/** the stage's screen, which its places are counted in: the pinned picture (100svh), which a window whose toolbar
	 *  has folded away is taller than */
	const screen = () => root?.querySelector<HTMLElement>('.pin')?.clientHeight || innerHeight;
	/** how far a box lies outside the part of the window below the head line, above or below (0 inside it) */
	const off = (el: Element) => {
		const r = el.getBoundingClientRect(), head = (root && parseFloat(getComputedStyle(root).getPropertyValue('--head'))) || 64;
		return r.bottom < head ? head - r.bottom : r.top > innerHeight ? r.top - innerHeight : 0;
	};
	/** what that is counted in: the stage is laid out in screens, and so is its end, but for a phone's list of doors */
	const unit = (from: 'start' | 'sheet') => (from === 'start' || root?.querySelector('.tail') ? screen() : 1);
	/** (within a pixel it is the same point: what the browser rounds a scroll by would add up in a window dragged for long) */
	const stand = (from: 'start' | 'sheet', px: number) => {
		if (stood?.from !== from || Math.abs(stood.at * unit(from) - px) >= 1) stood = { from, at: px / unit(from) };
	};
	const locate = () => {
		if (!root) return;
		const mid = innerHeight / 2;
		const rest = root.querySelector('[data-e1v4-rest]');
		if (rest) {
			const r = rest.getBoundingClientRect();
			if (r.top < mid) {
				// how far into it, as a share of its height: a window of another width lays it out anew, taller or lower
				where = r.bottom > mid ? { rest: (mid - r.top) / r.height } : { end: true };
				if (r.bottom <= mid && root.querySelector('.track')) stand('sheet', -r.bottom);
				else stood = null;
				return;
			}
		}
		const track = root.querySelector('.track');
		if (track) {
			const gone = -track.getBoundingClientRect().top, p = gone / screen();
			const i = placeAt(p);
			stand('start', gone);
			where = p < GONE ? { open: true } : { place: i, u: clamp01((p - start(i)) / HOLD[i]) };
			return;
		}
		const passed = [...root.querySelectorAll('.p-place')].filter((el) => el.getBoundingClientRect().top < mid).length;
		where = passed ? { place: passed - 1 } : { open: true };
	};
	const returnTo = (was: Place) => {
		if (!root) return;
		const track = root.querySelector<HTMLElement>('.track');
		let y = 0;
		if ('open' in was) y = top(root.querySelector('.track, .plain') ?? root);
		else if ('place' in was) {
			const el = root.querySelectorAll('.p-place')[was.place];
			// on the stage, as far into its story as they were, or where all of it has been told
			y = track ? top(track) + (start(was.place) + (was.u ?? TALE[1]) * HOLD[was.place]) * screen() : el ? top(el) : 0;
		} else if ('rest' in was) {
			const el = root.querySelector('[data-e1v4-rest]');
			y = el ? top(el) + was.rest * el.getBoundingClientRect().height - innerHeight / 2 : 0;
		} else {
			// the doors: at the end of the stage they stand whole when it is about to let go
			const tail = root.querySelector('.tail');
			const end = root.querySelector('.end');
			y = tail && track ? top(track) + track.offsetHeight - screen() : end ? top(end) : 0;
		}
		scrollTo({ top: Math.max(0, y), behavior: 'instant' });
	};
	/** the same view of the stage in a window of another height: to the very point of the story, or of the way between two places */
	const stay = () => {
		const track = root?.querySelector('.track'), rest = root?.querySelector('[data-e1v4-rest]');
		// (the page of stills has no such screen: there a toolbar that folds away would be taken for a new height)
		if (!track) return;
		if (!stood) return returnTo(where);
		const y = stood.from === 'start' ? top(track) : rest ? top(rest) + rest.getBoundingClientRect().height : 0;
		scrollTo({ top: Math.max(0, y + stood.at * unit(stood.from)), behavior: 'instant' });
	};
	$effect(() => {
		let raf = 0;
		const on = () => {
			if (!raf)
				raf = requestAnimationFrame(() => {
					raf = 0;
					locate();
				});
		};
		// A window that changes its height but keeps its shape would show another part of the stage at the same scroll (the
		// stage is counted in screens), another place even: the reader is kept at the very point they were at. A toolbar that
		// folds away or comes back changes the window, not the stage's screen, and moves nothing. A window that was turned
		// (it was wider than tall and is now not, or the other way, and both its sides changed by more than a fifth: a phone
		// too narrow for the wide form, turned) puts them back where they were, as a new shape does; one dragged across
		// square, a side at a time or a few pixels at a time, is not turned. A size that brings another shape is left to
		// that shape (below). The resize comes before the media queries report their change, so the shape that stands
		// is still the old one here, and so is where the reader was
		let lastW = innerWidth, lastH = innerHeight, tall = screen();
		const onSize = () => {
			const turned =
				innerWidth > innerHeight !== lastW > lastH && Math.abs(innerWidth - lastW) > lastW / 5 && Math.abs(innerHeight - lastH) > lastH / 5;
			lastW = innerWidth;
			lastH = innerHeight;
			const was = tall;
			tall = screen();
			if (`${matchMedia('(prefers-reduced-motion: reduce)').matches || failed} ${matchMedia(PHONE).matches}` !== shape) return;
			if (turned) returnTo(where);
			else if (tall !== was) stay();
			locate();
		};
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', onSize);
		// a page that opens part way down (a reload, a step back) is read where it stands before any scroll
		locate();
		return () => {
			removeEventListener('scroll', on);
			removeEventListener('resize', onSize);
			cancelAnimationFrame(raf);
		};
	});
	// The link that had the keyboard's focus goes with the old shape: the same link (its address) in the new one takes
	// it back — of those that are shown (a place's name or its door, one of the stills' names, the list at the end),
	// the one in the window, or else the nearest. The window does not move for it: where the reader has been put back
	// comes first. It waits for the new stage to draw and show what it shows, and only while nothing else has the
	// focus; a link the new shape does not show (its doors still under the sheet) does not take it.
	const refocus = (href: string) => {
		let tries = 0;
		const go = () => {
			const a = document.activeElement;
			if (!root || (a && a !== document.body)) return;
			const them = [...root.querySelectorAll<HTMLAnchorElement>('a[href]')]
				.filter((el) => el.getAttribute('href') === href && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[data-off]'))
				.sort((x, y) => off(x) - off(y));
			for (const el of them) {
				el.focus({ preventScroll: true });
				if (document.activeElement === el) return;
			}
			if (++tries < 30) requestAnimationFrame(go);
		};
		requestAnimationFrame(go);
	};
	// before the new shape is built, keep where the reader was; once it stands, put them back there. Where they
	// were is as the last scroll (or size, above) read it, not read again now: a window that changes its height (a
	// phone turned on its side) has already laid the stage out anew in its screens, with the scroll still at the same
	// pixel, which would put them on another place than the one they were looking at
	let shape = '', was: Place | null = null, held: string | null = null;
	$effect.pre(() => {
		const now = `${plain} ${phone}`;
		untrack(() => {
			if (!shape || now === shape) return;
			was = where;
			const a = document.activeElement;
			held = a instanceof HTMLAnchorElement && root?.contains(a) ? a.getAttribute('href') : null;
		});
	});
	$effect(() => {
		const now = `${plain} ${phone}`;
		untrack(() => {
			if (shape && now !== shape) {
				if (was) returnTo(was);
				if (held) refocus(held);
			}
			was = held = null;
			shape = now;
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
		const pics = [...doors.querySelectorAll<HTMLElement>('.pic')];
		const names = [...doors.querySelectorAll<HTMLElement>('.txt')];
		const doorsHead = doors.querySelector<HTMLElement>('.sec-head')!;
		const doorLinks = [...doors.querySelectorAll<HTMLElement>('.row a')];
		const headLink = doorsHead.querySelector<HTMLElement>('.link')!;
		const body = track.querySelector<HTMLElement>('.body');
		const stands = [...pin.querySelectorAll<HTMLImageElement>('.stand')];
		const small = track.classList.contains('phone');
		// The page is first built for a wide window in motion; where that is not the case the right
		// stage is on its way, and this one has nothing to start.
		if (small !== matchMedia(PHONE).matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const kind: Kind = small ? 'phone' : 'wide';
		const ids = topics.map((x) => x.id);

		let eng: Points;
		try {
			eng = new Points(canvas, media, small, GRAIN);
		} catch {
			failed = true;
			return;
		}
		const ctl = new AbortController();
		/** the browser has taken the drawing surface away; what was being fetched for it is called off */
		let taken = false, loads = new AbortController();
		// a place that has only now come in takes its time from where the page stands, once
		const fresh: Record<string, boolean> = {};
		// The four doors that stand up at the end: whether each has been in sight, and when it last went out of
		// sight — on its own (too faint to draw, under the head line or the sheet), folded away with the others, or
		// with the whole stage (covered by the sheet, scrolled away), one absence across all of these, timed by the
		// clock on the wall (a hidden tab draws no frames, and the time it is away counts too). Back after less than
		// the engine waits before it starts a place over, a door was still in sight and runs on as it was; after
		// that long or longer, it opens on the moment of its still that frame (its clock set to it, whatever it read), however
		// long the doors have been opening. A door in sight when the tab is left goes on with the stage, which
		// the hidden tab stops as a whole. Returns whether this is the frame it opens on its moment.
		const shown: Record<string, boolean> = {};
		const left: Record<string, number> = {};
		const sight = (id: string, seen: boolean, now: number) => {
			if (!seen) {
				left[id] ??= now;
				return false;
			}
			const first = !shown[id] || (left[id] !== undefined && now - left[id] >= IDLE * 1000);
			shown[id] = true;
			delete left[id];
			return first;
		};
		// when each place's media came in: until then (and for good, if they never come) its still
		// stands where its dots would be drawn, and gives way to them over half a second
		const got: Record<string, number> = {};
		const lost = new Set<string>();
		let zero = false, any = false;
		// the place nearest the reader, set by every frame: the next place to be fetched is the
		// waiting one nearest to it, those ahead before those behind, and never more than two at once
		let near = 0, busy = 0;
		const waiting = new Set(ids);
		// a page that opens part of the way down starts with the place it opens on
		{
			const p0 = -track.getBoundingClientRect().top / (pin.clientHeight || innerHeight);
			near = p0 < GONE ? 0 : placeAt(p0);
		}
		const pump = () => {
			while (busy < 2 && waiting.size && !taken && !ctl.signal.aborted) {
				let pick = ids[0], best = Infinity;
				for (const id of waiting) {
					const i = ids.indexOf(id);
					const d = Math.abs(i - near) + (i < near ? 0.5 : 0);
					if (d < best) [pick, best] = [id, d];
				}
				waiting.delete(pick);
				busy++;
				const { signal } = loads;
				eng.load(pick, signal).then(
					() => {
						if (signal.aborted) return;
						fresh[pick] = true;
						got[pick] = performance.now();
						any = true;
						if (pick === ids[0]) zero = true;
					},
					() => {
						if (signal.aborted) return;
						// without the first place the opening cannot resolve: the page of stills stands instead
						if (pick === ids[0]) failed = true;
						lost.add(pick);
					}
				).finally(() => {
					busy--;
					// let the page breathe between places
					setTimeout(pump, 40);
				});
			}
		};
		pump();
		// While the surface is away the places' stills stand where their dots were, and the stage goes on as it is; once
		// it is given back everything is drawn on it anew.
		const onLost = (e: Event) => {
			e.preventDefault();
			taken = true;
			loads.abort();
			eng.dispose();
			for (const id of ids) {
				delete got[id];
				waiting.add(id);
			}
			lost.clear();
			zero = any = false;
			track.classList.remove('live');
		};
		const onBack = () => {
			try {
				eng = new Points(canvas, media, small, GRAIN);
			} catch {
				failed = true;
				return;
			}
			taken = false;
			loads = new AbortController();
			size();
			pump();
		};
		canvas.addEventListener('webglcontextlost', onLost);
		canvas.addEventListener('webglcontextrestored', onBack);

		let full: Rect = { x: 0, y: 0, w: 1, h: 1 };
		let wordRects: Rect[] = [], doorRects: Rect[] = [], openRect: Rect = full;
		// each door's link (its picture and its name) and the heading's link, for what a reader can reach
		let linkRects: Rect[] = [], headRect: Rect | null = null;
		let headH = 64, railY = 0;
		const within = (el: HTMLElement, o: DOMRect): Rect => {
			const r = el.getBoundingClientRect();
			return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
		};
		/** the view of a place a share u into its stretch (before it pans on to the next) */
		const viewOf = (def: ReturnType<typeof placeOf>, u: number) => {
			const k = clamp01(u / ARRIVE);
			return mixPose(def.arrive, def.work[kind], k * k * (3 - 2 * k));
		};
		const size = () => {
			const w = pin.clientWidth, h = pin.clientHeight;
			if (!w || !h) return;
			eng.resize(w, h);
			full = { x: 0, y: 0, w, h };
			const o = pin.getBoundingClientRect();
			// the words and the opening where they rest: the rise or the climb a frame may be giving them is left out
			const moved = [...words, open], rises = moved.map((el) => el.style.transform);
			for (const el of moved) el.style.transform = 'none';
			// the picture darkens under the lines themselves, not under all of the box they stand in
			wordRects = words.map((el) => around(linesOf(el, o)));
			openRect = within(open, o);
			moved.forEach((el, i) => (el.style.transform = rises[i]));
			doorRects = pics.map((el) => within(el, o));
			linkRects = doorLinks.map((el) => within(el, o));
			headRect = within(headLink, o);
			railY = within(rail, o).y;
			headH = parseFloat(getComputedStyle(track).getPropertyValue('--head')) || 64;
			const def = placeOf(ids[0]);
			const f = frameOf(def, eng.plateOf(ids[0]), kind, full, def.arrive).photo;
			photo.style.left = `${f.x}px`;
			photo.style.top = `${f.y}px`;
			photo.style.width = `${f.w}px`;
			photo.style.height = `${f.h}px`;
		};
		// the words are measured again when their boxes change (a text-only zoom), their text changes (the other
		// language) or a font comes in later and moves the lines' ends, as well as when the stage does; the opening's
		// box too, which can change on its own (a style that sizes only its title)
		const ro = new ResizeObserver(() => sized());
		ro.observe(pin);
		ro.observe(open);
		for (const w of words) ro.observe(w);
		const mo = new MutationObserver(size);
		for (const w of words) mo.observe(w, { subtree: true, childList: true, characterData: true });
		size();
		const unwatch = watchRatio(() => sized());
		void document.fonts?.ready.then(() => {
			if (!ctl.signal.aborted) size();
		});
		document.fonts?.addEventListener('loadingdone', size);

		let seen = true;
		const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { rootMargin: '12% 0px' });
		io.observe(track);

		// last: the previous frame's time (-1 before the first: a frame's time can come before this setup ran)
		let raf = 0, last = -1, at = -1, qa = 0;
		/** how far each place's story has got (s of its clock; -1 while the place is not on the stage) */
		const told = ids.map(() => -1);
		/** what is said on the stage comes and goes by time (`said`: how far each place's words are in) */
		const cue = cues(), said = ids.map(() => 0);
		const show = (el: HTMLElement, a: number) => {
			el.style.opacity = a.toFixed(3);
			el.style.visibility = a > 0.02 ? 'visible' : 'hidden';
		};
		// A place's name and its words can be read, and reached by the keyboard, all along; they are seen and pressed only in
		// their own stretch. A name that takes the focus brings its place with it.
		const speak = (el: HTMLElement, a: number) => {
			el.style.opacity = a.toFixed(3);
			el.style.transform = `translate3d(0, ${((1 - a) * RISE).toFixed(1)}px, 0)`;
			el.toggleAttribute('data-off', a <= 0.02);
		};
		const onFocus = (e: FocusEvent) => {
			const i = words.findIndex((el) => el.contains(e.target as Node));
			if (i >= 0 && words[i].hasAttribute('data-off')) scrollTo({ top: top(track) + (start(i) + TALE[1] * HOLD[i]) * full.h, behavior: 'instant' });
		};
		pin.addEventListener('focusin', onFocus);
		// The door whose link was pressed: from then until the page leaves, each frame puts what the stage draws in that
		// door into its picture, which lies under the stage and is the one that travels (context.ts `carry`).
		let pressed = -1;
		pics.forEach((el, i) => onCarry(el, () => (pressed = i)));
		const take = (i: number) => {
			// (a door whose dots are not there, or not all there yet, has its still in it)
			if (got[ids[i]] === undefined || performance.now() - got[ids[i]] < 500) return;
			const now = pics[i].querySelector('canvas'), r = doorRects[i], k = canvas.width / full.w;
			const w = Math.round((r?.w ?? 0) * k), h = Math.round((r?.h ?? 0) * k);
			if (!now || !w || !h) return;
			if (now.width !== w || now.height !== h) Object.assign(now, { width: w, height: h });
			now.getContext('2d')?.drawImage(canvas, r.x * k, r.y * k, w, h, 0, 0, w, h);
		};
		// nothing of the stage shows, nor any door (the engine holds the clocks meanwhile)
		const away = (now: number) => {
			for (let i = 0; i < N - 1; i++) sight(ids[i], false, now);
		};
		const draw = (now: number) => {
			const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
			last = now;
			if (!seen) {
				away(now);
				return;
			}
			// (the scroll has been put right for a window of another height before what is measured here has: both together, or
			// the story would run off with the difference)
			if (pin.clientHeight && pin.clientHeight !== full.h) {
				size();
				at = -1;
			}
			const tr = track.getBoundingClientRect();
			const target = Math.min(LEN, Math.max(0, -tr.top / full.h));
			// once the stage starts to leave at its end, the band under the head line moves down the canvas with it
			const gone = Math.max(0, full.h - tr.bottom);
			// and what stands on the stage goes before it reaches the head line, not under it
			const clear = (y: number) => (gone > 0 ? smooth(headH + 4, headH + 56, y - gone) : 1);
			// the sheet: how far it has come over the stage, and how far it has left it again
			let cover = 0, back = -1, sheetTop = Infinity, sheetEnd = -Infinity;
			if (body) {
				const r = body.getBoundingClientRect();
				cover = clamp01((full.h - r.top) / full.h);
				back = (full.h - r.bottom) / full.h;
				sheetTop = r.top;
				sheetEnd = r.bottom;
				if (r.top <= 0 && r.bottom >= full.h) {
					// nothing of the stage shows, and none of the doors' links can be reached behind the sheet
					at = target;
					qa = 0;
					doors.style.visibility = 'hidden';
					away(now);
					return;
				}
			}
			// a link at the end cannot be reached while the sheet lies over all of it (the head line is left out: its
			// ground fades in, and a link that went at once under a ground still coming in would be seen to go)
			const reach = (r: Rect | null | undefined) => !!r && !(sheetTop <= r.y - gone && sheetEnd >= r.y + r.h - gone);
			const ease = 1 - Math.exp(-dt * 13);
			// (it comes to rest on the very point, and so does each story below: where the reader stops, what is told is the
			// same whichever way they came)
			at = at < 0 || Math.abs(target - at) < 1e-5 ? target : at + (target - at) * ease;
			const p = at;
			qa += (clamp01((back - (1 - EARLY)) / SHRINK) - qa) * ease;
			const q = qa < 0.0005 ? 0 : qa > 0.9995 ? 1 : qa;
			const eq = q * q * (3 - 2 * q);

			// (on the way back up the first place's words go first: both stand in the same corner)
			const openA = (1 - smooth(0.1, 0.32, p)) * (1 - said[0]), climb = -p * 70;
			show(open, openA);
			open.style.transform = `translate3d(0, ${climb.toFixed(1)}px, 0)`;
			// the photograph gives way to the first place's dots; while they have not come, to its still
			show(photo, zero ? 1 - smooth(0.012, 0.11, p) : 1 - smooth(GONE, OPEN, p));

			const views: View[] = [];
			cue.tick(now / 1000);
			for (let i = 0; i < N; i++) {
				const def = placeOf(ids[i]);
				const s0 = start(i), hold = HOLD[i], u = (p - s0) / hold;
				const into = i === 0 ? 1 : clamp01((p - (s0 - MOVE)) / MOVE);
				const out = i === N - 1 ? 0 : clamp01((p - (s0 + hold)) / MOVE);
				// (no two names stand there at once)
				const speaks = u >= WORDS[0] && u < WORDS[1] && !said.some((a, j) => j !== i && a > 0.1);
				// the last place's go under the sheet
				const under = i === N - 1 ? 1 - smooth(0, 0.35, cover) : 1;
				said[i] = cue.of(ids[i], speaks || (i === N - 1 && u >= WORDS[1]));
				const wa = said[i] * under;
				const shown = wa * clear(wordRects[i]?.y ?? full.h);
				speak(words[i], shown);
				if (into <= 0 || out >= 1) {
					tellers[ids[i]]?.show(undefined, 0, full.w, full.h, kind);
					told[i] = -1;
					continue;
				}
				// its story: to where the scroll has it (at once where the page has only now come to the place, or its dots have)
				const goal = def.fill * clamp01((u - TALE[0]) / (TALE[1] - TALE[0])), most = FASTEST * def.fill * dt;
				const came = told[i] < 0;
				told[i] = came || fresh[ids[i]] || Math.abs(goal - told[i]) < 1e-4 * def.fill ? goal : told[i] + Math.max(-most, Math.min(most, (goal - told[i]) * (1 - Math.exp(-dt / BEHIND))));
				const view: View = {
					id: ids[i],
					rect: full,
					kind,
					pose: viewOf(def, u),
					morph: i === 0 ? smooth(0.05, 0.42, p) : 1,
					alpha: 1,
					gust: out > 0 ? [out, 1, i] : into < 1 ? [into - AFTER[kind], -1, i - 1] : undefined,
					// (a story that is still running back keeps its air and its lights until it has)
					work: Math.max(smooth(0, 0.06, u), smooth(0, 0.05, told[i] / def.fill)),
					story: told[i],
					// the boxes are measured where the texts rest: the ground under them moves with them
					text: i === 0 && openA > 0.01 ? { ...openRect, y: openRect.y + climb } : wa > 0.01 && wordRects[i] ? { ...wordRects[i], y: wordRects[i].y + (1 - shown) * RISE } : null,
					// the ground under the words goes as they do, also where the stage leaves and they go before the head line
					textA: i === 0 && openA > 0.01 ? openA * 0.8 : shown,
					nav: headH + gone,
					// (on a phone it stands under the head line, and goes when the stage starts to leave)
					// (on the first frame of a place what the engine has of it is from the last time it was here)
					tell: tellers[ids[i]]?.show(came || got[ids[i]] === undefined ? undefined : eng, under * cue.of(`${ids[i]} told`, i === N - 1 ? gone <= 0 : u < WORDS[1]), full.w, full.h, kind, wordRects[i])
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
			if (q <= 0 || !doorRects[N - 1]) away(now);
			else {
				// the other four stand up where the last place has made room, from the far side on
				const last = doorRects[N - 1];
				const edge = lerp(0, last.x, eq);
				// doors not in one row (a window as tall as wide or taller stacks them): each stands up once the shrinking place
				// has left it, by as far on any side, and the last of them with the last of the shrinking
				const oneRow = doorRects.every((r) => Math.abs(r.y - last.y) < 1);
				const sx = edge, sy = lerp(0, last.y, eq), sr = lerp(full.w, last.x + last.w, eq), sb = lerp(full.h, last.y + last.h, eq);
				for (let i = 0; i < N - 1; i++) {
					const r = doorRects[i];
					const a = oneRow
						? i === N - 2
							? smooth(0.8, 1, eq)
							: smooth(r.x + r.w, r.x + r.w + full.w * 0.09, edge)
						: Math.max(smooth(0, full.w * 0.09, Math.max(sx - (r.x + r.w), sy - (r.y + r.h), r.x - sr, r.y - sb)), smooth(0.8, 1, eq));
					names[i].style.opacity = a.toFixed(3);
					doorLinks[i].style.visibility = a > DRAWN && reach(linkRects[i]) ? '' : 'hidden';
					const def = placeOf(ids[i]);
					// in sight: drawn, and some of it on the screen below the head line and not under the sheet (at the
					// end the stage leaves upward while the page still touches it, and the doors with it; the head line
					// has its own ground by then and hides what passes under it; going back up, the sheet comes down
					// over the doors before they have folded)
					const lo = Math.max(r.y - gone, headH), hi = Math.min(r.y + r.h - gone, full.h);
					const first = sight(ids[i], a > DRAWN && hi > lo && !(sheetTop <= lo && sheetEnd >= hi), now);
					// a place whose dots have only now come in takes the moment too, on the first frame it can
					views.push({ id: ids[i], rect: r, kind: 'door', pose: def.work.door, morph: 1, alpha: a, work: 1, share: 0.55, floor: fresh[ids[i]] ? def.moment : 0, start: first ? def.moment : undefined });
				}
				// the last door's name and the heading over the doors come in as the last place settles into its door;
				// until then neither link can be reached
				const ha = smooth(0.8, 1, eq);
				names[N - 1].style.opacity = ha.toFixed(3);
				doorLinks[N - 1].style.visibility = ha > 0.01 && reach(linkRects[N - 1]) ? '' : 'hidden';
				doorsHead.style.opacity = ha.toFixed(3);
				doorsHead.style.visibility = ha > 0.01 ? '' : 'hidden';
				headLink.style.visibility = reach(headRect) ? '' : 'hidden';
			}
			doors.style.visibility = q > 0.02 ? 'visible' : 'hidden';

			const here = p < GONE ? -1 : placeAt(p);
			if (Math.max(0, here) !== near) {
				near = Math.max(0, here);
				pump();
			}
			marks.forEach((m, i) => m.classList.toggle('on', i === here));
			rail.style.opacity = (smooth(0.2, 0.45, p) * (1 - smooth(0, 0.3, cover)) * clear(railY)).toFixed(3);

			// the still of a place whose dots are not there (yet) goes wherever its view is: on the
			// stage, or in its door at the end
			stands.forEach((el, i) => {
				const id = ids[i];
				const k = lost.has(id) || got[id] === undefined ? 1 : 1 - clamp01((now - got[id]) / 500);
				const v = k > 0 ? views.find((x) => x.id === id) : undefined;
				// a still is not dimmed under the words, as the dots are: they get their own ground
				words[i].classList.toggle('stood', k > 0.5);
				// (its dots go with the wind, and it has none: it fades)
				const [g, way] = v?.gust ?? [0, 0];
				show(el, (v?.alpha ?? 0) * k * (way > 0 ? 1 - smooth(0.15, 0.7, g) : way < 0 ? smooth(0.3, 0.85, g) : 1));
				if (!v) return;
				// the last place keeps the larger still until it has drawn most of the way into its door
				const door = v.kind === 'door' && (i < N - 1 || eq > 0.5);
				const src = still(ids[i], door ? 'door' : small ? 'tall' : 'wide');
				// (the first place's lies under the photograph: it is fetched once the reader starts to leave it)
				if (el.getAttribute('src') !== src && (i > 0 || p > 0)) el.src = src;
				Object.assign(el.style, { left: `${v.rect.x}px`, top: `${v.rect.y}px`, width: `${v.rect.w}px`, height: `${v.rect.h}px` });
			});

			for (const v of views) if (v.alpha > 0.001) fresh[v.id] = false;
			eng.render(views, dt);
			if (pressed >= 0) take(pressed);
			if (any) track.classList.add('live');
		};
		const frame = (now: number) => {
			raf = requestAnimationFrame(frame);
			draw(now);
		};
		raf = requestAnimationFrame(frame);
		// (a canvas that is given another size is empty until it is drawn on)
		const sized = () => {
			size();
			draw(performance.now());
		};

		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			ro.disconnect();
			mo.disconnect();
			document.fonts?.removeEventListener('loadingdone', size);
			unwatch();
			ctl.abort();
			loads.abort();
			pin.removeEventListener('focusin', onFocus);
			canvas.removeEventListener('webglcontextlost', onLost);
			canvas.removeEventListener('webglcontextrestored', onBack);
			eng.dispose();
			// Chromium holds on to these pictures after the page has gone, and through them to all they stand in
			for (const el of stands) el.remove();
		};
	};
</script>

{#snippet place(topic: (typeof topics)[number])}
	{@const result = resultOf(topic.id, lang)}
	<section class="p-place">
		<!-- its size is known before it loads, so the page has its final shape from the start (on a phone the upright
		     one: the lower part of the tall still is left to the words that stand there on the stage) -->
		<picture>
			<source media={PHONE} srcset={still(topic.id, 'door')} width="780" height="975" />
			<img src={still(topic.id, 'wide')} alt={sceneOf(topic.id, lang)} width="1920" height="1056" loading="lazy" decoding="async" />
		</picture>
		<div class="wrap">
			<div>
				<h2 lang="en"><a href={site.to(`research/${topic.slug}/`)}>{topic.name}</a></h2>
				<p><Short text={lineOf(topic.id, lang)} max={34} /></p>
			</div>
			{#if result}
				<p class="tell">
					<strong>{result.count[0]}<b>{result.count[1]}</b>{result.count[2]}</strong>
					{#each result.lines as line (line)}<span>{line}</span>{/each}
				</p>
			{/if}
		</div>
	</section>
{/snippet}

{#snippet list()}
	<section class="wrap end">
		<div class="sec-head">
			<h2 class="h-sec">{t.areas[lang]}</h2>
			<a class="link" href={site.to('research/')}>{t.allAreas[lang]}</a>
		</div>
		<Doors items={topics} />
	</section>
{/snippet}

<div class="stage" bind:this={root}>
{#if plain}
	<div class="plain">
		<section class="p-open" data-e1v4-under data-sky="night">
			<Opening {lang} plain />
			<div class="wrap">
				<h1>{t.heroTitle[lang]}</h1>
				<p class="lead">{t.heroLead[lang]}</p>
			</div>
		</section>
		{#each topics as topic (topic.id)}{@render place(topic)}{/each}
	</div>
	<div data-e1v4-rest>{@render children?.()}</div>
	{@render list()}
{:else}
	<!-- a window that crosses between wide and phone builds the stage anew: its dots, views and stills together -->
	{#key phone}
		<!-- the places stay at night on either ground: the stage stands on the night's -->
		<div class="track" class:e1v4-ends={!phone} class:phone style:--len={LEN} style:--tail={TAIL} data-sky="night" {@attach run}>
			<div class="pin">
				<Opening {lang} />
				<canvas aria-hidden="true"></canvas>
				{#each topics as topic (topic.id)}
					<img class="stand" alt="" decoding="async" />
				{/each}
				<div class="open">
					<h1>{t.heroTitle[lang]}</h1>
					<p class="lead">{t.heroLead[lang]}</p>
				</div>
				{#each topics as topic (topic.id)}
					<div class="words {seat[topic.id] ?? 'low'}" class:above={above.has(topic.id)} data-off>
						<h2 lang="en"><a href={site.to(`research/${topic.slug}/`)}>{topic.name}</a></h2>
						<p><Short text={lineOf(topic.id, lang)} max={34} /></p>
					</div>
					<!-- (right after its name, for the keyboard to come to what can be moved in a place before the next place's name) -->
					{@const Telling = tellings[topic.id]}
					<!-- (a branch of their own: the page is written ahead with the first telling of a place, and an address that asks for another must not take its marks for its own) -->
					{#if Telling === City}<City bind:this={tellers[topic.id]} />{:else if Telling === Suns}<Suns bind:this={tellers[topic.id]} />{:else if Telling === Taught}<Taught bind:this={tellers[topic.id]} />{:else if Telling}<Telling bind:this={tellers[topic.id]} />{/if}
				{/each}
				<ol class="rail" aria-hidden="true">
					{#each topics as topic (topic.id)}<li></li>{/each}
				</ol>
				<div class="doors">
					<div class="sec-head">
						<h2 class="h-sec">{t.areas[lang]}</h2>
						<a class="link" href={site.to('research/')}>{t.allAreas[lang]}</a>
					</div>
					<ul class="row">
						{#each topics as topic (topic.id)}
							<li>
								<a href={site.to(`research/${topic.slug}/`)}>
									<span class="pic" data-e1v4-pic>
										<img src={still(topic.id, 'door')} alt={sceneOf(topic.id, lang)} width="780" height="975" loading="lazy" decoding="async" />
										<canvas width="0" height="0" aria-hidden="true"></canvas>
									</span>
									<span class="txt">
										<strong class="cardname" lang="en">{topic.name}</strong>
										<em><Short text={lineOf(topic.id, lang)} max={24} soft /></em>
									</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
			</div>
			<!-- with no script the places stand here one after the other, each as its still with what it comes to -->
			<noscript>{#each topics as topic (topic.id)}{@render place(topic)}{/each}</noscript>
			<div class="flow">
				<!-- the head line stands clear over the stage; once the stage starts to leave at its end, it takes its own ground -->
				<div class="run" data-e1v4-under={phone ? undefined : ''}>
					{#if phone}<span class="under" data-e1v4-under></span>{/if}
				</div>
				{#if !phone}
					<div class="body" data-e1v4-rest data-sky="page">{@render children?.()}</div>
					<div class="tail"><span class="under" data-e1v4-under></span></div>
				{/if}
			</div>
		</div>
		{#if phone}
			<div data-e1v4-rest>{@render children?.()}</div>
			{@render list()}
		{/if}
	{/key}
{/if}
</div>

<style>
	/* a handle on all of the stage's shapes, with no box of its own */
	.stage {
		display: contents;
	}
	.track {
		position: relative;
		background: var(--bg);
	}
	.pin {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		/* clip, not a box that scrolls: the stills and the opening picture run past it (a focused link or
		   scrollIntoView cannot move it); hidden where clip is not known, which is a box that scrolls
		   there, as it was before */
		overflow: hidden;
		overflow: clip;
	}
	/* What the page scrolls through while the stage stays: the length of the sequence, the sheet
	   with the rest of the page, and the stretch in which the last place draws back into the doors. */
	.flow {
		/* the night's ground, taken here under the stage, for the sheet's fades (the sheet itself follows the page) */
		--night-rgb: var(--bg-rgb);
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
	.run,
	.tail {
		position: relative;
	}
	/* ends one screen (less the head line) before the stage does: under the head line exactly while the stage fills the window */
	.under {
		position: absolute;
		inset: 0 0 calc(100vh - var(--head)) 0;
		inset-block-end: calc(100svh - var(--head));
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
	/* the stage sinks into the night above and below the sheet, on either page: a light sheet then starts at a
	   straight line rather than in a light mist over the night (on a dark page the two are one ground, as in E1 v2) */
	.body::before {
		bottom: 100%;
		background: linear-gradient(to top, rgb(var(--night-rgb)), rgb(var(--night-rgb) / 0));
	}
	.body::after {
		top: 100%;
		background: linear-gradient(to bottom, rgb(var(--night-rgb)), rgb(var(--night-rgb) / 0));
	}
	.end {
		padding-top: clamp(80px, 11vw, 160px);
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
	/* the still of a place that could not be loaded, over the canvas where its dots would be */
	.stand {
		position: absolute;
		z-index: 1;
		max-width: none;
		object-fit: cover;
		pointer-events: none;
		visibility: hidden;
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
		background: linear-gradient(to top, rgb(var(--bg-rgb) / 0.95) 0%, rgb(var(--bg-rgb) / 0.88) 50%, rgb(var(--bg-rgb) / 0) 100%);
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
	:global(.e1v4:lang(ko)) .open h1 {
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
		--name: clamp(30px, min(3.5vw, 6.2vh), 66px);
		position: absolute;
		z-index: 3;
		left: var(--pad);
		width: min(430px, calc(100% - 2 * var(--pad)));
		opacity: 0;
	}
	.words[data-off] {
		pointer-events: none;
	}
	.words:global(.stood)::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: -64px -96px -64px calc(-1 * var(--pad));
		background: radial-gradient(ellipse farthest-side at 0 56%, rgb(var(--bg-rgb) / 0.88) 0%, rgb(var(--bg-rgb) / 0.8) 62%, rgb(var(--bg-rgb) / 0) 100%);
		pointer-events: none;
	}
	.words.high {
		top: calc(var(--head) + 7vh);
	}
	.words.mid {
		top: 36%;
	}
	.words.low {
		/* (wide enough for the longest name to stand in two lines) */
		width: min(calc(10.2 * var(--name)), calc(100% - 2 * var(--pad)));
		bottom: var(--foot);
	}
	.words h2 {
		font-family: var(--display);
		font-size: var(--name);
		line-height: 1.04;
		font-weight: 350;
		letter-spacing: -0.027em;
		text-wrap: balance;
	}
	.words a {
		text-decoration: underline;
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.17em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.words a:active {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (hover: hover) {
		.words a:hover {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	.words p {
		max-width: 24em;
		margin-top: 14px;
		font-size: clamp(18px, min(1.3vw, 2.1vh), 23px);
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
		/* the heading over the doors, with the space under it */
		--over: 62px;
		top: calc(var(--head) + 4.5vh);
		bottom: 5vh;
		display: flex;
		flex-direction: column;
		justify-content: center;
		visibility: hidden;
	}
	.row {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		grid-template-rows: auto auto;
		column-gap: var(--gap);
	}
	/* every door's picture is the same size: the names share one row, as tall as the longest */
	.row > li {
		display: contents;
	}
	.row a {
		display: grid;
		grid-row: 1 / span 2;
		grid-template-rows: subgrid;
	}
	/* as tall as the window allows, but never more than 2.4 times its width: a door, not a slit */
	.pic {
		position: relative;
		z-index: 0;
		height: min(
			calc(100vh - var(--head) - 9.5vh - var(--names) - var(--over)),
			calc((100vw - 2 * var(--pad) - 4 * var(--gap)) / 5 * 2.4)
		);
		height: min(
			calc(100svh - var(--head) - 9.5vh - var(--names) - var(--over)),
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
	/* (they stand at the far end of the page: they are not fetched before the opening picture and the first dots are in) */
	@media (scripting: enabled) {
		:global(.track:not(.live)) .pic img,
		.pin:has(:global([data-e1v4-far='wait'])) .pic img {
			display: none;
		}
	}
	/* what the stage was drawing in the door when its link was pressed */
	.pic canvas {
		z-index: auto;
		opacity: 1;
		transition: none;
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

	/* a window as tall as wide or taller: five doors in a row would be narrow slits with the window empty above and below
	   them, so they stand in a column of rows, each picture beside its name and its line */
	@media (max-aspect-ratio: 1/1) {
		.row {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: none;
			row-gap: 14px;
		}
		.row a {
			grid-row: auto;
			grid-template-rows: none;
			grid-template-columns: auto minmax(0, 1fr);
			column-gap: clamp(20px, 3vw, 36px);
			align-items: center;
		}
		/* square: a door's picture is drawn for a frame taller than wide, and a wide strip leaves its sides empty */
		.pic {
			--side: min(calc((100svh - var(--head) - 9.5vh - var(--over) - 56px) / 5), 30vw);
			width: var(--side);
			height: var(--side);
		}
		.txt {
			padding-top: 0;
		}
		.txt em {
			display: block;
		}
	}

	/* over the canvas, and in only when the doors are */
	.doors .sec-head {
		position: relative;
		z-index: 3;
		margin-bottom: 22px;
		opacity: 0;
	}

	/* ---- the phone window: the picture above, the words below it ---- */
	/* (the opening words by the window itself (context.ts `PHONE`): they stand there before the page knows it is a phone's) */
	@media (max-width: 559px), (max-width: 700px) and (orientation: portrait) {
		.open {
			top: calc(var(--head) + 3.5vh);
			bottom: auto;
		}
		.open h1 {
			font-size: clamp(36px, 10.4vw, 48px);
		}
		.open .lead {
			margin-top: 14px;
			font-size: 16.5px;
		}
		.open::before {
			top: calc(-1 * (var(--head) + 3.5vh));
			bottom: -22vh;
			background: linear-gradient(to bottom, rgb(var(--bg-rgb) / 0.95) 0%, rgb(var(--bg-rgb) / 0.9) 56%, rgb(var(--bg-rgb) / 0) 100%);
			mask-image: none;
		}
	}
	.phone .words {
		--name: clamp(28px, 8vw, 36px);
		top: 66%;
		bottom: auto;
		width: min(430px, calc(100% - 2 * var(--pad)));
	}
	.phone .words:global(.stood)::before {
		inset-inline: calc(-1 * var(--pad));
		background: linear-gradient(to bottom, rgb(var(--bg-rgb) / 0), rgb(var(--bg-rgb) / 0.84) 64px, rgb(var(--bg-rgb) / 0.84) calc(100% - 64px), rgb(var(--bg-rgb) / 0));
	}
	.phone .words.mid {
		top: 73%;
	}
	.phone .words.above {
		top: calc(var(--head) + 3.5vh);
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

	/* ---- no script: nothing moves the stage, so it lies open: the opening, the five places under it as on the page of
	   stills, the rest of the page, and the five doors at its end ---- */
	@media (scripting: none) {
		.track {
			display: flex;
			flex-direction: column;
			padding-top: 100vh;
			padding-top: 100svh;
		}
		.pin {
			display: contents;
		}
		.pin canvas,
		.stand,
		.words,
		.rail,
		.run,
		.tail,
		.body::before,
		.body::after {
			display: none;
		}
		.pin > :global(.sight) {
			height: 100vh;
			height: 100svh;
		}
		.doors {
			order: 1;
			position: relative;
			inset: auto;
			margin: clamp(40px, 6vw, 88px) var(--pad) clamp(80px, 11vw, 160px);
			visibility: visible;
		}
		.doors .sec-head,
		.txt {
			opacity: 1;
		}
		.flow {
			margin-top: 0;
			pointer-events: auto;
		}
	}
	/* (on a phone the opening words stand at the top, as they do on the stage) */
	@media (scripting: none) and (min-width: 701px), (scripting: none) and (min-width: 560px) and (orientation: landscape) {
		.open {
			bottom: auto;
			top: calc(100svh - clamp(36px, 7.5vh, 76px));
			transform: translateY(-100%);
		}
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
	.p-open::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 64%;
		background: linear-gradient(to top, rgb(var(--bg-rgb) / 0.95) 0%, rgb(var(--bg-rgb) / 0.88) 46%, rgb(var(--bg-rgb) / 0) 100%);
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
	/* (on the light ground a strip of it would part two pictures of one night) */
	.p-open + .p-place {
		padding-top: 0;
	}
	.p-place img {
		width: 100%;
		height: auto;
		max-height: 82vh;
		object-fit: cover;
	}
	.p-place .wrap {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 26px 48px;
		padding-top: 22px;
	}
	.p-place h2 {
		font-family: var(--display);
		font-size: clamp(28px, 3.3vw, 48px);
		line-height: 1.06;
		font-weight: 350;
		letter-spacing: -0.026em;
		text-wrap: balance;
	}
	.p-place a {
		/* (room for a finger, the line as it was) */
		display: inline-block;
		margin-block: -8px;
		padding-block: 8px;
		text-decoration: underline;
		text-decoration-color: var(--ink-3);
		text-decoration-thickness: 1px;
		text-underline-offset: 0.17em;
		transition:
			color 0.2s,
			text-decoration-color 0.2s;
	}
	.p-place a:active {
		color: var(--amber);
		text-decoration-color: var(--amber);
	}
	@media (hover: hover) {
		.p-place a:hover {
			color: var(--amber);
			text-decoration-color: var(--amber);
		}
	}
	.p-place p {
		margin-top: 10px;
		font-size: 18px;
		color: var(--ink-2);
	}
	/* (on the page's ground its number has the page's ink) */
	.p-place .tell {
		--tint: var(--ink);
		margin-top: 0;
	}
	/* (it does not count here: its figures need no more room than they have) */
	.p-place .tell strong {
		color: var(--ink);
		font-variant-numeric: normal;
	}
	@media (max-width: 760px) {
		.p-place .wrap {
			grid-template-columns: minmax(0, 1fr);
		}
		.p-place .tell {
			text-align: left;
		}
	}
</style>
