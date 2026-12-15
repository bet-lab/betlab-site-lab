// A box that scrolls sideways is reached by the keyboard only while it holds more than it shows: it
// then takes the focus (tabindex 0) as a region with a name, and the arrow keys move it. Chromium and
// Firefox let the keyboard into a scrolling box by themselves, but only into one with nothing inside
// to focus; WebKit never does, and Safari's Tab key passes over links unless the reader asks for them,
// so without this a formula, a table or a row of links that runs past its edge cannot be read there.
// A box that fits is left as it was: no stop for the Tab key, no region.
import type { Attachment } from 'svelte/attachments';

const mark = (box: HTMLElement, name: string) => {
	if (box.scrollWidth > box.clientWidth + 1) {
		box.tabIndex = 0;
		box.setAttribute('role', 'region');
		box.setAttribute('aria-label', name);
	} else {
		box.removeAttribute('tabindex');
		box.removeAttribute('role');
		box.removeAttribute('aria-label');
	}
};

/** One box, named for what it holds. */
export const scrollBox =
	(name: string): Attachment<HTMLElement> =>
	(box) => {
		const observer = new ResizeObserver(() => mark(box, name));
		observer.observe(box);
		for (const child of box.children) observer.observe(child);
		mark(box, name);
		return () => observer.disconnect();
	};

/**
 * Every box inside a body of plain tags (a post), found by selector and named by its kind: the
 * boxes are looked for again whenever the body changes (another post put in the same place).
 */
export const scrollBoxes =
	(kinds: Record<string, string>): Attachment<HTMLElement> =>
	(root) => {
		const sizes = new ResizeObserver((entries) => {
			for (const { target } of entries) {
				const box = (target as HTMLElement).closest<HTMLElement>('[data-scroll-box]');
				if (box) mark(box, box.dataset.scrollBox!);
			}
		});
		const scan = () => {
			sizes.disconnect();
			for (const [selector, name] of Object.entries(kinds)) {
				for (const box of root.querySelectorAll<HTMLElement>(selector)) {
					box.dataset.scrollBox = name;
					sizes.observe(box);
					if (box.firstElementChild) sizes.observe(box.firstElementChild);
					mark(box, name);
				}
			}
		};
		const changes = new MutationObserver(scan);
		changes.observe(root, { childList: true, subtree: true });
		scan();
		return () => {
			changes.disconnect();
			sizes.disconnect();
		};
	};
