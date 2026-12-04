// Drives the stage. Live: one loop reads the scroll position and draws the clouds and the band from
// one camera, and moves the photographs and text islands with it. Still (reduced motion, no WebGL2,
// a lost context): no loop, no pinning — every scene is a plain section with its photograph.
import { buildBand, bandCurve } from './band.js';
import { buildCloud, loadGrid, type Cloud } from './cloud.js';
import { DotsGL, type BandGPU, type CloudGPU } from './gl.js';
import { END, LENS_K, MOBILE_QUERY, TOP_ANCHOR_QUERY, clouds, mediaUrl, type Vec3, type View } from './scenes.js';
import {
	LAST,
	SCENES,
	bandAlpha,
	bandWindow,
	cameraAt,
	cameraKeys,
	clamp,
	closePhotoAt,
	islandAt,
	lightAt,
	apertureAt,
	morphAt,
	openPhotoAt,
	sceneAt,
	smooth
} from './timeline.js';

export type Mode = 'still' | 'live';

type Slot = { state: 'loading' | 'ready' | 'failed'; cloud?: Cloud; gpu?: CloudGPU };
type BandSlot = { gpu: BandGPU; curve: Vec3[] };

const BAND_COUNT = { d: 72000, m: 30000 };
const BAND_LANES = { d: 64, m: 44 };
const DENSITY = { d: 1, m: 0.82 };

export function startDots(root: HTMLElement, onMode: (m: Mode) => void): () => void {
	const stage = root.querySelector<HTMLElement>('.stage');
	const canvas = root.querySelector<HTMLCanvasElement>('canvas.gl');
	if (!stage || !canvas) return () => {};

	const reduce = matchMedia('(prefers-reduced-motion: reduce)');
	const phone = matchMedia(MOBILE_QUERY);
	const topAnchor = matchMedia(TOP_ANCHOR_QUERY);
	let stop: () => void = () => {};

	function still() {
		onMode('still');
		return () => {};
	}

	function live(gl: DotsGL) {
		onMode('live');
		const scenesEl = [...root.querySelectorAll<HTMLElement>('[data-scene]')];
		const islands = scenesEl.map((s) => s.querySelector<HTMLElement>('.island'));
		const openPhoto = scenesEl[0]?.querySelector<HTMLElement>('.photo');
		const closePhoto = scenesEl[LAST]?.querySelector<HTMLElement>('.photo');
		const doorLinks = [...root.querySelectorAll<HTMLElement>('[data-door]')];
		const cue = root.querySelector<HTMLElement>('.cue');
		const debug = location.search.includes('dots-debug');

		let view: View = phone.matches ? 'm' : 'd';
		let keys = cameraKeys(view);
		let w = 1, h = 1, dpr = 1, f = 1;
		// the run of track the footer rises over (outside the timeline)
		let footPx = 0;
		let hd = 1;
		let rects: [number, number, number, number][] = [];
		let slots = new Map<number, Slot>();
		let bands = new Map<number, BandSlot>();
		let gen = 0;
		let p = -1;
		let flow = 0;
		let last = 0;
		let raf = 0;
		let onScreen = true;
		let disposed = false;
		let ready = false;
		let doorsOpen: boolean | null = null;
		const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
		// One controller per generation of clouds: a view change (crossing the phone breakpoint)
		// cancels what the old view was still fetching.
		let abort = new AbortController();
		let loading = false;

		function measure() {
			footPx = parseFloat(getComputedStyle(root).getPropertyValue('--foot')) || 0;
			const box = stage!.getBoundingClientRect();
			w = Math.max(1, box.width);
			h = Math.max(1, box.height);
			const raw = Math.min(window.devicePixelRatio || 1, 2);
			dpr = Math.min(raw, Math.sqrt(8.3e6 / (w * h)));
			gl.setSize(w, h, dpr);
			// every cloud of a view shares one lens: the opening plate fills the screen like `cover`
			hd = Math.max(h, w / clouds[0].aspect[view]);
			f = hd / LENS_K;
			rects = islands.map((el) => {
				if (!el) return [w / 2, h / 2, 0, 0];
				const r = el.getBoundingClientRect();
				return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2, r.width / 2 + 24, r.height / 2 + 24];
			});
			const v: View = phone.matches ? 'm' : 'd';
			if (v !== view) {
				view = v;
				keys = cameraKeys(view);
				reset();
			}
		}

		function reset() {
			gen++;
			// The fetch still running belongs to the old view: cancel it and free the queue now,
			// otherwise its settle handler (which ignores stale generations) never would.
			abort.abort();
			abort = new AbortController();
			loading = false;
			for (const s of slots.values()) if (s.gpu) gl.release(s.gpu);
			for (const b of bands.values()) gl.release(b.gpu);
			slots = new Map();
			bands = new Map();
			ready = false;
			stage!.classList.remove('ready');
			queue();
		}

		// Load clouds one at a time, nearest to the current position first.
		function queue() {
			if (loading || disposed) return;
			const here = sceneAt(Math.max(0, p));
			const order = [here, here + 1, here - 1, here + 2, here - 2, here + 3, here - 3].filter(
				(i) => i >= 0 && i <= LAST && !slots.has(i)
			);
			if (!order.length) return;
			const i = order[0];
			const myGen = gen;
			const v = view;
			const def = clouds[i];
			const signal = abort.signal;
			slots.set(i, { state: 'loading' });
			loading = true;
			Promise.all([loadGrid(mediaUrl(def.grid[v]), signal), loadGrid(mediaUrl(def.depth[v]), signal)])
				.then(([color, depth]) => {
					if (disposed || myGen !== gen) return;
					const cloud = buildCloud(def, v, color, depth, { density: DENSITY[v], seed: 101 + i * 7 });
					const gpu = gl.uploadCloud(cloud);
					slots.set(i, { state: 'ready', cloud, gpu });
					makeBands();
				})
				.catch(() => {
					if (myGen === gen) slots.set(i, { state: 'failed' });
				})
				.finally(() => {
					// a stale generation was already released by reset()
					if (myGen !== gen || disposed) return;
					loading = false;
					// give the page a frame before the next build
					setTimeout(queue, 60);
					kick();
				});
		}

		function makeBands() {
			for (let k = 0; k < LAST; k++) {
				if (bands.has(k)) continue;
				const a = slots.get(k), b = slots.get(k + 1);
				if (!a?.cloud || !b?.cloud) continue;
				const ca = clouds[k], cb = clouds[k + 1];
				const oa = ca.origin[view], ob = cb.origin[view];
				const midP = (SCENES[k].end + SCENES[k + 1].arrive) / 2;
				const cam = cameraAt(keys, midP);
				const ahead = view === 'd' ? 5.4 : 5.6;
				const mid: Vec3 = [
					cam.at[0] + Math.sin(cam.yaw) * ahead,
					cam.at[1] + (view === 'd' ? -0.18 : -0.32),
					cam.at[2] + Math.cos(cam.yaw) * ahead
				];
				const curve = bandCurve(a.cloud, oa, ca.src, b.cloud, ob, cb.dst, mid);
				const data = buildBand(BAND_COUNT[view], BAND_LANES[view], a.cloud, oa, ca.src, b.cloud, ob, cb.dst, 900 + k);
				bands.set(k, { gpu: gl.uploadBand(data), curve });
			}
		}

		function target() {
			const r = root.getBoundingClientRect();
			const range = Math.max(1, root.offsetHeight - stage!.offsetHeight - footPx);
			return clamp(-r.top / range) * END;
		}

		function frame(now: number) {
			raf = 0;
			if (disposed) return;
			const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
			last = now;
			const time = now / 1000;

			const goal = target();
			const prev = p < 0 ? goal : p;
			if (p < 0) p = goal;
			p += (goal - p) * (1 - Math.exp(-dt * 8));
			if (Math.abs(goal - p) < 0.0004) p = goal;
			flow += dt * 0.05 + Math.abs(p - prev) * 0.3;
			mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 2.5));
			mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 2.5));

			const here = sceneAt(p);
			const cur = slots.get(here);
			if (!cur) queue();
			if (cur?.state === 'ready' && !ready) {
				ready = true;
				stage!.classList.add('ready');
			}

			const morph = morphAt(p);
			const cam = cameraAt(keys, p);
			// a breathing camera away from the photographs (it must match them where they show)
			const free = morph;
			const sway = view === 'd' ? 0.05 : 0.025;
			const at: Vec3 = [
				cam.at[0] + free * (sway * Math.sin(time * 0.21) + mouse.x * 0.08),
				cam.at[1] + free * (sway * 0.6 * Math.sin(time * 0.17 + 1.1) - mouse.y * 0.05),
				cam.at[2] + free * sway * 0.5 * Math.sin(time * 0.13 + 2.3)
			];
			const aspectHere = clouds[here].aspect[view];
			const wd = hd * aspectHere;
			const shift = -(cam.uc - 0.5) * wd;
			// the closing photograph is framed from its top on short narrow screens: bring the cloud
			// down by the same amount while the camera arrives in the last scene
			const crop = view === 'm' && topAnchor.matches ? Math.max(0, hd - h) / 2 : 0;
			const shiftY = crop * smooth(SCENES[LAST].arrive, SCENES[LAST].resolve, p);
			const rows = view === 'm' && aspectHere < 1 ? 424 : 432;
			const cell = hd / rows;
			const dot = clamp(cell * 0.74, 1.3, 2.2);

			const isl = islandAt(here, p);
			const rect = rects[here] ?? [0, 0, 0, 0];

			gl.begin({
				cam: at,
				yaw: cam.yaw + free * mouse.x * 0.01,
				f,
				w,
				h,
				shift,
				shiftY,
				dpr,
				focus: cam.focus,
				aperture: 0.042 * morph * apertureAt(p),
				time,
				add: 0.88 * morph,
				text: rect,
				textA: smooth(0, 0.2, isl.opacity),
				nav: w > 1000 ? 76 : h < 520 ? 52 : 64
			});

			if (ready) {
				for (let i = 0; i <= LAST; i++) {
					const s = slots.get(i);
					if (!s?.gpu) continue;
					const light = lightAt(i, p);
					if (light === 'off') continue;
					gl.drawCloud(s.gpu, {
						origin: clouds[i].origin[view],
						dot,
						cell,
						morph,
						light,
						dormant: view === 'd' ? 0.26 : 0.32,
						gain: 1.3
					});
				}
				for (let k = 0; k < LAST; k++) {
					const a = bandAlpha(k, p);
					const b = bands.get(k);
					if (a <= 0 || !b) continue;
					gl.drawBand(b.gpu, {
						p: b.curve,
						flow,
						width: view === 'd' ? 1.4 : 1.55,
						alpha: a,
						size: view === 'd' ? 0.0085 : 0.007
					});
				}
			}

			// Photographs: the opening covers the canvas until the dots are there.
			if (openPhoto) openPhoto.style.opacity = (ready ? openPhotoAt(p) : 1).toFixed(3);
			if (closePhoto) closePhoto.style.opacity = closePhotoAt(p).toFixed(3);

			islands.forEach((el, k) => {
				if (!el) return;
				const s = islandAt(k, p);
				const o = s.opacity;
				el.style.opacity = o.toFixed(3);
				const y = (1 - s.rise) * 14 - s.leave * 10;
				el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
				if (k !== LAST) el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
			});
			const open = islandAt(LAST, p).opacity > 0.5;
			if (open !== doorsOpen) {
				doorsOpen = open;
				doorLinks.forEach((a) => (a.style.pointerEvents = open ? 'auto' : 'none'));
			}
			if (cue) cue.style.opacity = (1 - smooth(0.02, 0.12, p)).toFixed(3);

			if (debug) {
				(window as unknown as Record<string, unknown>).__dots = {
					p,
					here,
					cam: at,
					yaw: cam.yaw,
					morph,
					ready,
					w,
					h,
					f,
					dpr,
					maxPt: gl.maxPt,
					loaded: [...slots.entries()].map(([i, s]) => [i, s.state, s.cloud?.count ?? 0]),
					bands: [...bands.entries()].map(([k, b]) => [k, b.curve.map((c) => c.map((x) => +x.toFixed(2)))]),
					windows: [0, 1, 2].map(bandWindow)
				};
			}

			if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
		}

		const kick = () => {
			if (!raf && onScreen && !document.hidden && !disposed) {
				last = 0;
				raf = requestAnimationFrame(frame);
			}
		};
		const ro = new ResizeObserver(() => {
			measure();
			kick();
		});
		ro.observe(stage!);
		const io = new IntersectionObserver((entries) => {
			onScreen = entries.some((e) => e.isIntersecting);
			kick();
		});
		io.observe(root);
		const onPointer = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
			mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
		};
		// The door reached by keyboard must be on screen: jump to the end of the stage.
		const onFocus = (e: FocusEvent) => {
			if (!(e.target instanceof HTMLElement) || !e.target.closest('[data-door]')) return;
			const top = root.getBoundingClientRect().top + scrollY;
			const end = top + root.offsetHeight - stage!.offsetHeight - footPx;
			if (scrollY < end - 4) scrollTo({ top: end });
		};
		addEventListener('pointermove', onPointer, { passive: true });
		document.addEventListener('visibilitychange', kick);
		root.addEventListener('focusin', onFocus);
		measure();
		queue();
		kick();

		return () => {
			disposed = true;
			abort.abort();
			cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
			removeEventListener('pointermove', onPointer);
			document.removeEventListener('visibilitychange', kick);
			root.removeEventListener('focusin', onFocus);
			gl.dispose();
			stage!.classList.remove('ready');
			islands.forEach((el) => el?.removeAttribute('style'));
			doorLinks.forEach((a) => a.removeAttribute('style'));
			openPhoto?.removeAttribute('style');
			closePhoto?.removeAttribute('style');
			cue?.removeAttribute('style');
		};
	}

	function boot() {
		stop();
		stop = () => {};
		if (reduce.matches) {
			stop = still();
			return;
		}
		let gl: DotsGL | null = null;
		try {
			gl = new DotsGL(canvas!);
		} catch {
			gl = null;
		}
		stop = gl ? live(gl) : still();
	}

	// A lost context falls back to the still page; a restored one starts the stage again.
	const onLost = (e: Event) => {
		e.preventDefault();
		stop();
		stop = still();
	};
	const onRestored = () => boot();
	canvas.addEventListener('webglcontextlost', onLost);
	canvas.addEventListener('webglcontextrestored', onRestored);

	// Changing the motion preference while the page is open: load the page again in the right mode
	// (tearing the live stage down loses its context on purpose, so it cannot simply restart).
	const reload = () => location.reload();
	reduce.addEventListener('change', reload);
	boot();
	return () => {
		reduce.removeEventListener('change', reload);
		canvas.removeEventListener('webglcontextlost', onLost);
		canvas.removeEventListener('webglcontextrestored', onRestored);
		stop();
	};
}
