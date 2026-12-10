<script lang="ts">
	// Board v6 (from v5): the live study (same-origin iframe) with the flow bar under it. It
	// reports the study's scroll position: the element under the position
	// becomes "current" (`oncurrent`), and only an explicit move (`nav.n` changes) scrolls the
	// study to an element. It can also play the whole study (scroll by itself at a steady speed).
	// Positions given to and reported from here are in reference units (flow.ts): the page's own
	// scroll is converted with its measured length, so a position means the same scene at any size.
	import { onMount, untrack } from 'svelte';
	import { thumbOf, type BoardEl } from '../board/studies.js';
	import { ROOT } from '../board-v2/model.js';
	import FlowBar from './FlowBar.svelte';
	import { carryPos, currentAt, flowOf, fromRef, phoneLayout, pinId, pinsInDesktopUnits, toRef, type Flow } from './flow.js';

	type Props = {
		/** The element shown in the panel (the still image is its thumbnail). */
		el: BoardEl;
		/** Change `n` to move the study: to `at` if given, else to the element's position. */
		nav: { n: number; at?: number; play?: boolean };
		live: boolean;
		inBasket: boolean;
		onlive: (v: boolean) => void;
		/** The element under the scroll position changed (not after an explicit move settles). */
		oncurrent: (id: string) => void;
		onpin: (target: string) => void;
		onbasket: () => void;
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

	const win = () => frame?.contentWindow ?? null;
	// No following until the study has been placed at the element it was opened at.
	let followMuteUntil = Infinity;
	let unmute: ReturnType<typeof setTimeout> | undefined;
	let raf = 0;
	function measure() {
		const w = win();
		// A page still loading is at its top (and a scroll read queued for the page before would read
		// the new one): the bar keeps showing where the page will open.
		if (!w || !ready) return;
		const ih = w.innerHeight || 1;
		phone = phoneLayout(study, w);
		// The page's own scroll length, in its screen heights.
		const pageLen = Math.max(0, (w.document.documentElement.scrollHeight - ih) / ih);
		pos = toRef(w.scrollY / ih, pageLen, flow.length);
		const cur = currentAt(flow, pos);
		if (cur && cur.id !== currentId) {
			currentId = cur.id;
			if (performance.now() > followMuteUntil) oncurrent(cur.id);
		}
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
		const w = win();
		if (!w) return;
		const go = () => {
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
			// Instant: a study may ask for smooth scrolling (`scroll-behavior: smooth`), which would glide
			// instead of jumping and be cut short by the settling retries.
			if (Math.abs(w.scrollY - y) > 8 || (want && elAt(w.scrollY) !== want))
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
	 * pin, the top for "전체 재생"), and without the move's own autoplay. */
	let picked: { n: number; el?: BoardEl; at?: number; phone?: boolean } | null = null;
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
	$effect(() => {
		const n = nav.n;
		const isReady = ready;
		const isOn = live;
		// A new frame (each page has its own) gives the layout to show while its page loads.
		void frame;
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
				// The bar shows where the page will open and what it reads there, so a step from the keys
				// starts there (not from a scrub a newer move has dropped). The layout comes from the
				// frame's size, which the page loading in it does not change.
				const w = win();
				if (w) phone = phoneLayout(study, w);
				const e = picked?.el ?? el;
				pos = openPos(phone, pendingStart, picked, picked ? undefined : nav.at, e);
				currentId = currentAt(flow, pos)?.id ?? e.id;
				return;
			}
			const start = pendingStart;
			const pick = picked;
			picked = null;
			const at = pick ? undefined : nav.at;
			const e = pick?.el ?? el;
			// Worked out for the layout on screen at each try.
			moveTo((ph) => openPos(ph, start, pick, at, e), true);
			currentId = e.id;
			// The bar's current as read where the page now is (following is off): a background element
			// reads as the cell under it, and a later scroll within that cell is no move away from it.
			measure();
			// Following is off while the page settles. Once placed (the last settling try and the reveal
			// are at 900 ms): opened at a position (a pin, a scrub, the top for a restart), the element read
			// there is told, as it is not always the one opened. Once following is on again: the element
			// read then is told if the page has moved on since it was placed (a scroll meanwhile).
			const atPos = at != null || (pick?.at != null && !pick.el) || start;
			unmute = setTimeout(() => {
				if (!ready) return;
				measure();
				const placed = currentId;
				if (atPos && currentId !== el.id) oncurrent(currentId);
				unmute = setTimeout(() => {
					if (!ready) return;
					measure();
					if (currentId !== el.id && (atPos || currentId !== placed)) oncurrent(currentId);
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
			w.addEventListener('scroll', onScroll, { passive: true });
			// A new size can switch the study between its layouts (phone or desktop positions).
			w.addEventListener('resize', onScroll, { passive: true });
			// The person scrolling or pressing keys in the study stops playback.
			const userStop = () => (playing || playTimer) && stop();
			w.addEventListener('wheel', userStop, { passive: true });
			w.addEventListener('touchmove', userStop, { passive: true });
			w.addEventListener('keydown', (e) => {
				if (e.key === 'Escape') onescape?.();
				else userStop();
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
			onlive(true);
			return;
		}
		stop();
		// A move still settling would pull playback back (also after a pause): playback takes over,
		// and following is on from here.
		retries.forEach(clearTimeout);
		retries = [];
		followMuteUntil = 0;
		playing = true;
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
			// Instant: under `scroll-behavior: smooth` each frame's call would restart a glide and the
			// page would not move (Chromium).
			ww.scrollTo({ top: y, left: 0, behavior: 'instant' });
			if (y >= end - 1) return stop();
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
		// Still images, or the study still loading: from the top and playing once it has loaded.
		if (!ready) {
			pendingPlay = true;
			pendingStart = true;
			pendingN = nav.n;
			pos = 0;
			currentId = currentAt(flow, 0)?.id ?? currentId;
			onlive(true);
			return;
		}
		// Newer than a play asked for while the page was being placed: the restart's own play starts it.
		dropQueued();
		moveTo(0, false);
		followNow();
		playLater(300);
	}
	/** After a move the person made on the bar: the page is where they put it, so following (off while
	 * an open move settles) is on again, and the element read there is told, also when the reading
	 * itself did not change: the element chosen before (one opened, a background element) may not be
	 * the one the page shows now. */
	function followNow() {
		followMuteUntil = 0;
		measure();
		if (currentId && currentId !== el.id) oncurrent(currentId);
	}
	// A move on the bar is newer than a queued play or restart.
	function dropQueued() {
		pendingPlay = false;
		pendingStart = false;
	}
	// Not on screen yet (loading, still images): kept for the page's first placement, the bar showing
	// it. On screen: the element read there is told at once; an open's later reports stay, reading the
	// page again (a report the viewer passed over, a page that grew).
	function seek(p: number) {
		stop();
		dropQueued();
		if (!ready) {
			picked = { n: nav.n, at: p, phone };
			// Shown on the bar, so the next step from the keys starts there.
			pos = p;
			currentId = currentAt(flow, p)?.id ?? currentId;
			if (!live) onlive(true);
			return;
		}
		moveTo(p, false);
		followNow();
	}
	// An element picked is what the person chose: newer than a pin's delayed report.
	function band(e: BoardEl) {
		stop();
		dropQueued();
		clearTimeout(unmute);
		const to = pickPos(flow, e);
		if (!ready) {
			picked = { n: nav.n, el: e };
			pos = to;
			if (!live) onlive(true);
		} else {
			moveTo(to, false);
			followMuteUntil = 0;
		}
		// What the bar will read there: a background element (a chip) reads as the cell under it, which
		// following must not take for a move away from the element picked.
		currentId = currentAt(flow, to)?.id ?? e.id;
		oncurrent(e.id);
	}
	function pin() {
		if (!isLive) return;
		// A pin is in reference units too, so it points at the same scene from any screen size.
		measure();
		const desk = phone && pinsInDesktopUnits(study);
		onpin(pinId(study, desk ? carryPos(study, pos, true) : pos, phone && !desk));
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
		// A new study starts hidden (and not followed) until its first placement.
		void src;
		shown = false;
		followMuteUntil = Infinity;
	});
</script>

<div class="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_auto]">
	<div class="relative min-h-0 overflow-hidden bg-[#0d0e10]" data-live={isLive || undefined} data-stage>
		<button
			type="button"
			class="absolute inset-0 block size-full cursor-default touch-pan-y"
			onpointerdown={sDown}
			onpointerup={sUp}
			aria-label={live ? '정지 화면' : '정지 화면 — 누르면 시안을 띄운다'}
		>
			{#if mounted}<img src={thumbOf(el, ROOT)} alt="" draggable="false" class="size-full object-contain" />{/if}
		</button>
		{#if live && mounted}
			{#key src}<iframe
				bind:this={frame}
				{src}
				title="{el.handle} 시안"
				class={isLive ? 'absolute inset-0 size-full border-0 opacity-100 transition-opacity' : 'pointer-events-none absolute inset-0 size-full border-0 opacity-0'}
				onload={(e) => {
					loaded = { frame: e.currentTarget as HTMLIFrameElement, src };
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
		canPin={isLive}
		{onbasket}
	/>
</div>
