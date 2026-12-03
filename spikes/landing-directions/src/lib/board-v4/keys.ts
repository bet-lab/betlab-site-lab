// Board v4: when a key press belongs to something other than the board (a field, an open
// shadcn dialog, sheet, menu, popover or select), the board's shortcuts stay out of it.
import { ownedElsewhere } from '../board-v2/model.js';

const OPEN_LAYERS = [
	'dialog-content',
	'sheet-content',
	'dropdown-menu-content',
	'popover-content',
	'select-content'
]
	.map((s) => `[data-slot="${s}"][data-state="open"]`)
	.join(', ');

export function keyBelongsElsewhere(e: KeyboardEvent): boolean {
	if (ownedElsewhere(e)) return true;
	const t = e.target as HTMLElement | null;
	if (t?.closest?.('[role="menu"], [role="dialog"], [data-slot="command"]')) return true;
	return !!document.querySelector(OPEN_LAYERS);
}
