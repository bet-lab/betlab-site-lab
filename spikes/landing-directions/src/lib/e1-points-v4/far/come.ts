// How a page's first picture comes in: until it is there, the same picture out of focus stands in its place (Opening.svelte,
// Place.svelte), drawn in the page's own styles, and the picture comes up over it.
import type { Attachment } from 'svelte/attachments';
import './come.css';

/**
 * Watches the picture in a box and writes on the box how far it is (`data-e1v4-far`; come.css follows it):
 * `wait` while it is on its way, `rise` while it comes up, `gone` once the soft one under it is needed no more, `lost`
 * where it cannot be had (the soft one stays). A picture that is there as the page is first drawn, or within a blink of
 * it (from the browser's cache, or on the way from another page), stands there at once: what counts is how long the soft
 * one has been seen by itself. An address written anew while the picture was on its way calls its decoding off; its next
 * load brings it here again.
 *
 * Its text is also written into the page (`TAG`), to run before any other has come: it may use nothing from outside, and a box
 * it has seen to is left alone.
 */
const watch = (box: HTMLElement) => {
	const img = box.querySelector('img');
	if (!img || box.dataset.e1v4Far) return;
	const say = (s: string) => (box.dataset.e1v4Far = s);
	const since = performance.now();
	const there = () => img.complete && img.naturalWidth > 0;
	say(there() ? 'here' : 'wait');
	const shown = () => {
		if (box.dataset.e1v4Far === 'here') return say('gone');
		img.removeEventListener('load', ready);
		img.removeEventListener('error', lost);
		const first = performance.getEntriesByType('paint')[0]?.startTime ?? Infinity;
		if (performance.now() - Math.max(since, first) < 120) return say('gone');
		say('rise');
		setTimeout(say, 500, 'gone');
	};
	const ready = () => void img.decode().then(shown, () => there() && shown());
	const lost = () => void say('lost');
	if (there()) return ready();
	img.addEventListener('load', ready);
	img.addEventListener('error', lost);
};

/** For the box around a picture and its soft one. */
export const come: Attachment<HTMLElement> = (box) => void watch(box);

/** The same as an element of the page, right after the picture in the box. */
export const TAG = `<script>(${watch})(document.currentScript.parentNode)<\/script>`;
