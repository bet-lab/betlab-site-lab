// The pencil of the 교육과정 pages: a hand that draws a figure's lines as the page is scrolled to it,
// and the few strokes drawings are made of (the landing's zig-zag of insulation, its wavy heat).
//
// A figure is drawn once and stays drawn: scrolling back up does not rub it out. Each line to be drawn
// carries `data-at` (where in the figure's progress, 0 – 1, the hand starts it) and `data-len` (how much
// of the progress it takes); a solid line is drawn along (pathLength 1), a dashed one (`data-dash`)
// comes in by fading. Anything else may read the progress itself from `--p`.

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const f = (n: number) => Math.round(n * 10) / 10;

export type PencilOptions = {
	/** where on the screen (0 top – 1 bottom) the figure's top is when the hand starts */
	from?: number;
	/** how much of the figure's own height the page scrolls while the hand draws it */
	over?: number;
	/** changes when the figure's lines are laid out again, so they are painted at once */
	key?: unknown;
};

/** Paint the figure's lines at progress `p`. */
export function paint(node: Element, p: number) {
	(node as HTMLElement).style.setProperty('--p', p.toFixed(3));
	for (const el of node.querySelectorAll<SVGElement>('[data-at]')) {
		const at = Number(el.dataset.at ?? 0);
		const len = Number(el.dataset.len ?? 0.3);
		const own = clamp((p - at) / len);
		if (el.dataset.dash !== undefined || el.tagName !== 'path') el.style.opacity = own.toFixed(3);
		else el.style.strokeDashoffset = (1 - own).toFixed(4);
	}
}

/** A Svelte action: draw the figure's lines as it comes up the screen, once. */
export function pencil(node: HTMLElement, options: PencilOptions = {}) {
	let opts = options;
	let best = 0;
	let frame = 0;
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	const measure = () => {
		frame = 0;
		if (still.matches) best = 1;
		else {
			const r = node.getBoundingClientRect();
			const start = innerHeight * (opts.from ?? 0.86);
			const span = Math.max(1, r.height * (opts.over ?? 0.85));
			best = Math.max(best, clamp((start - r.top) / span));
		}
		paint(node, best);
	};
	const ask = () => {
		if (!frame) frame = requestAnimationFrame(measure);
	};
	measure();
	addEventListener('scroll', ask, { passive: true });
	addEventListener('resize', ask);
	return {
		update(next: PencilOptions) {
			opts = next;
			// the lines were laid out again: paint them where the hand had got to
			queueMicrotask(() => paint(node, best));
			ask();
		},
		destroy() {
			removeEventListener('scroll', ask);
			removeEventListener('resize', ask);
			if (frame) cancelAnimationFrame(frame);
		}
	};
}

/** A zig-zag between two points, the way insulation is hatched in a section. */
export function zig(x1: number, y1: number, x2: number, y2: number, amp: number, step: number) {
	const len = Math.hypot(x2 - x1, y2 - y1);
	const ux = (x2 - x1) / len;
	const uy = (y2 - y1) / len;
	const n = Math.max(2, Math.round(len / step));
	let d = `M${f(x1)} ${f(y1)}`;
	for (let i = 1; i <= n; i++) {
		const t = (i / n) * len;
		const side = i === n ? 0 : i % 2 ? 1 : -1;
		d += ` L${f(x1 + ux * t - uy * amp * side)} ${f(y1 + uy * t + ux * amp * side)}`;
	}
	return d;
}

/** A short wavy stroke, the way heat or wind is drawn. */
export function wave(x: number, y: number, dx: number, dy: number, bends: number, amp: number) {
	const len = Math.hypot(dx, dy);
	const ux = dx / len;
	const uy = dy / len;
	let d = `M${f(x)} ${f(y)}`;
	for (let i = 0; i < bends; i++) {
		const a = (i + 0.5) / bends;
		const b = (i + 1) / bends;
		const side = i % 2 ? -1 : 1;
		d += ` Q${f(x + dx * a - uy * amp * side)} ${f(y + dy * a + ux * amp * side)} ${f(x + dx * b)} ${f(y + dy * b)}`;
	}
	return d;
}

export const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)} H${f(x + w)} V${f(y + h)} H${f(x)} Z`;
