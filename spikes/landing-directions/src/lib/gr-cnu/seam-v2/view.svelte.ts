// What the page knows about the screen it is on, and one clock for everything that follows the
// scroll.

const REDUCED = '(prefers-reduced-motion: reduce)';

export const view = $state({
	/** the visitor asked for less motion: nothing is pinned, nothing moves, no film runs */
	reduced: false
});

/** Keep `view` true to the screen. Returns the undo. */
export function watch() {
	const q = matchMedia(REDUCED);
	const on = () => (view.reduced = q.matches);
	on();
	q.addEventListener('change', on);
	return () => q.removeEventListener('change', on);
}

const subs = new Set<() => void>();
let queued = false;
const run = () => {
	queued = false;
	for (const f of subs) f();
};
/** Ask for one more frame of every subscriber. */
export const ask = () => {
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
