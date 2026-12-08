/**
 * Puts the keyboard at a place that is not itself a control (a section, a row of links). The place
 * holds the focus for as long as it has it, without a ring of its own, and the next Tab goes to the
 * first link in it. The page is not scrolled.
 */
export function land(place: HTMLElement) {
	if (place.tabIndex < 0 && !place.hasAttribute('tabindex')) {
		place.setAttribute('tabindex', '-1');
		place.style.outline = 'none';
		const tidy = () => {
			place.removeAttribute('tabindex');
			place.style.outline = '';
		};
		place.addEventListener('blur', tidy, { once: true });
	}
	place.focus({ preventScroll: true });
}
