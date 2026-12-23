// Two small behaviours the pages share: what scrolls up to the head line thins out before it gets
// there, and one frame travels from a door to the head of its research area.
import type { Attachment } from 'svelte/attachments';

/** `word`: a whole line over the film fades as one. `sheet`: a block on paper or slate is masked
 *  away line by line, so a long block keeps what still stands below. */
const watched = new Map<HTMLElement, 'word' | 'sheet'>();
/** What thins is gone a little before the head line; a sheet over this much below that, a word over that much: the words of
 *  a frame rest no higher than 100 px, and there they are whole. */
export const MARGIN = 4;
const FADE = 28;
export const FADE_WORD = 32;
let raf = 0;
let head = 64;
let sizes: ResizeObserver | null = null;

const set = () => {
	raf = 0;
	// Read every place first, then write.
	const tops = [...watched].map(([el, how]) => [el, how, el.getBoundingClientRect().top] as const);
	for (const [el, how, top] of tops) {
		if (how === 'word') {
			const o = Math.min(1, Math.max(0, (top - head - MARGIN) / FADE_WORD));
			el.style.opacity = o < 1 ? o.toFixed(3) : '';
			el.style.visibility = o <= 0 ? 'hidden' : '';
		} else {
			const cut = head + MARGIN - top;
			const mask = cut > -FADE ? `linear-gradient(to bottom, transparent ${cut.toFixed(1)}px, #000 ${(cut + FADE).toFixed(1)}px)` : '';
			el.style.setProperty('-webkit-mask-image', mask);
			el.style.setProperty('mask-image', mask);
		}
	}
};
const on = () => {
	if (!raf) raf = requestAnimationFrame(set);
};
const measure = () => {
	const one = watched.keys().next().value;
	if (one) head = parseFloat(getComputedStyle(one).getPropertyValue('--head')) || 64;
	on();
};

const watch = (el: HTMLElement, how: 'word' | 'sheet') => {
	if (!watched.size) {
		addEventListener('scroll', on, { passive: true });
		addEventListener('resize', measure);
		// A block can move without a scroll, when something above it changes height.
		sizes = new ResizeObserver(on);
		sizes.observe(document.body);
	}
	watched.set(el, how);
	// …or when it changes height itself (a panel that opens upward)
	sizes?.observe(el);
	measure();
	return () => {
		watched.delete(el);
		sizes?.unobserve(el);
		// what it set goes with it (the same element may be watched again the other way)
		for (const p of ['opacity', 'visibility', '-webkit-mask-image', 'mask-image']) el.style.removeProperty(p);
		if (!watched.size) {
			removeEventListener('scroll', on);
			removeEventListener('resize', measure);
			sizes?.disconnect();
			sizes = null;
			if (raf) cancelAnimationFrame(raf);
			raf = 0;
		}
	};
};

/** Words over the film thin out before they reach the head line, and are gone when they get there. */
export const underHead: Attachment<HTMLElement> = (el) => watch(el, 'word');
/** The same for what stands on paper or slate: it is the words that thin, not the ground. */
export const thinned: Attachment<HTMLElement> = (el) => watch(el, 'sheet');

const NAME = 'e2-film-v3';
let from: HTMLElement | null = null;

/** A door or tile was pressed: its picture is the one that travels. A press that opens the link
 *  elsewhere takes nothing with it. */
export const carry = (e: MouseEvent, frame: HTMLElement | null | undefined) => {
	from = e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ? null : (frame ?? null);
};
export const forget = () => {
	from = null;
};
/** Name the one frame that leaves with this page; the returned call takes the name back, before the
 *  next page's picture is taken. A research area's head ([data-head]) holds the name by style, and
 *  stands down while another frame of its page leaves. */
export const depart = () => {
	const frame = from?.isConnected ? from : null;
	from = null;
	if (!frame) return () => {};
	const heads = [...document.querySelectorAll<HTMLElement>('.e2 [data-head]')];
	for (const el of heads) el.style.viewTransitionName = 'none';
	frame.style.viewTransitionName = NAME;
	return () => {
		frame.style.viewTransitionName = '';
		for (const el of heads) el.style.viewTransitionName = '';
	};
};
