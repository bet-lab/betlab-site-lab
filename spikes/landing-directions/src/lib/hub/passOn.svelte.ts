// A line that goes once what it says is over takes its buttons with it, whoever ended it: a press on one of them, or the
// board as it is read again. Where the keyboard was on one, it goes on to `next`. (Call it while the component is set up.)
import { tick } from 'svelte';

export function passOn(said: () => unknown, box: () => HTMLElement | undefined, next: () => void) {
	let held = false;
	$effect.pre(() => {
		void said();
		held = !!box()?.contains(document.activeElement);
	});
	$effect(() => {
		void said();
		if (!held) return;
		held = false;
		void tick().then(() => {
			if (!document.activeElement || document.activeElement === document.body) next();
		});
	});
}
