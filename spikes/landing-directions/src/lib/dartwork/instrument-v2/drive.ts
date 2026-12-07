// Runs the stage in the browser: sizes the canvas, reads the layout from the page's own slots,
// and follows scroll and the pointer.
//
// Two modes. Pinned (the default): one canvas the size of the screen stays put while the page
// scrolls, and the scroll position chooses the scene. Flat (reduced motion): no pinning and no
// clock; every scene is drawn once, in place, in its finished state.

import type { Attachment } from 'svelte/attachments';
import { Stage, locate, type Place, type Rect, type Slots, type View } from './stage.js';

export const START = 96; // seconds of record already written when the page opens (the first render shows this moment)

// The opening sweep, the same numbers as the stylesheet's (the server-rendered sheet starts it).
const SWEEP_DELAY = 150;
const SWEEP = 1250;

export function drive(): Attachment<HTMLElement> {
	return (root) => {
		const stage = root.querySelector<HTMLElement>('.stage')!;
		const canvas = root.querySelector<HTMLCanvasElement>('canvas.sheet')!;
		const meterEl = root.querySelector<HTMLElement>('[data-meter]');
		const barEl = root.querySelector<HTMLElement>('header');
		const sceneEls = Array.from(root.querySelectorAll<HTMLElement>('[data-scene]'));
		const nameEls = sceneEls.map((el) => el.querySelector<HTMLElement>('.name'));
		const bodyEls = sceneEls.map((el) => Array.from(el.querySelectorAll<HTMLElement>('.body, .foot')));
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		let sheet = new Stage(innerWidth < 760, START);
		let pinned = false;
		let W = 0;
		let H = 0;
		let top = 0;
		let dpr = 1;
		let slots: Slots[] = [];
		let meter: Rect | null = null;
		let pointer: { x: number; y: number } | null = null;
		let pointerTimer = 0;
		let raf = 0;
		let last = 0;
		let time = START;
		let sweepFrom = NaN; // performance.now() at which the opening sweep began
		const place: Place = { a: 0, b: 0, x: 0, ua: 0, ub: 0 };
		// live: null until the first frame has decided it, so that decision is always applied.
		const shown = sceneEls.map(() => ({ a: -1, y: 999, live: null as boolean | null }));
		const nameOn = nameEls.map(() => null as boolean | null);
		// Where each topic name sits at the index and how wide it is, and how far one stop moves it.
		const nameBox = nameEls.map(() => ({ x: 0, w: 0 }));
		let stop = 0;
		let shownF = NaN;
		let shownTrack = NaN;
		let shownOn = -2;

		const firstTopic = sheet.scenes.findIndex((s) => s.topic);
		const topicCount = sheet.scenes.filter((s) => s.topic).length;

		/** A slot's box relative to its scene, whatever transforms are in play. */
		const boxIn = (el: HTMLElement, scene: HTMLElement): Rect => {
			let x = 0;
			let y = 0;
			let node: HTMLElement | null = el;
			while (node && node !== scene) {
				x += node.offsetLeft;
				y += node.offsetTop;
				node = node.offsetParent as HTMLElement | null;
			}
			return { x, y, w: el.offsetWidth, h: el.offsetHeight };
		};

		const measure = () => {
			slots = sceneEls.map((scene) => {
				const plotEl = scene.querySelector<HTMLElement>('[data-slot="plot"]');
				const ch = Array.from(scene.querySelectorAll<HTMLElement>('[data-slot="ch"]')).map((el) =>
					boxIn(el, scene)
				);
				const plot = plotEl ? boxIn(plotEl, scene) : (ch[0] ?? { x: 0, y: 0, w: 1, h: 1 });
				return { plot, ch };
			});
			meter = null;
			if (pinned && meterEl && meterEl.offsetWidth > 0) meter = boxIn(meterEl, stage);
			top = barEl?.offsetHeight ?? 60;
			stop = parseFloat(getComputedStyle(root).getPropertyValue('--stop')) || 0;
			nameEls.forEach((el, i) => {
				if (!el) return;
				nameBox[i].x = el.offsetLeft;
				nameBox[i].w = el.offsetWidth;
			});
		};

		const size = (c: HTMLCanvasElement, w: number, h: number) => {
			const bw = Math.max(1, Math.round(w * dpr));
			const bh = Math.max(1, Math.round(h * dpr));
			if (c.width !== bw || c.height !== bh) {
				c.width = bw;
				c.height = bh;
			}
		};

		const drawStills = () => {
			sheet.setTime(START);
			sheet.still = true;
			sceneEls.forEach((scene, i) => {
				const still = scene.querySelector<HTMLCanvasElement>('canvas.still');
				const c2 = still?.getContext('2d');
				if (!still || !c2) return;
				const w = scene.offsetWidth;
				const h = scene.offsetHeight;
				size(still, w, h);
				c2.setTransform(dpr, 0, 0, dpr, 0, 0);
				const kind = sheet.scenes[i].kind;
				const u = kind === 'hero' ? 0 : kind === 'molecules' ? 0.5 : 1;
				const view: View = {
					w,
					h,
					top,
					slots,
					place: { a: i, b: i, x: 0, ua: u, ub: u },
					pointer: null,
					meter: null,
					dt: 0,
					intro: 1
				};
				sheet.render(c2, view);
			});
			sheet.still = false;
			root.dataset.live = '';
		};

		const layout = () => {
			const lite = innerWidth < 760;
			if (lite !== sheet.lite) sheet = new Stage(lite, time);
			dpr = Math.min(devicePixelRatio || 1, 2);
			pinned = !reduce.matches;
			// The drawings' places open only once there is something to draw in them.
			root.classList.add('scripted');
			root.classList.toggle('pinned', pinned);
			root.style.setProperty('--len', String(sheet.length));
			W = stage.clientWidth;
			H = stage.clientHeight;
			measure();
			if (pinned) {
				size(canvas, W, H);
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
				for (const s of shown) {
					s.a = -1;
					s.live = null;
				}
				nameOn.fill(null);
				shownF = NaN;
				shownOn = -2;
				if (!raf && document.visibilityState === 'visible') {
					last = 0;
					raf = requestAnimationFrame(frame);
				}
			} else {
				cancelAnimationFrame(raf);
				raf = 0;
				for (const el of sceneEls) {
					el.style.removeProperty('--a');
					el.style.removeProperty('--y');
				}
				for (const els of bodyEls) for (const el of els) el.inert = false;
				for (const el of nameEls) if (el) el.inert = false;
				drawStills();
			}
		};

		const setScene = (i: number, a: number, y: number) => {
			const s = shown[i];
			const live = a > 0.5;
			if (Math.abs(s.a - a) > 0.002) {
				sceneEls[i].style.setProperty('--a', a.toFixed(3));
				s.a = a;
			}
			if (Math.abs(s.y - y) > 0.2) {
				sceneEls[i].style.setProperty('--y', `${y.toFixed(1)}px`);
				s.y = y;
			}
			if (s.live !== live) {
				s.live = live;
				for (const el of bodyEls[i]) el.inert = !live;
				sceneEls[i].toggleAttribute('data-on', live);
			}
		};

		const ease = (v: number) => {
			const t = Math.min(1, Math.max(0, v));
			return t * t * (3 - 2 * t);
		};

		/** Where the sweep that writes the record stands. It began with the server-rendered sheet. */
		const sweep = (ts: number): number => {
			if (sweepFrom !== sweepFrom) {
				let begun = performance.now();
				for (const el of root.querySelectorAll<HTMLElement>('.poster.written')) {
					if (!el.clientWidth) continue;
					const t = el.getAnimations?.()[0]?.currentTime;
					if (typeof t === 'number') begun = performance.now() - t + SWEEP_DELAY;
				}
				// Arriving somewhere down the page, there is no sweep to finish.
				sweepFrom = scrollY > H * 0.25 ? -1e9 : begun;
			}
			return Math.min(1, Math.max(0, (ts - sweepFrom) / SWEEP));
		};

		const frame = (ts: number) => {
			raf = requestAnimationFrame(frame);
			const dt = last ? Math.min((ts - last) / 1000, 0.1) : 0;
			last = ts;
			time += dt;
			sheet.setTime(time);

			const s = Math.min(sheet.length, Math.max(0, scrollY / Math.max(H, 1)));
			locate(sheet.scenes, s, place);
			const two = place.a !== place.b;

			// The words of each scene.
			for (let i = 0; i < sceneEls.length; i++) {
				if (i === place.a) {
					const out = two ? ease(place.x / 0.42) : 0;
					setScene(i, 1 - out, -16 * out);
				} else if (two && i === place.b) {
					const inn = ease((place.x - 0.56) / 0.42);
					setScene(i, inn, 16 * (1 - inn));
				} else setScene(i, 0, 0);
			}

			// The row of topic names: the one being read sits at the index.
			const topicA = place.a - firstTopic;
			let f = topicA;
			if (two) f = topicA + ease(place.x);
			// After the last topic the row fades where it stands instead of sliding on.
			// It comes in only once the opening words have gone.
			const track = ease((f + 0.65) / 0.65) * (1 - ease((f - (topicCount - 1)) / 0.45));
			f = Math.min(f, topicCount - 1);
			if (f !== shownF) {
				stage.style.setProperty('--f', f.toFixed(4));
				shownF = f;
			}
			if (Math.abs(track - shownTrack) > 0.002 || shownTrack !== shownTrack) {
				stage.style.setProperty('--track', track.toFixed(3));
				shownTrack = track;
			}
			// The name at the index is the one being read.
			const on = track > 0.5 ? Math.round(f) : -9;
			if (on !== shownOn) {
				nameEls.forEach((el, i) => el?.toggleAttribute('data-at', i - firstTopic === on));
				shownOn = on;
			}
			// A name can be reached only while it can be seen: opaque enough (the same fade as the
			// stylesheet's) and most of it inside the screen, not slid past either edge.
			for (let i = 0; i < nameEls.length; i++) {
				const el = nameEls[i];
				if (!el) continue;
				const d = i - firstTopic - f;
				const opaque = track * Math.min(1, Math.max(0, 1.9 - d)) * Math.min(1, Math.max(0, 1 + d * 5));
				const box = nameBox[i];
				const left = box.x + d * stop;
				const inside = box.w > 0 ? (Math.min(W, left + box.w) - Math.max(0, left)) / box.w : 0;
				const seen = opaque > 0.5 && inside > 0.8;
				if (nameOn[i] !== seen) {
					nameOn[i] = seen;
					el.inert = !seen;
				}
			}

			sheet.render(ctx, { w: W, h: H, top, slots, place, pointer, meter, dt, intro: sweep(ts) });
			if (root.dataset.live === undefined) root.dataset.live = '';
		};

		const onVisibility = () => {
			if (document.visibilityState === 'hidden') {
				cancelAnimationFrame(raf);
				raf = 0;
			} else if (pinned && !raf) {
				last = 0;
				raf = requestAnimationFrame(frame);
			}
		};

		const onPointer = (e: PointerEvent) => {
			if (!pinned) return;
			const r = stage.getBoundingClientRect();
			pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
			clearTimeout(pointerTimer);
			// A finger leaves no hover behind: let go a moment after the touch.
			if (e.pointerType !== 'mouse') pointerTimer = window.setTimeout(() => (pointer = null), 1800);
		};
		const onLeave = () => (pointer = null);

		const targetOf = (hash: string): number | null => {
			const id = hash.replace(/^#/, '');
			if (id === 'top') return 0;
			if (id === 'fields') return sheet.scenes[firstTopic].anchor;
			const sc = sheet.scenes.find((x) => x.id === id);
			return sc ? sc.anchor : null;
		};
		const onClick = (e: MouseEvent) => {
			if (!pinned || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
			const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
			if (!a || !root.contains(a)) return;
			const at = targetOf(a.getAttribute('href')!);
			if (at === null) return;
			e.preventDefault();
			scrollTo({ top: Math.round(at * H), behavior: 'smooth' });
			history.replaceState(null, '', a.getAttribute('href'));
		};

		let resizeTimer = 0;
		const onResize = () => {
			clearTimeout(resizeTimer);
			resizeTimer = window.setTimeout(layout, 60);
		};

		layout();
		// A link straight to a section: go there once the browser has finished its own scrolling.
		const toHash = () => {
			if (!pinned || !location.hash) return;
			const at = targetOf(location.hash);
			if (at !== null) scrollTo({ top: Math.round(at * H), behavior: 'instant' });
		};
		const hashTimer = window.setTimeout(toHash, 120);
		addEventListener('hashchange', toHash);
		document.fonts?.ready.then(() => layout());

		addEventListener('resize', onResize);
		reduce.addEventListener('change', layout);
		document.addEventListener('visibilitychange', onVisibility);
		addEventListener('pointermove', onPointer, { passive: true });
		addEventListener('pointerdown', onPointer, { passive: true });
		document.documentElement.addEventListener('pointerleave', onLeave);
		addEventListener('blur', onLeave);
		root.addEventListener('click', onClick);

		return () => {
			cancelAnimationFrame(raf);
			clearTimeout(resizeTimer);
			clearTimeout(pointerTimer);
			clearTimeout(hashTimer);
			removeEventListener('hashchange', toHash);
			removeEventListener('resize', onResize);
			reduce.removeEventListener('change', layout);
			document.removeEventListener('visibilitychange', onVisibility);
			removeEventListener('pointermove', onPointer);
			removeEventListener('pointerdown', onPointer);
			document.documentElement.removeEventListener('pointerleave', onLeave);
			removeEventListener('blur', onLeave);
			root.removeEventListener('click', onClick);
			root.classList.remove('pinned', 'scripted');
		};
	};
}
