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
	import { carryPos, currentAt, flowOf, fromRef, phoneLayout, pinId, pinsInDesktopUnits, toRef } from './flow.js';

	type Props = {
		/** The element shown in the panel (the still image is its thumbnail). */
		el: BoardEl;
		/** Change `n` to move the study: to `at` if given, else to the element's position. */
		nav: { n: number; at?: number; play?: boolean };
		live: boolean;
		inBasket: boolean;
		onlive: (v: boolean) => void;
		/** The element under the scroll position changed (not after an explicit move settles), or the
		 * person chose one on the bar or with a pin (`chosen`: the panel takes it even while a note has
		 * the focus; a press on the bar comes before the note loses it). Says whether the panel now
		 * shows it (it may be filtered out of the list being judged). */
		oncurrent: (id: string, chosen?: boolean) => boolean;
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
			cancelAnimationFrame(raf);
			stop();
			[...timers, ...retries].forEach(clearTimeout);
		};
	});

	const study = $derived(el.study);
	const src = $derived(`${ROOT}${study}/`);
	let frame: HTMLIFrameElement | undefined = $state();
	let loaded = $state('');
	let loadedFrame = $state<HTMLIFrameElement>();
	let shown = $state(false);
	/** Position now, in reference units. */
	let pos = $state(0);
	let phone = $state(false);
	let playing = $state(false);
	let speed = $state<1 | 2>(1);
	let currentId = $state('');
	const flow = $derived(flowOf(study, phone));
	const frameReady = $derived(live && !!frame && frame === loadedFrame && loaded === src);

	const win = () => frame?.contentWindow ?? null;
	// No following until the study has been placed at the element it was opened at.
	let followMuteUntil = Infinity;
	let raf = 0;
	function measure() {
		const w = win();
		if (!w) return;
		const ih = w.innerHeight || 1;
		phone = phoneLayout(study, w);
		// The page's own scroll length, in its screen heights.
		const pageLen = Math.max(0, (w.document.documentElement.scrollHeight - ih) / ih);
		pos = toRef(w.scrollY / ih, pageLen, flow.length);
		const cur = currentAt(flow, pos);
		// The bar marks what the panel shows; the playhead shows where the page is. An element filtered
		// out of the list being judged, or a scroll while a note is written, moves only the playhead.
		if (cur && cur.id !== currentId && performance.now() > followMuteUntil && oncurrent(cur.id)) currentId = cur.id;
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
			return want;
		};
		const destination = go();
		if (settle) {
			followMuteUntil = performance.now() + 1500;
			retries = [300, 900].map((ms) => setTimeout(go, ms));
		}
		timers.push(setTimeout(() => (shown = true), settle ? 900 : 0));
		return destination;
	}

	// Explicit moves (open, ← →, a jump from the list or a pin).
	/** A play request belongs to the explicit navigation that opened this frame. */
	let pendingPlay: { study: string; n: number; restart: boolean } | undefined;
	/** A flow-bar move made before this frame was ready, in the layout shown on the bar. */
	let pendingMove: { study: string; n: number; band?: boolean; at: (phone: boolean) => number } | undefined;
	$effect(() => {
		const n = nav.n;
		if (!live) {
			pendingPlay = undefined;
			pendingMove = undefined;
			return;
		}
		if (!frameReady) return;
		// The element itself is read untracked: when it changes because the scroll moved on
		// (following), the study must not be moved back.
		untrack(() => {
			stop();
			const playback = pendingPlay?.study === study && pendingPlay.n === n ? pendingPlay : undefined;
			const at = nav.at;
			const e = el;
			const move = pendingMove?.study === study && pendingMove.n === n ? pendingMove : undefined;
			pendingMove = undefined;
			// Worked out for the layout on screen at each try. A pin's position comes in desktop units
			// (`parsePin`) and is carried to that layout.
			const destination = moveTo((ph) => {
				if (move) return move.at(ph);
				if (playback?.restart) return 0;
				if (at != null) return ph ? carryPos(study, at, false) : at;
				return ph ? (e.phoneAt ?? e.at) : e.at;
			}, true);
			currentId = e.id;
			// A pin or a bar seek names a position. Use the same layout and boundary as the scroll.
			if (destination && (move ? !move.band : at != null && !nav.play && !playback) && oncurrent(destination, true)) currentId = destination;
			// A play the person asked for always starts; an automatic one (opening "전체 재생")
			// waits for the play button when the system asks for reduced motion.
			if (playback || (nav.play && !reduced && !move)) playLater(1200);
			pendingPlay = undefined;
		});
		return () => {
			stop();
			[...timers, ...retries].forEach(clearTimeout);
		};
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
	let playTimer: ReturnType<typeof setTimeout> | undefined;
	let y = 0;
	let last = 0;
	function play() {
		const w = win();
		if (!w) {
			if (pendingPlay?.study !== study || pendingPlay.n !== nav.n) {
				pendingPlay = { study, n: nav.n, restart: false };
			}
			onlive(true);
			return;
		}
		stop();
		// A move still settling would pull playback back (also after a pause): playback takes over.
		retries.forEach(clearTimeout);
		retries = [];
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
	/** Cancel active playback and any start waiting for the frame to settle. */
	function stop() {
		playing = false;
		cancelAnimationFrame(playRaf);
		// A play still waiting to start (after opening or restarting) gives way to whatever came next.
		clearTimeout(playTimer);
		playTimer = undefined;
	}
	function playLater(ms: number) {
		clearTimeout(playTimer);
		playTimer = setTimeout(() => {
			playTimer = undefined;
			// Switched to still images meanwhile: no live study to play (and no turning it back on).
			if (live) play();
		}, ms);
	}
	function togglePlay() {
		if (!frameReady) {
			if (pendingPlay?.study !== study || pendingPlay.n !== nav.n) {
				pendingPlay = { study, n: nav.n, restart: false };
			}
			onlive(true);
			return;
		}
		if (playing) stop();
		else play();
	}
	/** Restart at the top once the current document is ready, superseding an earlier seek. */
	function restart() {
		stop();
		if (!frameReady) {
			pendingMove = undefined;
			pendingPlay = { study, n: nav.n, restart: true };
			onlive(true);
			return;
		}
		moveTo(0, false);
		playLater(300);
	}
	/** Seek in the layout of the flow bar that received the input, including from a still. */
	function seek(p: number) {
		stop();
		if (!frameReady) {
			const fromPhone = phone;
			pendingPlay = undefined;
			pendingMove = { study, n: nav.n, at: (ph) => ph === fromPhone ? p : carryPos(study, p, fromPhone) };
			// As with a band: the element the bar now marks is the one a verdict given while the study
			// loads is for. Placing the frame reports it again, in the layout it then has.
			const marked = currentAt(flow, p)?.id;
			// With no frame, the bar marks what the panel shows (an element filtered out of the list stays unmarked).
			if (marked && oncurrent(marked, true)) currentId = marked;
			return onlive(true);
		}
		followMuteUntil = 0;
		const destination = moveTo(p, false);
		// Reported now, so a verdict given before the scroll lands is for this element (the page may not
		// scroll at all: Home at its top).
		if (destination && oncurrent(destination, true)) currentId = destination;
	}
	/** Select a band now and place the frame at that element once its document is ready. */
	function band(e: BoardEl) {
		stop();
		if (!frameReady) {
			pendingPlay = undefined;
			pendingMove = { study, n: nav.n, band: true, at: (ph) => ph ? (e.phoneAt ?? e.at) : e.at };
			onlive(true);
		} else moveTo(flow.at.get(e.id) ?? e.at, false);
		if (oncurrent(e.id, true)) currentId = e.id;
	}
	function pin() {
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
	const isLive = $derived(frameReady && shown);
	/** What the stage shows now, said in the flow bar so nothing sits over the study's own corner. */
	const status = $derived(!live ? '정지 화면' : isLive ? (playing ? '재생 중' : '실시간') : '불러오는 중');
	/** A new frame (another study, or the same one again after still images) opens at its top: it stays
	 * hidden, and its scroll is not followed, until it is placed at the selected element. */
	function frameAttached(node: HTMLIFrameElement) {
		shown = false;
		followMuteUntil = Infinity;
		return () => {
			if (loadedFrame === node) loadedFrame = undefined;
		};
	}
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
			{#key src}
				<iframe
					bind:this={frame}
					{@attach frameAttached}
					{src}
					title="{el.handle} 시안"
					class={isLive ? 'absolute inset-0 size-full border-0 opacity-100 transition-opacity' : 'pointer-events-none absolute inset-0 size-full border-0 opacity-0'}
					onload={(e) => {
						if (e.currentTarget !== frame) return;
						loadedFrame = frame;
						loaded = src;
						attach();
						measure();
					}}
				></iframe>
			{/key}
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
		{onbasket}
	/>
</div>
