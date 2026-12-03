// Attachment factory: calls back once when the element first comes into view (or right away
// when IntersectionObserver is missing).
import type { Attachment } from 'svelte/attachments';

export function inview(cb: () => void, margin = '0px 0px -18% 0px'): Attachment<HTMLElement> {
	return (el) => {
		if (typeof IntersectionObserver === 'undefined') {
			cb();
			return;
		}
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					cb();
					io.disconnect();
				}
			},
			{ rootMargin: margin }
		);
		io.observe(el);
		return () => io.disconnect();
	};
}
