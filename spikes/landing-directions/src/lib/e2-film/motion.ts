// Two small behaviours the pages share.
import type { Attachment } from 'svelte/attachments';

const watched = new Set<HTMLElement>();
let raf = 0;
let head = 64;

const set = () => {
	raf = 0;
	// Read every place first, then write.
	const tops = [...watched].map((el) => [el, el.getBoundingClientRect().top] as const);
	for (const [el, top] of tops) {
		const o = Math.min(1, Math.max(0, (top - head - 4) / 40));
		el.style.opacity = o < 1 ? o.toFixed(3) : '';
		el.style.visibility = o <= 0 ? 'hidden' : '';
	}
};
const on = () => {
	if (!raf) raf = requestAnimationFrame(set);
};
const measure = () => {
	const one = watched.values().next().value;
	if (one) head = parseFloat(getComputedStyle(one).getPropertyValue('--head')) || 64;
	on();
};

/** Words over the film thin out before they reach the head line, and are gone when they get there. */
export const underHead: Attachment<HTMLElement> = (el) => {
	if (!watched.size) {
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', measure);
	}
	watched.add(el);
	measure();
	return () => {
		watched.delete(el);
		if (!watched.size) {
			removeEventListener('scroll', on);
			removeEventListener('resize', measure);
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
		}
	};
};

let carried: HTMLElement | null = null;
/** Name the frame that travels to the head of a research area's page (one at a time). */
export const carry = (frame: HTMLElement | null | undefined) => {
	if (carried) carried.style.viewTransitionName = '';
	carried = frame ?? null;
	if (carried) carried.style.viewTransitionName = 'e2-film';
};
