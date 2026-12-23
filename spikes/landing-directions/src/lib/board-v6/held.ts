// Held keys on the verdict panels (Triage, LiveViewer): a held key's first press acts; its repeats
// would land on each element shown meanwhile (as after "분류하면 다음으로"), so they give no verdict
// again. Moves (arrows, j/k) repeat as usual.
import { commandOf } from '../board-v2/model.js';
import { keyBelongsElsewhere } from '../board-v4/keys.js';

const verdicts = new Set(['bucket', 'like', 'dislike', 'clear', 'basket']);
/** The keys a focused control may move by (the number pad's too, NumLock off, whose `code` the board
 * reads as a digit). */
const moveKeys = /^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/;

const repeatOutsideText = (e: KeyboardEvent) =>
	e.repeat && !(e.target as Element | null)?.closest?.('textarea, input, select, [contenteditable]');
const isVerdict = (e: KeyboardEvent) => verdicts.has(commandOf(e)?.k ?? '');

/** For the window's capture phase, ahead of the page's own handlers: a repeat to stop there. Space or
 * Enter on a verdict's button (`onVerdict`: its buttons act on the key itself; other buttons, as the
 * next element, repeat), or one of the board's verdict shortcuts. A move key is left to the control it
 * lands on (`verdictRepeatLeft` then). */
export function verdictRepeat(e: KeyboardEvent, panel: HTMLElement | undefined): boolean {
	if (!repeatOutsideText(e)) return false;
	if ((e.key === ' ' || e.key === 'Enter') && (e.target as Element | null)?.closest?.('button')) return onVerdict(panel, e.target);
	return !moveKeys.test(e.key) && isVerdict(e);
}

/** For the document's bubbling phase, after the page's own handlers and before the board's shortcuts
 * (on the window, which pass over a key already handled): a move key's repeat that no control took
 * (the flow track seeking, choices moving the focus) and that the board would read as a verdict is
 * marked handled. Not while the board leaves keys alone (`keyBelongsElsewhere`: a dialog, sheet or menu
 * open — the live viewer, the request sheet), where it scrolls on as usual; so Triage only. */
export function verdictRepeatLeft(e: KeyboardEvent) {
	if (!e.defaultPrevented && moveKeys.test(e.key) && repeatOutsideText(e) && isVerdict(e) && !keyBelongsElsewhere(e))
		e.preventDefault();
}

/** For a button pressed once at a time: one that goes on and off (a rating, 요청에 담기), or one that discards or takes
 * back, whose place another like it takes at once. The key still held from the press before does not press again. */
export function onePress(e: KeyboardEvent) {
	if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
}

/** A press on what acts on the element the panel shows: the panel (not its row of moves, ← → and
 * closing), or the flow bar's "요청에 담기". */
export const onVerdict = (panel: HTMLElement | undefined, t: EventTarget | null) =>
	t instanceof Element && !t.closest('[data-panel-nav]') && (!!panel?.contains(t) || !!t.closest('[data-basket]'));
