// A Lenis glide (smooth wheel scrolling) ignores the page's own scrolls until it ends, so whatever else
// scrolls the page meanwhile is carried back on the next frame. The glide gives way to:
// - the board's flow view, which tells the study before it scrolls it (`flow:scroll`);
// - a link to a place on the page (the wordmark to the top, the menu's sections);
// - a key that scrolls (Home, End, the arrows, PageUp/PageDown, Space), or Tab, whose focus may scroll
//   the page to what it reaches (W1's doors);
// - the keyboard's focus arriving in the page by other ways (Tab from the board into the study);
// - the browser's Back or Forward, which puts the page back where it was (`popstate`, but not the one a
//   link to a new place on the page fires as well, after Lenis has begun gliding there).

/** The keys that scroll the page outside a text field, and Tab. */
const scrollKeys = /^(Home|End|PageUp|PageDown|ArrowUp|ArrowDown| |Tab)$/;

/** Call before creating the Lenis instance: its own anchor handling (`anchors: true`) listens for clicks
 * on the window too, after this, so it reckons from where the page is, not from where the glide was.
 * `anchors`: Lenis glides to a link's place itself; when the router has already jumped there (a link
 * to the place the address names already), the page is put back first, so the glide starts from where
 * the person was; a modified click on such a link (opened in another tab) is kept from it. Returns the
 * cleanup. */
export function giveWay(lenis: () => { reset(): void } | null | undefined, { anchors = false } = {}): () => void {
	const stop = () => lenis()?.reset();
	// A plain click only: a modified one (Cmd, Ctrl, Shift, Alt, another button) opens the link elsewhere,
	// and the page itself does not move.
	const plain = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
	const inPage = (e: MouseEvent) =>
		plain(e) ? ((e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null) : null;
	/** A link to a place on this page, as Lenis's own anchor handling finds it (any link the click went
	 * through, to this page with a fragment). */
	const toPlace = (e: MouseEvent) =>
		e.composedPath().some((n) => {
			if (!(n instanceof HTMLAnchorElement) || !n.href) return false;
			const to = new URL(n.href);
			return to.host === location.host && to.pathname === location.pathname && !!to.hash;
		});
	let link = { at: -Infinity, hash: '' };
	// Before the router's own handling of the click.
	let before: number | null = null;
	const onLinkDown = (e: MouseEvent) => {
		before = inPage(e) ? scrollY : null;
	};
	const onLink = (e: MouseEvent) => {
		// A modified click on such a link opens it elsewhere: Lenis's own anchor handling, on the window
		// after this, would glide this page there too.
		if (anchors && !plain(e) && toPlace(e)) return e.stopImmediatePropagation();
		const a = inPage(e);
		if (!a) return;
		if (anchors && before != null && Math.abs(scrollY - before) > 1) scrollTo({ top: before, behavior: 'instant' });
		before = null;
		stop();
		link = { at: performance.now(), hash: new URL(a.href).hash };
	};
	// The link's own `popstate` follows it within a few frames, at its place; a Back meanwhile is
	// somewhere else.
	const onPop = () => {
		const own = performance.now() - link.at < 400 && location.hash === link.hash;
		link = { at: -Infinity, hash: '' };
		if (!own) stop();
	};
	const onKey = (e: KeyboardEvent) => {
		const t = e.target as Element | null;
		if (e.key === 'Tab' || (scrollKeys.test(e.key) && !t?.closest?.('textarea, input, select, [contenteditable]'))) stop();
	};
	// The keyboard's focus only (a click on a button does not stop the glide).
	const onFocus = (e: FocusEvent) => {
		if ((e.target as Element | null)?.matches?.(':focus-visible')) stop();
	};
	window.addEventListener('flow:scroll', stop);
	window.addEventListener('click', onLinkDown, true);
	window.addEventListener('click', onLink);
	window.addEventListener('keydown', onKey, true);
	window.addEventListener('focusin', onFocus, true);
	window.addEventListener('popstate', onPop);
	return () => {
		window.removeEventListener('popstate', onPop);
		window.removeEventListener('flow:scroll', stop);
		window.removeEventListener('click', onLinkDown, true);
		window.removeEventListener('click', onLink);
		window.removeEventListener('keydown', onKey, true);
		window.removeEventListener('focusin', onFocus, true);
	};
}
