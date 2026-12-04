// Drives the stage. Live: one loop reads the scroll position and updates the WebGL plate, the thread
// canvas and the text islands from the same camera. Still (reduced motion, or no WebGL): no loop, no
// pinning; each scene is a plain section and its thread is drawn once on its own canvas.
import {
	EDGE_W,
	JITTER,
	LEVEL,
	SLOPE,
	SLOPE_AT,
	SCENE_COUNT,
	SCENE_LEN,
	TOTAL,
	camSpec,
	camTime,
	clamp,
	clearAt,
	crossAt,
	cutPoint,
	easeOut,
	fogAt,
	grabAt,
	islandAt,
	lerp,
	locate,
	project,
	riseAt,
	riseEdge,
	sceneCam,
	sceneTime,
	sinkAt,
	sinkEdge,
	smooth,
	stillFrame,
	visible,
	wave,
	type Cam,
	type Layout
} from './camera.js';
import { HazeGL, loadPlate, type Layer, type Plate } from './haze-gl.js';
import { BRIGHT, MOBILE_QUERY, mediaUrl, scenes } from './scenes.js';
import { buildPoly, drawThread, type ThreadPoint } from './thread.js';

export type Mode = 'still' | 'live';

const LAST = SCENE_COUNT - 1;
const ease = (t: number) => t * t * (3 - 2 * t);

type Rect = { cx: number; cy: number; rx: number; ry: number };

/** A thread point on an object: where the object is (`oy`) and how firmly the thread holds it (`m`). */
type Anchor = ThreadPoint & { oy: number; m: number };

/**
 * The anchors of plate scene `k` in CSS px, in their own order, resting on the level line where the
 * thread does not hold them. `hold(j, n, depth, y)` is how firmly the thread holds anchor j (0 not at
 * all, 1 on the object). `depthAt` is null for a still frame.
 */
function anchorPoints(
	k: number,
	cam: Cam,
	layout: Layout,
	w: number,
	h: number,
	depthAt: ((u: number, v: number) => number) | null,
	hold: (j: number, n: number, d: number, y: number) => number,
	rest = LEVEL * h
): Anchor[] {
	const def = scenes[k];
	const list = def.thread
		.map((a) => (layout.mobile ? { ...a, ...cutPoint(a.u, a.v, def.cut) } : a))
		.filter((a) => a.u > -0.25 && a.u < 1.25);
	return list.map((a, j) => {
		const d = depthAt ? depthAt(clamp(a.u), a.v) : 0.6;
		const s = project(cam, a.u, a.v, d);
		const m = hold(j, list.length, d, s.y);
		return {
			x: s.x * w,
			y: lerp(rest, s.y * h, m),
			oy: s.y * h,
			m,
			d: lerp(0.34, d, m),
			node: a.node ? smooth(0.55, 1, m) : 0
		};
	});
}

/** Height of a run of points at `x` (straight between points, `rest` beyond its ends). */
function heightAt(run: ThreadPoint[], x: number, rest: number): number {
	let lx = -Infinity, ly = rest;
	for (const q of [...run].sort((p, r) => p.x - r.x)) {
		if (q.x >= x) return lx === -Infinity ? rest : lerp(ly, q.y, (x - lx) / Math.max(1e-6, q.x - lx));
		lx = q.x;
		ly = q.y;
	}
	return rest;
}

/**
 * Two runs on screen at once (outgoing and incoming plate): a point the thread does not hold rests on
 * the other run's line instead of the level line. Otherwise the loose points of one plate pull the
 * line down between the held points of the other in sharp dips and loops.
 */
function restOnEachOther(a: Anchor[], b: ThreadPoint[], rest: number): ThreadPoint[] {
	return a.map((q) => ({ ...q, y: lerp(heightAt(b, q.x, rest), q.oy, q.m) }));
}

/** Merge two runs of points by x, keeping each run's own order (a stable merge, not a sort). */
function mergeByX(a: ThreadPoint[], b: ThreadPoint[]): ThreadPoint[] {
	const out: ThreadPoint[] = [];
	let i = 0, j = 0;
	while (i < a.length || j < b.length) {
		if (j >= b.length || (i < a.length && a[i].x <= b[j].x)) out.push(a[i++]);
		else out.push(b[j++]);
	}
	return out;
}

/** Close the line off screen on both sides, resting at height `rest` (the level line by default). */
function capped(mid: ThreadPoint[], w: number, h: number, rest = LEVEL * h): ThreadPoint[] {
	const first = mid.length ? Math.min(...mid.map((q) => q.x)) : 0;
	const last = mid.length ? Math.max(...mid.map((q) => q.x)) : w;
	return [
		{ x: Math.min(-0.08 * w, first - 0.12 * w), y: rest, d: 0.34, node: 0 },
		...mid,
		{ x: Math.max(1.08 * w, last + 0.12 * w), y: rest, d: 0.34, node: 0 }
	];
}

type Spot = { x: number; y: number };

/**
 * The door nodes of the last scene. The thread settles from the level line onto the doors' own
 * line as they come up (`settle` 0..1): on desktop that is the level line itself, on phones it is
 * lower, under the door stack.
 */
const doorPoints = (nodes: Spot[], h: number, node: number, settle: number): ThreadPoint[] =>
	nodes.map((n) => ({ x: n.x, y: lerp(LEVEL * h, n.y, settle), d: 0.42, node }));

/** Height the line rests at when the doors are there. */
const doorRest = (nodes: Spot[], h: number, settle: number) =>
	nodes.length ? lerp(LEVEL * h, nodes[0].y, settle) : LEVEL * h;

function sizeCanvas(c: HTMLCanvasElement, w: number, h: number, dpr: number) {
	const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
	if (c.width !== cw || c.height !== ch) {
		c.width = cw;
		c.height = ch;
	}
}

/**
 * Where the door nodes sit inside `section`, in CSS px. Read from the layout offsets (not the boxes)
 * so the doors' rise transform does not shift them; nodes hidden by the layout are skipped.
 */
function doorNodes(section: HTMLElement): Spot[] {
	return [...section.querySelectorAll<HTMLElement>('[data-door-node]')]
		.filter((el) => el.getClientRects().length > 0)
		.map((el) => {
			let x = 0, y = 0;
			let n: HTMLElement | null = el;
			while (n && n !== section) {
				x += n.offsetLeft;
				y += n.offsetTop;
				n = n.offsetParent as HTMLElement | null;
			}
			return { x, y };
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
		const mid =
			i === LAST
				? doorPoints(doorNodes(section), h, 1, 1)
				: anchorPoints(
						i,
						sceneCam(camSpec(scenes[i], mobile), layout, 0, undefined, stillFrame(camSpec(scenes[i], mobile), i)),
						layout,
						w,
						h,
						null,
						() => 1
					);
		const pts = capped(mid, w, h, i === LAST ? doorRest(doorNodes(section), h, 1) : undefined);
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
		let doorSpots: Spot[] = [];
		// Plates kept on the GPU: the current scene and its neighbours. `bornAt` is when it arrived, so a
		// plate that comes late surfaces through the haze instead of popping in.
		const plates = new Map<number, { plate: Plate | null; variant: boolean; bornAt: number }>();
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
			doorSpots = doorNodes(sections[LAST]);
			if (mobile !== phone.matches) {
				mobile = phone.matches;
				for (const e of plates.values()) e.plate?.dispose();
				plates.clear();
			}
		}

		function ensure(i: number) {
			if (i < 0 || i >= LAST || plates.has(i)) return;
			const variant = mobile;
			const entry = { plate: null as Plate | null, variant, bornAt: 0 };
			plates.set(i, entry);
			loadPlate(mediaUrl(scenes[i].plate, variant), mediaUrl(scenes[i].depth, variant, 'depth'), gl.maxAnisotropy).then(
				(plate) => {
					if (disposed || plates.get(i) !== entry) return plate.dispose();
					entry.plate = plate;
					// The opening plate is already on screen as the poster: no surfacing for it.
					entry.bornAt = shown ? performance.now() / 1000 : -10;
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

			// Which plates are on screen: one, or two while a change of scene is under way.
			const cross = crossAt(p);
			const kA = cross ? cross.k : i;
			const kB = cross ? cross.k + 1 : -1;
			const x = cross ? cross.x : 0;
			const plateOf = (k: number) => (k >= 0 && k < LAST ? (plates.get(k)?.plate ?? null) : null);
			// A plate that arrived just now surfaces over 0.9 s (nearest first), like a rising one.
			const arrival = (k: number) => {
				const e = plates.get(k);
				return e && e.plate ? smooth(0, 0.9, time - e.bornAt) : 0;
			};
			const plateA = plateOf(kA);
			const plateB = plateOf(kB);
			const sink = cross ? sinkAt(x, cross.k) : 0;
			const rise = cross ? riseAt(x) : 1;
			const edgeA = sinkEdge(Math.max(sink, 1 - arrival(kA)));
			const edgeB = riseEdge(Math.min(rise, arrival(kB)));

			// The plate that carries the frame; if it has not arrived, hold the haze over everything.
			// During a change of scene the outgoing plate carries the frame for as long as it shows: if
			// the incoming one is late, the outgoing one finishes sinking as it would anyway (the late
			// plate simply has nothing to show yet) and only then does the haze hold. Holding it from the
			// midpoint on would blank a plate that is still half in view.
			const main = cross ? (x < 0.5 ? kA : kB) : i;
			const ready = main === LAST || plateOf(main) !== null || (cross !== null && plateA !== null);
			if (ready && !shown) {
				shown = true;
				readyAt = time;
				stage!.classList.add('ready');
			}
			// It gathers over a third of a second rather than in one frame: at the end of a change of
			// scene whose incoming plate is still missing, the haze would otherwise jump.
			hold = ready ? Math.max(0, hold - dt * 1.6) : shown ? Math.min(1, hold + dt * 3) : 0;
			const fog = Math.max(cross ? fogAt(x) : 0, ease(hold));
			const clear = clearAt(p);

			const layout: Layout = { mobile, aspect: w / h };
			const sway = {
				x: 0.003 * Math.sin(time * 0.23) + mouse.x * 0.012,
				y: 0.002 * Math.sin(time * 0.31 + 1.3) + mouse.y * 0.007
			};
			const camOf = (k: number) => {
				const kk = Math.min(k, LAST - 1);
				return sceneCam(camSpec(scenes[kk], mobile), layout, k >= LAST ? 1 : camTime(kk, sceneTime(kk, p)), sway);
			};
			const camA = camOf(kA);
			const layerA: Layer = { cam: camA, plate: plateA, edge: edgeA, gain: scenes[Math.min(kA, LAST - 1)].gain };
			const layerB: Layer | null =
				kB >= 0 && kB < LAST ? { cam: camOf(kB), plate: plateB, edge: edgeB, gain: scenes[kB].gain } : null;
			// The ground fog swells while one plate goes under and the next comes up.
			const bankA = camSpec(scenes[Math.min(kA, LAST - 1)], mobile).bank;
			const bankB = layerB ? camSpec(scenes[kB], mobile).bank : bankA;
			const bank = Math.min(1, lerp(bankA, bankB, smooth(0.2, 0.8, x)) + (cross ? 0.4 * fogAt(x) / 0.26 : 0));

			const island = islandAt(i, t);
			const own = rects[i] ?? { cx: 0.5, cy: 0.5, rx: 0.3, ry: 0.2 };
			// The doors come up while the pipes are still sinking. The haze gathers where they will
			// stand just before they do, so their words never sit on valves and flanges; the pipes go
			// on showing around them until the air has cleared.
			const veil = rects[LAST] ? 0.95 * smooth(LAST - 0.06, LAST + 0.08, p / SCENE_LEN) : 0;
			const ownA = i === LAST ? 0 : 0.6 * island.opacity;
			const rect = veil > ownA ? rects[LAST] : own;
			gl.render({
				a: layerA,
				b: layerB,
				edgeW: EDGE_W,
				jitter: JITTER,
				slope: SLOPE,
				slopeAt: SLOPE_AT,
				fog,
				haze: 1,
				clear,
				bank,
				fogCol: fogColour(i, t),
				bright: BRIGHT,
				time,
				travel: p,
				text: [rect.cx, rect.cy, rect.rx, rect.ry],
				textA: Math.max(veil, ownA)
			});

			// Thread. It holds an object while the object shows: it lets go of the outgoing plate's
			// anchors as each sinks (far first) and catches the incoming plate's as each surfaces (near
			// first), so it is caught somewhere through a change of scene instead of lying flat.
			if (ctx) {
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				ctx.clearRect(0, 0, w, h);
				const since = shown ? time - readyAt : 0;
				const reveal = easeOut((since - 0.15) / 1.5);
				const intro = ease(clamp((since - 0.9) / 2.2));
				// Where the line rests: the level line, or the doors' line once they are up.
				const atDoors = i === LAST || kB === LAST;
				const doors = atDoors ? islandAt(LAST, Math.max(0, sceneTime(LAST, p))).rise : 0;
				const settle = ease(doors);
				const rest = atDoors ? doorRest(doorSpots, h, settle) : LEVEL * h;
				const runOf = (k: number, plate: Plate | null, cam: Cam, edge: number, early: number) => {
					if (k < 0 || k >= LAST || !plate) return [];
					const grab = grabAt(k, sceneTime(k, p), intro);
					return anchorPoints(
						k,
						cam,
						layout,
						w,
						h,
						plate.depthAt,
						(j, n, d, y) => ease(wave(grab, j, n)) * visible(d - early, y, edge),
						rest
					);
				};
				const runA = runOf(kA, plateA, camA, edgeA, 0.12);
				const runB = layerB ? runOf(kB, plateB, layerB.cam, edgeB, 0.04) : [];
				const door = atDoors ? doorPoints(doorSpots, h, doors, settle) : [];
				// Each plate's loose points lie along the other's line (see restOnEachOther).
				const other = mergeByX(runB, door);
				const mid = mergeByX(
					mergeByX(restOnEachOther(runA, other, rest), restOnEachOther(runB, runA, rest)),
					door
				);
				const pts = capped(mid, w, h, rest);
				const poly = buildPoly(pts);
				if (debug)
					(window as unknown as Record<string, unknown>).__haze = {
						i,
						t,
						p,
						cam: camA,
						pts,
						fog,
						w,
						h,
						extra: { kA, kB, x: +x.toFixed(3), sink: +sink.toFixed(3), rise: +rise.toFixed(3), clear: +clear.toFixed(3) }
					};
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
