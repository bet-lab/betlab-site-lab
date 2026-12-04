// B4 — the running stage. Scroll picks a beat; a beat says which cut is on screen and what each of
// the three leader lines holds. Cuts and line moves are played in time (a cut is a cut, not a
// scrub), so wherever the scroll stops the picture is one whole shot with every line on its object.
// What is bound to scroll continuously is the slow push-in and pan of the plate: the rules stay
// where they are on screen and the leaders stretch to keep hold.
import { LENGTH, TALL_QUERY, beats, cuts, type Mark } from './cuts.js';
import {
	clamp,
	easeIn,
	easeInOut,
	easeOut,
	inPlate,
	leader,
	length,
	lerp,
	pathOf,
	plateRect,
	pointAt,
	project,
	slotGrid,
	type Grid,
	type Pt,
	type Rect,
	type View
} from './geometry.js';

export type Report = { cut: number; exit: boolean; foot: boolean; names: (string | null)[]; ready: boolean };

type Hold = { cut: number; mark: Mark };
type Slot = {
	kind: 'hidden' | 'draw' | 'hop' | 'retract' | 'held';
	from: Hold | Pt | null;
	to: Hold | null;
	t0: number;
	dur: number;
	/** When the tip last landed on an object (for the ring that opens once). */
	landed: number;
	/** Last drawn tip, so an interrupted move can start from where the line is. */
	tip: Pt;
	shown: number;
	key: string;
	name: string | null;
};

const DRAW = 760;
const HOP = 880;
const RETRACT = 420;
const STAGGER = 90;
const CUT_DELAY = 170;
const CUT_FADE = 460;
const RING = 620;
const CUT_PUSH = 0.02;
const CUT_SETTLE = 1300;

const keyOf = (h: Hold | null) => (h ? `${h.cut}:${h.mark.at.u.toFixed(4)}:${h.mark.at.v.toFixed(4)}:${h.mark.name}` : '');
const isHold = (v: Hold | Pt | null): v is Hold => !!v && 'mark' in v;

/** Where to scroll the page for the stage to be at beat position `p` (screens). */
export function scrollTopFor(track: HTMLElement, p: number): number {
	const stage = track.querySelector<HTMLElement>('[data-stage]');
	const range = Math.max(1, track.offsetHeight - (stage?.offsetHeight ?? innerHeight));
	return track.getBoundingClientRect().top + scrollY + (clamp(p, 0, LENGTH) / LENGTH) * range;
}

export function start(track: HTMLElement, report: (r: Report) => void): () => void {
	const stage = track.querySelector<HTMLElement>('[data-stage]')!;
	const exit = track.querySelector<HTMLElement>('[data-exit]');
	const foot = track.querySelector<HTMLElement>('[data-foot]');
	const plates = [...track.querySelectorAll<HTMLElement>('[data-plate]')];
	const videos = [...track.querySelectorAll<HTMLVideoElement>('video')];
	const lines = [...track.querySelectorAll<SVGPathElement>('[data-line]')];
	const unders = [...track.querySelectorAll<SVGPathElement>('[data-under]')];
	const dots = [...track.querySelectorAll<SVGCircleElement>('[data-dot]')];
	const rings = [...track.querySelectorAll<SVGCircleElement>('[data-ring]')];

	const debug = location.search.includes('b4-debug');
	const tallQuery = matchMedia(TALL_QUERY);
	let view: View = { w: 1, h: 1, tall: tallQuery.matches };
	let grid: Grid = slotGrid(view);

	let raf = 0;
	let running = false;
	let onScreen = true;
	let dead = false;
	let last = 0;
	let p = 0; // scroll, in screens
	let smooth = -1; // the same, eased: drives the push-in and pan
	let beat = -1;
	let shownCut = 0; // the cut whose plate is on top
	let wantCut = 0;
	let cutAt = 0; // when the plate swap is due
	const fadeStart: number[] = cuts.map(() => -1e9);
	let dissolveUntil = 0; // plates under a running dissolve stay laid out until then
	const bigW: number[] = cuts.map(() => 1);
	const slots: Slot[] = [0, 1, 2].map(() => ({
		kind: 'hidden',
		from: null,
		to: null,
		t0: 0,
		dur: 0,
		landed: -1e9,
		tip: { x: 0, y: 0 },
		shown: 0,
		key: '',
		name: null
	}));
	const state: Report = { cut: 0, exit: false, foot: false, names: [null, null, null], ready: false };
	const tell = () => report({ ...state, names: [...state.names] });

	// --- video: play the cut on screen, ask once, never nag ------------------------------------
	// A refused play() (autoplay blocked, low-power mode) leaves the sharp still showing, which is
	// the same picture; the next real gesture asks again. Our own pause() rejects a pending play()
	// with AbortError, which is not a refusal.
	// Two different failures, kept apart:
	//  - autoplay refused (NotAllowedError) is about the page, so every clip waits for a gesture;
	//  - a clip that cannot be played (no supported source, a decode or network error) is about that
	//    clip only: its cut stays the still, and the next cut's clip is asked as usual.
	let blocked = false;
	const asking = new WeakSet<HTMLVideoElement>();
	const broken = new WeakSet<HTMLVideoElement>();
	function play(v: HTMLVideoElement | undefined) {
		if (!v || blocked || broken.has(v) || !v.paused || asking.has(v) || document.hidden || !onScreen) return;
		asking.add(v);
		v.play().then(
			() => {
				asking.delete(v);
				v.style.opacity = '1';
			},
			(err: unknown) => {
				asking.delete(v);
				const name = (err as DOMException | null)?.name;
				if (name === 'AbortError') return;
				if (name === 'NotAllowedError') blocked = true;
				else broken.add(v);
			}
		);
	}
	function syncVideos() {
		videos.forEach((v, i) => {
			if (i === wantCut) play(v);
			else if (i !== shownCut && !v.paused) v.pause();
		});
		// have the next cut's clip ready before it is needed
		const next = videos[wantCut + 1];
		if (next && next.preload !== 'auto') {
			next.preload = 'auto';
			next.load();
		}
	}
	const onGesture = () => {
		if (!blocked) return;
		blocked = false;
		play(videos[wantCut]);
	};

	// --- layout ---------------------------------------------------------------------------------
	function measure() {
		const box = stage.getBoundingClientRect();
		view = { w: box.width, h: box.height, tall: tallQuery.matches };
		grid = slotGrid(view);
		stage.style.setProperty('--rule-x', `${grid.x}px`);
		stage.style.setProperty('--rule-y', `${grid.y0}px`);
		stage.style.setProperty('--rule-pitch', `${grid.pitch}px`);
		// Plates are laid out at their largest size and scaled down, never up: no soft pixels.
		plates.forEach((el, i) => {
			const big = plateRect(view, cuts[i], 1);
			bigW[i] = big.w * (1 + CUT_PUSH);
			el.style.width = `${bigW[i]}px`;
			el.style.height = `${big.h * (1 + CUT_PUSH)}px`;
		});
		// When the footer rises inside the last screen, the way on is lifted just clear of it.
		if (exit && foot) {
			const room = parseFloat(getComputedStyle(exit).bottom) || 0;
			const gap = view.tall ? 26 : 30;
			stage.style.setProperty('--foot-lift', `${Math.max(0, Math.round(foot.offsetHeight + gap - room))}px`);
		}
	}

	const localQ = (i: number, at: number) => {
		const from = cuts[i].from;
		const to = i + 1 < cuts.length ? cuts[i + 1].from : LENGTH;
		return clamp((at - from) / (to - from));
	};

	// Progress is the fraction of the pinned range that has been scrolled, not pixels over the
	// stage's height: the two only agree while the stage is exactly one viewport tall, and the end
	// of the page must be the last beat on every screen (a 320 px-high phone held sideways included).
	function readScroll() {
		const top = track.getBoundingClientRect().top;
		const range = Math.max(1, track.offsetHeight - stage.offsetHeight);
		p = clamp(-top / range) * LENGTH;
	}

	function pickBeat(): number {
		// Going down a beat starts at its mark; going back up it lets go a little earlier, so a
		// scroll resting on a boundary does not flip back and forth.
		let i = beat < 0 ? 0 : beat;
		while (i + 1 < beats.length && p >= beats[i + 1].p) i++;
		while (i > 0 && p < beats[i].p - 0.035) i--;
		return i;
	}

	function retarget(now: number, first: boolean) {
		const b = beats[beat];
		const cutChange = b.cut !== wantCut;
		if (cutChange) {
			wantCut = b.cut;
			cutAt = now + CUT_DELAY;
		}
		let order = 0;
		slots.forEach((s) => {
			const mark = (view.tall ? b.tall : b.marks)[slots.indexOf(s)];
			const to: Hold | null = mark ? { cut: b.cut, mark } : null;
			const key = keyOf(to);
			if (key === s.key) return;
			const delay = (first ? 900 : 0) + order++ * STAGGER;
			const visible = s.kind !== 'hidden' && s.shown > 0.02;
			if (!to) {
				if (visible) {
					s.from = s.kind === 'held' && s.to ? s.to : { ...s.tip };
					s.kind = 'retract';
					s.t0 = now + delay;
					s.dur = RETRACT;
				} else s.kind = 'hidden';
				s.to = null;
			} else if (!visible) {
				s.kind = 'draw';
				s.from = null;
				s.to = to;
				s.t0 = now + delay;
				s.dur = DRAW;
			} else {
				s.from = s.kind === 'held' && s.to ? s.to : { ...s.tip };
				s.kind = 'hop';
				s.to = to;
				s.t0 = now + delay;
				s.dur = HOP;
			}
			s.key = key;
		});
		if (state.exit !== !!b.exit || state.foot !== !!b.foot || state.cut !== b.cut) {
			state.exit = !!b.exit;
			state.foot = !!b.foot;
			state.cut = b.cut;
			tell();
		}
	}

	// The plates are a stack, and a cut never reorders the ones that are showing:
	//  - the plate to go to is turned up to full where it lies in the stack (from whatever
	//    opacity it has now),
	//  - every plate above it is turned down to nothing,
	//  - every plate under it is left alone,
	//  - and only a plate that is not showing at all is first laid on top, clear.
	// So something opaque always lies under a running dissolve (the page colour never shows
	// through), and nothing that is still visible is ever dropped behind another plate or cut
	// off: three cuts on and straight back to the first turns the two in between down together.
	const FADE = `opacity ${CUT_FADE}ms cubic-bezier(0.3, 0, 0.2, 1)`;
	const stack = cuts.map((_, i) => i); // bottom to top
	const restack = () => stack.forEach((i, z) => (plates[i].style.zIndex = String(z)));
	const toTop = (i: number) => {
		stack.splice(stack.indexOf(i), 1);
		stack.push(i);
		restack();
	};
	function swapPlate(now: number) {
		if (wantCut === shownCut) return;
		const el = plates[wantCut];
		const seen = (i: number) => (plates[i].style.visibility === 'hidden' ? 0 : Number(getComputedStyle(plates[i]).opacity));
		const opacity = seen(wantCut);
		// Turning a plate up where it lies only works if something under it is opaque. A plate
		// that has faded out and is waiting to be put away (or, rarely, a part-faded one with
		// nothing solid under it) is laid on top instead: turned up from below while the plate
		// over it is turned down, the two would cross at half and let the page colour through.
		const solidUnder = stack.slice(0, stack.indexOf(wantCut)).some((i) => seen(i) > 0.99);
		if (opacity < 0.02 || (opacity < 0.99 && !solidUnder)) {
			toTop(wantCut);
			el.style.transition = 'none';
			el.style.opacity = String(opacity);
			el.style.visibility = 'visible';
			void el.offsetWidth;
			if (opacity < 0.02) fadeStart[wantCut] = now; // the small push-in belongs to a plate that arrives
		}
		const at = stack.indexOf(wantCut);
		stack.forEach((i, z) => {
			const plate = plates[i];
			if (z < at || plate.style.visibility === 'hidden') return;
			plate.style.transition = FADE;
			plate.style.opacity = z === at ? '1' : '0';
		});
		dissolveUntil = now + CUT_FADE + 80;
		shownCut = wantCut;
		syncVideos();
	}

	const rects: (Rect | null)[] = cuts.map(() => null);
	let clock = 0;
	let rise = 0; // 0..1: the last plate slides up as the footer rises (eased in time)
	function rectOf(i: number): Rect {
		if (rects[i]) return rects[i]!;
		// Only the portrait layout needs the last plate to rise with the footer (there the lifted way
		// on would land on the manhole). On a wide screen the footer is one low row, and rising would
		// only carry the lamp's light up behind the navigation.
		const r = plateRect(view, cuts[i], localQ(i, smooth), view.tall && i === cuts.length - 1 ? rise : 0);
		// a plate that has just cut in arrives a touch large and settles
		const k = 1 + CUT_PUSH * (1 - easeOut(clamp((clock - fadeStart[i]) / CUT_SETTLE)));
		if (k > 1.0001) {
			const cx = view.w / 2;
			const cy = view.h / 2;
			r.x = cx - (cx - r.x) * k;
			r.y = cy - (cy - r.y) * k;
			r.w *= k;
			r.h *= k;
		}
		return (rects[i] = r);
	}
	const where = (h: Hold | Pt): Pt => (isHold(h) ? project(rectOf(h.cut), cuts[h.cut], view.tall, h.mark) : h);

	function frame(now: number) {
		raf = 0;
		if (dead || !running) return;
		clock = now;
		const dt = Math.min(64, now - (last || now));
		last = now;
		readScroll();
		smooth = smooth < 0 ? p : lerp(smooth, p, 1 - Math.exp(-dt / 110));
		if (Math.abs(smooth - p) < 0.0004) smooth = p;
		rise = lerp(rise, state.foot ? 1 : 0, 1 - Math.exp(-dt / 190));
		if (Math.abs(rise - (state.foot ? 1 : 0)) < 0.001) rise = state.foot ? 1 : 0;

		const picked = pickBeat();
		if (picked !== beat) {
			const first = beat < 0;
			beat = picked;
			retarget(now, first && p < 0.05);
			if (first) {
				// arriving mid-page (reload, anchor): no cut to play, show that cut at once
				shownCut = wantCut;
				cutAt = 0;
				plates.forEach((el, i) => {
					el.style.transition = 'none';
					el.style.opacity = i === shownCut ? '1' : '0';
					el.style.visibility = i === shownCut ? 'visible' : 'hidden';
				});
				toTop(shownCut);
				syncVideos();
			}
		}
		if (cutAt && now >= cutAt) {
			cutAt = 0;
			swapPlate(now);
		}

		// plates: only the top one and whatever is still under a running dissolve are laid out
		rects.fill(null);
		plates.forEach((el, i) => {
			const live = i === shownCut || i === wantCut || now < dissolveUntil;
			if (!live) {
				if (el.style.visibility !== 'hidden') {
					el.style.visibility = 'hidden';
					el.style.transition = 'none';
					el.style.opacity = '0';
				}
				return;
			}
			const r = rectOf(i);
			el.style.transform = `translate3d(${r.x}px, ${r.y}px, 0) scale(${r.w / bigW[i]})`;
		});

		// leaders
		let namesChanged = false;
		slots.forEach((s, i) => {
			const start: Pt = { x: grid.x, y: grid.y0 + i * grid.pitch + 0.5 };
			const t = s.dur ? clamp((now - s.t0) / s.dur) : 1;
			let tip: Pt | null = null;
			let shown = 0;
			let name = s.name;
			if (s.kind === 'draw' && s.to) {
				tip = where(s.to);
				shown = easeOut(t);
				if (now >= s.t0) name = s.to.mark.name;
				if (t >= 1) {
					s.kind = 'held';
					s.landed = now;
				}
			} else if (s.kind === 'hop' && s.to && s.from) {
				const a = where(s.from);
				const b = where(s.to);
				const e = easeInOut(t);
				tip = { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) };
				shown = 1;
				// across a cut the old name must not linger over the new shot
				const crossing = isHold(s.from) && s.from.cut !== s.to.cut;
				if (t >= (crossing ? 0.1 : 0.3)) name = s.to.mark.name;
				if (t >= 1) {
					s.kind = 'held';
					s.landed = now;
				}
			} else if (s.kind === 'retract' && s.from) {
				tip = where(s.from);
				shown = 1 - easeIn(t);
				if (t >= 1) {
					s.kind = 'hidden';
					name = null;
				}
			} else if (s.kind === 'held' && s.to) {
				tip = where(s.to);
				shown = 1;
			}
			if (name !== s.name) {
				s.name = name;
				state.names[i] = name;
				namesChanged = true;
			}
			s.shown = shown;
			if (!tip || shown <= 0.001) {
				lines[i].style.opacity = unders[i].style.opacity = dots[i].style.opacity = rings[i].style.opacity = '0';
				return;
			}
			const pts = leader(start, tip, grid.knee);
			const total = length(pts);
			const end = pointAt(pts, total * shown);
			s.tip = shown >= 0.999 ? tip : end;
			const d = pathOf(pts);
			const dash = `${(total * shown).toFixed(1)} ${(total + 8).toFixed(1)}`;
			for (const el of [lines[i], unders[i]]) {
				el.setAttribute('d', d);
				el.style.strokeDasharray = dash;
				el.style.opacity = '1';
			}
			const moving = s.kind === 'hop';
			dots[i].setAttribute('cx', end.x.toFixed(2));
			dots[i].setAttribute('cy', end.y.toFixed(2));
			dots[i].setAttribute('r', moving ? '1.9' : '2.6');
			dots[i].style.opacity = String(clamp(shown * 3));
			const since = (now - s.landed) / RING;
			if (s.kind === 'held' && since < 1) {
				const e = easeOut(clamp(since));
				rings[i].setAttribute('cx', end.x.toFixed(2));
				rings[i].setAttribute('cy', end.y.toFixed(2));
				rings[i].setAttribute('r', lerp(3, 13, e).toFixed(2));
				rings[i].style.opacity = ((1 - e) * 0.85).toFixed(3);
			} else rings[i].style.opacity = '0';
		});
		if (namesChanged) tell();
		if (debug) {
			// `?b4-debug`: what each line holds, as fractions of the plate on screen (for the checks)
			(window as unknown as { __b4: unknown }).__b4 = {
				p,
				cut: shownCut,
				tall: view.tall,
				slots: slots.map((s) =>
					s.kind === 'held' && s.to
						? { cut: s.to.cut, name: s.to.mark.name, ...inPlate(s.to.mark.at, cuts[s.to.cut], view.tall) }
						: null
				)
			};
		}
		if (!state.ready) {
			state.ready = true;
			tell();
		}
		raf = requestAnimationFrame(frame);
	}

	function run() {
		const should = onScreen && !document.hidden;
		if (should === running) return;
		running = should;
		if (running) {
			last = 0;
			syncVideos();
			if (!raf) raf = requestAnimationFrame(frame);
		} else {
			cancelAnimationFrame(raf);
			raf = 0;
			for (const v of videos) if (!v.paused) v.pause();
		}
	}

	const onResize = () => {
		const wasTall = view.tall;
		measure();
		smooth = -1;
		// the other layout holds different things in a different order: start its beat afresh
		if (wasTall !== view.tall) beat = -1;
	};
	const io = new IntersectionObserver((entries) => {
		onScreen = entries[entries.length - 1].isIntersecting;
		run();
	});
	io.observe(stage);
	const ro = new ResizeObserver(onResize);
	ro.observe(stage);
	if (foot) ro.observe(foot); // its height changes when the type arrives
	tallQuery.addEventListener('change', onResize);
	document.addEventListener('visibilitychange', run);
	const gestures = ['pointerdown', 'keydown', 'touchend'] as const;
	for (const g of gestures) addEventListener(g, onGesture, { passive: true });

	measure();
	readScroll();
	run();
	// lay the first frame out before the browser paints the pinned stage
	if (running) {
		cancelAnimationFrame(raf);
		raf = 0;
		frame(performance.now());
	}

	return () => {
		dead = true;
		cancelAnimationFrame(raf);
		io.disconnect();
		ro.disconnect();
		tallQuery.removeEventListener('change', onResize);
		document.removeEventListener('visibilitychange', run);
		for (const g of gestures) removeEventListener(g, onGesture);
		for (const v of videos) v.pause();
	};
}
