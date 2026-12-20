// What the page knows about the screen it is on, one clock for everything that follows the scroll,
// and the one way back into the walk from below it.

const REDUCED = '(prefers-reduced-motion: reduce)';

const asks = (query: string) => typeof matchMedia === 'function' && matchMedia(query).matches;
/** The visitor asked for less motion, read from the browser now. */
export const calm = () => asks(REDUCED);

export const view = $state({
	/** the visitor asked for less motion: nothing is pinned, nothing follows the scroll */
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

declare global {
	namespace App {
		interface PageState {
			/** Only entries opened from a thumbnail own a return trip. Measure relative to the
			 * thumbnail so changes to the height of the walk above it do not shift the reader. */
			grWalk?: { building: number; top: number; left: number };
		}
	}
}
