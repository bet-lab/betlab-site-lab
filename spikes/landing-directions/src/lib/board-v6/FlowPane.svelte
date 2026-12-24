<script lang="ts">
	// Board v6 (from v5): the live study (same-origin iframe) with the flow bar under it. It
	// reports the study's scroll position: the element under the position is told to the panel
	// (`oncurrent`), and only an explicit move (`nav.n` changes) scrolls the study to an element. The
	// bar marks the element the panel shows (what a verdict is for); its playhead, where the page is.
	// It can also play the whole study (scroll by itself at a steady speed).
	// Positions given to and reported from here are in reference units (flow.ts): the page's own
	// scroll is converted with its measured length, so a position means the same scene at any size.
	import { onMount, untrack } from 'svelte';
	import { thumbOf, type BoardEl } from '../board/studies.js';
	import { ROOT } from '../board-v2/model.js';
	import FlowBar from './FlowBar.svelte';
	import { carryPos, currentAt, flowOf, fromRef, phoneLayout, pinId, pinsInDesktopUnits, toRef, type Flow } from './flow.js';
	import { placeNamed } from './named.js';

	type Props = {
		/** The element shown in the panel (the still image is its thumbnail). */
		el: BoardEl;
		/** Change `n` to move the study: to `at` if given, else to the element's position. */
		nav: { n: number; at?: number; play?: boolean };
		live: boolean;
		inBasket?: boolean;
		onlive: (v: boolean) => void;
		/** The element under the scroll position changed (not while an explicit move settles), or the
		 * person chose one on the bar (`chosen`: the panel takes it even while a note has the focus, which
		 * a press on the bar takes only after this). Says whether the panel now shows it: it may be
		 * filtered out of the list being judged, or a note is being written. */
		oncurrent: (id: string, chosen?: boolean) => boolean;
		onpin: (target: string) => void;
		/** Absent: the view has its own button for it beside the study. */
		onbasket?: () => void;
		onswipe?: (dir: 1 | -1) => void;
		onescape?: () => void;
	};
	let { el, nav, live, inBasket, onlive, oncurrent, onpin, onbasket, onswipe, onescape }: Props = $props();

	let mounted = $state(false);
	let reduced = false;
	onMount(() => {
		mounted = true;
		reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		return () => {
			stop();
			[...timers, ...retries].forEach(clearTimeout);
			clearTimeout(unmute);
			clearTimeout(retryTimer);
		};
	});

	const study = $derived(el.study);
	const src = $derived(`${ROOT}${study}/`);
	let frame: HTMLIFrameElement | undefined = $state();
	// Which iframe has loaded which page. Each page gets its own iframe (keyed by `src`), and the
	// iframe goes with live (still images only): a new one has to load before the study is placed
	// or played.
	let loaded = $state.raw<{ frame: HTMLIFrameElement; src: string } | null>(null);
	const ready = $derived(live && !!frame && loaded?.frame === frame && loaded.src === src);
	let shown = $state(false);
	/** Position now, in reference units. */
	let pos = $state(0);
	let phone = $state(false);
	let playing = $state(false);
	let speed = $state<1 | 2>(1);
	let currentId = $state('');
	const flow = $derived(flowOf(study, phone));
	/** The same place in desktop units, so it is the same scene from any screen size. */
	const place = $derived(phone ? carryPos(study, pos, true) : pos);
	/** This moment of the study, as a pin writes it (`pinsInDesktopUnits`). */
	const moment = $derived(phone && !pinsInDesktopUnits(study) ? pinId(study, pos, true) : pinId(study, place, false));

	/** The path of the study's page, as its frame first loaded it. */
	let home = '';
	/** The study's window. None once a link in the study has taken the frame to another page (of another
	 * site, whose window cannot be read, or of this one): that page has no place on this bar. Before the
	 * study has loaded in the frame, the frame's own (blank or loading), when it can be read: loading the
	 * study again, it may still show the other site. */
	const win = () => {
		const w = frame?.contentWindow ?? null;
		if (!w) return null;
		try {
			// (Throws for another site's page.)
			const path = w.location.pathname;
			return loaded?.frame !== frame || path === home ? w : null;
		} catch {
			return null;
		}
	};
	/** Tells the study the board is about to scroll it: a study that glides on its own (smooth wheel
	 * scrolling) stops that glide, which would carry the page back from where the board puts it. */
	const takeOver = (w: Window) => w.dispatchEvent(new Event('flow:scroll'));
	/** A link in the study took the frame to another page. */
	const ledAway = () => ready && !win();
	/** As last seen (the page loaded or scrolled): no point of that page to pin. */
	let away = $state(false);
	/** Loads the study's page again in its frame: its placement then is as one made while it loads. */
	function reload() {
		if (!frame) return;
		away = false;
		loaded = null;
		frame.src = src;
	}
	/** The load whose page has followed a link out of it, the link's page not loaded yet (the study still
	 * in the frame). */
	let leaving: typeof loaded = null;
	/** Whether a click in the study follows a link out of its page, in its own frame: a plain click that
	 * nothing on the page has taken (its smooth scrolling; its router leaves links to other pages to the
	 * browser, see `attach`), on a web link to another page. */
	function leavesBy(w: Window, e: MouseEvent) {
		if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
		const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
		// (An SVG link's `href` is not a string.)
		if (!a || typeof a.href !== 'string' || a.hasAttribute('download') || (a.target && a.target !== '_self')) return false;
		const to = new URL(a.href);
		// Not mail or a phone number, which leave the page where it is.
		if (to.protocol !== 'http:' && to.protocol !== 'https:') return false;
		const here = w.location;
		return !to.hash || to.origin + to.pathname + to.search !== here.origin + here.pathname + here.search;
	}
	/** A move on the bar is newer than a link the study is still following: the link's page, not loaded
	 * yet, is not loaded, and the study stays (the move then made on it). A link's page that has replaced
	 * the study already is for `comeBack`. */
	function stay() {
		if (!leaving || leaving !== loaded) return;
		leaving = null;
		win()?.stop();
	}
	/** A move on the bar while a link has taken the frame elsewhere brings the study back (to be placed
	 * where the move puts it, or at `at`, for a play). Says whether it did. */
	function comeBack(at?: number) {
		stay();
		if (!ledAway()) return false;
		if (at != null && !picked) picked = { n: nav.n, at, phone, resume: true };
		reload();
		return true;
	}
	// No following until the study has been placed at the element it was opened at.
	let followMuteUntil = Infinity;
	let unmute: ReturnType<typeof setTimeout> | undefined;
	let raf = 0;
	/** The element following last read where the page is (under the playhead). */
	let readId = '';
	/** The element the panel last turned down (a note being written, or one filtered out): told again
	 * while the page still reads it, as the note may be done by the next scroll. */
	let declinedId = '';
	/** Reads where the page is (the position and the layout); gives the element there. */
	function read() {
		const w = win();
		// A page still loading is at its top (and a scroll read queued for the page before would read
		// the new one): the bar keeps showing where the page will open.
		if (!w || !ready) return;
		const ih = w.innerHeight || 1;
		const ph = phoneLayout(study, w);
		// The layout switched while the page is still being placed (hidden): the playhead shows where it
		// opens in the new layout, worked out as the placement works it out.
		if (!shown && ph !== phone && opening) showOpen(...opening);
		phone = ph;
		// The page's own scroll length, in its screen heights.
		const pageLen = Math.max(0, (w.document.documentElement.scrollHeight - ih) / ih);
		const at = toRef(w.scrollY / ih, pageLen, flow.length);
		// A page still being placed (hidden) is not yet where it opens: the playhead stays there, so a
		// step from the keys meanwhile starts from it.
		if (shown) pos = at;
		return currentAt(flow, at)?.id;
	}
	/** Reads where the page is, as following's last reading (nothing told). */
	function sync() {
		const id = read();
		if (id) readId = id;
	}
	/** Tells the panel an element; the bar marks it once the panel shows it. */
	function tell(id: string, chosen = false) {
		const shown = oncurrent(id, chosen);
		if (shown) currentId = id;
		declinedId = shown ? '' : id;
		return shown;
	}
	/** Tells the element read where the page is, as following's last reading. */
	function report(id: string) {
		readId = id;
		tell(id);
	}
	/** Following: the element read where the page now is, told when it changes (not while a move settles). */
	function measure() {
		away = ledAway();
		const id = read();
		if (!id) return;
		const changed = id !== readId;
		readId = id;
		if ((changed || id === declinedId) && performance.now() > followMuteUntil) tell(id);
	}
	/** The element the panel turned down, asked again when the page still reads it: the reason may have
	 * gone without the page moving (the note left, the press ended or the window lost the focus, a filter
	 * changed, following came on again). */
	function retryDeclined() {
		if (!declinedId || performance.now() <= followMuteUntil) return;
		if (read() === declinedId) tell(declinedId);
	}
	let retryTimer: ReturnType<typeof setTimeout> | undefined;
	/** After the panel's own handling of the event (a press ending, a focus leaving, a filter toggled),
	 * also when that waits for the click that follows a press (a timer of its own). Asked even when
	 * nothing is turned down yet: a scroll read in the same frame, before the panel's timer ends the
	 * press, may turn one down after this event. */
	function retryLater() {
		clearTimeout(retryTimer);
		retryTimer = setTimeout(retryDeclined, 20);
	}
	function onScroll() {
		if (raf) return;
		raf = requestAnimationFrame(() => {
			raf = 0;
			measure();
		});
	}

	let timers: ReturnType<typeof setTimeout>[] = [];
	/** The settling retries of the last move (playback cancels them: from then on it moves the page). */
	let retries: ReturnType<typeof setTimeout>[] = [];
	/** Scroll the study to a position (reference units, or the position for the layout on screen);
	 * pages that settle late may move back, so set it again. The page length and layout are read at
	 * each try: the page can grow while it settles, and a new frame size can switch its layout. */
	function moveTo(target: number | ((phone: boolean) => number), settle: boolean) {
		[...timers, ...retries].forEach(clearTimeout);
		timers = [];
		retries = [];
		if (!win()) return;
		const go = () => {
			// The window as it is at each try: a link followed meanwhile has taken the frame elsewhere.
			const w = win();
			if (!w) return;
			const ih = w.innerHeight || 1;
			const len = Math.max(0, (w.document.documentElement.scrollHeight - ih) / ih);
			const ph = phoneLayout(study, w);
			const f = flowOf(study, ph);
			const t = typeof target === 'function' ? target(ph) : target;
			// The element the bar marks at a scroll position (as `measure` reads it; pages scroll by pixels).
			const elAt = (py: number) => currentAt(f, toRef(py / ih, len, f.length))?.id;
			const want = currentAt(f, t)?.id;
			const max = Math.round(len * ih);
			let y = Math.min(max, Math.max(0, Math.round(fromRef(t, len, f.length) * ih)));
			// A target on the edge of an element's stretch can round onto the neighbour: take the nearest
			// pixel that keeps the element.
			if (want && elAt(y) !== want) {
				const dy = [1, -1, 2, -2, 3, -3].find((d) => y + d >= 0 && y + d <= max && elAt(y + d) === want);
				if (dy != null) y += dy;
			}
			// Told even when the page is already there: a glide just begun has barely moved it yet.
			takeOver(w);
			// Instant: a study may ask for smooth scrolling (`scroll-behavior: smooth`), which would glide
			// instead of jumping and be cut short by the settling retries.
			// The top and the bottom exactly (a restart plays from the top, End is the end); elsewhere a few
			// pixels off is where it was put.
			if (Math.abs(w.scrollY - y) > (y === 0 || y === max ? 0 : 8) || (want && elAt(w.scrollY) !== want))
				w.scrollTo({ top: y, left: 0, behavior: 'instant' });
		};
		go();
		if (settle) {
			followMuteUntil = performance.now() + 1500;
			retries = [300, 900].map((ms) => setTimeout(go, ms));
		}
		timers.push(
			setTimeout(
				() => {
					shown = true;
					// A play asked for while the page was being placed.
					if (pendingPlay && pendingN === nav.n) {
						pendingPlay = false;
						play();
					}
				},
				settle ? 900 : 0
			)
		);
	}

	// Explicit moves (open, ← →, a jump from the list or a pin).
	let pendingPlay = false;
	let pendingStart = false;
	// The move a queued play or restart was asked at: a newer one (← →, a jump) drops it.
	let pendingN = 0;
	/** The last element picked or position scrubbed on the bar while the page loads (`at` in the units
	 * of the bar then, `phone` its layout): the page opens there instead of where the move asked (a
	 * pin, the top for "전체 재생"), and without the move's own autoplay. `resume`: no pick but the
	 * position the bar showed, kept for a play that brings the study back (`comeBack`), so the element
	 * the panel shows stays. */
	let picked: { n: number; el?: BoardEl; at?: number; phone?: boolean; resume?: boolean } | null = null;
	/** Where an element opens (picked on the bar or anywhere else): its position, or, when that reads as
	 * a neighbour (the element's cell is elsewhere on the bar), the nearest point inside its cell, so the
	 * bar marks the element opened. A background element (a chip) has no cell: its own position. */
	function pickPos(f: Flow, e: BoardEl) {
		const at = f.at.get(e.id) ?? e.at;
		const c = f.cells.find((x) => x.el?.id === e.id);
		if (!c || currentAt(f, at)?.id === e.id) return at;
		const inset = Math.min(0.01, (c.end - c.start) / 4);
		return Math.min(c.end - inset, Math.max(c.start + inset, at));
	}
	/** Where the page opens, in the units of layout `ph`: the top for a restart, else the last pick or
	 * scrub on the bar, else the move's position (a pin's comes in desktop units, `parsePin`; a scrub's in
	 * the bar's layout then; both are carried to the layout asked for), else the element's. */
	function openPos(ph: boolean, start: boolean, pick: typeof picked, at: number | undefined, e: BoardEl) {
		if (start) return 0;
		if (pick?.el) return pickPos(flowOf(study, ph), pick.el);
		if (pick?.at != null) return ph === pick.phone ? pick.at : carryPos(study, pick.at, !!pick.phone);
		if (at != null) return ph ? carryPos(study, at, false) : at;
		return pickPos(flowOf(study, ph), e);
	}
	/** The last opening shown (`showOpen`), worked out again when the layout switches before it is shown. */
	let opening: Parameters<typeof showOpen> | null = null;
	/** The playhead at where the page opens (in the layout of the frame's size), and following's reading
	 * there: a background element reads as the cell under it, and a later scroll within that cell is no
	 * move away from it. Not read from the page: one still settling (hidden) may not reach it yet, and a
	 * step from the keys meanwhile starts from where it opens. */
	function showOpen(start: boolean, pick: typeof picked, at: number | undefined, e: BoardEl) {
		opening = [start, pick, at, e];
		const w = win();
		if (w) phone = phoneLayout(study, w);
		pos = openPos(phone, start, pick, at, e);
		readId = currentAt(flow, pos)?.id ?? e.id;
	}
	/** Bumped by a move on the bar while the loaded page is still being placed (hidden): the page is
	 * placed again from that move, as one made while it loaded. */
	let replace = $state(0);
	/** The move the open effect last ran for. */
	let ranN = 0;
	$effect(() => {
		const n = nav.n;
		const isReady = ready;
		const isOn = live;
		// A new frame (each page has its own) gives the layout to show while its page loads.
		void frame;
		void replace;
		// The element itself is read untracked: when it changes because the scroll moved on
		// (following), the study must not be moved back.
		untrack(() => {
			// A move, still images or a page still loading: nothing goes on playing or waits to start,
			// and a queued play or restart outlives neither a newer move nor still images.
			stop();
			clearTimeout(unmute);
			if (pendingN !== n || !isOn) {
				pendingPlay = false;
				pendingStart = false;
			}
			if (picked && (picked.n !== n || !isOn)) picked = null;
			// A new move: what the panel turned down before is no reason to ask again (it is still asked
			// when the page reads it next). The page loading or placed for the same move keeps it.
			if (n !== ranN) {
				ranN = n;
				declinedId = '';
			}
			if (!isReady) {
				// The page that loads is measured at its top: no following until it has been placed, and
				// it stays hidden until then (a placement of the page before must not show it early).
				followMuteUntil = Infinity;
				[...timers, ...retries].forEach(clearTimeout);
				timers = [];
				retries = [];
				cancelAnimationFrame(raf);
				raf = 0;
				shown = false;
				// The playhead shows where the page will open, so a step from the keys starts there (not from
				// a scrub a newer move has dropped), and the bar marks the element the panel shows. The
				// layout comes from the frame's size, which the page loading in it does not change.
				showOpen(pendingStart, picked, picked ? undefined : nav.at, picked?.el ?? el);
				currentId = el.id;
				return;
			}
			// A link the study is still following gives way to the move; one that took the frame elsewhere
			// already: the study is loaded again, then placed.
			stay();
			if (!win()) return reload();
			const start = pendingStart;
			const pick = picked;
			picked = null;
			const at = pick ? undefined : nav.at;
			const e = pick?.el ?? el;
			// Worked out for the layout on screen at each try.
			moveTo((ph) => openPos(ph, start, pick, at, e), true);
			// The panel's element (an element picked while loading that the panel turned down only moved the page).
			currentId = el.id;
			showOpen(start, pick, at, e);
			// Following is off while the page settles. Once placed (the last settling try and the reveal
			// are at 900 ms): opened at a position (a pin, a scrub, the top for a restart), the element read
			// there is told, as it is not always the one opened. Once following is on again: the element
			// read then is told if the page has moved on since it was placed (a scroll meanwhile). Neither
			// is a choice made now: a note begun meanwhile keeps the panel where it is. Each reads the page
			// for itself, so a scroll read still queued is told as following tells it.
			const atPos = at != null || (pick?.at != null && !pick.el && !pick.resume) || start;
			unmute = setTimeout(() => {
				if (!ready) return;
				const placed = read();
				if (atPos && placed && placed !== currentId) report(placed);
				unmute = setTimeout(() => {
					if (!ready) return;
					const id = read();
					// Also an element the panel turned down meanwhile (filtered out then, maybe not now).
					if (id && id !== currentId && (atPos || id !== placed || id === declinedId)) report(id);
				}, 700);
			}, 900);
			// A play the person asked for always starts; an automatic one (opening "전체 재생")
			// waits for the play button when the system asks for reduced motion.
			if (pendingPlay || (!pick && nav.play && !reduced)) playLater(1200);
			pendingPlay = false;
			pendingStart = false;
		});
	});

	function attach() {
		const w = win();
		if (!w) return;
		try {
			// The study's links to its site's other pages load as the browser loads a page (SvelteKit's
			// `data-sveltekit-reload`), not by the study's own router, whose loading the board cannot stop: a
			// move on the bar meanwhile keeps the study (`stay`). Links to places on the page are as before.
			w.document.body?.setAttribute('data-sveltekit-reload', '');
			w.addEventListener('scroll', onScroll, { passive: true });
			// A new size can switch the study between its layouts (phone or desktop positions).
			w.addEventListener('resize', onScroll, { passive: true });
			// The person scrolling, pressing or using keys in the study stops playback, and a move still settling
			// gives way to them (its retries would pull the page back, and its quiet time would keep the
			// element they scroll to from the panel).
			const userStop = () => {
				retries.forEach(clearTimeout);
				retries = [];
				// From here the page is where the person puts it: following is on.
				followMuteUntil = 0;
				if (playing || playTimer) stop();
			};
			w.addEventListener('wheel', userStop, { passive: true });
			w.addEventListener('touchmove', userStop, { passive: true });
			// Also a press in the study (one of its own links scrolls it).
			w.addEventListener('pointerdown', userStop, { passive: true });
			// A press begun on the board (a verdict) and released over the study ends in the study: the
			// board's window does not hear it, so it is told, as a press that did not land.
			const pressEnded = () => window.dispatchEvent(new PointerEvent('pointercancel'));
			w.addEventListener('pointerup', pressEnded, { passive: true });
			w.addEventListener('pointercancel', pressEnded, { passive: true });
			w.addEventListener('keydown', (e) => {
				if (e.key === 'Escape') onescape?.();
				else userStop();
			});
			// A link the study follows out of its page: until its page has loaded, a move on the bar keeps the
			// study (`stay`). After the page's own handling of the click (its router may take it).
			w.addEventListener('click', (e) => {
				if (leavesBy(w, e)) leaving = loaded;
			});
			// And the browser's Back or Forward in the study, which puts its page back where it was.
			w.addEventListener('popstate', userStop);
			// And the keyboard's focus arriving in the study (Shift+Tab from the bar): the browser scrolls to
			// what takes it, which playback would carry away again.
			w.addEventListener('focusin', (e) => {
				if ((e.target as Element | null)?.matches?.(':focus-visible')) userStop();
			});
		} catch {
			// Another origin: no position to follow.
		}
	}

	// Playback: a steady scroll from here to the end; about 4 s per screen at 1×.
	let playRaf = 0;
	let y = 0;
	let last = 0;
	function play() {
		const w = win();
		// Not loaded yet: played once it has (the open move then starts it). Loaded but still being
		// placed (hidden): played once it is shown.
		if (!w || !ready || !shown) {
			pendingPlay = true;
			pendingN = nav.n;
			// Played on from where the bar shows.
			comeBack(pos);
			onlive(true);
			return;
		}
		stop();
		stay();
		// A move still settling would pull playback back (also after a pause): playback takes over,
		// and following is on from here.
		retries.forEach(clearTimeout);
		retries = [];
		followMuteUntil = 0;
		playing = true;
		takeOver(w);
		y = w.scrollY;
		last = performance.now();
		const step = (t: number) => {
			if (!playing) return;
			const ww = win();
			if (!ww) return stop();
			const dt = t - last;
			last = t;
			const ih = ww.innerHeight;
			const end = ww.document.documentElement.scrollHeight - ih;
			y = Math.min(end, y + (dt * ih * speed) / 4000);
			// Within a pixel of the end: the end itself (the page's very bottom), and playback stops there.
			if (y >= end - 1) y = end;
			// Instant: under `scroll-behavior: smooth` each frame's call would restart a glide and the
			// page would not move (Chromium).
			ww.scrollTo({ top: y, left: 0, behavior: 'instant' });
			if (y >= end) return stop();
			playRaf = requestAnimationFrame(step);
		};
		playRaf = requestAnimationFrame(step);
	}
	function stop() {
		playing = false;
		cancelAnimationFrame(playRaf);
		// A play still waiting to start (after opening or restarting) gives way to whatever came next.
		clearTimeout(playTimer);
		playTimer = undefined;
	}
	let playTimer: ReturnType<typeof setTimeout> | undefined;
	function playLater(ms: number) {
		clearTimeout(playTimer);
		playTimer = setTimeout(() => {
			playTimer = undefined;
			// Switched to still images meanwhile: no live study to play (and no turning it back on).
			if (live) play();
		}, ms);
	}
	function togglePlay() {
		if (!live) {
			pendingPlay = true;
			pendingN = nav.n;
			onlive(true);
			return;
		}
		if (playing) stop();
		else play();
	}
	function restart() {
		stop();
		comeBack();
		// Still images, the study still loading, or loaded but still being placed (hidden, it may still
		// grow): from the top and playing once it is placed.
		if (!ready || !shown) {
			pendingPlay = true;
			pendingStart = true;
			pendingN = nav.n;
			// Newer than a pick on the bar (the page opens at the top).
			picked = null;
			pos = 0;
			choose(0);
			if (!live) onlive(true);
			else if (ready) replace++;
			return;
		}
		// Newer than a play asked for while the page was being placed: the restart's own play starts it.
		dropQueued();
		moveTo(0, false);
		followNow();
		playLater(300);
	}
	/** After a move the person made on the bar: the page is where they put it, so following (off while
	 * an open move settles) is on again, and the element read there is told as their choice, also when
	 * the reading itself did not change: the element chosen before (one opened, a background element)
	 * may not be the one the page shows now. */
	function followNow() {
		followMuteUntil = 0;
		sync();
		if (readId) tell(readId, true);
	}
	/** A move on the bar before the page is on screen (loading, still images): the element at the
	 * position is chosen now, so a verdict given meanwhile is for it (and a step to the next element
	 * starts from it). */
	function choose(p: number) {
		const id = currentAt(flow, p)?.id;
		if (!id) return;
		readId = id;
		tell(id, true);
	}
	// A move on the bar is newer than a queued play or restart.
	function dropQueued() {
		pendingPlay = false;
		pendingStart = false;
	}
	// Not on screen yet (loading, still images): kept for the page's first placement, the playhead
	// showing it, and its element chosen now. On screen: the element read there is told at once; an
	// open's later reports stay, reading the page again (a report the viewer passed over, a page that grew).
	function seek(p: number) {
		stop();
		dropQueued();
		const back = comeBack();
		// Loaded but still being placed (hidden) counts as loading: the page may still grow, so it is
		// placed again from here as it settles.
		if (!ready || !shown) {
			// The same position again (a held End or Home): it is being placed there already, and placing it
			// again would keep it hidden longer.
			const same = (k: typeof picked) => !!k && !k.el && !k.resume && k.n === nav.n && k.at === p && k.phone === phone && pos === p;
			// (Loaded, the placement has taken the pick: its opening is the one being placed.)
			// Its element is chosen again all the same: the panel may take it now (a filter changed since).
			if (!back && (same(picked) || (ready && !picked && opening && !opening[0] && same(opening[1])))) return void choose(p);
			picked = { n: nav.n, at: p, phone };
			// Shown on the bar, so the next step from the keys starts there.
			pos = p;
			choose(p);
			if (!live) onlive(true);
			else if (ready) replace++;
			return;
		}
		moveTo(p, false);
		followNow();
	}
	// An element picked is what the person chose: newer than a pin's delayed report.
	function band(e: BoardEl) {
		stop();
		dropQueued();
		comeBack();
		clearTimeout(unmute);
		const to = pickPos(flow, e);
		if (!ready || !shown) {
			picked = { n: nav.n, el: e };
			pos = to;
			if (!live) onlive(true);
			else if (ready) replace++;
		} else {
			moveTo(to, false);
			followMuteUntil = 0;
		}
		// What the page will read there: a background element (a chip) reads as the cell under it, which
		// following must not take for a move away from the element picked.
		readId = currentAt(flow, to)?.id ?? e.id;
		tell(e.id, true);
	}
	function pin() {
		if (!isLive) return;
		// Another page (a link in the study): not this study's point.
		if (ledAway()) return void (away = true);
		// (Only read: a scroll read still queued tells the element there.)
		read();
		onpin(moment);
	}

	let startX = 0;
	let startY = 0;
	function sDown(e: PointerEvent) {
		startX = e.clientX;
		startY = e.clientY;
	}
	function sUp(e: PointerEvent) {
		const dx = e.clientX - startX;
		const dy = e.clientY - startY;
		if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) onswipe?.(dx < 0 ? 1 : -1);
		else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && !live) onlive(true);
	}
	const isLive = $derived(shown && ready);
	/** What the stage shows now, said in the flow bar so nothing sits over the study's own corner. */
	const status = $derived(!live ? '정지 화면' : isLive ? (playing ? '재생 중' : '실시간') : '불러오는 중');
	$effect(() => {
		// A link in the study can take the frame to another page with neither a load nor a scroll (the
		// site's own routing): looked at now and then while the study is on screen.
		if (!isLive) return;
		const t = setInterval(() => (away = ledAway()), 500);
		return () => clearInterval(t);
	});
	$effect(() => {
		// A new study starts hidden (and not followed) until its first placement.
		void src;
		shown = false;
		followMuteUntil = Infinity;
	});
</script>

<svelte:window
	onclickcapture={retryLater}
	onpointerupcapture={retryLater}
	onpointercancelcapture={retryLater}
	onkeyupcapture={retryLater}
	onfocusoutcapture={retryLater}
	onchangecapture={retryLater}
	onblur={retryLater}
	onfocus={retryLater}
/>

<div class="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_auto]">
	<div class="relative min-h-0 overflow-hidden bg-[#0d0e10]" data-live={isLive || undefined} data-stage>
		<button
			type="button"
			class="absolute inset-0 block size-full cursor-default touch-pan-y"
			onpointerdown={sDown}
			onpointerup={sUp}
			aria-label={live ? '정지 화면' : '정지 화면 — 누르면 시안을 띄웁니다'}
		>
			{#if mounted}<img src={thumbOf(el, ROOT)} alt="" draggable="false" class="size-full object-contain" />{/if}
		</button>
		{#if live && mounted}
			<!-- Until it is on screen, out of reach (inert): a press or a key in it would be the person's own
			     input, which stops the playback a restart has asked for. -->
			{#key src}<iframe
				bind:this={frame}
				{src}
				title="{el.handle} 시안"
				inert={!isLive}
				class={isLive ? 'absolute inset-0 size-full border-0 opacity-100 transition-opacity' : 'pointer-events-none absolute inset-0 size-full border-0 opacity-0'}
				onload={(e) => {
					const f = e.currentTarget as HTMLIFrameElement;
					// The study's own page (a later load in the same frame is a link it followed).
					if (loaded?.frame !== f) {
						try {
							home = f.contentWindow?.location.pathname ?? '';
						} catch {
							home = '';
						}
					}
					loaded = { frame: f, src };
					attach();
					measure();
				}}
			></iframe>{/key}
		{/if}
	</div>
	<FlowBar
		{flow}
		{pos}
		{currentId}
		{playing}
		{speed}
		{inBasket}
		{status}
		onseek={seek}
		onband={band}
		onplay={togglePlay}
		onrestart={restart}
		onspeed={() => (speed = speed === 1 ? 2 : 1)}
		onpin={pin}
		canPin={isLive && !away}
		moment={placeNamed(study, place)}
		{onbasket}
	/>
</div>
