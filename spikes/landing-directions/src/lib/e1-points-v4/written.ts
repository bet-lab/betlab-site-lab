// What the layers of writing over the places have in common (Mornings.svelte, Skyline.svelte, Falls.svelte): each piece is put
// at a point of the picture, shown so far, and measured, for the picture to go quiet behind it.
import { onMount } from 'svelte';
import type { Hush } from './engine/water.js';

/** Shows a piece of writing so far, and returns how far. What stands in a hidden layer stays hidden with it: a handle nobody
 *  sees must not catch the pointer of the next place. */
export function fade(el: HTMLElement | undefined, a: number) {
	if (el) {
		el.style.opacity = a.toFixed(3);
		el.style.visibility = a > 0.02 ? 'inherit' : 'hidden';
	}
	return a;
}

/** Puts it at a point of the view (px). */
export function put(el: HTMLElement | undefined, x: number, y: number) {
	if (el) el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
}

/** Centre and half size of what is written in an element, from the corner of its layer: of the lines themselves, as a line that
 *  is broken stands in a wider box than it fills. */
export function boxOf(el: HTMLElement, layer: HTMLElement): Hush['at'] {
	const o = layer.getBoundingClientRect(), all: DOMRect[] = [];
	const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
	while (texts.nextNode()) {
		range.selectNodeContents(texts.currentNode);
		all.push(...[...range.getClientRects()].filter((r) => r.width > 0));
	}
	if (!all.length) return [0, 0, 0, 0];
	const l = Math.min(...all.map((r) => r.left)), r = Math.max(...all.map((r) => r.right)), t = Math.min(...all.map((r) => r.top)), b = Math.max(...all.map((r) => r.bottom));
	return [(l + r) / 2 - o.left, (t + b) / 2 - o.top, (r - l) / 2, (b - t) / 2];
}

/** A hand on a handle moves it, and marks no words on its way (Safari begins to at the knob, whatever its `user-select`). */
export const unmarked = (e: Event) => e.preventDefault();

/** The typefaces may come in after the first of it has been shown: then it is measured again. */
export const onFaces = (again: () => void) => onMount(() => void document.fonts?.ready.then(again));
