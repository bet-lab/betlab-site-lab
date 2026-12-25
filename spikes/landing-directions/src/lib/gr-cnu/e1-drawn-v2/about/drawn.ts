// A drawing waits for its reader, and for the picture it is drawn on: what is drawn on a block is put down the
// first time the block comes onto the screen, once. With less motion asked for, without a script, or already on
// the screen as the page opens, it is simply there, whole.
import type { Action } from 'svelte/action';
import { calm } from '../walk/view.svelte.js';

/** Settles when every picture the screen shows inside `box` has come, or has failed to. */
export const arrived = (box: Element) =>
	Promise.all(
		[...box.querySelectorAll('img')]
			.filter((i) => i.offsetParent && !i.complete)
			.map((i) => new Promise<void>((done) => ['load', 'error'].forEach((e) => i.addEventListener(e, () => done(), { once: true }))))
	);

/** `about-wait` holds the block's drawing; `about-in` lets it go. The value is how much of the block must be on the screen; of
 * one too tall for the screen to show that much of, half a screen will do. */
export const drawn: Action<HTMLElement, number | undefined> = (node, share = 0.35) => {
	if (typeof IntersectionObserver === 'undefined' || calm()) return;
	const box = node.getBoundingClientRect();
	if (box.top < innerHeight * 0.9 && box.bottom > 0) return;
	node.classList.add('about-wait');
	const io = new IntersectionObserver(
		(seen) => {
			if (!seen.some((e) => e.isIntersecting && (e.intersectionRatio >= share || e.intersectionRect.height >= innerHeight / 2))) return;
			io.disconnect();
			arrived(node).then(() => node.classList.add('about-in'));
		},
		{ threshold: Array.from({ length: 21 }, (_, i) => (share * i) / 20) }
	);
	io.observe(node);
	return { destroy: () => io.disconnect() };
};
