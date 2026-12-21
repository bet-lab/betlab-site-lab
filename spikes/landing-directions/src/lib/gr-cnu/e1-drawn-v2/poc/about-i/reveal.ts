// A block comes in once, slowly, the first time it is on the screen: it rises a little and the pencil lines
// in it are drawn. With less motion asked for, or before the script runs, it is simply there.
import type { Action } from 'svelte/action';

export const reveal: Action<HTMLElement, number | undefined> = (node, delay = 0) => {
	if (typeof IntersectionObserver === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	// already on the screen as the page opens: shown at once, so nothing waits to appear
	const box = node.getBoundingClientRect();
	if (box.top < innerHeight * 0.92 && box.bottom > 0) return;
	node.classList.add('ai-rv');
	if (delay) node.style.setProperty('--ai-delay', `${delay}ms`);
	const io = new IntersectionObserver(
		(seen) => {
			if (!seen.some((e) => e.isIntersecting)) return;
			node.classList.add('ai-in');
			io.disconnect();
		},
		{ rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
	);
	io.observe(node);
	return { destroy: () => io.disconnect() };
};
