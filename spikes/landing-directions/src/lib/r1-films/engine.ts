// What moves on this page is the layout. Five films are laid out once, in a layer of their own,
// and every frame each is given a place: a gate of the opening stage, a tile beside the newest
// paper of its area, a door at the end of the page, or somewhere on the way between two of them.
// The films themselves are never restarted or swapped: the same element travels.
//
// The opening film lies over the stage. Scrolling cuts it into gates and lifts the pieces one
// after another, and under each a different film is already running.
import type { Shot } from './films.js';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// The stage, in screens of scroll.
/** the opening film draws in from the edges and the cuts open */
const CUT = [0.06, 0.36] as const;
/** the pieces lift, left to right */
const LIFT = { from: 0.22, each: 0.2, apart: 0.055 };
/** then each film in turn takes the width */
const TURN = { from: 0.86, each: 0.44, move: 0.6 };
/** and the five stand even again before the stage lets go */
const EVEN = 0.22;
/** the films are already on their way out while the stage still holds the page */
const LEAVE = 0.15;
/** the way from the stage to the tiles, and from the tiles to the doors */
const FLY = { out: 0.42, apart: 0.035, home: 0.5 };
/** how much of the way to the doors is the drop to their row */
const FALL = 0.42;

/** How many screens the stage holds the page for `n` films. */
export const hold = (n: number) => TURN.from + TURN.each * n + EVEN + LEAVE;

type Box = { x: number; y: number; w: number; h: number };
const between = (a: Box, b: Box, t: number): Box => ({
	x: lerp(a.x, b.x, t),
	y: lerp(a.y, b.y, t),
	w: lerp(a.w, b.w, t),
	h: lerp(a.h, b.h, t)
});
const boxOf = (el: Element): Box => {
	const r = el.getBoundingClientRect();
	return { x: r.left, y: r.top, w: r.width, h: r.height };
};

type Playing = { state: 'idle' | 'asked'; again: number };

export function run(root: HTMLElement, shots: readonly Shot[]): () => void {
	const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
	const qa = <T extends HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)];
	const open = q('.open');
	const pin = q('.pin');
	const hero = q('.hero');
	const heroImg = q<HTMLImageElement>('.hero img');
	const heroVideo = q<HTMLVideoElement>('.hero video');
	const say = q('.say');
	const area = q('.area');
	const names = qa('.names > li');
	const namesBox = q('.names');
	const layer = q('.films');
	const filmEls = qa<HTMLAnchorElement>('.films > .film');
	const videos = filmEls.map((f) => f.querySelector('video')!);
	const tiles = qa('[data-slot="tile"]');
	const doors = qa('[data-slot="door"]');
	const doorRow = q('.door-row');
	const doorItems = qa('.door-row > li');
	const rows = tiles.map((t) => t.closest('li')!);
	const doorsBox = q('.doors');
	const n = filmEls.length;
	const PIN = hold(n);
	/** where the films set off */
	const GO = PIN - LEAVE;

	const wide = matchMedia('(min-width: 900px)');
	const tall = matchMedia('(max-width: 899px) and (orientation: portrait)');
	const fine = matchMedia('(hover: hover) and (pointer: fine)');

	// ── what is written to the page, written only when it changes ──────────────────────────
	const last = new WeakMap<Element, Map<string, string>>();
	const put = (el: HTMLElement, prop: string, value: string) => {
		let m = last.get(el);
		if (!m) last.set(el, (m = new Map()));
		if (m.get(prop) === value) return;
		m.set(prop, value);
		if (prop.startsWith('--')) el.style.setProperty(prop, value);
		else if (prop.startsWith('data-')) {
			if (value) el.setAttribute(prop, value);
			else el.removeAttribute(prop);
		} else el.style.setProperty(prop, value);
	};
	const touched = new Set<HTMLElement>();
	const style = (el: HTMLElement, prop: string, value: string) => {
		touched.add(el);
		put(el, prop, value);
	};

	// ── measures that only a resize changes ───────────────────────────────────────────────
	let head = 64;
	let gap = 12;
	let ratio = 3.4;
	const measure = () => {
		const cs = getComputedStyle(root);
		head = parseFloat(cs.getPropertyValue('--head')) || 64;
		ratio = parseFloat(cs.getPropertyValue('--ratio')) || 3.4;
		gap = parseFloat(getComputedStyle(area).columnGap) || 0;
	};

	// ── the films' files: one set for a wide window, a lighter one for a narrow one ─────────
	let filmsAsked = false;
	const sources = () => {
		const h = heroVideo.dataset[tall.matches ? 'tall' : 'wide']!;
		if (heroVideo.dataset.now !== h) {
			heroVideo.dataset.now = h;
			if (heroImg.currentSrc) heroVideo.poster = heroImg.currentSrc;
			heroVideo.src = h;
		}
		if (!filmsAsked) return;
		const small = !wide.matches;
		for (const v of videos) {
			const s = v.dataset[small ? 'small' : 'full']!;
			if (v.dataset.now === s) continue;
			v.dataset.now = s;
			v.poster = v.dataset[small ? 'posterSmall' : 'poster']!;
			v.preload = 'auto';
			v.src = s;
		}
	};
	/** The five films are fetched once the opening one is running, or as soon as the page moves. */
	const askFilms = () => {
		if (filmsAsked) return;
		filmsAsked = true;
		sources();
	};
	const soon = setTimeout(askFilms, 1400);
	heroVideo.addEventListener('playing', askFilms, { once: true });

	// ── playing: asked once, never nagged ────────────────────────────────────────────────
	// A film that is in view should be running. If the browser refuses (a power-saving mode,
	// a policy), its still frame stays and the next press or key anywhere asks again.
	const playing = new Map<HTMLVideoElement, Playing>();
	let refused = false;
	/** the page has let go of the stage: an answer that arrives after this changes nothing */
	let gone = false;
	const onGesture = () => {
		refused = false;
		removeEventListener('pointerdown', onGesture);
		removeEventListener('keydown', onGesture);
	};
	const keep = (v: HTMLVideoElement, want: boolean, now: number) => {
		let p = playing.get(v);
		if (!p) playing.set(v, (p = { state: 'idle', again: 0 }));
		if (!want) {
			if (!v.paused && p.state === 'idle') v.pause();
			return;
		}
		if (!v.paused || p.state === 'asked' || refused || now < p.again || !v.dataset.now) return;
		// the loops are the same length: one shared clock keeps the five in step
		if (v.readyState >= 2 && v.duration) {
			const t = (now / 1000) % v.duration;
			if (Math.abs(v.currentTime - t) > 0.25) v.currentTime = t;
		}
		p.state = 'asked';
		const mine = p;
		v.play().then(
			() => (mine.state = 'idle'),
			(err: unknown) => {
				mine.state = 'idle';
				mine.again = performance.now() + 1500;
				if (gone) return;
				if (err instanceof DOMException && err.name === 'NotAllowedError' && !refused) {
					refused = true;
					addEventListener('pointerdown', onGesture, { passive: true });
					addEventListener('keydown', onGesture);
				}
			}
		);
	};

	// ── which film the pointer or the keyboard is on ─────────────────────────────────────
	let pointed = -1;
	const off: (() => void)[] = [];
	const on = <K extends keyof HTMLElementEventMap>(
		el: HTMLElement,
		type: K,
		fn: (e: HTMLElementEventMap[K]) => void
	) => {
		el.addEventListener(type, fn);
		off.push(() => el.removeEventListener(type, fn));
	};
	const point = (i: number) => (e: PointerEvent) => {
		if (e.pointerType === 'mouse') pointed = i;
	};
	const leave = (i: number) => () => {
		if (pointed === i) pointed = -1;
	};
	filmEls.forEach((f, i) => {
		on(f, 'pointerenter', point(i));
		on(f, 'pointerleave', leave(i));
	});
	names.forEach((li, i) => {
		on(li, 'pointerenter', point(i));
		on(li, 'pointerleave', leave(i));
		on(li, 'focusin', (e) => {
			pointed = i;
			// a name reached by keyboard while the stage is not showing it: go to its turn
			if (!(e.target as Element).matches(':focus-visible')) return;
			const top = open.getBoundingClientRect().top;
			const at = -top / innerHeight;
			if (at > LIFT.from + LIFT.apart * n + LIFT.each && at < GO - 0.12) return;
			scrollTo(0, scrollY + top + innerHeight * (TURN.from + TURN.each * (i + 0.7)));
		});
		on(li, 'focusout', leave(i));
	});

	/** how far each film has taken the width, 0…1, eased over time */
	const taken = new Array<number>(n).fill(0);
	const wanted = (p: number): number[] => {
		const a = new Array<number>(n).fill(0);
		if (p <= TURN.from) return a;
		const u = (p - TURN.from) / TURN.each;
		if (u >= n) {
			a[n - 1] = 1 - ease(clamp((p - (GO - EVEN)) / EVEN));
			return a;
		}
		const k = Math.floor(u);
		const b = ease(clamp((u - k) / TURN.move));
		a[k] = b;
		if (k > 0) a[k - 1] = 1 - b;
		return a;
	};

	let raf = 0;
	let then = performance.now();

	const frame = (now: number) => {
		raf = requestAnimationFrame(frame);
		const dt = Math.min(64, now - then);
		then = now;

		// ── read ────────────────────────────────────────────────────────────────────────
		const vw = document.documentElement.clientWidth;
		const pinBox = boxOf(pin);
		const vh = pinBox.h || innerHeight;
		const p = -open.getBoundingClientRect().top / vh;
		const areaBox = boxOf(area);
		const layerBox = boxOf(layer);
		const isWide = wide.matches;
		const shown = !document.hidden;

		// the stage
		const cut = ease(clamp((p - CUT[0]) / (CUT[1] - CUT[0])));
		const lift = filmEls.map((_, i) => out(clamp((p - LIFT.from - i * LIFT.apart) / LIFT.each)));
		const lifted = lift.every((v) => v >= 1);
		const onStage = p > LIFT.from + 0.3 && p < GO;

		let want = wanted(p);
		if (isWide && fine.matches && onStage && pointed >= 0) want = want.map((_, i) => (i === pointed ? 1 : 0));
		const k = 1 - Math.exp(-dt / 110);
		for (let i = 0; i < n; i++) {
			taken[i] += (want[i] - taken[i]) * k;
			if (Math.abs(want[i] - taken[i]) < 0.002) taken[i] = want[i];
		}
		const grow = taken.map((t) => 1 + t * (ratio - 1));
		const sum = grow.reduce((a, b) => a + b, 0);
		const free = areaBox.w - gap * (n - 1);
		const gates: Box[] = [];
		let x = areaBox.x;
		for (let i = 0; i < n; i++) {
			const w = (free * grow[i]) / sum;
			// (the stage's own place on the screen, also after it has let go and scrolled on)
			gates.push({ x, y: areaBox.y - pinBox.y, w, h: areaBox.h });
			x += w + gap;
		}
		const narrowW = free / (n - 1 + ratio);
		const wideW = narrowW * ratio;

		// The ways off the stage. A film leaves along the edge of the page rather than across it,
		// so that it never passes over a line of text. From its gate it draws in to the left-hand
		// margin, where the five gather like a hand of cards, and drops to its tile. When its row
		// scrolls away it stays at the head of the margin, one on another. When the doors come up,
		// the five drop to their row and open out one after another.
		const doorsTop = doorRow.getBoundingClientRect().top;
		const b = clamp((vh * 0.97 - doorsTop) / (vh * FLY.home));
		const fall = ease(clamp(b / FALL));
		const hand = isWide ? 14 : 10;
		const places: { box: Box; docked: boolean; flying: boolean; landed: number; stood: number }[] = [];
		for (let i = 0; i < n; i++) {
			const g = gates[i];
			const a = clamp((p - GO - i * FLY.apart) / FLY.out);
			if (a <= 0 && b <= 0) {
				places.push({ box: g, docked: false, flying: false, landed: 0, stood: 0 });
				continue;
			}
			const tile = boxOf(tiles[i]);
			const kept = head + 12;
			if (b <= 0) {
				if (a >= 1) {
					const docked = tile.y >= kept;
					places.push({ box: docked ? tile : { ...tile, y: kept }, docked, flying: false, landed: 1, stood: 0 });
					continue;
				}
				const across = ease(clamp(a / 0.6));
				const down = ease(clamp((a - 0.5) / 0.5));
				const box = { ...between(g, tile, across), y: lerp(g.y + i * hand * across, tile.y, down) };
				places.push({ box, docked: false, flying: true, landed: down, stood: 0 });
				continue;
			}
			const door = boxOf(doors[i]);
			// side by side the far door opens first, so that the five are dealt out from the top;
			// one under another the first band does
			const turn = isWide ? n - 1 - i : i;
			const across = ease(clamp((b - FALL - turn * 0.045) / 0.4));
			if (across >= 1) {
				places.push({ box: door, docked: true, flying: false, landed: 1, stood: 1 });
				continue;
			}
			const from = Math.max(tile.y, kept);
			const box = { ...between(tile, door, across), y: lerp(from, door.y, fall) };
			places.push({ box, docked: false, flying: true, landed: 1, stood: across });
		}

		// ── write ───────────────────────────────────────────────────────────────────────
		// the opening film
		if (lifted) {
			style(hero, 'visibility', 'hidden');
		} else {
			const hx = lerp(0, areaBox.x - pinBox.x, cut);
			const hy = lerp(0, areaBox.y - pinBox.y, cut);
			const hw = lerp(pinBox.w, areaBox.w, cut);
			const hh = lerp(vh, areaBox.h, cut);
			style(hero, 'visibility', 'visible');
			style(hero, 'transform', `translate(${hx.toFixed(2)}px, ${hy.toFixed(2)}px)`);
			style(hero, 'width', `${hw.toFixed(2)}px`);
			style(hero, 'height', `${hh.toFixed(2)}px`);
			if (cut <= 0) style(hero, 'clip-path', 'none');
			else {
				const g = gap * cut;
				const w = (hw - g * (n - 1)) / n;
				let d = '';
				for (let i = 0; i < n; i++) {
					if (lift[i] >= 1) continue;
					const x0 = i * (w + g);
					d += `M${x0.toFixed(2)} 0H${(x0 + w).toFixed(2)}V${(hh * (1 - lift[i])).toFixed(2)}H${x0.toFixed(2)}Z`;
				}
				style(hero, 'clip-path', `path('${d}')`);
			}
			// as the frame gets lower, keep the roof in it rather than the sky
			style(hero, '--oy', `${lerp(tall.matches ? 62 : 50, tall.matches ? 80 : 72, cut).toFixed(1)}%`);
		}
		style(say, 'opacity', (1 - clamp((p - 0.03) / 0.13)).toFixed(3));
		style(say, 'visibility', p > 0.17 ? 'hidden' : 'visible');

		// the names under the gates
		style(namesBox, '--narrow', `${narrowW.toFixed(2)}px`);
		style(namesBox, '--wide', `${wideW.toFixed(2)}px`);
		// the names go before the films leave, so that no film crosses a line of text
		// (and come only once the opening film has drawn up clear of them)
		const leaving = clamp((p - CUT[1]) / 0.06) * (1 - clamp((p - (GO - 0.1)) / 0.09));
		let lead = -1;
		for (let i = 0; i < n; i++) if (taken[i] > 0.5) lead = i;
		names.forEach((li, i) => {
			style(li, '--x', `${(gates[i].x - areaBox.x).toFixed(2)}px`);
			style(li, '--a', clamp((taken[i] - 0.8) / 0.2).toFixed(3));
			style(li, '--in', (lift[i] * leaving).toFixed(3));
			style(li, 'data-on', i === lead ? 'true' : '');
		});

		// the films
		filmEls.forEach((f, i) => {
			const { box, docked, flying } = places[i];
			const bx = docked ? box.x - layerBox.x : box.x;
			const by = docked ? box.y - layerBox.y : box.y;
			style(f, 'position', docked ? 'absolute' : 'fixed');
			style(f, 'transform', `translate(${bx.toFixed(2)}px, ${by.toFixed(2)}px)`);
			style(f, 'width', `${box.w.toFixed(2)}px`);
			style(f, 'height', `${box.h.toFixed(2)}px`);
			style(f, 'z-index', flying ? '2' : '1');
			// under the header a film fades out like the text does
			const low = (docked || places[i].stood > 0) && box.y < head + 46;
			style(f, '--cut', low ? `${(head - box.y).toFixed(1)}px` : '-400px');
			const s = shots[i];
			const shape = box.w / Math.max(1, box.h);
			const fy = lerp(s.fy, s.fyBand, clamp((shape - 1.1) / 1.2));
			style(videos[i], 'object-position', `${s.fx}% ${fy.toFixed(1)}%`);
			style(doorItems[i], 'data-hot', pointed === i && places[i].stood >= 1 ? 'true' : '');
			// the words of a row arrive with its film, and its still frame stays when the film goes on
			style(rows[i], '--in', clamp((places[i].landed - 0.72) / 0.28).toFixed(3));
			style(rows[i], 'data-in', places[i].landed >= 1 ? 'true' : '');
			style(doorItems[i], '--in', clamp((places[i].stood - 0.72) / 0.28).toFixed(3));
		});

		// the doors' heading waits until the films have come down past it
		style(doorsBox, '--in', clamp((b - FALL) / 0.15).toFixed(3));

		// ── play what is in view ────────────────────────────────────────────────────────
		keep(heroVideo, shown && !lifted && p < 1, now);
		const under = p < LIFT.from - 0.12; // still wholly behind the opening film
		videos.forEach((v, i) => {
			const b = places[i].box;
			const inView = b.y < vh && b.y + b.h > 0 && b.x < vw && b.x + b.w > 0;
			keep(v, shown && filmsAsked && !under && inView, now);
		});
	};

	const onScroll = () => askFilms();
	const onResize = () => {
		measure();
		sources();
	};
	measure();
	sources();
	addEventListener('scroll', onScroll, { passive: true });
	addEventListener('resize', onResize);
	wide.addEventListener('change', onResize);
	tall.addEventListener('change', onResize);
	root.dataset.live = '';
	raf = requestAnimationFrame(frame);

	return () => {
		gone = true;
		cancelAnimationFrame(raf);
		clearTimeout(soon);
		removeEventListener('scroll', onScroll);
		removeEventListener('resize', onResize);
		wide.removeEventListener('change', onResize);
		tall.removeEventListener('change', onResize);
		heroVideo.removeEventListener('playing', askFilms);
		onGesture();
		for (const fn of off) fn();
		for (const v of [heroVideo, ...videos]) v.pause();
		for (const el of touched) {
			for (const prop of last.get(el)?.keys() ?? []) if (!prop.startsWith('data-')) el.style.removeProperty(prop);
			el.removeAttribute('data-on');
			el.removeAttribute('data-hot');
		}
		delete root.dataset.live;
	};
}
