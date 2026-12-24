// The roll of tracing paper at the five buildings. It is laid over the whole picture from the left, and once the
// drawing is done it is taken up again from the left: the flat sheet never moves — only its edge does, with the
// roll on it — so every line stays on its window, and where the roll has passed the building stands as it was drawn.
import { clamp } from './timeline.js';

/** How far the roll leans off the upright: its foot trails its head by this share of the picture's height. */
const LEAN = 0.024;

/** How thick the roll is on a picture `w` px wide, in px. */
export const thick = (w: number) => clamp(w * 0.026, 18, 44);

/** Where the roll stands `u` (0 – 1) of the way across a picture of w × h px: x at its head, x at its foot. It is off the picture at both ends. */
export function rollAt(u: number, w: number, h: number): [number, number] {
	const lean = (LEAN * h) / 2;
	const out = lean + thick(w) * 3;
	const x = u * (w + 2 * out) - out;
	return [x + lean, x - lean];
}

/** What lies left of the roll, and right of it, as clip paths of that picture. */
export const leftOf = ([a, b]: [number, number]) => `polygon(0 0, ${a.toFixed(1)}px 0, ${b.toFixed(1)}px 100%, 0 100%)`;
export const rightOf = ([a, b]: [number, number]) => `polygon(${a.toFixed(1)}px 0, 100% 0, 100% 100%, ${b.toFixed(1)}px 100%)`;

/**
 * Cut `e` to one of those, or leave it whole. While it is cut it is a layer of its own: the cut moves with every
 * frame, and Safari would otherwise paint everything in it anew each time.
 */
export function cutTo(e: HTMLElement, shape: string) {
	e.style.clipPath = shape;
	e.style.willChange = shape ? 'transform' : '';
}
