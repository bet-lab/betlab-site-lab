// Two small ways the wall reacts to the reader: something marks itself as seen the first time enough of it
// is on the screen, and a part of the page reports how far it has been scrolled through.
import type { Attachment } from 'svelte/attachments';

/** Calls `seen` once, the first time `share` of the element is in view (or at once when motion is reduced). */
export function seenOnce(seen: () => void, share = 0.25): Attachment<HTMLElement> {
	return (el) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
			seen();
			return;
		}
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					seen();
					io.disconnect();
				}
			},
			{ threshold: share, rootMargin: '0px 0px -8% 0px' }
		);
		io.observe(el);
		return () => io.disconnect();
	};
}

/** Adds `here` to every `.arrive` inside the element as each comes into view. */
export const arrive: Attachment<HTMLElement> = (el) => {
	const all = [...el.querySelectorAll<HTMLElement>('.arrive')];
	if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
		all.forEach((a) => a.classList.add('here'));
		return;
	}
	const io = new IntersectionObserver(
		(entries) => {
			for (const e of entries) {
				if (e.isIntersecting) {
					e.target.classList.add('here');
					io.unobserve(e.target);
				}
			}
		},
		{ threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
	);
	all.forEach((a) => io.observe(a));
	return () => io.disconnect();
};

/** How far through an element the reader has scrolled: 0 as its top meets `from` of the screen, 1 as its bottom meets `to`. */
export function progressOf(el: HTMLElement, from = 0.85, to = 0.45) {
	const r = el.getBoundingClientRect();
	const h = innerHeight;
	const start = r.top - h * from;
	const end = r.bottom - h * to;
	return Math.min(1, Math.max(0, -start / (end - start)));
}
