// Direction B3 — scroll and reveal helpers shared by every scene.
//
// Scenes read two numbers from the scroll position, both smoothed with a frame-rate independent
// exponential follow so nothing pops when a wheel step lands:
//   enter — 0 when the section's top touches the bottom of the viewport, 1 when it reaches the top
//   p     — 0..1 across the pinned range (section height minus one viewport)
// Under reduced motion both stay at 1: every drawing is shown finished and nothing is pinned.
import type { Attachment } from 'svelte/attachments';

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Eased 0..1 for progress `p` inside the window [a, b]. */
export const seg = (p: number, a: number, b: number) => easeInOut(clamp01((p - a) / (b - a)));
/** Linear 0..1 for progress `p` inside the window [a, b]. */
export const lin = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

export const reducedQuery = '(prefers-reduced-motion: reduce)';

export type ScrollState = { enter: number; p: number; exit: number };

/**
 * Follows the section's scroll position while it is near the viewport. `exit` runs 0..1 as the
 * section's bottom moves from the bottom of the viewport to the top (the scene leaving).
 */
export function scrollState(onChange: (s: ScrollState) => void): Attachment<HTMLElement> {
	return (node) => {
		const rq = matchMedia(reducedQuery);
		let raf = 0;
		let near = false;
		let last = 0;
		const cur: ScrollState = { enter: 0, p: 0, exit: 0 };

		const target = (): ScrollState => {
			if (rq.matches) return { enter: 1, p: 1, exit: 0 };
			const r = node.getBoundingClientRect();
			const vh = innerHeight;
			const range = Math.max(1, r.height - vh);
			return {
				enter: clamp01(1 - r.top / vh),
				p: clamp01(-r.top / range),
				exit: clamp01(1 - r.bottom / vh)
			};
		};

		const frame = (now: number) => {
			const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
			last = now;
			const t = target();
			const k = 1 - Math.exp(-dt * 11);
			let moving = false;
			for (const key of ['enter', 'p', 'exit'] as const) {
				const d = t[key] - cur[key];
				if (Math.abs(d) < 0.0004) cur[key] = t[key];
				else {
					cur[key] += d * k;
					moving = true;
				}
			}
			onChange({ ...cur });
			raf = near || moving ? requestAnimationFrame(frame) : 0;
		};
		const kick = () => {
			if (!raf) {
				last = 0;
				raf = requestAnimationFrame(frame);
			}
		};

		// Jump straight to the current state on mount (no glide from 0 after a reload mid-page).
		Object.assign(cur, target());
		onChange({ ...cur });

		const io = new IntersectionObserver(
			([e]) => {
				near = e.isIntersecting;
				if (near) kick();
			},
			{ rootMargin: '50% 0px 50% 0px' }
		);
		io.observe(node);
		const onReduced = () => {
			Object.assign(cur, target());
			onChange({ ...cur });
		};
		rq.addEventListener('change', onReduced);
		addEventListener('resize', kick);
		return () => {
			cancelAnimationFrame(raf);
			io.disconnect();
			rq.removeEventListener('change', onReduced);
			removeEventListener('resize', kick);
		};
	};
}

/** Calls `onShow` once when the node first enters the viewport (immediately under reduced motion). */
export function revealOnce(onShow: () => void, margin = '0px 0px -12% 0px'): Attachment<HTMLElement> {
	return (node) => {
		if (matchMedia(reducedQuery).matches) {
			onShow();
			return;
		}
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					onShow();
					io.disconnect();
				}
			},
			{ threshold: 0, rootMargin: margin }
		);
		io.observe(node);
		return () => io.disconnect();
	};
}

/** Text typed out by progress t (0..1): returns the visible prefix. */
export const typed = (s: string, t: number) => s.slice(0, Math.round(clamp01(t) * s.length));

type P = readonly [number, number];

/** The point at fraction f (0..1) of a polyline's length. */
export function along(poly: readonly P[], f: number): [number, number] {
	const seglen: number[] = [];
	let total = 0;
	for (let i = 1; i < poly.length; i++) {
		const l = Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
		seglen.push(l);
		total += l;
	}
	let d = clamp01(f) * total;
	for (let i = 0; i < seglen.length; i++) {
		if (d <= seglen[i] || i === seglen.length - 1) {
			const k = seglen[i] ? Math.min(1, d / seglen[i]) : 0;
			return [poly[i][0] + (poly[i + 1][0] - poly[i][0]) * k, poly[i][1] + (poly[i + 1][1] - poly[i][1]) * k];
		}
		d -= seglen[i];
	}
	return [poly[0][0], poly[0][1]];
}

/** What an overlay is drawn for: scroll progress, footage loop time, a free-running clock (s). */
export type Frame = { p: number; t: number; clock: number };

/** Points of a polyline sampled to an SVG `points` string. */
export const pts = (p: readonly (readonly [number, number])[]) =>
	p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** A readout trace, normalised: x 0..1 left to right, y 0..1 bottom to top. */
export type Series = {
	kind: 'solid' | 'dash' | 'accent' | 'faint';
	points: readonly (readonly [number, number])[];
	/** Optional lower edge: fills the area between `points` and `lower`. */
	lower?: readonly (readonly [number, number])[];
};

/** Sample a function on n+1 points over x 0..1. */
export const sample = (n: number, fn: (x: number) => number) =>
	Array.from({ length: n + 1 }, (_, i) => [i / n, fn(i / n)] as const);
