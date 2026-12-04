// Drives the stage. Live: one loop reads the scroll position and updates the WebGL plate, the thread
// canvas and the text islands from the same camera. Still (reduced motion, or no WebGL): no loop, no
// pinning; each scene is a plain section and its thread is drawn once on its own canvas.
import {
	LEVEL,
	SCENE_COUNT,
	TOTAL,
	attachAt,
	camSpec,
	clamp,
	clearAt,
	cutPoint,
	easeOut,
	fogAt,
	islandAt,
	lerp,
	locate,
	project,
	sceneCam,
	smooth,
	stillFrame,
	wave,
	type Cam,
	type Layout
} from './camera.js';
import { HazeGL, loadPlate, type Plate } from './haze-gl.js';
import { BRIGHT, MOBILE_QUERY, mediaUrl, scenes } from './scenes.js';
import { buildPoly, drawThread, type ThreadPoint } from './thread.js';

export type Mode = 'still' | 'live';

const LAST = SCENE_COUNT - 1;
const ease = (t: number) => t * t * (3 - 2 * t);

type Rect = { cx: number; cy: number; rx: number; ry: number };

/** Thread points of scene `i` in CSS px. `depthAt` is null for a still frame. */
function threadPoints(
	i: number,
	cam: Cam,
	layout: Layout,
	w: number,
	h: number,
	depthAt: ((u: number, v: number) => number) | null,
	grab: number,
	release: number,
	doorXs: number[]
): ThreadPoint[] {
	const level = LEVEL * h;
	const mid: ThreadPoint[] = [];
	if (i === LAST) {
		for (const x of doorXs) mid.push({ x, y: level, d: 0.42, node: 1 });
	} else {
		const def = scenes[i];
		const list = def.thread
			.map((a) => (layout.mobile ? { ...a, ...cutPoint(a.u, a.v, def.cut) } : a))
			.filter((a) => a.u > -0.25 && a.u < 1.25);
		list.forEach((a, k) => {
			const d = depthAt ? depthAt(clamp(a.u), a.v) : 0.6;
			const s = project(cam, a.u, a.v, d);
			const m = ease(wave(grab, k, list.length)) * (1 - ease(wave(release, k, list.length)));
			mid.push({
				x: s.x * w,
				y: lerp(level, s.y * h, m),
				d: lerp(0.34, d, m),
				node: a.node ? smooth(0.55, 1, m) : 0
			});
		});
	}
	const first = mid.length ? mid[0].x : 0;
	const last = mid.length ? mid[mid.length - 1].x : w;
	return [
		{ x: Math.min(-0.08 * w, first - 0.12 * w), y: level, d: 0.34, node: 0 },
		...mid,
		{ x: Math.max(1.08 * w, last + 0.12 * w), y: level, d: 0.34, node: 0 }
	];
}

function sizeCanvas(c: HTMLCanvasElement, w: number, h: number, dpr: number) {
	const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
	if (c.width !== cw || c.height !== ch) {
		c.width = cw;
		c.height = ch;
	}
}

function doorNodes(root: HTMLElement, box: DOMRect): number[] {
	return [...root.querySelectorAll<HTMLElement>('[data-door-node]')].map((el) => {
		const r = el.getBoundingClientRect();
		return r.left - box.left;
	});
}

/** Draw every scene's thread once, on the canvas inside its own section. */
function drawStill(root: HTMLElement, mobile: boolean) {
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	root.querySelectorAll<HTMLElement>('[data-scene]').forEach((section) => {
		const i = Number(section.dataset.scene);
		const canvas = section.querySelector<HTMLCanvasElement>('canvas.still');
		if (!canvas) return;
		const box = section.getBoundingClientRect();
		const w = box.width, h = box.height;
		if (w < 2 || h < 2) return;
		sizeCanvas(canvas, w, h, dpr);
		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, w, h);
		const layout: Layout = { mobile, aspect: w / h };
		const cam =
			i === LAST
				? sceneCam(camSpec(scenes[0], mobile), layout, 0)
				: sceneCam(camSpec(scenes[i], mobile), layout, 0, undefined, stillFrame(camSpec(scenes[i], mobile), i));
		const pts = threadPoints(i, cam, layout, w, h, null, 1, 0, doorNodes(section, box));
		drawThread(ctx, buildPoly(pts), pts, { reveal: 1, alpha: 1, scale: mobile ? 0.9 : 1, comets: [] });
	});
}

export function startHaze(root: HTMLElement, onMode: (m: Mode) => void): () => void {
	const stage = root.querySelector<HTMLElement>('.stage');
	const glCanvas = root.querySelector<HTMLCanvasElement>('canvas.gl');
	const threadCanvas = root.querySelector<HTMLCanvasElement>('canvas.thread');
	if (!stage || !glCanvas || !threadCanvas) return () => {};

	const reduce = matchMedia('(prefers-reduced-motion: reduce)');
	const phone = matchMedia(MOBILE_QUERY);
	let stop: () => void = () => {};

	function still() {
		onMode('still');
		let raf = 0;
		const draw = () => {
			raf = 0;
			drawStill(root, phone.matches);
		};
		const queue = () => {
			if (!raf) raf = requestAnimationFrame(draw);
		};
		const ro = new ResizeObserver(queue);
		ro.observe(root);
		queue();
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
		};
	}

	function live(gl: HazeGL) {
		onMode('live');
		const ctx = threadCanvas!.getContext('2d');
		const islands = [...root.querySelectorAll<HTMLElement>('[data-scene] .island')];
		const sections = [...root.querySelectorAll<HTMLElement>('[data-scene]')];
		const ticks = [...root.querySelectorAll<HTMLElement>('.rail [data-tick]')];
		const cue = root.querySelector<HTMLElement>('.cue');
		const credit = root.querySelector<HTMLElement>('.credit');
		const doorLinks = [...root.querySelectorAll<HTMLElement>('[data-door]')];
		let doorsOpen: boolean | null = null;
		const debug = location.search.includes('haze-debug');

		let w = 1, h = 1, dpr = 1, mobile = phone.matches;
		let rects: Rect[] = [];
		let doorXs: number[] = [];
		const plates = new Map<number, { plate: Plate | null; variant: boolean }>();
		let p = -1;
		let hold = 0;
		let shown = false;
		let readyAt = 0;
		let last = 0;
		let raf = 0;
		let onScreen = true;
		let disposed = false;
		const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
		let activeTick = -1;

		function measure() {
			const box = stage!.getBoundingClientRect();
			w = Math.max(1, box.width);
			h = Math.max(1, box.height);
			const raw = Math.min(window.devicePixelRatio || 1, 2);
			dpr = Math.min(raw, Math.sqrt(6.2e6 / (w * h)));
			gl.setSize(w, h, dpr);
			sizeCanvas(threadCanvas!, w, h, dpr);
			rects = islands.map((el) => ({
				cx: (el.offsetLeft + el.offsetWidth / 2) / w,
				cy: (el.offsetTop + el.offsetHeight / 2) / h,
				rx: (el.offsetWidth * 0.78 + 40) / w,
				ry: (el.offsetHeight * 0.95 + 40) / h
			}));
			doorXs = doorNodes(sections[LAST], box);
			if (mobile !== phone.matches) {
				mobile = phone.matches;
				for (const e of plates.values()) e.plate?.dispose();
				plates.clear();
			}
		}

		function ensure(i: number) {
			if (i < 0 || i >= LAST || plates.has(i)) return;
			const variant = mobile;
			const entry = { plate: null as Plate | null, variant };
			plates.set(i, entry);
			loadPlate(mediaUrl(scenes[i].plate, variant), mediaUrl(scenes[i].depth, variant), gl.maxAnisotropy).then(
				(plate) => {
					if (disposed || plates.get(i) !== entry) return plate.dispose();
					entry.plate = plate;
					gl.warm(plate);
				},
				() => {
					// Leave the entry empty: the scene stays in fog rather than breaking the page.
				}
			);
		}

		function prune(i: number) {
			for (const [k, e] of plates) {
				if (Math.abs(k - i) > 1) {
					e.plate?.dispose();
					plates.delete(k);
				}
			}
		}

		function target() {
			const r = root.getBoundingClientRect();
			const range = Math.max(1, root.offsetHeight - stage!.offsetHeight);
			return clamp(-r.top / range) * TOTAL;
		}

		function fogColour(i: number, t: number): [number, number, number] {
			const eff = (k: number) => {
				const s = scenes[Math.min(k, LAST - 1)];
				return s.fog.map((c) => Math.min(1, c * s.gain));
			};
			const a = eff(i);
			let b = a, m = 0;
			if (i < LAST - 1 && t > 0.78) {
				b = eff(i + 1);
				m = 0.5 * smooth(0.78, 1, t);
			} else if (i > 0 && i < LAST && t < 0.2) {
				b = eff(i - 1);
				m = 0.5 * (1 - smooth(0, 0.2, t));
			}
			return [lerp(a[0], b[0], m), lerp(a[1], b[1], m), lerp(a[2], b[2], m)];
		}

		function frame(now: number) {
			raf = 0;
			if (disposed) return;
			const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
			last = now;
			const time = now / 1000;

			const goal = target();
			if (p < 0) p = goal;
			p += (goal - p) * (1 - Math.exp(-dt * 8));
			if (Math.abs(goal - p) < 0.0004) p = goal;
			mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 3));
			mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 3));

			const { i, t } = locate(p);
			ensure(i);
			ensure(i + 1);
			if (i > 0 && t < 0.3) ensure(i - 1);
			prune(i);

			const plate = i < LAST ? (plates.get(i)?.plate ?? null) : null;
			const ready = i === LAST || plate !== null;
			if (ready && !shown) {
				shown = true;
				readyAt = time;
				stage!.classList.add('ready');
			}
			// A plate that is still loading stays behind full fog, then the fog thins out.
			hold = ready ? Math.max(0, hold - dt * 1.6) : shown ? 1 : 0;
			const fog = Math.max(fogAt(i, t), ease(hold));
			const clear = clearAt(i, t);

			const layout: Layout = { mobile, aspect: w / h };
			const spec = camSpec(scenes[Math.min(i, LAST - 1)], mobile);
			const sway = {
				x: 0.003 * Math.sin(time * 0.23) + mouse.x * 0.012,
				y: 0.002 * Math.sin(time * 0.31 + 1.3) + mouse.y * 0.007
			};
			const cam = sceneCam(spec, layout, i === LAST ? 1 : t, sway);

			const island = islandAt(i, t);
			const rect = rects[i] ?? { cx: 0.5, cy: 0.5, rx: 0.3, ry: 0.2 };
			gl.render({
				cam,
				plate,
				fog,
				haze: 1,
				clear,
				bank: spec.bank,
				gain: scenes[Math.min(i, LAST - 1)].gain,
				fogCol: fogColour(i, t),
				bright: BRIGHT,
				time,
				travel: p,
				text: [rect.cx, rect.cy, rect.rx, rect.ry],
				textA: i === LAST ? 0 : 0.6 * island.opacity
			});

			// Thread.
			if (ctx) {
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				ctx.clearRect(0, 0, w, h);
				const since = shown ? time - readyAt : 0;
				const reveal = easeOut((since - 0.15) / 1.5);
				const intro = ease(clamp((since - 0.9) / 2.2));
				const { grab, release } = attachAt(i, t, intro);
				const pts = threadPoints(i, cam, layout, w, h, plate ? plate.depthAt : null, plate || i === LAST ? grab : 0, release, doorXs);
				const poly = buildPoly(pts);
				if (debug) (window as unknown as Record<string, unknown>).__haze = { i, t, p, cam, pts, fog, w, h };
				const run = poly.length + 420;
				const head = ((time * 0.075 + p * 0.55) % 1) * run;
				drawThread(ctx, poly, pts, {
					reveal,
					alpha: shown ? 1 : 0,
					scale: mobile ? 0.9 : 1,
					comets: [head - 140, ((head + run / 2) % run) - 140]
				});
			}

			// Text islands, rail, cue.
			const drift = (0.42 - t) * (mobile ? 10 : 30);
			islands.forEach((el, k) => {
				const o = k === i ? island.opacity : 0;
				if (k === i) {
					const y = (1 - island.rise) * 16 - island.leave * 12;
					el.style.transform = `translate3d(${(k === LAST ? 0 : drift).toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
				}
				el.style.opacity = o.toFixed(3);
				// The doors stay focusable while unseen (focus brings them on screen); the rest is hidden.
				if (k !== LAST) el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
			});
			const open = i === LAST && island.opacity > 0.5;
			if (open !== doorsOpen) {
				doorsOpen = open;
				doorLinks.forEach((a) => (a.style.pointerEvents = open ? 'auto' : 'none'));
			}
			if (i !== activeTick) {
				activeTick = i;
				ticks.forEach((el, k) => el.toggleAttribute('data-on', k === i));
			}
			if (cue) cue.style.opacity = (1 - smooth(0.03, 0.16, p)).toFixed(3);
			if (credit) credit.style.opacity = (1 - clear).toFixed(3);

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
		// A door reached by keyboard must be on screen: jump to the end of the stage.
		const onFocus = (e: FocusEvent) => {
			if (!(e.target instanceof HTMLElement) || !e.target.closest('[data-door]')) return;
			const top = root.getBoundingClientRect().top + scrollY;
			const end = top + root.offsetHeight - stage!.offsetHeight;
			if (scrollY < end - 4) scrollTo({ top: end });
		};
		addEventListener('pointermove', onPointer, { passive: true });
		document.addEventListener('visibilitychange', kick);
		root.addEventListener('focusin', onFocus);
		measure();
		kick();

		return () => {
			disposed = true;
			cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
			removeEventListener('pointermove', onPointer);
			document.removeEventListener('visibilitychange', kick);
			root.removeEventListener('focusin', onFocus);
			for (const e of plates.values()) e.plate?.dispose();
			plates.clear();
			gl.dispose();
			stage!.classList.remove('ready');
			islands.forEach((el) => el.removeAttribute('style'));
			doorLinks.forEach((a) => a.removeAttribute('style'));
			if (cue) cue.removeAttribute('style');
			if (credit) credit.removeAttribute('style');
		};
	}

	function boot() {
		stop();
		if (reduce.matches) {
			stop = still();
			return;
		}
		let gl: HazeGL | null = null;
		try {
			gl = new HazeGL(glCanvas!);
		} catch {
			gl = null;
		}
		stop = gl ? live(gl) : still();
	}

	// Tearing the live stage down forces its WebGL context to be lost, so it cannot be booted again on
	// the same canvas. A change of the preference while the page is open is rare: load the page again
	// and let it start in the right mode.
	const reload = () => location.reload();
	reduce.addEventListener('change', reload);
	boot();
	return () => {
		reduce.removeEventListener('change', reload);
		stop();
	};
}
