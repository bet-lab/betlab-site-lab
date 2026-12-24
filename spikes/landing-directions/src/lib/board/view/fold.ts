/**
 * For a bar of controls that would otherwise run past its end unseen (its scroll bar is hidden): while what is in it
 * does not fit at its full size, the bar has `data-tight`, and its parts fold or give way for it. It is looked at
 * again when the bar's room changes and when something in it comes, goes or says something else, each time before the
 * screen is drawn. In it, `data-folded` is the button that holds what has folded, and `data-folds` the first of what
 * folds into it: the keyboard goes from one to the other with the form of the bar.
 */
export function foldsWhenTight(bar: HTMLElement) {
	const look = () => {
		const button = bar.querySelector<HTMLElement>('[data-folded]');
		// (while what has folded is open from its button, the button stays under it)
		if (button?.getAttribute('aria-expanded') === 'true') return;
		const held = document.activeElement;
		delete bar.dataset.tight;
		if (bar.scrollWidth > bar.clientWidth) bar.dataset.tight = '';
		if (!held || !bar.contains(held) || held.getClientRects().length) return;
		('tight' in bar.dataset ? button : bar.querySelector<HTMLElement>('[data-folds]'))?.focus();
	};
	const room = new ResizeObserver(look);
	const parts = new MutationObserver(look);
	room.observe(bar);
	parts.observe(bar, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded'] });
	return () => {
		room.disconnect();
		parts.disconnect();
	};
}
