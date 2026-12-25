// A pinned scene is many screens long, and a screen is as high as the device is held: once a phone is turned, or
// unfolded, the same number of px is another place in it. This keeps the reader where they had come to in the story.
import { onframe } from './view.svelte.js';

/** Keep the reader's place in `section`, which scrolls away under its `pinned` part, whenever that changes its size. Returns the undo. */
export function keep(section: HTMLElement, pinned: HTMLElement) {
	let size = '';
	/** How far through the section the reader has come, 0 – 1, and how many px past the end of it. */
	let through = 0;
	let past = 0;
	const look = () => {
		const { top, height } = section.getBoundingClientRect();
		const length = height - pinned.offsetHeight - parseFloat(getComputedStyle(section).paddingTop);
		if (length <= 0) return;
		const now = `${pinned.clientWidth} ${pinned.clientHeight}`;
		if (size && now !== size) {
			const away = top + through * length + past;
			if (through > 0 && Math.abs(away) >= 1) scrollBy({ top: away, behavior: 'instant' });
		} else {
			// less than a px is the rounding of the scroll, and must not add up while a window is being drawn larger
			const t = Math.min(1, Math.max(0, -top / length));
			if (Math.abs(t - through) * length >= 1) through = t;
			past = Math.max(0, -top - length);
		}
		size = now;
	};
	const undo = onframe(look);
	const sized = new ResizeObserver(look);
	sized.observe(pinned);
	return () => {
		undo();
		sized.disconnect();
	};
}
