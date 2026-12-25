// The board's keys: what each stands for, when a press is not the board's, and the tile an arrow goes to.
import { buckets, type Bucket } from '../types.js';

/** A key press in a text field, a popover or a dialog of the page itself. */
function ownedElsewhere(e: KeyboardEvent): boolean {
	const t = e.target as HTMLElement | null;
	if (!t || !t.closest) return false;
	if (t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return true;
	if (t.closest('[data-popover-content]')) return true;
	return !!document.querySelector('dialog[open]');
}

/** What of the shadcn components is open over the board. */
const OPEN_LAYERS = [
	'dialog-content',
	'sheet-content',
	'dropdown-menu-content',
	'popover-content',
	'select-content'
]
	.map((s) => `[data-slot="${s}"][data-state="open"]`)
	.join(', ');

/** True when a key press belongs to something other than the board (a field, an open dialog, sheet, menu, popover or select): its shortcuts stay out of it. */
export function keyBelongsElsewhere(e: KeyboardEvent): boolean {
	if (ownedElsewhere(e)) return true;
	const t = e.target as HTMLElement | null;
	if (t?.closest?.('[role="menu"], [role="dialog"], [data-slot="command"]')) return true;
	return !!document.querySelector(OPEN_LAYERS);
}

/**
 * The board command a key stands for. Letters and symbols are read from the physical key
 * (`code`), so they also work while a Korean input mode is on.
 */
export type Cmd =
	| { k: 'bucket'; b: Bucket }
	| { k: 'like' }
	| { k: 'dislike' }
	| { k: 'clear' }
	| { k: 'note' }
	| { k: 'basket' }
	| { k: 'search' }
	| { k: 'help' }
	| { k: 'esc' }
	| { k: 'open' }
	| { k: 'move'; dir: 'left' | 'right' | 'up' | 'down'; extend: boolean }
	| { k: 'prev' }
	| { k: 'next' };

export function commandOf(e: KeyboardEvent): Cmd | null {
	if (e.metaKey || e.ctrlKey || e.altKey) return null;
	const c = e.code;
	const digit = /^(Digit|Numpad)([1-4])$/.exec(c);
	if (digit) return { k: 'bucket', b: buckets[Number(digit[2]) - 1] };
	if (c === 'Equal' || c === 'NumpadAdd' || e.key === '+') return { k: 'like' };
	if (c === 'Minus' || c === 'NumpadSubtract' || e.key === '-') return { k: 'dislike' };
	if (c === 'Digit0' || c === 'Numpad0') return { k: 'clear' };
	if (c === 'KeyN') return { k: 'note' };
	if (c === 'KeyR') return { k: 'basket' };
	if (c === 'Slash' && e.shiftKey) return { k: 'help' };
	if (c === 'Slash') return { k: 'search' };
	if (e.key === '?') return { k: 'help' };
	if (e.key === 'Escape') return { k: 'esc' };
	if (e.key === 'Enter' || e.key === ' ') return { k: 'open' };
	if (c === 'KeyJ') return { k: 'next' };
	if (c === 'KeyK') return { k: 'prev' };
	const arrows: Record<string, 'left' | 'right' | 'up' | 'down'> = {
		ArrowLeft: 'left',
		ArrowRight: 'right',
		ArrowUp: 'up',
		ArrowDown: 'down'
	};
	if (arrows[e.key]) return { k: 'move', dir: arrows[e.key], extend: e.shiftKey };
	return null;
}

/** The tile reached from `from` in a direction, by on-screen geometry (works across groups). */
export function neighbour(
	tiles: HTMLElement[],
	from: HTMLElement,
	dir: 'left' | 'right' | 'up' | 'down'
): HTMLElement | undefined {
	const i = tiles.indexOf(from);
	if (dir === 'left') return tiles[i - 1];
	if (dir === 'right') return tiles[i + 1];
	const r = from.getBoundingClientRect();
	const cx = r.left + r.width / 2;
	const rows = tiles.map((t) => ({ t, r: t.getBoundingClientRect() }));
	const cand =
		dir === 'down'
			? rows.filter((x) => x.r.top > r.top + 2)
			: rows.filter((x) => x.r.top < r.top - 2);
	if (cand.length === 0) return undefined;
	const rowTop =
		dir === 'down' ? Math.min(...cand.map((x) => x.r.top)) : Math.max(...cand.map((x) => x.r.top));
	const row = cand.filter((x) => Math.abs(x.r.top - rowTop) < 2);
	row.sort(
		(a, b) => Math.abs(a.r.left + a.r.width / 2 - cx) - Math.abs(b.r.left + b.r.width / 2 - cx)
	);
	return row[0]?.t;
}
