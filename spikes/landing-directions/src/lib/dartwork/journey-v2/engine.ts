// The walk. Scroll says where the camera is. At a rest the page shows that view's still, sharp,
// and pushes in on it slowly; between rests a 2D canvas draws the walk from a row of frames,
// blending the two nearest so the camera glides. Still and canvas share one camera transform, so
// the hand-over between them is a cross-fade of the same picture. The engine also brings each
// view's words in and out, and tells the page which view the camera is at.
import { CLIPS, frame } from './media.js';
import { LENGTH, VIEWS, WORDS, clamp, placeAt, smooth, type Place } from './timeline.js';

export type Report = {
	/** The view the camera is at (during a walk, the nearer end). */
	view: number;
};

/** Page scroll that puts the stage `screens` into its walk. */
export function scrollTopFor(track: HTMLElement, screens: number): number {
	const stage = track.querySelector<HTMLElement>('[data-stage]');
	const h = stage?.offsetHeight || innerHeight;
	const bar = stage ? parseFloat(getComputedStyle(stage).top) || 0 : 0;
	return track.getBoundingClientRect().top + scrollY - bar + clamp(screens, 0, LENGTH) * h;
}

const LOAD_AT_ONCE = 6;
const COARSE = [8, 4];
const FINE = [2, 1];
const FIRST = [2]; // before the first scroll: every other frame of the first walk, to keep arrival light
const INTRO_MS = 2600;
const BASE = 1.02; // room for the pointer to shift the picture without showing an edge
const NEAR_ENOUGH = 9; // frames: a walk is drawn only once a frame this close has arrived

type Clip = {
	n: number;
	imgs: (HTMLImageElement | null)[];
	ready: Uint8Array;
	flying: number;
	gen: number;
};

export function start(track: HTMLElement, report: (r: Report) => void): () => void {
	const stage = track.querySelector<HTMLElement>('[data-stage]')!;
	const canvas = track.querySelector<HTMLCanvasElement>('[data-canvas]')!;
	const views = [...track.querySelectorAll<HTMLElement>('[data-view]')];
	const stills = views.map((v) => v.querySelector<HTMLElement>('[data-still]')!);
	const words = views.map((v) => v.querySelector<HTMLElement>('[data-words]')!);
	const rail = track.querySelector<HTMLElement>('[data-rail]');
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return () => {};

	const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

	let dead = false;
	let raf = 0;
	let onScreen = true;
	let last = 0;
	let born = 0;
	let pos = -1; // eased scroll, in screens
	let at: Place = { clip: -1, view: 0, t: 0 };
	let set: 'wide' | 'tall' = 'wide';
	let stageH = 1;
	let barH = 64;
	let px = 0;
	let py = 0;
	let tx = 0;
	let ty = 0;
	let alpha = 0;
	let shown = -1; // still under the canvas
	let told = -1;
	let drawnKey = '';
	let dirty = true;
	let rested = 0; // ms the scroll has been still
	let snap = 0; // 0 = between frames as scrolled, 1 = on the nearest whole frame
	let started = false; // the visitor has scrolled: until then only the first walk is fetched, thinly

	// --- frames -------------------------------------------------------------------------------
	// Only the walks next to the camera are held. Each is loaded coarse to fine, nearest first, so
	// a fast scroll always finds a frame near where it lands and the gaps fill in behind it.
	const clips: Clip[] = CLIPS.map((n) => ({ n, imgs: new Array(n).fill(null), ready: new Uint8Array(n), flying: 0, gen: 0 }));
	let pending = 0;

	function frameAt(c: Clip, t: number): number {
		const u = clamp((t - 0.04) / 0.92, 0, 1);
		return (0.4 * u + 0.6 * u * u * (3 - 2 * u)) * (c.n - 1);
	}

	/** Walks worth loading now, most wanted first, each with the frame to load around. */
	function wanted(): [number, number][] {
		if (!started) return [[0, 0]];
		const list: [number, number][] = [];
		const add = (k: number, anchor: number) => {
			if (k >= 0 && k < clips.length) list.push([k, anchor < 0 ? clips[k].n - 1 : anchor]);
		};
		if (at.clip >= 0) {
			add(at.clip, frameAt(clips[at.clip], at.t));
			if (at.t > 0.5) {
				add(at.clip + 1, 0);
				add(at.clip - 1, -1);
			} else {
				add(at.clip - 1, -1);
				add(at.clip + 1, 0);
			}
		} else {
			add(at.view, 0);
			add(at.view - 1, -1);
			add(at.view + 1, 0);
		}
		return list;
	}

	function pick(): [number, number] | null {
		const list = wanted();
		for (const strides of [COARSE, started ? FINE : FIRST]) {
			for (const [k, anchor] of list) {
				const c = clips[k];
				for (const stride of strides) {
					let best = -1;
					let bestD = Infinity;
					for (let i = 0; i < c.n; i += stride) {
						if (c.imgs[i]) continue;
						const d = Math.abs(i - anchor);
						if (d < bestD) {
							bestD = d;
							best = i;
						}
					}
					// the last frame is the next view itself: never leave it to the finest pass
					if (best < 0 && started && !c.imgs[c.n - 1]) best = c.n - 1;
					if (best >= 0) return [k, best];
				}
			}
		}
		return null;
	}

	function pump() {
		if (dead) return;
		while (pending < LOAD_AT_ONCE) {
			const next = pick();
			if (!next) return;
			const [k, i] = next;
			const c = clips[k];
			const mine = c.gen;
			const img = new Image();
			img.decoding = 'async';
			c.imgs[i] = img;
			c.flying++;
			pending++;
			const done = (ok: boolean) => {
				if (mine !== c.gen) return;
				c.flying--;
				pending--;
				if (ok) {
					c.ready[i] = 1;
					dirty = true;
				}
				pump();
				wake();
			};
			img.onload = () => done(true);
			img.onerror = () => done(false);
			img.src = frame(set, k, i);
		}
	}

	function drop(c: Clip) {
		c.gen++;
		pending -= c.flying;
		c.flying = 0;
		for (const img of c.imgs) if (img) img.src = '';
		c.imgs = new Array(c.n).fill(null);
		c.ready = new Uint8Array(c.n);
	}

	/** Let go of walks the camera has left far behind. */
	function prune() {
		const lead = at.clip >= 0 ? at.clip : at.view;
		clips.forEach((c, k) => {
			if ((k < lead - 2 || k > lead + 2) && c.imgs.some(Boolean)) drop(c);
		});
	}

	// --- canvas -------------------------------------------------------------------------------
	// The upright cut of the pictures is for an upright window (a phone); anything wider gets the
	// wide cut. The stills follow the same choice, so still and frames are always the same cut.
	function fit() {
		const r = canvas.getBoundingClientRect();
		const next = r.width < r.height * 1.02 ? 'tall' : 'wide';
		if (next !== set) {
			set = next;
			clips.forEach(drop);
		}
		for (const s of track.querySelectorAll<HTMLSourceElement>('source[data-tall]')) {
			s.media = set === 'tall' ? 'all' : 'not all';
		}
		stageH = stage.offsetHeight || innerHeight;
		barH = parseFloat(getComputedStyle(stage).top) || 0;
		const dpr = Math.min(devicePixelRatio || 1, 2);
		const cap = set === 'tall' ? 1296 : 1920;
		const w = Math.max(1, Math.min(Math.round(r.width * dpr), cap));
		const h = Math.max(1, Math.round((w * r.height) / Math.max(1, r.width)));
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
		dirty = true;
	}

	function paint(k: number, f: number): boolean {
		const c = clips[k];
		let lo = Math.floor(f);
		while (lo >= 0 && !c.ready[lo]) lo--;
		let hi = Math.ceil(f);
		while (hi < c.n && !c.ready[hi]) hi++;
		if (lo < 0 && hi >= c.n) return false;
		if (lo < 0) lo = hi;
		if (hi >= c.n) hi = lo;
		if (Math.min(Math.abs(f - lo), Math.abs(hi - f)) > NEAR_ENOUGH) return false;
		const key = `${k}:${lo}:${hi}:${f.toFixed(3)}:${canvas.width}x${canvas.height}`;
		if (key === drawnKey && !dirty) return true;
		const a = c.imgs[lo]!;
		const b = c.imgs[hi]!;
		const mix = hi === lo ? 0 : (f - lo) / (hi - lo);
		const cw = canvas.width;
		const ch = canvas.height;
		const s = Math.max(cw / a.naturalWidth, ch / a.naturalHeight);
		const w = a.naturalWidth * s;
		const h = a.naturalHeight * s;
		const x = (cw - w) / 2;
		const y = (ch - h) / 2;
		ctx!.globalAlpha = 1;
		ctx!.drawImage(a, x, y, w, h);
		if (mix > 0.02) {
			ctx!.globalAlpha = mix;
			ctx!.drawImage(b, x, y, w, h);
			ctx!.globalAlpha = 1;
		}
		drawnKey = key;
		dirty = false;
		return true;
	}

	// --- one frame ----------------------------------------------------------------------------
	const push = (view: number) => (view === 0 ? 0.06 : view === VIEWS - 1 ? 0.03 : 0.045);

	function tick(now: number) {
		raf = 0;
		if (dead) return;
		if (!born) born = now;
		const dt = Math.min(64, now - (last || now));
		last = now;

		const box = track.getBoundingClientRect();
		const target = clamp((barH - box.top) / stageH, 0, LENGTH);
		if (pos < 0) pos = target;
		pos += (target - pos) * (1 - Math.exp(-dt / 110));
		if (Math.abs(target - pos) < 0.0003) pos = target;
		rested = pos === target ? rested + dt : 0;
		const was = at;
		at = placeAt(pos);
		const first = !started && target > 0.002;
		if (first) started = true;
		if (first || at.clip !== was.clip || at.view !== was.view) {
			prune();
			pump();
		}

		// Camera. Arriving, it takes one step in; at a rest it keeps pushing in with the scroll; in
		// a walk that push lets go while the frames carry it forward.
		const arrived = clamp((now - born) / INTRO_MS, 0, 1);
		const lead = at.clip >= 0 ? at.clip : at.view;
		const step = lead === 0 ? 0.03 * (1 - (1 - arrived) ** 3) : 0;
		const z =
			BASE +
			(at.clip >= 0 ? (push(lead) + step) * (1 - smooth(at.t, 0, 0.45)) : step + push(lead) * at.t) +
			Math.sin(now / 2600) * 0.002 * arrived;
		px += (tx - px) * (1 - Math.exp(-dt / 260));
		py += (ty - py) * (1 - Math.exp(-dt / 260));
		stage.style.setProperty('--cam', `translate3d(${(-px * 0.7).toFixed(3)}%, ${(-py * 0.5).toFixed(3)}%, 0) scale(${z.toFixed(5)})`);

		// The still under the canvas, and the stills worth having ready.
		if (at.view !== shown) {
			shown = at.view;
			stills.forEach((el, i) => {
				el.classList.toggle('on', i === shown);
				if (Math.abs(i - shown) <= 1 && !el.classList.contains('near')) {
					el.classList.add('near');
					const img = el.querySelector('img');
					if (img) img.loading = 'eager';
				}
			});
		}

		// The walk on the canvas: in over its first steps, out over its last, the still beneath.
		// While the scroll moves, the two nearest frames are blended so the camera glides. Once it
		// stops, the picture settles onto the nearest whole frame, so a resting view is never a
		// double exposure of two.
		snap = rested > 90 ? snap + (1 - snap) * (1 - Math.exp(-dt / 150)) : snap * Math.exp(-dt / 70);
		let want = 0;
		if (at.clip >= 0) {
			const f = frameAt(clips[at.clip], at.t);
			if (paint(at.clip, f + (Math.round(f) - f) * snap)) {
				want = smooth(at.t, 0, 0.08) * (1 - smooth(at.t, 0.92, 1));
			}
		}
		alpha += (want - alpha) * (1 - Math.exp(-dt / 60));
		if (Math.abs(want - alpha) < 0.004) alpha = want;
		canvas.style.opacity = alpha.toFixed(3);

		// Words: on while the camera rests at their view, gone while it walks.
		let fieldsLit = 0;
		words.forEach((el, i) => {
			const [a, b, c, d] = WORDS[i];
			const o = Math.min(a < 0 ? 1 : smooth(pos, a, b), 1 - smooth(pos, c, d));
			if (i >= 1 && i <= 5) fieldsLit = Math.max(fieldsLit, o);
			views[i].style.setProperty('--lit', o.toFixed(3));
			el.style.transform = `translate3d(0, ${((1 - o) * 12).toFixed(1)}px, 0)`;
			el.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
		});
		if (rail) {
			rail.style.opacity = fieldsLit.toFixed(3);
			rail.style.visibility = fieldsLit < 0.01 ? 'hidden' : 'visible';
		}
		stage.style.setProperty('--walk', (pos / LENGTH).toFixed(4));

		if (at.view !== told) {
			told = at.view;
			report({ view: told });
		}

		wake();
	}
	function wake() {
		if (!raf && !dead && onScreen && !document.hidden) raf = requestAnimationFrame(tick);
	}

	// --- listeners ----------------------------------------------------------------------------
	const onResize = () => {
		fit();
		pump();
		wake();
	};
	const onPointer = (e: PointerEvent) => {
		if (!finePointer.matches) return;
		tx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
		ty = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
	};
	const onVisible = () => {
		last = 0;
		wake();
	};
	const watcher = new IntersectionObserver(
		(entries) => {
			onScreen = entries.some((e) => e.isIntersecting);
			last = 0;
			wake();
		},
		{ rootMargin: '10% 0px' }
	);
	watcher.observe(track);
	const sizer = new ResizeObserver(onResize);
	sizer.observe(canvas);
	addEventListener('resize', onResize);
	addEventListener('pointermove', onPointer, { passive: true });
	document.addEventListener('visibilitychange', onVisible);

	fit();
	pump();
	wake();

	return () => {
		dead = true;
		cancelAnimationFrame(raf);
		watcher.disconnect();
		sizer.disconnect();
		removeEventListener('resize', onResize);
		removeEventListener('pointermove', onPointer);
		document.removeEventListener('visibilitychange', onVisible);
		clips.forEach(drop);
		for (const s of track.querySelectorAll<HTMLSourceElement>('source[data-tall]')) {
			s.media = s.dataset.tall || '';
		}
		stills.forEach((el) => el.classList.remove('on', 'near'));
		views.forEach((v) => v.style.removeProperty('--lit'));
		words.forEach((el) => el.removeAttribute('style'));
		rail?.removeAttribute('style');
		stage.style.removeProperty('--cam');
		stage.style.removeProperty('--walk');
		canvas.width = 1;
		canvas.height = 1;
	};
}
