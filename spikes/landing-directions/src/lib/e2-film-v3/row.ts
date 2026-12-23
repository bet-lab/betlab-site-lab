// A row of choices that may run past a narrow window (e2.css, `.pick`): it tells its style on which
// side more of it waits, and brings the chosen word to its middle, so the words beside it show and can
// be pressed in their turn. It does so when the choice changes and when the window has become narrow.
import type { Attachment } from 'svelte/attachments';

export const slides: Attachment<HTMLElement> = (row) => {
	const sides = () => {
		const rest = row.scrollWidth - row.clientWidth;
		row.style.setProperty('--more-l', String(Math.min(1, Math.max(0, row.scrollLeft / 24))));
		row.style.setProperty('--more-r', String(Math.min(1, Math.max(0, (rest - row.scrollLeft) / 24))));
	};
	const bring = (smooth: boolean) => {
		sides();
		if (row.scrollWidth <= row.clientWidth) return;
		const word = row.querySelector<HTMLElement>(':focus-visible') ?? row.querySelector<HTMLElement>('[aria-pressed="true"]');
		if (!word) return;
		const left = row.scrollLeft + word.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - word.offsetWidth) / 2;
		const still = !smooth || matchMedia('(prefers-reduced-motion: reduce)').matches;
		row.scrollTo({ left, behavior: still ? 'instant' : 'smooth' });
	};
	const width = new ResizeObserver(() => bring(false));
	width.observe(row);
	const choice = new MutationObserver(() => bring(true));
	choice.observe(row, { subtree: true, attributeFilter: ['aria-pressed'] });
	// (a press of the mouse gives the focus too: the row stays where it is under it)
	const reached = () => row.querySelector(':focus-visible') && bring(true);
	row.addEventListener('focusin', reached);
	row.addEventListener('scroll', sides, { passive: true });
	return () => {
		width.disconnect();
		choice.disconnect();
		row.removeEventListener('focusin', reached);
		row.removeEventListener('scroll', sides);
		for (const p of ['--more-l', '--more-r']) row.style.removeProperty(p);
	};
};
