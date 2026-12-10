// What the page knows about the screen it is on, and one clock for everything that follows the
// scroll: a callback registered here runs at most once a frame, after a scroll or a resize.

const REDUCED = '(prefers-reduced-motion: reduce)';
const TALL = '(max-aspect-ratio: 1/1)';
export const SMALL = '(max-width: 899.98px)';
const LOW = '(max-height: 619.98px)';

const asks = (query: string) => typeof matchMedia === 'function' && matchMedia(query).matches;
/** The visitor asked for less motion, read from the browser now (true before `view` has caught up). */
export const calm = () => asks(REDUCED);

export const view = $state({
	/** the visitor asked for less motion: nothing is pinned, nothing follows the scroll */
	reduced: false,
	/**
	 * the screen is taller than it is wide: the film's upright cut. Known from the first moment in
	 * the browser (no markup depends on it), so the film never starts fetching the other cut.
	 */
	tall: asks(TALL),
	/** the small-screen layout (one column, the menu behind a button) */
	small: false,
	/** a window too low to hold the list of dates on one screen */
	low: false
});

/** Keep `view` true to the screen. Returns the undo. */
export function watch() {
	const queries: [MediaQueryList, (m: boolean) => void][] = [
		[matchMedia(REDUCED), (m) => (view.reduced = m)],
		[matchMedia(TALL), (m) => (view.tall = m)],
		[matchMedia(SMALL), (m) => (view.small = m)],
		[matchMedia(LOW), (m) => (view.low = m)]
	];
	const offs = queries.map(([q, set]) => {
		const on = () => set(q.matches);
		on();
		q.addEventListener('change', on);
		return () => q.removeEventListener('change', on);
	});
	return () => offs.forEach((off) => off());
}

const subs = new Set<() => void>();
let queued = false;
const run = () => {
	queued = false;
	for (const f of subs) f();
};
const ask = () => {
	if (queued) return;
	queued = true;
	requestAnimationFrame(run);
};

/** Run `f` now and after every scroll or resize, once a frame. Returns the undo. */
export function onframe(f: () => void) {
	if (!subs.size) {
		addEventListener('scroll', ask, { passive: true });
		addEventListener('resize', ask);
	}
	subs.add(f);
	ask();
	return () => {
		subs.delete(f);
		if (!subs.size) {
			removeEventListener('scroll', ask);
			removeEventListener('resize', ask);
		}
	};
}

/** Scroll the page to `y`, at once for a visitor who asked for less motion. */
export const go = (y: number) => scrollTo({ top: y, behavior: view.reduced ? 'auto' : 'smooth' });
