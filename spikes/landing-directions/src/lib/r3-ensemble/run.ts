// Runs the bundle on a page: measures the page, builds the shapes for it, and on every frame
// turns the scroll position into what the canvas draws and how visible each scene's text is.
//
// The page marks its parts: [data-stage] (the tall section), [data-scene] (each scene's block, in
// order), [data-screen] (a probe one small-viewport tall), [data-rails] (the width the list sits
// in), [data-rung] (an element whose top edge is a rule), [data-door] (a door's drawing box, in
// the order of the research areas), [data-foot] (the footer).
import { Bundle, type Layer } from './gl.js';
import { DOORS, LADDER, LAYERS, PINNED, buildKey, buildTail, keys, sceneAt, stageAt, stillKey, strandData, textAt } from './score.js';
import { stageView, type View } from './shapes.js';
import { makeStrands, type Strand } from './strands.js';
import type { Geo } from './tail.js';

export type Handle = { destroy(): void; hot(area: number): void };
type Options = {
	/** No motion: the scenes stand one under another and the canvas draws each where it stands. */
	still: boolean;
	/** The first frame is on the canvas. */
	onready(): void;
	/** There is no drawing surface (or it was lost). */
	onfail(): void;
};

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function run(root: HTMLElement, canvas: HTMLCanvasElement, { still, onready, onfail }: Options): Handle {
	let bundle: Bundle;
	try {
		bundle = new Bundle(canvas);
	} catch {
		onfail();
		return { destroy() {}, hot() {} };
	}
	const $ = <T extends HTMLElement>(q: string) => root.querySelector<T>(q);
	const $$ = <T extends HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)];
	const stage = $('[data-stage]')!;
	const screen = $('[data-screen]')!;
	const scenes = $$('[data-scene]');

	let W = 0;
	let H = 0;
	let view: View | null = null;
	let strands: Strand[] = [];
	let n = 0;
	let geo: Geo | null = null;
	let geoKey = '';
	let pos = new Float32Array(0);
	let col = new Uint8Array(0);
	/** how many of the stage's shapes are built */
	let built = 0;
	let origin = 0;
	let sceneTops: number[] = [];
	let head = 72;
	let job = 0;

	let p = 0;
	let hot = -1;
	let time = 0;
	let last = 0;
	let raf = 0;
	let ready = false;
	let dead = false;
	const turn: [number, number] = [0, 0];
	const aim: [number, number] = [0, 0];

	const pageY = (el: Element) => el.getBoundingClientRect().top + scrollY;

	const measureTail = (v: View): Geo | null => {
		const rails = $('[data-rails]');
		const doors = $$('[data-door]');
		const foot = $('[data-foot]');
		if (!rails || !doors.length || !foot) return null;
		const r = rails.getBoundingClientRect();
		const gap = Math.min(r.left * 0.5, 30);
		const rungs: number[] = [];
		for (const el of $$('[data-rung]')) {
			const y = Math.round(pageY(el) - origin);
			if (!rungs.some((v) => Math.abs(v - y) < 3)) rungs.push(y);
		}
		const last = $('[data-rung-end]');
		if (last) rungs.push(Math.round(last.getBoundingClientRect().bottom + scrollY - origin));
		rungs.sort((a, b) => a - b);
		const boxes = doors.map((el) => {
			const b = el.getBoundingClientRect();
			return { x: b.left, y: b.top + scrollY - origin, w: b.width, h: b.height };
		});
		const stacked = boxes.length > 1 && boxes[1].y > boxes[0].y + 10;
		const header = Math.min(...boxes.map((b) => b.y)) - (stacked ? 20 : 34) * v.u;
		return {
			w: W,
			u: v.u,
			left: r.left - gap,
			right: r.right + gap,
			rungs: rungs.length ? rungs : [0],
			split: header - 44 * v.u,
			header,
			doors: boxes,
			foot: Math.round(pageY(foot) - origin),
			stacked,
			screen: H
		};
	};

	/** Reads the page and (re)builds whatever no longer fits it. */
	const fit = () => {
		if (dead) return;
		const w = document.documentElement.clientWidth;
		const h = screen.clientHeight;
		if (!w || !h) return;
		head = parseFloat(getComputedStyle(root).getPropertyValue('--head')) || 72;
		origin = stage.offsetTop + stage.offsetHeight;
		sceneTops = scenes.map((el) => pageY(el));
		// a phone's address bar changes the height a little as it hides: the shapes keep
		const sameStage = view && w === W && Math.abs(h - H) < 90;
		if (!sameStage) {
			W = w;
			H = h;
			const rails = $('[data-rails]')?.getBoundingClientRect();
			const rail = rails ? rails.left - Math.min(rails.left * 0.5, 30) : 0.03 * w;
			view = stageView(w, h, rail);
			const count = view.kind === 'phone' || w < 700 ? 440 : 820;
			const points = view.kind === 'phone' ? 160 : 192;
			if (count !== strands.length || points !== n) {
				strands = makeStrands(count);
				n = points;
				pos = new Float32Array(count * n * 4 * LAYERS);
				col = new Uint8Array(count * n * 4 * LAYERS);
			}
			geoKey = '';
			built = 0;
			const mine = ++job;
			const per = strands.length * n * 4;
			const one = (key: number) => buildKey(key, strands, n, view!, pos.subarray(key * per, (key + 1) * per), col.subarray(key * per, (key + 1) * per));
			// the opening first, so there is something to draw at once; the rest follow in the gaps
			one(0);
			one(1);
			built = 2;
			bundle.load(n, strands.length, LAYERS, pos, col, strandData(strands));
			const more = () => {
				if (dead || mine !== job) return;
				one(built);
				bundle.patch(built, 1, pos.subarray(built * per, (built + 1) * per), col.subarray(built * per, (built + 1) * per));
				built++;
				if (built < keys.length) setTimeout(more, 0);
				else draw();
			};
			setTimeout(more, 0);
		}
		const g = measureTail(view!);
		const key = JSON.stringify(g);
		if (g && key !== geoKey) {
			geo = g;
			geoKey = key;
			const per = strands.length * n * 4;
			const tail = buildTail(strands, n, g);
			pos.set(tail.pos, LADDER * per);
			col.set(tail.col, LADDER * per);
			bundle.patch(LADDER, 2, tail.pos, tail.col);
		}
		draw();
	};

	const layers: Layer[] = [];
	const draw = () => {
		if (dead || !view) return;
		if (bundle.lost) {
			dead = true;
			onfail();
			return;
		}
		const y = scrollY;
		const hc = canvas.clientHeight;
		const top = stage.offsetTop;
		layers.length = 0;
		if (still) {
			scenes.forEach((_, k) => {
				const dy = sceneTops[k] - y;
				const key = stillKey(k);
				if (key < built && dy > -H - 60 && dy < hc + 60) layers.push({ a: key, b: key, mix: 0, sweep: 0, gather: 0, dy, reveal: 2, ordered: false, alpha: 1, hot: -1 });
			});
		} else {
			const dy = Math.min(0, top + PINNED * H - y);
			if (dy > -H - 60) {
				const at = stageAt(p);
				// a shape still being built is not shown yet
				const mix = at.b < built ? at.mix : 0;
				layers.push({ a: Math.min(at.a, built - 1), b: at.b < built ? at.b : Math.min(at.a, built - 1), mix, sweep: at.sweep, gather: at.gather, dy, reveal: 2, ordered: false, alpha: 1, hot: -1 });
			}
		}
		if (geo) {
			const dy = origin - y;
			const end = document.documentElement.scrollHeight - innerHeight;
			if (dy < hc + 60 && dy + geo.split > -60) {
				const reveal = still ? 2 : (0.9 * hc - dy) / Math.max(1, geo.split);
				layers.push({ a: LADDER, b: LADDER, mix: 0, sweep: 0, gather: 0, dy, reveal, ordered: true, alpha: 1, hot: -1 });
			}
			if (dy + geo.split < hc + 60) {
				let reveal = 2;
				if (!still) {
					const atEnd = 1.25 * clamp(1 - (end - y) / (0.22 * hc), 0, 1);
					if (geo.stacked) reveal = 0.1 + (0.8 * (0.86 * hc - dy - geo.header)) / Math.max(1, geo.foot - geo.header);
					else {
						const enters = origin + geo.header - 0.94 * hc;
						reveal = (y - enters) / Math.max(1, Math.min(0.6 * hc, (end - enters) * 0.85));
					}
					reveal = Math.max(reveal, atEnd);
				}
				layers.push({ a: DOORS, b: DOORS, mix: 0, sweep: 0, gather: 0, dy, reveal, ordered: true, alpha: 1, hot });
			}
		}
		bundle.draw(layers, W, hc, Math.min(devicePixelRatio || 1, 2), time, still ? [0, 0] : turn, head, still ? 0 : 3 * view.u);
		if (!ready) {
			ready = true;
			onready();
		}
	};

	/** The text of each scene follows the stage. */
	const words = () => {
		scenes.forEach((el, k) => {
			if (still) {
				el.style.opacity = '';
				el.style.transform = '';
				el.style.pointerEvents = '';
				return;
			}
			const v = textAt(k, p);
			el.style.opacity = v.toFixed(3);
			el.style.transform = v < 1 ? `translate3d(0, ${((1 - v) * 10).toFixed(1)}px, 0)` : '';
			el.style.pointerEvents = v < 0.5 ? 'none' : '';
		});
	};

	const frame = (now: number) => {
		raf = 0;
		if (dead) return;
		const dt = Math.min(0.05, (now - last) / 1000 || 0);
		last = now;
		time += dt;
		const want = clamp((scrollY - stage.offsetTop) / Math.max(1, H), 0, PINNED + 0.2);
		// the stage eases after the scroll; what scrolls with the page does not
		p = Math.abs(want - p) < 0.0005 ? want : lerp(p, want, 1 - Math.exp(-dt * 14));
		turn[0] = lerp(turn[0], aim[0] + Math.sin(time * 0.21) * 5, 1 - Math.exp(-dt * 3));
		turn[1] = lerp(turn[1], aim[1] + Math.cos(time * 0.17) * 3.5, 1 - Math.exp(-dt * 3));
		words();
		draw();
		raf = requestAnimationFrame(frame);
	};
	const start = () => {
		if (still || raf || dead || document.hidden) return;
		last = performance.now();
		raf = requestAnimationFrame(frame);
	};
	const stop = () => {
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
	};

	let again = 0;
	const refit = () => {
		clearTimeout(again);
		again = window.setTimeout(fit, 120);
	};
	const onScroll = () => {
		if (still) draw();
	};
	const onMove = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse' || !view) return;
		aim[0] = (e.clientX / W - 0.5) * 22 * view.u;
		aim[1] = (e.clientY / Math.max(1, H) - 0.5) * 14 * view.u;
	};
	const onVisible = () => (document.hidden ? stop() : start());
	// A link in a scene that is not on stage: bring its scene there.
	const onFocus = (e: FocusEvent) => {
		if (still || !(e.target instanceof Element)) return;
		const k = scenes.findIndex((el) => el.contains(e.target as Element));
		if (k < 0) return;
		const to = stage.offsetTop + sceneAt(k) * H;
		if (Math.abs(scrollY - to) > 0.25 * H) scrollTo({ top: to, behavior: 'instant' });
	};

	const ro = new ResizeObserver(refit);
	ro.observe(root);
	addEventListener('resize', refit);
	addEventListener('scroll', onScroll, { passive: true });
	addEventListener('pointermove', onMove, { passive: true });
	document.addEventListener('visibilitychange', onVisible);
	root.addEventListener('focusin', onFocus);
	document.fonts?.ready.then(refit);
	p = clamp((scrollY - stage.offsetTop) / Math.max(1, screen.clientHeight), 0, PINNED + 0.2);
	fit();
	words();
	start();

	return {
		destroy() {
			dead = true;
			stop();
			clearTimeout(again);
			ro.disconnect();
			removeEventListener('resize', refit);
			removeEventListener('scroll', onScroll);
			removeEventListener('pointermove', onMove);
			document.removeEventListener('visibilitychange', onVisible);
			root.removeEventListener('focusin', onFocus);
			for (const el of scenes) {
				el.style.opacity = '';
				el.style.transform = '';
				el.style.pointerEvents = '';
			}
			bundle.dispose();
		},
		hot(area: number) {
			hot = area;
			if (still) draw();
		}
	};
}
