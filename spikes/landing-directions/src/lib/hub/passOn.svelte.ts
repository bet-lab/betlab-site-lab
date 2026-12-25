// A line that goes once what it says is over takes its buttons with it, whoever ended it: a press on one of them, or the
// board as it is read again. Where the keyboard was on one, it goes on to `next`. (Call it while the component is set up.)
import { untrack } from 'svelte';

export function passOn(said: () => unknown, box: () => HTMLElement | undefined, next: () => void) {
	let held = false;
	$effect.pre(() => {
		void said();
		// (the box may go with the line, which is not to be asked again then)
		held = !!untrack(box)?.contains(document.activeElement);
	});
	$effect(() => {
		void said();
		// (at once: a dialog that finds the keyboard on none puts it on its own first button)
		if (held && document.activeElement === document.body) untrack(next);
		held = false;
	});
}
