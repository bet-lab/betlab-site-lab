/**
 * For a bar of controls that would otherwise run past its end unseen (its scroll bar is hidden): while what is in it
 * does not fit at its full size, the bar has `data-tight`, and its parts fold or give way for it. It is looked at
 * again when the bar's room changes and when something in it comes, goes or says something else, each time before the
 * screen is drawn.
 */
export function foldsWhenTight(bar: HTMLElement) {
	const look = () => {
		delete bar.dataset.tight;
		if (bar.scrollWidth > bar.clientWidth) bar.dataset.tight = '';
	};
	const room = new ResizeObserver(look);
	const parts = new MutationObserver(look);
	room.observe(bar);
	parts.observe(bar, { childList: true, characterData: true, subtree: true });
	return () => {
		room.disconnect();
		parts.disconnect();
	};
}
